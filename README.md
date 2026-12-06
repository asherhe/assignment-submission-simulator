# Assignment Submission Simulator

A fictional assignment hand-in game rendered from the supplied PNG artwork in Phaser + TypeScript + Vite. The base art snapshot is `origin/art` commit `7e112e10aa63bc1f49981e50519c256d529e5cc7`, with updated verification artwork.

## Run locally

Use Node.js 24 and the pnpm version pinned in `package.json`:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

```sh
pnpm run check
pnpm test
pnpm run build
pnpm run preview --host 127.0.0.1
```

The preview serves `dist/` locally.

## Deploy to GitHub Pages

In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The **Deploy to GitHub Pages** workflow runs on pushes to `main`, or manually from the **Actions** tab with `main` selected. It builds `main` for the site root and a pinned revision for `./jam/`, then publishes both in a single Pages artifact.

To change the jam snapshot, update `JAM_SHA` in [the Pages workflow](.github/workflows/pages.yml) to the full commit SHA. Each revision builds with its own `.nvmrc`, pnpm version, and lockfile. The jam snapshot needs to support a relative Vite base (`./`, as configured in this repo) so its assets resolve under the `jam/` directory.

## Current flow

**Title (click or press any key) → laptop default page → two notification popups → surprised face → Login → painted photo verification → Assignment → painted file picker → Upload → Submit.** Use the controls already painted into the images. The clock appears in the top-right of the laptop display during the notifications. It accounts for the cutscene so Login still opens at `23:59:30` with the full 30 seconds before midnight. The password note slides in from the right and shows the fictional password. Keep the mouse on the left side to show the note; moving right slides it offscreen, and moving left brings it back. You can also click the paper or press Escape to dismiss it, then click the painted Password label to reopen it. The password field displays typed characters as painted dots. It stays active while the notebook hand can cover the dots and blinking cursor. Backspace deletes characters. Submitting any nonempty password opens the CAPTCHA, even if the password is wrong. The verification page says “Touch all images of grass:”. The nine photos are shuffled into a fully visible 3 × 3 grid. Click a tile to select or deselect it, or use Tab and Enter. Selected photos shrink and fade inside the painted frame. Selecting exactly the five grass photos opens the assignment after the last animation if the password was correct. Otherwise it returns to Login, shows the painted incorrect-password message, and shakes the screen. The password stays typed so you can edit it. Click outside the CAPTCHA or press Escape to go back and edit it without solving the challenge. Choose File opens the original explorer art. Click the correct file to start the upload. It moves at 40% of the previous speed through 80%, eases into a slowdown toward 99%, then pauses at 99% for three seconds before completing. Clicking can help before 99% but cannot skip the final pause. A wrong file shakes the screen and leaves the picker open for another try. Use the wheel or Up/Down to scroll, or press Escape to close the picker. The painted Explorer arrows are decorative. The correct row is `the FINAL Assignment v3.pdf` (`04/20 15:47`). The painted Submit control remains a separate final action. The painted browser back/tabs navigate locally; its reload arrow starts a new run.

The two opening notifications use the painted artwork in `assets/notifs/`. Each notification eases in from the right edge of the monitor with a Discord ping; the second slides into the bottom spot as the first moves up. The surprised face gets a Vine Boom, and game key presses and mouse clicks play short input sounds. Password typing and transfer feedback stay inside their painted fields. After Submit, the overlay is green and says “yippee!” for on-time submissions, or red and says “aw man :(” for late ones. Both show the in-game submission time. The late result plays AAAUUUUGHH; the on-time result plays Yippee. Click the floating “again?” button (or use Tab and Enter) to start a fresh run. No real authentication, file dialog, upload, backend, or external navigation occurs.

## Art and layout

The canvas is locked to **1728 × 1080 (16:10)**, matching the laptop overlay. The title keeps its original aspect ratio and stays fully visible, with white margins when the viewport differs. The surprised face fills the canvas without the laptop overlay; it scales uniformly and is cropped at the sides. The code's invisible hit areas and native password input follow the painted controls.

See [the installed asset guide](src/art/README.md), [art inventory](docs/ART_CATALOG.md), and [current implementation plan](docs/IMPLEMENTATION_HANDOFF.md). Sound effect credits and licenses are in [Sound effect sources](assets/sfx/SOURCES.md).

Live interface text uses self-hosted [Comic Neue](https://github.com/crozynski/comicneue/tree/ef5be72411141d01f0b865df8edb47e552c11c3c) in bold under the [SIL Open Font License](public/fonts/comic-neue/OFL.txt). Lettering painted into the artwork is unchanged.

## Timing and persistence

One monotonic clock runs internally from the first login screen through final submission. Upload completion and Submit remain separate. At midnight, a vignette eases in around the game canvas, then pulses once per second with a heartbeat. Submission pauses the pulse and silences the heartbeat. With reduced motion, the vignette stays still. On-time/late classification happens only on a valid final Submit click; midnight never disables it. Reload/replay resets the run and its inputs, timers, and transfer state.

There is no separate receipt page, display-name input, save button, or leaderboard. Existing browser score data is left untouched, and the current runtime does not write scores.

## Validation

[The evidence log](docs/IMPLEMENTATION_CHECKLIST.md) separates the current PNG-only revision from earlier historical builds. Production-browser behavior is recorded only after exercising the actual build. A Phaser bundle-size advisory may appear during production builds.
