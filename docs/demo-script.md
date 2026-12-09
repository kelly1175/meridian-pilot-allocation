# Meridian Pilot Allocation: 10-minute sponsor demo

**Audience:** Susan (sponsor)
**Presenter:** Kelly, Product Owner
**Goal:** show the core allocation loop working end to end, including the three AC10 scenarios (late change, unavailable pilot, cancellation), and agree what comes next.

## Before you start (5 minutes before)
1. In Terminal: `cd meridian-pilot-allocation && npm start`. If it was already running, press `Ctrl + C` and start it again. Sample times are relative to start-up, so a fresh start gives live-looking data.
2. Open http://localhost:3000 in your browser and share that window.
3. Check the user picker (top right) shows **Alex (Allocator)**.

Which pilot passes the checks depends on the time of day (sample duty shifts move with the clock). Where the script says "a passing pilot", pick one marked **Passes configured checks**. If none, pick **Warnings to review** and tick "I have reviewed these warnings".

## Script

| Min | Who | Do | Say |
|---|---|---|---|
| 0–1 | — | Show the board | "Meridian is the shared view of every movement needing a pilot and its allocation status. Data is fictional; the rules are illustrative and need sign-off by marine operations." |
| 1–3 | Alex | Click **+ New movement**. Type vessel **LUNA BAY**, keep Arrival and the suggested start, From *Fairway Buoy*, To *Berth 5*, LOA *150*, Draught *8.2*. Click **Add movement** | "Meridian is the system of record, so allocators capture movements here, not on paper. Only four fields are required. Missing LOA or draught is flagged and blocks confirmation until it's recorded." |
| 3–4 | Alex | In the candidate list, **Assign** a passing pilot, tick **Confirm immediately**, click **Assign** | "Every candidate is checked against class limits, area, duty and double-booking. The allocator always decides; Meridian advises." |
| 4–5.5 | Sam | Switch to **Sam (Supervisor)**. **Pilot availability** tab. On the pilot you just assigned, **Record unavailability**, note *Sick*, **Save** | **Unavailable pilot.** The toast says one allocation is flagged. |
| 5.5–6.5 | Alex | Switch to **Alex**. **Movement board**, open **LUNA BAY** (now *Requires review*). **Reallocate** to a passing pilot. Category *Pilot unavailable*, reason *Pilot off sick*, tick **Confirm immediately**, **Reallocate** | "The change can't be missed: the allocation is flagged until someone acts. The original allocation is kept as superseded." |
| 6.5–7.5 | Sam | Switch to **Sam**. Open **CAPE HALLORAN** (confirmed). **Edit movement**, click **+4 h**, **Apply change** | **Late change.** "The amber panel shows what changed and why the pilot no longer fits: outside their recorded duty." |
| 7.5–8 | Alex | Switch to **Alex**, open **CAPE HALLORAN**. Try **Mark reviewed** (refused, checks still fail). **Reallocate** to a passing pilot, category *Movement change* | "You can only clear a review if the pilot still passes." |
| 8–8.5 | Sam then Alex | Sam: open **LUNA BAY**, **Mark movement cancelled**, **Mark cancelled**. Alex: open **LUNA BAY**, **Cancel allocation**, category *Movement change*, reason *Vessel cancelled call* | **Cancellation.** The allocation record is kept as Cancelled. |
| 8.5–9 | Alex | Scroll to **History** on LUNA BAY | "Full trail: recorded, allocated, confirmed, flagged, reassigned, cancelled. Who, when, and why. This answers 'who allocated this pilot and why' in seconds." |
| 9–10 | — | Stop sharing or stay on the board | "What's next" (below) and the ask |

## What's next (say, don't show)
These are in the epic but deliberately not built yet, because the rules need signing off first:
- **Rest and fatigue rules** (AC12): hours per 24 h, rest after night work, max jobs per shift. Needs the rule authority to agree limits.
- **Full pilot qualifications** (AC2, AC11): qualification types, route authorisations, expiry dates, with outdated items flagged.
- **Exception view** (AC13): one place for conflicts, rule breaches and unavailable pilots.
- **Notifications** (AC14): needs a scope decision (D-06). Today communication status is recorded manually.
- **Success measure tracking**: rule breaches confirmed, exceptions per week, change response time.

## The ask
1. Confirm the first port or operational area (D-01).
2. Name the allocation rule authority to sign off suitability, rest and fatigue rules (D-02, D-03).
3. Agree a two-week baseline sample of the current paper process.

## If something goes wrong
- A pilot you expected is **Blocked**: read the reason aloud. That is the feature working. Pick a different pilot.
- The page looks stale: refresh the browser. Data is kept until the server restarts.
- The server stopped: `npm start` again. Data resets to the sample set.
