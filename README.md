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

**Reaction → browser page → Login → painted photo verification → Assignment → painted file picker → Upload → Submit.** Use the controls already painted into the images. Enter the fictional password shown on the supplied note; dismiss that note with a click on its paper or Escape, and reopen it from the painted Password label. The original verification page already says “Touch all images of grass:”. Pan its native photo grid with arrow keys or the mouse wheel, and click grass photos. A selected grass photo becomes a supplied clear photo; clearing all five opens the assignment automatically. Choose File opens the original explorer art. Click a painted file row to open it directly; wheel or Up/Down scrolls the list, and the explorer’s painted Back arrow cancels. The correct row is `the FINAL Assignment v3.pdf` (`04/20 15:47`). The painted Submit control remains a separate final action. The painted browser back/tabs navigate locally; its reload arrow starts a new run.

The art is the complete visible specification. There are no added headings, chat messages, tray, clock, custom buttons, panels, masks, placeholder graphics, or authentication-code screen. Password typing stays inside its drawn field; transfer and final-result text stays inside the drawn assignment bar. No real authentication, file dialog, upload, backend, or external navigation occurs.

## Art and layout

The native design canvas is **1728 × 1080**. All 19 PNGs keep their original bytes and dimensions. Whole images render at their native size: no cropping, slicing, stretching, per-image resizing, or re-exporting. Phaser FIT scales the whole canvas uniformly for the available viewport. The code's invisible hit areas and native password input follow the painted controls.

See [the installed asset guide](src/art/README.md), [art inventory](docs/ART_CATALOG.md), and [current implementation plan](docs/IMPLEMENTATION_HANDOFF.md).

## Timing and persistence

One monotonic clock runs internally from the interactive browser page through final submission. Upload completion and Submit remain separate. On-time/late classification happens only on a valid final Submit click; midnight never disables it. Reload/replay resets the run and its inputs, timers, and transfer state.

There is no receipt page, display-name input, save button, or leaderboard UI because those are not in the current PNGs. Existing browser score data is left untouched, and the current runtime does not write scores.

## Validation

[The evidence log](docs/IMPLEMENTATION_CHECKLIST.md) separates the current PNG-only revision from earlier historical builds. Production-browser behavior is recorded only after exercising the actual build. A Phaser bundle-size advisory may appear during production builds.
