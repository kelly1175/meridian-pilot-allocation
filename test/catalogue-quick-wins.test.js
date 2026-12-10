// Quick wins from the requirements catalogue mapping (FR_202, FR_205, FR_210, FR_212, FR_213, FR_224, FR_282, FR_285, FR_306, FR_384).
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createContext } from '../src/app.js';
import * as svc from '../src/service.js';

// Fixed clock: 08:00 UTC. Shift A 04:00–16:00, shift B 14:00–02:00 (see src/seed.js).
const NOW = Date.parse('2026-11-13T08:00:00Z');
let ctx;
const u = (id) => ctx.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
const alloc = (id) => ctx.db.prepare('SELECT * FROM allocations WHERE id = ?').get(id);
const mov = (id) => ctx.db.prepare('SELECT * FROM movements WHERE id = ?').get(id);
const code = (fn) => { try { fn(); } catch (e) { return e.code; } return 'OK'; };
const cand = (mid, pid, user = 'alex') => svc.candidates(ctx, u(user), mid).find((c) => c.pilot.id === pid);
const codes = (c) => c.checks.map((x) => x.code);

beforeEach(() => { ctx = createContext({ now: () => NOW }); });

describe('Class authorisation expiry (FR_384)', () => {
  test('expired class blocks, and no role can override it', () => {
    const fenwick = cand('MOV-007', 'P06', 'sam'); // HANSA LIGHT 21:00, Fenwick on shift B
    assert.ok(codes(fenwick).includes('CLASS_EXPIRED'));
    assert.equal(fenwick.outcome, 'BLOCKED');
    assert.equal(fenwick.pilot.class_status, 'EXPIRED');
    assert.equal(code(() => svc.createAllocation(ctx, u('sam'), { movementId: 'MOV-007', pilotId: 'P06', overrideReason: 'x', acceptWarnings: true })), 'ALLOCATION_BLOCKED');
  });

  test('class expiring within the warning window is a warning', () => {
    const dunmore = cand('MOV-007', 'P04');
    assert.ok(codes(dunmore).includes('CLASS_EXPIRING'));
    assert.equal(dunmore.pilot.class_status, 'EXPIRING');
  });

  test('no validity date recorded is a warning, never a pass', () => {
    ctx.db.prepare('UPDATE pilots SET class_valid_until = NULL WHERE id = ?').run('P02');
    assert.ok(codes(cand('MOV-007', 'P02')).includes('CLASS_VALIDITY_UNKNOWN'));
  });

  test('pilot list shows validity for each pilot', () => {
    const pilots = svc.listPilots(ctx, u('alex')).pilots;
    assert.equal(pilots.find((p) => p.id === 'P01').class_status, 'VALID');
    assert.ok(pilots.every((p) => p.class_valid_until));
  });
});

describe('Short notice and late changes (FR_205, FR_210, FR_224, FR_285)', () => {
  test('movement recorded inside the notice period warns', () => {
    assert.ok(codes(cand('MOV-003', 'P05')).includes('SHORT_NOTICE')); // recorded 15 min ago, pilot time +5.5 h
    assert.ok(!codes(cand('MOV-002', 'P03')).includes('SHORT_NOTICE'));
  });

  test('new movement entered today for a pilot time within 6 h warns', () => {
    const m = svc.createMovement(ctx, u('alex'), { vesselName: 'LUNA BAY', movementType: 'arrival', scheduledStart: '2026-11-13T12:00:00Z',
      area: 'INNER', loaM: '150', draughtM: '8.2' });
    const c = cand(m.id, 'P01');
    assert.ok(c.checks.find((x) => x.code === 'SHORT_NOTICE').message.includes('4 h 00 min'));
  });

  test('time change inside the late-amendment window is marked late on the flag and in the audit', () => {
    svc.createAllocation(ctx, u('alex'), { movementId: 'MOV-001', pilotId: 'P01', confirm: true }); // NORDIC SPARROW 10:30
    const m = mov('MOV-001');
    svc.updateMovement(ctx, u('sam'), { movementId: 'MOV-001', version: m.version, changes: { scheduled_start: '2026-11-13T11:00:00Z' } });
    const a = ctx.db.prepare(`SELECT * FROM allocations WHERE movement_id = 'MOV-001' AND status = 'CONFIRMED'`).get();
    assert.match(a.review_reasons, /Late change: made within 3 h/);
    const ev = svc.listAudit(ctx, u('sam'), { movementId: 'MOV-001' }).find((e) => e.action === 'MOVEMENT_UPDATED');
    assert.equal(ev.details.lateChange, true);
  });

  test('time change outside the window is not marked late', () => {
    const m = mov('MOV-003'); // 13:30, 5.5 h away
    svc.updateMovement(ctx, u('sam'), { movementId: 'MOV-003', version: m.version, changes: { scheduled_start: '2026-11-13T14:00:00Z' } });
    assert.doesNotMatch(alloc('ALC-SEED0003').review_reasons, /Late change/);
  });
});

describe('Rest override control (FR_202, FR_525)', () => {
  test('short rest gap blocks allocators; supervisor can authorise with a reason', () => {
    svc.createAllocation(ctx, u('alex'), { movementId: 'MOV-001', pilotId: 'P01', confirm: true }); // 10:30–12:30
    const m = svc.createMovement(ctx, u('alex'), { vesselName: 'LUNA BAY', movementType: 'arrival', scheduledStart: '2026-11-13T13:30:00Z',
      area: 'INNER', loaM: '150', draughtM: '8.2' }); // 60 min after, outside 30 min transit, inside 120 min rest
    const args = { movementId: m.id, pilotId: 'P01', acceptWarnings: true };
    const c = cand(m.id, 'P01');
    assert.ok(codes(c).includes('REST_GAP'));
    assert.equal(c.exception_possible_by_other_role, true);
    assert.equal(code(() => svc.createAllocation(ctx, u('alex'), args)), 'ALLOCATION_BLOCKED');
    assert.equal(code(() => svc.createAllocation(ctx, u('sam'), args)), 'EXCEPTION_REASON_REQUIRED');
    const a = svc.createAllocation(ctx, u('sam'), { ...args, overrideReason: 'Pilot confirmed rested, short river job' });
    assert.equal(a.exceptions[0].code, 'REST_GAP');
  });
});

describe('Availability entry by allocators (FR_212, FR_213, FR_282, FR_306)', () => {
  test('allocator adds a duty shift and the pilot is no longer outside duty', () => {
    assert.ok(codes(cand('MOV-001', 'P02')).includes('OUTSIDE_DUTY'));
    svc.addDutyShift(ctx, u('alex'), { pilotId: 'P02', start: '2026-11-13T09:00:00Z', end: '2026-11-13T14:00:00Z', note: 'Called in early' });
    assert.ok(!codes(cand('MOV-001', 'P02')).includes('OUTSIDE_DUTY'));
    const ev = svc.listAudit(ctx, u('alex')).find((e) => e.action === 'DUTY_ADDED');
    assert.equal(ev.actor, 'alex');
  });

  test('allocator records unavailability, then marks the pilot available again', () => {
    const r = svc.addUnavailability(ctx, u('alex'), { pilotId: 'P03', start: '2026-11-13T07:00:00Z', end: '2026-11-13T14:00:00Z', note: 'Sick' });
    assert.deepEqual(r.flaggedAllocations, ['ALC-SEED0002']);
    const end = svc.endUnavailability(ctx, u('alex'), { pilotId: 'P03', availabilityId: r.availabilityId, note: 'Fit to work' });
    assert.equal(end.end, '2026-11-13T08:00:00.000Z');
    assert.ok(!codes(cand('MOV-002', 'P03')).includes('PILOT_UNAVAILABLE'));
    assert.equal(code(() => svc.endUnavailability(ctx, u('alex'), { pilotId: 'P03', availabilityId: r.availabilityId })), 'CONFLICT');
    const ev = svc.listAudit(ctx, u('alex')).find((e) => e.action === 'AVAILABLE_AGAIN');
    assert.equal(ev.reason, 'Fit to work');
  });

  test('ending a future unavailability removes it from planning', () => {
    const block = ctx.db.prepare(`SELECT * FROM availability WHERE pilot_id = 'P06' AND kind = 'UNAVAILABLE'`).get();
    const end = svc.endUnavailability(ctx, u('alex'), { pilotId: 'P06', availabilityId: block.id });
    assert.equal(end.end, block.start_at);
  });

  test('invalid ranges and viewers are refused', () => {
    assert.equal(code(() => svc.addDutyShift(ctx, u('alex'), { pilotId: 'P02', start: '2026-11-13T14:00:00Z', end: '2026-11-13T09:00:00Z' })), 'BAD_REQUEST');
    assert.equal(code(() => svc.addDutyShift(ctx, u('olly'), { pilotId: 'P02', start: '2026-11-13T09:00:00Z', end: '2026-11-13T14:00:00Z' })), 'FORBIDDEN');
    assert.equal(code(() => svc.endUnavailability(ctx, u('alex'), { pilotId: 'P02', availabilityId: 'nope' })), 'NOT_FOUND');
  });
});
