# Assignment Submission Simulator — current implementation plan

This plan supersedes the earlier placeholder and drawn-UI plans. The supplied PNGs are the visible specification, including the two painted notifications from `art` commit `593555f`. The gameplay art snapshot is pinned to `7e112e10aa63bc1f49981e50519c256d529e5cc7` (19 PNGs); do not fetch another moving branch revision during this integration pass.

## Rendering contract

- Keep Phaser + TypeScript + Vite. Use a **1728 × 1080 native design canvas** with uniform whole-canvas FIT/centering for the viewport.
- Preserve every supplied PNG byte and dimension. Render gameplay art at native size. The opening title fits without stretching, and the reaction uses a centered cover scale clipped by the canvas. Do not edit or re-export the source images.
- Do not add visible text, shapes, headers, prompts, masks, dimmers, trays, clocks, close/back buttons, panels, or placeholders that are absent from the images. Use invisible hit areas over painted controls.
- The only typed field is the native password input positioned inside the painted password field. Transfer/progress/final-result text may occupy only the existing painted assignment bar. Do not replace painted labels with invented labels or add a late label over the painted Submit button.
- Keep native inputs aligned through canvas movement and resize. Keep the password input visible and in plain text while the note is onscreen. Remove the input when verification opens.
- Keep the laptop border decorative and noninteractive. Render the supplied browser/page images in their native composition and layering.

## Current flow and interactions

| Beat | Existing image and behavior |
| --- | --- |
| Title / cutscene | Fit `title_screen.png` to the fixed 16:10 canvas without stretching until the player clicks the title screen or presses a key. Show the default page inside the laptop, pop up the two painted notifications in order, show the surprised face across the canvas without the bezel, then open Login and start the run clock. Outside of the cutscene, painted browser tabs select the local default/login pages; the assignment tab is available only after authentication. |
| Login / note | Keep the username painted in the image (`steve098`). Automatically slide the original password-note PNG in from the right on entering Login or reopening the note. As the mouse moves left toward the password field, the hand moves right at twice the horizontal travel. Clicking the note or pressing Escape dismisses it. Clicking the painted Password label reopens it. No added Close button, paper masks, or code-drawn password clue. The password fixture matches the visible note exactly: `dQw4w9WgXcQ`. Wrong attempts recover in place. Password Enter and the painted Login button confirm. |
| Photo verification | Render the whole original `recaptcha_page.png` and its painted prompt “Touch all images of grass:”. Place the nine original 500 × 500 photos in a native 3 × 3 scroll world. Arrow keys or the wheel pan horizontally/vertically through the existing blank photo body. Clicking grass replaces that photo with an already-supplied non-grass PNG; clicking a clear photo does nothing. Clearing all five grass photos opens the assignment automatically. Do not add a code-drawn prompt, frame, Verify/Cancel button, selection outline, or answer labels. The underlying login/browser art remains unchanged, its native input is removed during verification, and no hits pass through the overlay. |
| Assignment / file picker | Use the original assignment image and its painted Choose File and Submit controls. Choose File opens the supplied explorer base and list images. Clicking a painted file row chooses and opens that file directly: there is no separate Open/Cancel button or added selection highlight. The painted explorer Back arrow cancels and returns to the assignment. Wheel or Up/Down scrolls the native list through the existing painted window body. The intended fictional file is row 6, `the FINAL Assignment v3.pdf`, modified `04/20 15:47`; the similarly named FINALFINAL row is older (`12:36`). A wrong row returns to the assignment with `Wrong file` only inside the existing painted bar. Do not invent a browser/system file dialog, extra arrows, scrollbar, or file-picker panel. |
| Upload | Clicking the intended local fictional file row starts the existing simulated transfer. Keep passive completion, click boosts within the painted transfer-bar region, progress clamping, and recovery guards. Transfer feedback stays inside that bar. Upload completion does not submit or freeze the run. |
| Submit / result | Only the separate painted Submit control can finalize a completed valid upload. Compute elapsed time and on-time/late status once; midnight permits late submission. The only final-result display is text inside the existing bar, such as `Submitted · ON TIME/LATE · elapsed`. Keep the painted Submit label unchanged. No new receipt page or result panel. |
| Navigation / replay | Painted tabs and back arrow navigate locally without resetting the active clock. The painted reload arrow starts a fresh run. Clear input, timers, modal state, transfer state, and result on replay. Block rapid-click duplicate transitions and duplicate finalization. |

## Painted verification geometry

The complete `recaptcha_page.png` (1199 × 670) is placed at `(246,140)`. Its existing blank photo body is the viewport `(640,425,400,320)`. A **1500 × 1500** native scroll world holds nine **500 × 500** PNGs, in row-major order:

1. `grass_1.png`, `not_grass_1.png`, `grass_2.png`
2. `not_grass_2.png`, `grass_3.png`, `not_grass_3.png`
3. `grass_4.png`, `not_grass_4.png`, `grass_5.png`

Arrow keys and wheel input pan the camera horizontally and vertically so all photo areas are reachable. The viewport is the body already painted in the original frame; it clips the view without cropping, resizing, or editing any source PNG. The painted prompt is not replaced or duplicated in code. Each grass choice replaces that image with an already-supplied clear photo. After all five grass images are cleared, the assignment opens without an invented Verify action. These verification photos live under `assets/recaptcha/` in the pinned branch; six-digit 2FA remains removed.

## Painted explorer geometry

The complete `explorer_base.png` (1199 × 670) is placed at `(246,140)`. The complete `explorer_list.png` (1199 × 670) starts at `(246,462)` and scrolls through the painted window body `(441,462,900,270)`. Camera viewport clipping follows that existing window; the source PNG is not cropped, resized, or edited. The 490-pixel list content has 220 pixels of scroll travel in the 270-pixel viewport. All eight painted file rows remain accessible.

There are no painted Open/Cancel buttons, selection highlight, added arrows, or scrollbar. Row click opens the selected fictional file; the existing painted Back arrow cancels. The intended row is the latest modified matching assignment, while the FINALFINAL and Yo rows have earlier `12:36` and `13:34` times.

## Shared logic and scope

Keep the single monotonic elapsed clock, configured deadline, deterministic file/transfer state, passive and boosted upload, separate final submit, late classification, transition guards, and replay cleanup. The clock is internal; no clock/tray is drawn. Everything is fictional and local; no real accounts, authenticator, uploads, backend, or external navigation.

Six-digit 2FA, dashboard/course/assignment selection, the earlier code-drawn CAPTCHA, chat, fake portal dead ends, custom picker graphics, separate upload/receipt screens, display-name entry, score-save UI, and teacher leaderboard UI are removed from the current visible flow. Existing stored scores are left untouched; retained pure score-model helpers do not authorize runtime score writes or a hidden score UI.

No `plan.md` exists in this repository. This handoff is the active implementation plan. Earlier validation remains historical in [the evidence log](IMPLEMENTATION_CHECKLIST.md).

## Current acceptance checks

- [x] Verify all 19 PNGs match pinned source bytes and native dimensions and appear in the supported flow.
- [x] Verify only the PNGs and the permitted password/bar content are visible; no invented UI appears during gameplay.
- [x] Test painted tabs/back/reload, note dismiss/reopen, wrong-password recovery, Enter, text editing, and input focus at multiple viewport sizes.
- [x] Exercise the original painted verification page, native 3 × 3 scroll world in both axes, clear-photo clicks, grass replacement, automatic assignment entry after five grass choices, and overlay/input isolation.
- [x] Exercise the actual painted explorer selection/recovery controls and intended-file transfer.
- [x] Verify passive upload, boosts, separate Submit, on-time and late result, duplicate guards, and replay cleanup.
- [x] Confirm no score-storage writes occur in the current runtime and existing saved data remains untouched.
- [x] Run TypeScript, tests, production build, and diff checks; play the production preview and record only observed browser behavior.

Validation: final 19-PNG production run completed on time at 0:47.993; native verification panning, explorer selection, replay, and duplicate-submit behavior were exercised with no browser errors. All 13 tests and the production build pass. See [exact evidence and historical scope](IMPLEMENTATION_CHECKLIST.md).
