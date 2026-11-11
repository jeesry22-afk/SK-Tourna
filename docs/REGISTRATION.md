# Season registration

## Agreed behavior

Registration belongs to an individual season. News announcements link to the season; they are not the registration record.

Show registration options only when the competition status is `Registration open`. Starting and completed seasons have no registration section. Open seasons show competition rules first. The owner requested mock rules for visual review: the current six rules are demonstration copy, not approved official policy. Replace them before launch. Free online events place a Register Now link below the rules that opens a dedicated season `/register` page. Events without online registration show a highlighted No online registration notice and in-person instructions. Direct form URLs also enforce status, mode and capacity.

For free events, the representative supplies a Gmail address, team name, team logo and complete lineup. Each season defines minimum and maximum roster sizes including substitutes. Complete submissions enter the organizer's review queue in order of receipt and temporarily hold a team slot. Organizers approve or reject submissions in that order; rejected submissions release the slot and players. Once every slot is held or confirmed, further submissions are refused with a formal capacity notice. A released slot can reopen registration if the registration period is still open.

Only approved teams receive a qualification email. No rejection email is sent. The initial submission screen states Pending Organizer Review. There is no applicant login, reference number, private management link, status dashboard or self-service editing/withdrawal. All status inquiries, corrections and withdrawals go directly to organizers. This supersedes earlier brainstorming about private links and applicant editing.

A player may appear on only one pending or confirmed team in the same season. Esports use in-game IDs, with server/zone for Mobile Legends. Basketball uses full name and birth date to flag possible duplicates for human review, rather than automatically rejecting people with matching details. Public basketball lineups show approved names and jersey numbers; birth dates remain private. Do not publish captain email addresses or private identity fields.

When all slots are confirmed, the organizer can publish the full team list and lineups. Submission alone never publishes a team.

Paid events have no online registration form or online payment. A formal announcement gives the fee, inclusions, venue and address, payment dates and hours, authorized receiving officer, deadline, documentary requirements, confirmation procedure and organizer contact. Teams register and pay in person. Never invent missing official details.

## Current UI preview

- MLBB 2026: Registration open, rules link to the free form, sample capacity of 8 with 2 available slots, roster size 5–6.
- CODM/Valorant 2026: Starting, no registration section or accessible form.
- Basketball 2026: paid announcement, official details marked To be announced.
- Historical seasons: Completed, no registration section or accessible form.

These are demonstration states, not live availability or permanent rules about which sports charge fees. Registration-open seasons hide the season tabs, matches, brackets, standings and lineups because play has not started. Those browsing views remain available for starting and completed seasons.

The form accepts local PNG/JPG/WebP previews up to 2 MB, required details, roster bounds and unique IDs within the submitted lineup. Preview submission shows the pending-review design while explicitly saying nothing was submitted or reserved. No uploads, persistence, email delivery, payments, cross-team checks or organizer actions are implemented.

## Backend follow-up

Server-side validation must independently enforce eligibility, roster size, deadline, safe logo handling, game ID normalization and duplicate membership. Capacity reservation and player membership checks must be atomic so simultaneous submissions cannot overbook. Preserve a server timestamp/order for review; organizer approval, rejection and withdrawal must update availability consistently. Require authenticated organizer access for private submissions and roster changes. Send approval notifications only after a successful approval, with retry-safe delivery. Organizer publishing must expose only approved public fields. Handle rejected/withdrawn teams releasing memberships, email delivery failures and closed registration periods explicitly.
