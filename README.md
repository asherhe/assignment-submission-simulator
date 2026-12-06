# Assignment Submission Simulator

A fictional assignment hand-in game rendered from the supplied PNG artwork in Phaser + TypeScript + Vite. The current art snapshot is pinned to `origin/art` commit `7e112e10aa63bc1f49981e50519c256d529e5cc7` (19 PNGs).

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

In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. The **Deploy to GitHub Pages** workflow runs on pushes to `main`, or manually from the **Actions** tab with `main` selected. It runs the production build, then publishes `dist/`.

## Current flow

**Title (click or press any key) → laptop default page → two notification popups → surprised face → Login → painted photo verification → Assignment → painted file picker → Upload → Submit.** Use the controls already painted into the images. The password note slides in from the right and shows the fictional password. Move the mouse toward the password field to push the note to the right. Move back to the right to bring the note back, or click the paper or press Escape to dismiss it. The password field stays active and shows the typed characters in plain text even while the note is onscreen. The cursor blinks, and Backspace deletes characters. Click the painted Password label to reopen the note. The original verification page already says “Touch all images of grass:”. Pan its native photo grid with arrow keys or the mouse wheel, and click grass photos. A selected grass photo becomes a supplied clear photo; clearing all five opens the assignment automatically. Choose File opens the original explorer art. Click a painted file row to open it directly; wheel or Up/Down scrolls the list, and the explorer’s painted Back arrow cancels. The correct row is `the FINAL Assignment v3.pdf` (`04/20 15:47`). The painted Submit control remains a separate final action. The painted browser back/tabs navigate locally; its reload arrow starts a new run.

The two opening notifications use the painted artwork from the `art` branch. Each popup plays a Discord ping, the surprised face gets a Vine Boom, and game key presses and mouse clicks play short input sounds. There are no added headings, chat messages, tray, clock, custom buttons, panels, masks, or authentication-code screen. Password typing stays inside its drawn field; transfer and final-result text stays inside the drawn assignment bar. No real authentication, file dialog, upload, backend, or external navigation occurs.

## Art and layout

The canvas is locked to **1728 × 1080 (16:10)**, matching the laptop overlay. The title keeps its original aspect ratio and stays fully visible, with white margins when the viewport differs. The surprised face fills the canvas without the laptop overlay; it scales uniformly and is cropped at the sides. The code's invisible hit areas and native password input follow the painted controls.

See [the installed asset guide](src/art/README.md), [art inventory](docs/ART_CATALOG.md), and [current implementation plan](docs/IMPLEMENTATION_HANDOFF.md).

## Timing and persistence

One monotonic clock runs internally from the first login screen through final submission. Upload completion and Submit remain separate. On-time/late classification happens only on a valid final Submit click; midnight never disables it. Reload/replay resets the run and its inputs, timers, and transfer state.

There is no receipt page, display-name input, save button, or leaderboard UI because those are not in the current PNGs. Existing browser score data is left untouched, and the current runtime does not write scores.

## Validation

[The evidence log](docs/IMPLEMENTATION_CHECKLIST.md) separates the current PNG-only revision from earlier historical builds. Production-browser behavior is recorded only after exercising the actual build. A Phaser bundle-size advisory may appear during production builds.
