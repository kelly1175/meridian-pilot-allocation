# Productionisation plan: Meridian Pilot Allocation

**Owner:** Kelly Pearson, Product Owner
**Status:** Draft for discussion. Nothing here is a delivery commitment.

## Summary
The prototype is a discovery tool, not a production system. It doesn't go live as it is. It acts as the **specification**: the agreed workflow, rules design and tests carry forward, and the production service is built (or bought) on the platform that architecture review chooses.

The port is largely analogue, so Meridian starts as the **system of record** for movements, pilot availability and allocations. Fast, reliable data entry and a tested paper fallback matter more than integrations at first.

## What carries forward from the prototype

| Carry forward (as specification) | Replace for production |
|---|---|
| Domain model: movements, pilots, availability, allocations, audit | `node:sqlite` → managed relational database (for example PostgreSQL) |
| Rules pattern: config-driven checks with **block**, **warn**, **prevents confirmation** and **authorised exception** effects | Rule values: illustrative → agreed rules with a named owner and change control |
| Workflow: draft → confirm → requires review → reallocate or cancel | Stub login (`x-meridian-user` header) → single sign-on (Microsoft Entra ID assumed) |
| Concurrency design: version checks and one active allocation per movement | Hand-rolled HTTP server → the agreed application framework |
| Movement capture and availability entry flows | Prototype audit table → audit store that can't be altered, with a set retention period |
| Automated tests, used as executable acceptance scenarios | Fictional sample data → reference data migrated from paper records |
| UI flows validated with allocators | Prototype UI → production UI built to the agreed accessibility standard |

## Phases

### Phase 0: Close the discovery gate
**Purpose:** agree what is being built before estimating it.

| Exit criterion | Link |
|---|---|
| First operational area agreed | D-01 |
| Suitability rules, effects and exception authority agreed, with a named rule owner | D-02, D-03, D-12 |
| Notification and acknowledgement scope decided | D-06 |
| Trainee supervision requirements defined | D-15 |
| User roles and access boundaries agreed | D-07 |
| Data owner named for movements, availability and pilot authorisations | D-05 |
| Baseline captured for time to allocate, unallocated movements and rework | D-09, F1.1 |
| Allocator validation sessions run and findings logged | F1.4 |

### Phase 1: Architecture review and build-or-buy decision
**Purpose:** choose the route and platform.

- **Build or buy (D-16).** Commercial pilotage and port management products exist. Compare them with a custom build on fit to the agreed workflow, total cost, lock-in, configurability of rules, and support model. Involve the Purchasing Lead.
- **If building, decide and record each choice as an ADR:**
  - Hosting (likely Azure if Peel Ports is a Microsoft estate; assumption to confirm) (D-10).
  - Database, backup and recovery approach.
  - Sign-on and role mapping from security groups (D-08).
  - Audit design and retention (D-13).
  - Rules configuration: where it lives, who can change it, and how changes are approved and logged.
  - Integration approach for later phases (D-04): vessel particulars lookup, AIS, notifications.
- **Output:** a scoped MVP, an estimate, and a credible date. 31 March 2027 is only assessable at this point.

### Phase 2: Build MVP v1
**Purpose:** a production-quality service for one area.

| Capability | Backlog |
|---|---|
| Movement capture and editing (the core while the port is analogue) | F2 |
| Pilot availability and authorisation maintenance, including expiry | F2, F3 |
| Movement board, candidate assessment and availability timeline | F3 |
| Agreed allocation checks, warnings, holds and exceptions | F4 |
| Change handling, reallocation, cancellation and concurrent editing | F5 |
| Single sign-on, roles and production audit | F6 |
| Communication and acknowledgement, if in scope | F7 |
| Metrics capture | F9 |
| Vessel particulars lookup by IMO number, if a source is licensed | Integration option |

**Quality bar:** the acceptance tests from the prototype are re-implemented against the production build and pass, along with integration, access and concurrent-edit tests (epic definition of done).

### Phase 3: Operational readiness
**Purpose:** pilotage runs around the clock, so the service must be supportable before anyone depends on it.

| Area | What's needed |
|---|---|
| Service levels | Service hours, availability target, recovery time and recovery point objectives agreed with marine operations (D-11) |
| Resilience | Backups and restore tested, and disaster recovery exercised |
| Fallback | A documented and rehearsed return to the paper process, with reconciliation back into Meridian afterwards |
| Support | Named support owner, on-call arrangement, incident and escalation procedure |
| Monitoring | Uptime, errors and key workflow events monitored, with alerts routed to the support owner |
| Security | Data protection impact assessment (rosters and leave are personal data), penetration test, access review process |
| Rules governance | Change process for rule values: request, approval by the rule owner, audit of the change |
| People | User guidance and allocator training complete |

### Phase 4: Controlled rollout
**Purpose:** prove value in one area before expanding.

1. **Parallel running.** Meridian runs alongside the paper process in the first area. Agree its length and exit criteria upfront (D-17), because double keying harms adoption.
2. **Operational acceptance.** Marine operations completes the epic's end-to-end scenarios, including a late change, a cancellation and an unavailable pilot.
3. **Go/no-go.** Release approval recorded, then the paper record for that area is retired.
4. **Measure.** Metrics turned on, compared with the Phase 0 baseline, with a post-release review scheduled.
5. **Expand.** Further areas only after the review confirms value.

## Roles needed
Product owner, marine operations subject-matter experts, UX, architect, engineering lead and engineers, test, SRE and support owner, plus security and data specialists. Add the Purchasing Lead from Phase 1 if buying is an option. Capacity and estimates are agreed in Phase 1.

## Main risks

| Risk | Mitigation |
|---|---|
| Double keying during parallel running harms adoption | Short, time-boxed parallel period with agreed exit criteria (D-17) |
| Rules have no owner, so the config becomes unmanaged | Named rule owner and change control before go-live |
| Data quality from manual entry | Required fields, validation, IMO lookup where licensed, and visible data gaps |
| Delivery date set before scope is known | Date assessed only after Phase 1 |
| Outage during live operations | Tested paper fallback and agreed recovery objectives |

## New decisions raised
- **D-16:** build or buy.
- **D-17:** parallel-running length and exit criteria.
