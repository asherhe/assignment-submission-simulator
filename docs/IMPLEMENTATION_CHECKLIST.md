# Implementation and validation checklist

## Current PNG-only revision

The active plan is `docs/IMPLEMENTATION_HANDOFF.md`. Art is pinned to `7e112e10aa63bc1f49981e50519c256d529e5cc7` (19 PNGs). The PNGs are the complete visible specification: all render whole at native size in a 1728 × 1080 design canvas, with only uniform whole-canvas FIT for the viewport. No custom labels, shapes, panels, masks, clocks, trays, or placeholder UI may be added. Native password typing and transfer/result content are confined to their already-painted regions.

The active flow is reaction/browser → login/original note → the painted verification page/native 3 × 3 grass-photo scroll world → assignment/painted explorer → upload → separate painted Submit/result in the existing bar. Painted browser tabs/back/reload provide navigation/replay. Six-digit 2FA, dashboard/course selection, the former code-drawn CAPTCHA, chat, custom dialogs, receipt, and leaderboard UI are removed. Existing saved scores remain untouched; there are no current runtime score writes.

Current revision verified on 2026-12-05. Exact production evidence is recorded below; older sections are historical.

- [x] All 19 local PNGs match pinned branch bytes and original dimensions, with native whole-image rendering.
- [x] The visible game contains only supplied art and the permitted password/bar content, with hit areas aligned to painted controls.
- [x] Note auto-open/dismiss/reopen, password retry/Enter/editing, focus, native input hiding, and resizing work.
- [x] The original verification frame/prompt renders unchanged; all nine native photos are reachable by horizontal/vertical pan inside its painted body. Clear choices do nothing; grass photos become supplied clear photos; clearing five opens the assignment. Blocked login input is removed and no hits pass through.
- [x] All eight painted explorer rows are accessible by wheel/Up/Down in the existing window; row click opens directly, Escape closes the picker, and the intended row 6 (`the FINAL Assignment v3.pdf`, `04/20 15:47`) starts transfer. Wrong rows recover with bar-only feedback, without invented controls.
- [x] Passive/boosted upload, separate Submit, midnight/late result, duplicate guards, and replay cleanup work.
- [x] Existing score data is not modified by the current runtime.
- [x] TypeScript, tests, production build, and diff checks pass; actual production-browser evidence is recorded.

## Prior PNG-only snapshot evidence

The preceding 18-PNG snapshot at `9bf904f77d571aba396d97ae7556127819c26cf0` completed production-browser on-time (`1:42.757`) and late (`2:10.607`) runs. Those checks cover unchanged painted login, explorer, upload, and submission paths. The newly supplied `recaptcha_page.png` and native 3 × 3 scrolling verification require the current revision's separate browser pass; no new-frame verification is claimed from the older pair-based challenge.


## Final production evidence: 19 PNGs at 7e112e1

- All 19 source PNG blob hashes and native dimensions match `origin/art@7e112e10aa63bc1f49981e50519c256d529e5cc7`. Immutable expected hashes are recorded in `tests/art.test.mjs`. No source image was edited or re-exported.
- The production preview showed the unmodified laptop, default/browser art, login, password note, original painted verification prompt, all supplied grass/non-grass photos through native panning, assignment page, and actual file explorer. No added headings, masks, tray, clock, chat, button labels, Verify/Close/Open/Cancel controls, receipt, or leaderboard appeared.
- Wrong password selected the native field for retry without adding an error panel. Note dismiss/reopen hid/restored the input. Enter and Tab worked. At 640 × 480, the canvas was 640 × 400 at `(0,40)`; password field was `(314.44,265.55,113.33,17.41)` with 13.33 px text, matching the scaled native field.
- The painted verification body displayed native 500 × 500 images through a camera viewport. Horizontal/vertical arrow panning reached the grid; non-grass clicks stayed in place, grass clicks replaced only that photo with a supplied clear photo, and the fifth correct selection opened the assignment automatically. Replay reset the selections.
- Explorer camera bounds and painted columns aligned; keyboard and wheel scrolling reached the intended sixth row. Painted Back canceled, including after a completed transfer. Wrong rows returned with feedback only inside the existing bar.
- Passive upload completed without submitting; three bar clicks accelerated a later transfer. Separate Submit froze an on-time result at **0:47.993** in the final 19-PNG build. Double submission did not change the result. Browser console had no warnings/errors.
- Prior 18-PNG PNG-only runs verified **ON TIME 1:42.757** and **LATE 2:10.607**, passive/boosted upload, midnight on ready, picker recovery, and replay. The subsequent change added only the painted verification frame/native pan layout; the run/deadline/upload/final-submit model is unchanged. Exact midnight boundary logic remains covered by tests.
- Final commands: `pnpm test` passed **13 tests**; `pnpm run build` passed, including TypeScript; `git diff --check` passed. Only the Phaser bundle-size build advisory remains. No deployment or publication was performed.
- Current runtime does not access score storage; existing records are untouched. Unsupported receipt/name-entry/leaderboard screens remain absent. No `plan.md` exists; `docs/IMPLEMENTATION_HANDOFF.md` is the current plan.

## Historical evidence from earlier builds

Evidence log for the completion and art integration passes (2026-12-05). Earlier sections retain historical evidence from the placeholder and cropped-art builds. The native-art revision below supersedes those geometry contracts.

## Baseline

- [x] Read README, implementation handoff, art catalog, all source, and existing tests. No applicable AGENTS.md found.
- [x] Map flow: `views.ts` owns all beats; `laptop.ts` routing/clock/layers/chat; `ui.ts` fields/focus/art; `run.ts` timing/upload/results/storage; `fixtures.ts` and `layout.ts` fixture and asset contracts.
- [x] Existing four logic tests, TypeScript check, and production build pass. Build emits Phaser bundle-size advisory.
- [x] Install locked dependencies. Initial sandbox DNS failed; approved network install succeeded. Host Node 24.15.0, pnpm 11.25.0 (manifest requests 12.16.1).

## Implementation

- [x] Gameplay recovery, upload/final-submit separation, receipt/save guards, and replay audited and corrected.
- [x] Modal isolation, keyboard/native fields, resizing, timers/tweens, and art fallbacks audited and corrected.
- [x] Focused regressions pass alongside original tests.
- [x] README and handoff acceptance checklist reflect actual evidence.

## Production browser checks

- [x] Full on-time run using visible clues; separate correct upload and final submission.
- [x] Full late run; midnight during upload and on ready screen permits submission.
- [x] Wrong passwords/nudge; early Verify/concurrent replacement; expired/incorrect/pasted/leading-zero codes.
- [x] Wrong bookmark/section/course/assignment; wrong/canceled file selection; representative Back paths in browser, remaining routes audited in source.
- [x] Passive/boosted/canceled upload; rapid clicks; duplicate submission/save attempts.
- [x] Empty register, replay, and refresh persistence in browser; corrupt/unavailable storage in logic tests (not browser-injected).
- [x] Keyboard Tab/Enter/text editing/focus; smaller viewport/native field alignment and resize.
- [x] Intro skip mid-animation and complete chat reopening; modal input isolation.
- [x] No-PNG run; temporary page and tile/overlay replacement; missing/broken image fallback; remove fixtures.

## Browser evidence

- Production preview on `http://127.0.0.1:4173/`, Chromium in-app browser, no PNGs. Full on-time receipt: 11:59:50 PM, elapsed 1:50.244. Full late receipt: 12:00:17 AM, elapsed 2:17.936. Teacher register showed both, on-time first.
- Wrong password twice showed exact-character nudge. Chat hid the native password input and blocked underlying clicks. Escape restored it.
- Early CAPTCHA Verify kept the board; four slots replaced concurrently, Verify stayed disabled, replacement grass required another click. No blocked native field remained.
- Expired and incomplete codes rejected in place. Clipboard paste `045 281` succeeded as the current `045281` code, retaining its leading zero.
- Wrong bookmark, Grades, wrong course/assignment, wrong older PDF, canceled selection, and canceled upload recovered in place. Cancel after a completed upload preserved the correct attachment.
- Passive upload progressed to ready with the clock still advancing; double-click Submit yielded one frozen receipt. Empty name save stayed recoverable; unsaved name survived register Back; repeated save attempts produced one row.
- At 640 × 480, canvas was 640 × 360 at (0,60); password input was (72.66,240), 227.33 × 25.33, matching the scaled layout. Home/End, Tab to Sign in, and Enter worked. Resizing an active CAPTCHA returned aligned controls.
- Replay returned to intro with no fields and 11:58:00 PM; intro skip/reopened chat retained both complete messages.

## Final boundary and art evidence

- Ready-screen crossing: Submit remained active before midnight and became Submit Late after midnight. Its final click froze the result. The register retained the two prior saved rows after reload and a new run; skipping score entry did not add a row.
- Upload crossing: selected/Open at 11:59:56 PM; still uploading at 65% at 12:00:02 AM; completed and explicitly submitted at 12:00:10 AM (elapsed 2:10.054). No deadline block or auto-submit.
- Boosted transfer: three clicks showed 22% progress and live `+ Speed boost!` feedback. Passive transfer and cancel were separately exercised.
- Temporary simple PNGs replaced `portal-login`, `chat-bubble`, and `captcha-grass-01`. Live labels and controls stayed aligned; the PNG CAPTCHA square had no GRASS answer label. A deliberately invalid `auth-phone.png` logged a loader error, fell back to the placeholder, and allowed successful code confirmation.
- All four test-only assets were removed; the final no-PNG production build was rebuilt and played through again. Built asset references use relative URLs.
- `origin/art` fetched and inspected at `4de42d3`: `laptop_overlay.png` is 1728 × 1080 with a transparent central opening; `default_page.png` and `tab_overlay.png` are 1199 × 670. These are visual references, not installed assets. They need exports aligned to the agreed manifest IDs and bounds.

## Limits

Corrupt storage and unavailable/throwing storage were exercised using injected stores in the logic tests, not by changing browser privacy settings. At that earlier validation stage, final art had not been integrated; the later PNG integration section supersedes that limitation. No licensed hand-drawn font has been supplied. Browser tooling intermittently discarded test tabs; subsequent runs completed both midnight boundaries and refresh persistence. Final checks: 8 tests pass, TypeScript passes, production build passes (Phaser bundle-size advisory only), and `git diff --check` passes. No deployment or publishing performed.


## Scope revision: direct assignment after login

- Removed 2FA, dashboard, course directory, and assignment-selection controllers, code fixtures, and unused asset slots. Kept CAPTCHA as the final login step.
- Successful Verify selects the target IDs before opening Assignment 3, so final-submit validation continues to work. Assignment and ready screens no longer route Back to removed pages.
- Updated tests and art/handoff guidance. All 8 retained tests and the production build pass; production-browser run verified Login → CAPTCHA → Assignment directly, then file selection/upload/final submission to an on-time receipt (11:58:47 PM, elapsed 0:47.715). No 2FA/code input or selection page appeared.


## PNG integration: origin/art at 862b2f7

- All five branch PNGs copied unchanged into `src/art/`; git blob hashes match the original branch files. Explicit aliases/crops map each file to a visible gameplay slot. No PNG from the branch is unused.
- Laptop border fits around the existing logical screen using eight image regions. Login native fields and live labels align to the rough form. Original art bytes and style are preserved.
- Production browser: intro reaction, laptop frame, browser chrome, bookmarks background, and login form all visibly rendered. Wrong password/nudge, native input focus, chat hiding/restoring the input, and Tab/Enter sign-in worked. CAPTCHA opened Assignment 3 directly. Correct file/upload/final-submit produced ON TIME at 11:59:14 PM, elapsed 1:14.560; register and replay worked. No console warnings/errors.
- Password field at 960 × 540: `(465,307,178,24)`. At a 640 × 480 viewport: canvas `(0,60,640,360)`, field `(310,264.66,118.66,16)`, aligned with the drawn form.
- 2FA, dashboard, course browsing, and assignment selection remain removed from runtime and the current handoff. Removed unused numeric-code input handling. No `plan.md` file exists in either this checkout or the art branch; `docs/IMPLEMENTATION_HANDOFF.md` is the current plan and has been updated.
- Added asset coverage/crop-bound and bezel/input geometry regression checks. Final typecheck/build/test results recorded after integration below.

Final integration checks: `pnpm run build` (including TypeScript) passed, `pnpm test` passed all 10 tests, and `git diff --check` passed. The production bundle includes all five PNGs with relative asset URLs; the only build advisory is Phaser bundle size.


## Native-art revision: origin/art at 6ca80e1

The latest request makes the supplied PNG dimensions authoritative. The design canvas follows the native 1728 × 1080 laptop and note overlays. All seven original PNGs are used unchanged; no source-image cropping, slicing, stretching, resizing, or re-exporting is permitted. Page overlays remain 1199 × 670, and the reaction remains 930 × 529. The entire Phaser canvas may scale uniformly through FIT for responsive display.

2FA, dashboard, course browsing, and assignment selection remain removed. Gameplay timing, CAPTCHA, file selection, upload, final submission, local scores, and replay retain their existing logic. No `plan.md` exists; `docs/IMPLEMENTATION_HANDOFF.md` is the current plan and has been updated.

- [ ] Confirm every local PNG matches the original branch blob and dimensions.
- [ ] Verify new assignment and note artwork in its native placement.
- [ ] Run typecheck, tests, production build, and diff checks.
- [ ] Play the production build through the shortened flow and exercise input alignment, resize, modal isolation, submission, and replay.

Earlier checks remain historical evidence; new native-art results will be recorded here after validation.
