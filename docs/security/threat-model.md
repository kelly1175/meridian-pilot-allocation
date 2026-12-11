# Threat model: Meridian Pilot Allocation (MVP)

**Status:** Draft v0.1 for review by security, the architect and marine operations. This is not an accredited assessment.
**Method:** STRIDE per element against the [target architecture](../architecture/target-architecture.md) data flows (DF1–DF12), with safety impact assessed alongside security impact.
**Scope:** The MVP in Kerv's blueprint: planning board, allocation support, notifications, and integrations with VMS, roster system(s), a vessel particulars API and an SMS/email gateway.
**Out of scope:** The customer portal, automated allocation, invoicing, towage, berth, lock and transport integrations (all North Star), and the discovery prototype itself (fictional data, no real users).

## 1. Why this system is different
- **Integrity is a safety property.** A wrong allocation, rule or rest calculation can put an unqualified or fatigued pilot on a vessel. Integrity threats carry safety impact as well as security impact.
- **Availability is operational.** Pilotage runs around the clock. An outage without a rehearsed fallback delays movements.
- **People data is sensitive.** Rosters, leave and contact details are personal data, and sickness reasons would be special category data.

## 2. Assets

| Asset | Why it matters |
|---|---|
| Allocations and their history | Safety-critical decisions; audit evidence for incidents |
| Rules configuration (competency, rest, ordering, tell-off, turn count) | Defines who is eligible; also affects fairness and possibly pay |
| Pilot records (competencies, roster, availability, contact details) | Personal data; drives eligibility |
| Booking data from VMS | Commercially sensitive; source of movement facts |
| Notifications and acknowledgements | How pilots learn of jobs |
| Audit log | Non-repudiation and incident investigation |
| Integration credentials and secrets | Access to VMS and roster systems |

## 3. Trust boundaries
TB1 Internet / user devices ↔ Meridian · TB2 Meridian ↔ Entra ID · TB3 Meridian ↔ Peel Ports systems (VMS, roster) · TB4 Meridian ↔ third parties (vessel data, SMS/email) · TB5 Meridian application ↔ its data stores and admin plane.

## 4. Threats

Rating = likelihood × impact (each Low, Medium or High). Impact considers safety, operations, privacy and commercial effect. Every status is **Open** until a mitigation is designed and verified.

| ID | Element / flow | STRIDE | Threat | L | I | Rating | Key mitigations |
|---|---|---|---|---|---|---|---|
| T01 | Allocator access (DF4) | Spoofing | Phished or shared credentials used to create or change allocations | M | H | **High** | Entra SSO with MFA; conditional access to managed devices; no shared logins in control rooms (individual sign-in or quick user switching); session timeout |
| T02 | Booking feed (DF1) | Tampering | Corrupt, stale or malicious VMS data (wrong time, draught, LOA) leads to an unsafe allocation | M | H | **High** | Authenticated read-only integration; schema and range validation; flag implausible values; keep provenance; changes trigger review (pattern exists in prototype) |
| T03 | Rules configuration (DF5) | Tampering | Insider or attacker changes rest or competency rules so ineligible pilots pass | L | H | **High** | Rules in version control; two-person approval by the named rule owner; deploy via pipeline only; alert on change; rule version stamped on each allocation |
| T04 | Service availability | Denial of service | Outage during operations (platform, DDoS, Entra or dependency failure) | M | H | **High** | Agreed SLO and recovery objectives (D-11); WAF and DDoS protection; health monitoring with on-call; rehearsed paper fallback; printable board snapshot |
| T05 | Notifications (DF8) | Denial of service / tampering | Notification not delivered or delayed; pilot misses a job; "sent" treated as "received" | M | H | **High** | Delivery receipts; acknowledgement deadline escalates to VTC; second channel; never treat "sent" as confirmation |
| T06 | Pilot acknowledgement (DF9) | Spoofing | Someone else acknowledges or declines a job using a forwarded link | M | M | Medium | Signed single-use links bound to pilot and job, short expiry, or SSO; record the channel; acknowledgement doesn't replace eligibility checks |
| T07 | SMS channel | Spoofing | Smishing: fake "Meridian" messages send pilots to the wrong job or harvest credentials | M | M | Medium | Registered sender ID; messages never ask for credentials; pilots verify in the pilot view; awareness briefing |
| T08 | Exception override | Elevation of privilege | Supervisor exceptions used routinely to bypass rest or duty rules | M | M | Medium | Mandatory reason (built); exception metrics and Team Leader review; alert above a threshold; exception rights limited by role |
| T09 | Audit log (DF7) | Repudiation | User denies making a change, or shared accounts make attribution impossible | M | M | Medium | Individual identities only; append-only audit with UTC time (built); export to immutable storage; clock sync |
| T10 | Database (DF6) | Tampering | Direct database edits bypass the application, checks and audit | L | H | Medium | No standing admin access (just-in-time elevation); least-privilege service accounts; database-level audit; periodic integrity reconciliation |
| T11 | Pilot personal data (DF2, DF6) | Information disclosure | Rosters, leave, contacts or competency records exposed | M | M | Medium | Collect "unavailable", not the reason; role-based views (viewers see no leave detail); encryption in transit and at rest; retention (D-13); data protection impact assessment |
| T12 | Booking data (DF1, DF8) | Information disclosure | Commercially or security-sensitive movement details leak (including via SMS) | M | M | Medium | Minimum SMS content; role-based access; check ISPS and port security plan requirements for sensitive vessels |
| T13 | Integration credentials | Information disclosure / elevation | Leaked secrets give access to VMS or roster systems | L | H | Medium | Managed identities or a secrets vault; read-only scopes; rotation; secret scanning in the repository |
| T14 | Role assignment | Elevation of privilege | Joiners, movers and leavers keep roles they shouldn't (for example a leaver keeps allocator rights) | M | M | Medium | Roles from Entra groups only; quarterly access review; leaver process tied to HR |
| T15 | Time handling | Tampering (integrity) | Time zone, daylight-saving or clock errors miscalculate rest or duty periods | M | H | Medium | UTC internally (built); explicit local display; NTP; tests across daylight-saving changes |
| T16 | Software supply chain | Tampering | Compromised dependency or build pipeline injects malicious code | L | H | Medium | Pinned dependencies; software composition scanning; protected branches with required review; signed builds |
| T17 | Vessel particulars API (DF3) | Tampering / information disclosure | Wrong third-party data treated as fact; licence breached by redistribution | M | L | Low | Enrichment only, with the source shown; authoritative source wins; contract review |
| T18 | Concurrent editing | Tampering | Two allocators overwrite each other and double-book a pilot | L | M | Low | Optimistic versioning plus a database constraint (built and tested in prototype) |
| T19 | Logs (DF10) | Information disclosure | Personal data written to logs and kept too long | M | L | Low | Log scrubbing; restricted access; retention limit |
| T20 | Future automation (North Star) | Elevation / tampering | Automated allocation makes unsafe decisions without oversight | – | H | Future | Not in the MVP. Before automating: human-in-the-loop design, explainability, safety case |

## 5. Top risks to address first
1. **T01, no shared logins.** Control rooms often use shared terminals. Decide early how individual attribution works there.
2. **T02 and T03, data and rule integrity.** These are safety-critical. Validate feeds, and put the rules under change control with a named owner.
3. **T04 and T05, availability and notification.** Agree the SLO, fallback and acknowledgement-escalation rules with marine operations before go-live.

## 6. Assumptions to validate
- Hosting is Azure, UK region, and identity is Entra ID (D-08, D-10).
- VMS and roster integrations are read-only for the MVP.
- Pilots use mobile phones, possibly personal ones. The device policy is to be confirmed.
- Notifications go by SMS and email through a third-party gateway (D-06).
- Peel Ports' obligations under the NIS Regulations, the ISPS Code and the port security plan, and any port cyber security code of practice, are confirmed by the Peel Ports security team. This document doesn't assess compliance.

## 7. Next steps
- [ ] Review with Peel Ports security, the architect and Kerv. Assign an owner per threat.
- [ ] Run a data protection impact assessment (pilot personal data).
- [ ] Add mitigations as backlog items and non-functional acceptance criteria.
- [ ] Re-run the threat model once D-10 (hosting) and D-16 (build or buy) are decided. For a bought product, assess the vendor against these threats.
