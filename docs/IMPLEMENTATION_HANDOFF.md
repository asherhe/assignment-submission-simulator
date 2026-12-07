# Assignment Submission Simulator — current implementation plan

This plan supersedes the earlier placeholder and drawn-UI plans. The supplied PNGs are the visible specification, including the two painted notification exports in `assets/notifs/`. The gameplay art snapshot is pinned to `7e112e10aa63bc1f49981e50519c256d529e5cc7` (19 PNGs); do not fetch another moving branch revision during this integration pass.

## Rendering contract

- Keep Phaser + TypeScript + Vite. Use a **1728 × 1080 native design canvas** with uniform whole-canvas FIT/centering for the viewport.
- Preserve every supplied PNG byte and dimension. Render gameplay art at native size except for the verification grid, whose photos scale uniformly to fit. The opening title fits without stretching, and the reaction uses a centered cover scale clipped by the canvas. Do not edit or re-export the source images.
- Do not add visible text, shapes, headers, prompts, masks, dimmers, trays, close/back buttons, panels, or placeholders that are absent from the images. The requested 24-hour clock inside the top-right corner of the display is the sole clock exception. Use invisible hit areas over painted controls.
- The only typed field is the native password input positioned inside the painted password field. Transfer and progress text stay inside the painted assignment bar. Do not replace painted labels with invented labels or add a late label over the painted Submit button.
- Keep native inputs aligned through canvas movement and resize. Keep the password input active throughout Login, but render its painted password dots and cursor inside the laptop display below the hand and note. Hide the input when verification opens, preserving its value for retries.
- Keep the laptop border decorative and noninteractive. Render the supplied browser/page images in their native composition and layering.

## Current flow and interactions

| Beat | Existing image and behavior |
| --- | --- |
| Title / cutscene | Fit the layers in `assets/title/` to the fixed 16:10 canvas. Show the graphic first, then animate the title words and the start prompt. A click or key press advances to the default page inside the laptop. Slide both painted notifications in from the right edge in order (the first moves up as the second enters), show the surprised face across the canvas without the bezel, then open Login and start the run at `23:59:15`. Show the 24-hour clock in the top-right corner of the laptop display during the notifications and again from Login through final submission. The preview uses the remaining cutscene time so the run still gets the full 45 seconds. Outside of the cutscene, painted browser tabs select the local default/login pages; the assignment tab is available only after authentication. |
| Login / note | Keep the username painted in the image (`steve098`). Automatically slide the original password-note PNG in from the right on entering Login or reopening the note. Keep it visible while the mouse is on the left half of the canvas; moving right slides it offscreen at twice the horizontal travel, and moving left brings it back. Clicking the note or pressing Escape dismisses it. Clicking the painted Password label reopens it. No added Close button, paper masks, or code-drawn password clue. The password fixture matches the visible note exactly: `dQw4w9WgXcQ`. The standalone Login button sprite is grayed out in full while the field is empty. Enter and the button open the CAPTCHA for every nonempty attempt. A wrong password returns to Login after the CAPTCHA is solved, shows the painted incorrect-password overlay, and shakes the screen. The warning clears on edit or retry. |
| Photo verification | Render the whole updated `recaptcha_page.png` and its painted prompt “Touch all images of grass:”. Shuffle the nine original photos into a fully visible 3 × 3 grid. Click a tile or use Tab and Enter to toggle it. Overlay the painted frame on selected tiles and tween their photos to 90% size and 60% opacity. Selecting all five grass photos and no others completes the challenge automatically after the final tween, without a Verify button. The assignment opens only if the submitted password was also correct. The Login view and typed password stay underneath the CAPTCHA. The native input is hidden and inactive until Login regains focus. Clicking outside the painted panel or pressing Escape returns to Login without changing the password or resetting the clock; clicks do not pass through to the underlying view. |
| Assignment / file picker | Keep `assignment_page_base.png` visible with the painted Choose File and Submit controls. When the correct file is chosen, add `assignment_page_upload.png` for the filename and bar outline, and reveal `assignment_page_progbar.png` from left to right as the upload advances. Choose File opens the supplied explorer base and list images. Clicking the correct file row starts its upload directly: there is no separate Open/Cancel button or added selection highlight. Escape closes the picker and returns to the assignment. The painted arrows are decorative. Wheel or Up/Down scrolls the native list through the existing painted window body. The intended fictional file is row 6, `the FINAL Assignment v3.pdf`, modified `04/20 15:47`; the similarly named FINALFINAL row is older (`12:36`). A wrong row shakes the screen and leaves the picker open without starting an upload. Do not invent a browser/system file dialog, extra arrows, scrollbar, or file-picker panel. |
| Upload | Clicking the intended local fictional file row starts the existing simulated transfer. Deliver progressively smaller packets at progressively longer intervals until 99%, showing each with a short linear transition. A skipped packet redistributes its weight across future deliveries without changing the schedule. Clicks inside the painted bar advance the internal upload clock, but cannot shorten the three-second pause at 99%. A passive upload takes 30 seconds of the 45-second deadline. Transfer feedback stays inside that bar. Upload completion does not submit or freeze the run. |
| Submit / result | Only the separate painted Submit control can finalize a completed valid upload. Compute elapsed time and on-time/late status once; midnight permits late submission. On submission, show a translucent overlay above the entire canvas: green with “yippee!” when on time, red with “aw man :(” when late. Both show the frozen in-game `HH:MM:SS` time, with “late” added to the message when appropriate. Keep the painted Submit label unchanged. |
| Navigation / replay | Painted tabs and back arrow navigate locally without resetting the active clock. The painted reload arrow starts a fresh run. Clear input, timers, modal state, transfer state, and result on replay. Block rapid-click duplicate transitions and duplicate finalization. |

## Painted verification geometry

The complete `recaptcha_page.png` (1199 × 670) is placed at `(246,140)`. The nine photos are independently shuffled for each challenge and displayed as 94 × 94 tiles with 8-pixel gutters, centered in the white body `(606,444,384,314)`. No panning or source image changes are needed.

## Painted explorer geometry

The complete `explorer_base.png` (1199 × 670) is placed at `(246,140)`. The assignment/browser view stays in place underneath. The complete `explorer_list.png` (1199 × 670) starts at `(246,462)` and scrolls over a fixed white backing. Three stationary bands clip the rendered list to the cutout without crossing the outer frame; the painted frame draws on top to cover the edges. Neither source PNG is edited. The 490-pixel list content still has 220 pixels of scroll travel. All eight painted file rows remain accessible.

There are no painted Open/Cancel buttons, selection highlight, added arrows, or scrollbar. Row click opens the selected fictional file; Escape closes the picker. The intended row is the latest modified matching assignment, while the FINALFINAL and Yo rows have earlier `12:36` and `13:34` times.

## Shared logic and scope

Keep the single monotonic elapsed clock, 45-second deadline, fixed transfer duration with randomized packet skips, passive and boosted upload, separate final submit, late classification, transition guards, and replay cleanup. Draw the clock as `HH:MM:SS` inside the top-right corner of the laptop display during the notifications and from Login through final submission; no tray is drawn. Everything is fictional and local; no real accounts, authenticator, uploads, backend, or external navigation.

Six-digit 2FA, dashboard/course/assignment selection, the earlier code-drawn CAPTCHA, chat, fake portal dead ends, custom picker graphics, separate upload/receipt screens, display-name entry, score-save UI, and teacher leaderboard UI are removed from the current visible flow. Existing stored scores are left untouched; retained pure score-model helpers do not authorize runtime score writes or a hidden score UI.

No `plan.md` exists in this repository. This handoff is the active implementation plan. Earlier validation remains historical in [the evidence log](IMPLEMENTATION_CHECKLIST.md).

## Current acceptance checks

- [x] Verify all 19 PNGs match pinned source bytes and native dimensions and appear in the supported flow.
- [x] Verify only the PNGs and the permitted password/bar content are visible; no invented UI appears during gameplay.
- [x] Test painted tabs/back/reload, note dismiss/reopen, wrong-password recovery, Enter, text editing, and input focus at multiple viewport sizes.
- [ ] Manually exercise the shuffled 3 × 3 grid, selection and deselection, automatic completion with exactly five grass choices, and overlay/input isolation.
- [x] Exercise the actual painted explorer selection/recovery controls and intended-file transfer.
- [x] Verify passive upload, boosts, separate Submit, on-time and late result, duplicate guards, and replay cleanup.
- [x] Confirm no score-storage writes occur in the current runtime and existing saved data remains untouched.
- [x] Run TypeScript, tests, production build, and diff checks; play the production preview and record only observed browser behavior.

Validation: final 19-PNG production run completed on time at 0:47.993; native verification panning, explorer selection, replay, and duplicate-submit behavior were exercised with no browser errors. All 13 tests and the production build pass. See [exact evidence and historical scope](IMPLEMENTATION_CHECKLIST.md).
