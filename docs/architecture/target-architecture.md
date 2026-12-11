# Target architecture and data flows: Meridian Pilot Allocation (MVP)

**Status:** Draft for architecture review (D-10). Every technology choice here is an assumption to confirm.
**Inputs:** Kerv's Peel Ports pilotage service design: stakeholder map, operational dependencies, and the North Star and MVP service blueprints. Also the Meridian discovery prototype and the epic.
**Diagrams:** [Lucidchart: architecture, data flows and threat model](https://lucid.app/lucidchart/4538eba1-f5ce-4934-a0e8-17ded59a6435/view) (context, logical architecture, level 1 data flow diagram, threat summary). Access is limited to people the document is shared with.
**Related:** [Threat model](../security/threat-model.md) · [Productionisation plan](../productionisation-plan.md) · [Open decisions](../open-decisions.md)

## 1. What the MVP does (from Kerv's MVP blueprint)
A common digital planning and allocation capability that:
- gives shared visibility of vessel movements and pilot availability on a port-specific planning board
- supports competency matching and rest eligibility
- applies locally appropriate allocation ordering
- keeps allocation, changes and exceptions human-led (VTC or VTS, with Team Leader escalation)
- communicates pilot assignments and movement updates
- leaves existing port-specific rotas as business as usual

Out of the MVP, per Kerv: automated allocation, the customer portal, and integrations with invoicing, towage, berth, lock, pilot vessel and transport booking. These belong to the North Star.

## 2. Correction to earlier assumptions
Earlier prototype documents treat the port as largely analogue, with Meridian as the initial system of record. Kerv's MVP blueprint instead says Meridian **consumes approved booking data from VMS** and **consumes roster data from current system(s)**. Kerv also flags "still some unknowns around integration and rule complexity".

**Implication:** decision D-04 (movement source) and D-05 (data capture) move from "later" to "MVP critical path". Manual entry in Meridian becomes the fallback, not the primary route. Confirm with Kerv and Peel Ports IT:
1. What VMS is, who supplies it, and whether it has an API, an export or nothing.
2. How many roster systems there are across ports, and their formats.
3. Whether "Lloyds API" means Lloyd's List Intelligence. Lloyd's Register Class Direct has no public API.

## 3. Logical architecture

| Zone (trust boundary) | Components | Notes |
|---|---|---|
| **Z1 Users and devices** | Allocator browser (VTC, VTS, Team Leader, GPCC marine planning); pilot mobile browser | Control-room terminals may be shared. Pilot phones may be personal devices |
| **Z2 Identity** | Microsoft Entra ID (assumed): SSO, MFA, conditional access, security groups to roles | D-08 |
| **Z3 Meridian service** (assumed Azure, UK region) | Web front end behind a WAF or gateway; planning board UI; pilot view; allocation and rules service; change and replanning service; notification service; integration adapters; database; append-only audit store; versioned rules configuration per port; secrets vault; monitoring and logs | Hosting and stack per D-10 and D-16 |
| **Z4 Peel Ports systems** | VMS (bookings; completion recorded by VTC); roster system(s) | Read-only from Meridian in the MVP |
| **Z5 Third parties** | Vessel particulars API (licensed); SMS and email gateway; tide data (later) | Contracts and data processing terms needed |

Design principles:
- Meridian **advises**; a named person decides. There is no automated allocation in the MVP.
- External and integrated data can flag or hold an allocation, but never passes a safety check on its own.
- Every change to an allocation or rule is attributable to one person and recorded.
- If Meridian is unavailable, operations fall back to the existing process (D-11).

## 4. Data flow catalogue

| ID | From → to | Data | Classification | Protection |
|---|---|---|---|---|
| DF1 | VMS → integration adapters | Approved bookings: vessel, IMO, date and time, berth, lock, tug and pilotage requirements, appropriated pilot | Commercially sensitive; operational | Authenticated service-to-service, read-only, schema validation, provenance kept |
| DF2 | Roster system(s) → integration adapters | Rosters, duty periods, leave and unavailability | Personal | Read-only; collect the "unavailable" status, not the reason |
| DF3 | Vessel particulars API → adapters | LOA, beam, draught, type, tonnage by IMO | Licensed third-party | API key in vault; shown with source; enrichment only |
| DF4 | Allocator ↔ web front end | Planning board, candidates, allocations, changes, exceptions | Operational, safety-critical | HTTPS, SSO and MFA, role checks on every action |
| DF5 | Allocation service ↔ rules configuration | Competency, rest, ordering, tell-off and turn-count rules per port | Safety-critical | Versioned; approved by the rule owner; changes audited |
| DF6 | Services ↔ database | Allocations, pilots, competencies, cached bookings and rosters | Personal; commercially sensitive; safety-critical | Encryption at rest, least-privilege accounts, backups |
| DF7 | Services → audit store | Who, what, when, before and after, reason | Personal (staff identities) | Append-only; exported to immutable storage; retention per D-13 |
| DF8 | Notification service → SMS and email gateway → pilot | Job notification: vessel, time, berth or location | Operational; personal (phone, email) | Minimum content, registered sender, delivery receipts |
| DF9 | Pilot ↔ pilot view | Schedule; acknowledge or decline, with reason | Operational; personal | SSO or signed single-use link bound to pilot and job |
| DF10 | Services → monitoring and logs | Metrics, errors, security events | May contain personal data | Scrubbing, access control, retention |
| DF11 | Users ↔ Entra ID | Authentication, group membership | Identity | Standard identity provider (OIDC) flow, conditional access |
| DF12 | Meridian → VMS (not MVP) | Completion time, chargeable events | Commercially sensitive | North Star. In the MVP, the VTC records these in VMS as now |

## 5. Data classification (assumed; align to the Peel Ports scheme)

| Class | Examples | Handling |
|---|---|---|
| Personal | Pilot names, phone numbers, email addresses, rosters, leave, competencies, staff identities in the audit log | UK GDPR, data protection impact assessment, minimisation, access control, retention |
| Special category risk | Sickness reasons | Don't collect. Record "unavailable" only |
| Commercially sensitive | Customer bookings, cargo, chargeable events, turn counts | Role-based access; not in SMS beyond what's needed |
| Security sensitive | Movements of high-risk or ISPS-relevant vessels | Check ISPS and port security plan requirements |
| Safety-critical operational | Allocations, rules, competencies, rest calculations | Integrity controls, audit, change control |
| Licensed third-party | Vessel particulars | Use within licence terms; show source |

## 6. Kerv blueprint mapping

| Kerv MVP capability | Meridian component | Prototype today |
|---|---|---|
| Consumes approved booking data | Integration adapters (DF1) | CSV import and manual entry |
| Consumes roster data | Integration adapters (DF2) | Sample data and availability entry |
| Port-specific planning board | Planning board UI | Movement board |
| Displays available pilots for a job | Allocation service | Candidate assessment |
| Matches competency requirements | Rules (competency) | Class limits and area authorisations |
| Applies port-specific rest rules | Rules (rest) | Illustrative rest-interval check |
| Presents eligible pilots in allocation order | Rules (ordering, turn count, tell-off) | Not built: sorted by outcome then name |
| Highlights when an appropriated pilot is required | Allocation service | Not built |
| Highlights changes to an existing booking | Change and replanning | Requires-review flag |
| Allows manual allocation by VTC or VTS | Planning board | Built |
| Sends job notification (SMS, email); pilot confirms receipt | Notification service, pilot view | Simulated statuses |
| Team Leader manages escalations | Roles and exception workflow | Supervisor role |
| Pilot views roster and allocation schedule | Pilot view | Not built |

**Gaps to add to the backlog:** allocation ordering (turn count and tell-off rules), the appropriated-pilot flag, the pilot view, and per-port rule sets.
