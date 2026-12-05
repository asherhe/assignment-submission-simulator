# Assignment Submission Simulator — art catalog

Draw these in parallel with the placeholder build. Everything should look intentionally hand-drawn in Paint: shaky lines, awkward gradients or flat fills, and a little clutter. The joke is that the portal is bad, not that controls are illegible. The laptop is the one constant across the game. The implementation and art leads should agree on panel bounds and anchor positions before anyone draws a full-screen plate. Do not wait for final art to implement interactions. Phaser draws labeled placeholder shapes directly from the layout; the art team does not export temporary PNGs or draw their debug labels. See the [implementation handoff](IMPLEMENTATION_HANDOFF.md) for layering and interaction details.

**Deliverables:** 19 P0 PNGs (shared visual kit + required puzzle props), 11 P1 PNGs (scene plates; several can stay flat and use the shared kit if time runs out), and up to 6 optional PNGs. The 12 CAPTCHA thumbnails in P0 are the only assets that need distinct puzzle illustrations. No custom sound or frame-by-frame animation in this pass.

## P0 — shared kit and playable puzzle art (19 exports)

| Asset ID / PNG basename | Qty | Draw this |
| --- | ---: | --- |
| `laptop-bezel` | 1 | Full-canvas foreground: laptop frame/keyboard edge or bezel, with transparent screen opening. Leave space for the note and tray; keep laptop framing identical in the intro and gameplay. |
| `desktop-backdrop` | 1 | Opaque laptop wallpaper plus any outside-laptop context visible behind the bezel. Keep it quiet behind text. |
| `browser-frame` | 1 | Reusable fake browser chrome: tabs/address bar/bookmarks strip with drawn chrome and control shapes, leaving room for live labels. No real logo. |
| `chat-bubble` | 1 | Reusable blank chat bubble or toast backing. Use two instances and text/color to distinguish speakers. Slide/fade in code. |
| `sticky-note` | 1 | Rough paper square with tape or curled corner, blank center. Leave room for the handwritten-looking password overlay. Keep the actual password text as a separate live layer so it stays in sync with validation. |
| `captcha-dialog` | 1 | Empty verification modal backing. Leave room for title, nine square tiles, status, and Verify; keep all those elements separate. |
| `captcha-grass-01` … `captcha-grass-06` | 6 | Grass-positive squares: e.g. lawn, park slope, field beside a path, tuft by a curb, yard corner, grass in front of a fence. All should clearly contain grass. |
| `captcha-clear-01` … `captcha-clear-06` | 6 | No-grass squares: e.g. asphalt, brick, clouds, tiled floor, gravel, painted wall. Reuse these when more than six are visible. No misleading green foliage in v1. |
| `auth-phone` | 1 | Fictional phone with authenticator app frame. Leave blank regions for six digits and countdown. Phone and code-entry panel must be visible together; don't bake in digits, time, or a Google logo. |

## P1 — scene and overlay plates (11 exports)

Draw the static UI surfaces, including the visible shapes of buttons, fields, tiles, and rows where they belong. Leave their text areas blank for live Phaser labels and native typing fields. The game layers state feedback and invisible hit areas on top, so mark the intended click bounds and text anchors in a separate layout guide, not in the export. Do not draw duplicate bezel or browser chrome into the plates. If a control moves, overlaps another layer, or needs to be reused, coordinate a separate sprite or let the placeholder UI kit handle it.

| Asset ID / PNG basename | Qty | Draw this |
| --- | ---: | --- |
| `bookmarks-panel` | 1 | Fake start page or bookmark dropdown with room for several rows and one fictional school link. |
| `portal-login` | 1 | Generic school sign-in panel with decorative branding and room for username/password, button, feedback, and 2FA entry variant. |
| `portal-dashboard` | 1 | Busy student homepage: six tile positions with uneven decoration and a clear portal header. Code supplies tile text, icons if no sheet is drawn, and focus/hover. |
| `portal-courses` | 1 | Course-directory panel with list/header space and Back navigation. |
| `portal-course` | 1 | Reusable course-detail page with assignment-list space; use for both target and wrong courses. |
| `portal-assignment` | 1 | Assignment-detail and hand-in plate; room for title, due line, chosen file, error/status, upload overlay, and Submit. |
| `downloads-window` | 1 | Fake file explorer window: title bar, sidebar, column header backing, list region, and footer. Leave filename and date columns wide enough for the longest labels. |
| `upload-panel` | 1 | Transfer dialog or inline hand-in panel with an empty progress-bar trough; fill, percentage, and click feedback are live. |
| `submit-receipt` | 1 | Hand-in confirmation/results plate with room for on-time/late status, completion time, duration, name entry, and actions. |
| `teacher-register` | 1 | Teacher-facing submissions register. Leave room for column headings, rows, a highlighted entry, an empty state, and replay/back controls. |
| `portal-dead-end` | 1 | Reusable fake error or unhelpful page backing for wrong bookmarks or portal sections. No separate art per dead end. |

## Optional polish (up to 6 exports)

| Asset ID / PNG basename | Qty | Draw this |
| --- | ---: | --- |
| `desktop-icons` | 1 sheet | Fictional browser, Downloads folder, chat, and generic PDF icons. |
| `portal-icons` | 1 sheet | Courses, grades, tuition, inbox, calendar, and settings/help icons; reuse as needed. |
| `chat-avatars` | 1 sheet | Friend and player avatar, plus an optional unread dot. |
| `stamp-on-time`, `stamp-late` | 2 | Comical marks for receipt and teacher register. Retain live text labels for both statuses. |
| `upload-boost-spark` | 1 | Single doodle/spark to pop and fade with each boost. No separate animation frames. |

## Export and integration checklist

- Draw the master layout on a **960 × 540** guide. Export the full-canvas bezel and backdrop at that size (or both at 2× if agreed). First agree on the exact screen opening, browser content box, clock tray allowance, and sticky-note zone. For the other pieces, use the agreed logical rectangle for each panel; supply the bounds when handing it off. Keep bitmap edges straight enough to align with live input and hit areas.
- Use transparent PNG where an object must overlay another layer: bezel cutout, phone surround, sticky note, chat bubble, and optional icons/stamps. Keep CAPTCHA squares square and opaque; **128 × 128 px** each is a workable source size. Export crisp, readable strokes and check them at actual in-game scale, not just zoomed in.
- Name files exactly by asset ID plus `.png` (e.g. `captcha-grass-01.png`). Keep layered source drawings separately. Hand exports to the implementer for the game's asset directory/manifest. For icon sheets also give cell sizes or slice coordinates; do not make the agent guess them.
- Keep **text, changing values, and state feedback** live: clock, dialogue, password, input text, CAPTCHA prompt and state, code and countdown, bookmark/course/assignment/file names, timestamps, status, progress, score rows, and player names. Draw static button faces, native-input surrounds, and bar troughs, but leave selected-row and tile highlights, pressed/disabled/hover/focus feedback, modal dimmers, bar fills, and errors to the in-game UI kit. No separate bitmap for every state or decoy.
- Supply a licensed, web-ready hand-drawn font file if one has been chosen, along with its license. Do not rasterize the labels into a plate to get the look. Sample the font at game size with `0123456789`, `0/O`, and `1/I`; use a clearer face for numeric readouts if needed.
- For the bezel, leave the entire agreed opening transparent. The sticky note and chat bubble are separate art: the note sits above the bezel, and the chat bubble and its live caption tween together inside the screen.
- Suggested split: **A** laptop, browser, chat and note; **B** CAPTCHA and phone; **C** portal plates; **D** Downloads, upload, receipt and teacher register. Start with one shared style sample (stroke weight, palette, and line wobble); P0 before optional polish. When art lands, compare its placement to the placeholder and test the same click targets behind it.
