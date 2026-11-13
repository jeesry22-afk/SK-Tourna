# SK Manga public interface

## Scope and identity

Public browsing and registration previews for Sangguniang Kabataan, Barangay Manga, Matanao. Visitors browse categories, seasons, results, brackets, standings, team lineups and news. Organizer workflows and live registration belong to the future backend.

Phase 2 adds an independent, read-only admin development preview at `/#/admin-login`
and `/#/admin`. Its navy sidebar, white topbar, restrained SK accents and scoped
styles leave the public interface unchanged. The demo login provides no real
security. See [admin scope and behavior](docs/ADMIN.md); live organizer operations
remain future backend work.

Teams, results, schedules, capacity and news remain demonstration data. Repeated sample labels and the preview strip are intentionally hidden for visual review; this does not make the data official. Forms and submission outcomes still explain that nothing is sent or reserved. Use the supplied SK seal without alteration. Category/news covers and team initials are illustrative, not official game artwork or real player photos.

The visual direction is civic sports editorial: white surfaces, navy text, restrained SK blue/red/yellow accents, strong condensed section headings and readable sans-serif body text. Original geometric backgrounds and diagonal cover artwork support the sports identity without overpowering content.

## Layout and navigation

- Header: supplied seal, SK Manga identity, Home/Tournaments/News navigation. Mobile menu animates into a close control and supports Escape, focus restoration and reduced motion.
- Home: concise sports introduction, all four category cards, Highlights, then News. Section headings use the shared centered treatment. Lower-right See more actions lead to complete listing pages.
- Categories: square covers, two columns on phones and four on wider screens.
- Seasons: centered bold italic navy category name, text only with no surrounding panel, shadow or underline. Separate Seasons heading uses the shared section treatment. No search field, year filter, season count or side logo.
- Season cards: square sport-colored diagonal artwork, prominent year/title and angled Registration open/Starting/Completed/Coming soon ribbons. Whole cards navigate to the season; no View season caption.
- News: centered vertical cover feed with dates and headlines over readable scrims. Whole-card links include circular affordances; no Read story captions.
- Footer: supplied seal and one bold Sangguniang Kabataan Brgy. Manga identity line, navigation, locality and plain Back to top action. Navy surface and restrained diagonal SK accents match the rest of the site.

Do not restore breadcrumbs, red brand dots, unnecessary category labels, promotional filler or decorative arrows on text buttons.

## Season details

Starting and completed seasons have Matches & results, Bracket/Standings, and Lineups as sibling views. Registration-open seasons hide these views because play has not started. Main section headings share centered uppercase condensed typography, a restrained yellow shadow and short SK-color underline.

The season hero shows the status and main competition title without a duplicate small category name. Only registration-open seasons show an angled yellow badge at the top right, worded as remaining slots (for example, 2 slots available), without total capacity. Reserve space so the badge never overlaps the title or ribbon. Availability is still a fixture, not a live reservation count.

Results show all matches without stage/status filters or a count. Losing scores are dark red; winning scores are blue; ties and pending matches remain neutral. Numeric results remain readable independently of color.

Brackets use coherent single/double elimination fixtures. The lower-final path joins the upper path entering the grand final. Layout-measured connectors update on resize. Remove redundant Upper final captions above cards, loser-progression helper labels, sample-team counts and scroll-hint text. Preserve accessible horizontal scrolling and keyboard focus. These fixtures do not implement a tournament engine.

Round-robin standings derive from completed matches using sample ranking rules. The public interface does not imply these are approved organizer rules.

Lineups show participating team cards with pale surfaces, colored edges, diagonal accents and existing shield initials. No social links. Clicking a card opens a roster dialog with season context, close/Escape support and focus restoration. Generic numbered player slots remain until official rosters are supplied; the dialog states that official players have not been announced.

## Registration previews

Display registration content only for a competition whose status is Registration open. Show centered Rules first with black numbered text. The six current rules are owner-requested mock copy for visual review and must be replaced by approved competition policy before launch. Free events have Register Now below the rules, linking to a dedicated season /register route with Gmail, local logo preview and grouped roster fields. Paid events show a highlighted No online registration notice and in-person instructions. Starting/completed seasons have no registration section. Direct form routes reject closed, paid and full states. Reuse existing typography and restrained blue/navy accents.

Preview submissions must state that nothing was sent, saved, reserved or emailed. Unknown official fees, dates, venues and contact details stay To be announced. Do not add applicant accounts, reference numbers, private management links or self-service editing. See [registration requirements](docs/REGISTRATION.md) for confirmed behavior and backend boundaries.

## Highlights and motion

Highlights sits between Tournaments and News. Use owner-supplied videos from public/highlights, listed in src/features/highlights/highlights.js. Preserve intrinsic video proportions with viewport limits; do not force footage into a fixed landscape frame. Previews loop silently while visible and pause offscreen. One clip has no arrows; multiple clips have previous/next controls and pause the old clip on selection. No home caption, counter, instruction or pause button is shown.

Selecting a video opens it with sound over a blurred, dimmed page. The focused overlay contains only the video and a plain white close glyph, with a transparent 44px touch target. No surrounding card, heading, play icon or playback bars. Escape, close and outside-click dismiss it, stop sound, restore focus and resume the visible silent preview. Browser/device playback policy may limit autoplay. Supply captions for speech-based videos before publishing; no full media accessibility audit has been performed.

Home tournament/news cards fade in with an 18px rise and a short stagger, once per home visit. The effect guides scrolling without altering card layouts. Keyboard focus reveals a card immediately; reduced motion keeps content visible, and unsupported observers leave it visible. The sports palette and editorial rhythm remain unchanged.

## Responsive and accessible behavior

Keep card titles, status ribbons and controls readable on narrow phones. Body text and controls generally use 14–16px with strong contrast. Long season titles may use shorter visible phone labels while preserving full accessible names.

Contain wide brackets and tables in labeled focusable scroll regions. Use native form labels, required validation, visible error states and keyboard-operable controls. Respect reduced-motion preferences. No automated test result is a claim of full accessibility certification.
