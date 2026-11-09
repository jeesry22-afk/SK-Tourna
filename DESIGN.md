# SK Manga public interface

## Scope and identity

Public browsing and registration previews for Sangguniang Kabataan, Barangay Manga, Matanao. Visitors browse categories, seasons, results, brackets, standings, team lineups and news. Organizer workflows and live registration belong to the future backend.

All content is explicitly sample data, identified by a persistent preview strip. Use the supplied SK seal without alteration. Category/news covers and team initials are illustrative, not official game artwork or real player photos.

The visual direction is civic sports editorial: white surfaces, navy text, restrained SK blue/red/yellow accents, strong condensed section headings and readable sans-serif body text. Original geometric backgrounds and diagonal cover artwork support the sports identity without overpowering content.

## Layout and navigation

- Header: supplied seal, SK Manga identity, Home/Tournaments/News navigation. Mobile menu animates into a close control and supports Escape, focus restoration and reduced motion.
- Home: concise sports introduction, all four category cards, centered Tournaments & Competitions heading, and centered News heading. Lower-right See more actions lead to complete listing pages.
- Categories: square covers, two columns on phones and four on wider screens.
- Seasons: centered bold italic navy category name, text only with no surrounding panel, shadow or underline. Separate Seasons heading uses the shared section treatment. No search field, year filter, season count or side logo.
- Season cards: square sport-colored diagonal artwork, prominent year/title and angled Starting/Completed/Coming soon ribbons. Whole cards navigate to the season; no View season caption.
- News: centered vertical cover feed with dates and headlines over readable scrims. Whole-card links include circular affordances; no Read story captions.
- Footer: supplied seal and one bold Sangguniang Kabataan Brgy. Manga identity line, navigation, locality and plain Back to top action. Navy surface and restrained diagonal SK accents match the rest of the site.

Do not restore breadcrumbs, red brand dots, unnecessary category labels, promotional filler or decorative arrows on text buttons.

## Season details

Matches & results, Bracket/Standings, and Lineups are sibling views. Main section headings share centered uppercase condensed typography, a restrained yellow shadow and short SK-color underline.

Results show all matches without stage/status filters or a count. Losing scores are dark red; winning scores are blue; ties and pending matches remain neutral. Numeric results remain readable independently of color.

Brackets use coherent single/double elimination fixtures. The lower-final path joins the upper path entering the grand final. Layout-measured connectors update on resize. Remove redundant Upper final captions above cards, loser-progression helper labels, sample-team counts and scroll-hint text. Preserve accessible horizontal scrolling and keyboard focus. Sample-rule explanations remain where needed to avoid implying a complete tournament engine.

Round-robin standings derive from completed matches using sample ranking rules. The public interface does not imply these are approved organizer rules.

Lineups show participating team cards with pale surfaces, colored edges, diagonal accents and existing shield initials. No social links. Clicking a card opens a roster dialog with season context, close/Escape support and focus restoration. Player slots are labeled samples until official rosters are supplied.

## Registration previews

Place the registration action beneath the season title. Free events expand a labeled team form with Gmail, local logo preview and grouped roster fields. Paid events expand a formal in-person announcement. Full and closed seasons display explicit notices. Reuse existing typography and restrained blue/navy accents.

Preview submissions must state that nothing was sent, saved, reserved or emailed. Unknown official fees, dates, venues and contact details stay To be announced. Do not add applicant accounts, reference numbers, private management links or self-service editing. See [registration requirements](docs/REGISTRATION.md) for confirmed behavior and backend boundaries.

## Responsive and accessible behavior

Keep card titles, status ribbons and controls readable on narrow phones. Body text and controls generally use 14–16px with strong contrast. Long season titles may use shorter visible phone labels while preserving full accessible names.

Contain wide brackets and tables in labeled focusable scroll regions. Use native form labels, required validation, visible error states and keyboard-operable controls. Respect reduced-motion preferences. No automated test result is a claim of full accessibility certification.
