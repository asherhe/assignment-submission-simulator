# Installed PNG specification

Art is pinned to `7e112e10aa63bc1f49981e50519c256d529e5cc7` for this integration pass. All **19 PNGs** retain their source bytes, original dimensions, painted text, and composition.

| Files | Native dimensions | Placement / use |
| --- | --- | --- |
| `laptop_overlay.png`, `password_note.png` | 1728 × 1080 | Whole overlays at `(0,0)` |
| `tab_overlay.png`, `default_page.png`, `login_page.png`, `assignment_page.png`, `recaptcha_page.png` | 1199 × 670 | Whole browser/page overlays at `(246,140)` |
| `explorer_base.png` | 1199 × 670 | Whole explorer window at `(246,140)` |
| `explorer_list.png` | 1199 × 670 | Native list at `(246,462)` inside painted body `(441,462,900,270)` |
| `notification_1.png`, `notification_2.png` | 361 × 197 | Painted notifications stacked in the default page; exported from the notification layers of `assets/layout/notification_1.paint` and `notification_2.paint` (`art` commit `593555f`) |
| `shocked_man.png` | 930 × 529 | Centered cover scale across the full canvas, with the laptop overlay hidden |
| `grass_1.png` … `grass_5.png`, `not_grass_1.png` … `not_grass_4.png` | 500 × 500 | Native 3 × 3 verification world behind the painted `(640,425,400,320)` body |

The design canvas is **1728 × 1080**. Gameplay art renders at native size, and Phaser FIT uniformly scales the fixed canvas for the viewport. The opening `assets/title_screen.png` matches the canvas aspect and is fitted without stretching or cropping. The reaction is the only canvas image scaled separately: it fills the canvas without stretching and is clipped at the sides.

`src/art-map.ts` maps source files; `src/layout.ts` records native placement and invisible hit areas over painted controls. The current flow uses no custom headings, chat, tray/clock, masks, prompts, panels, close/back buttons, receipt page, or leaderboard UI. Only the native password input inside its drawn field and transfer/result content inside the drawn assignment bar are code-rendered visible content.

The password note slides in from the right to its original position. The native password field remains active and displays plain text while the note is onscreen. Moving the mouse left toward the password field pushes the note right at twice the horizontal travel. Clicking the paper or pressing Escape dismisses it; click the painted Password label to reopen. Painted browser controls handle navigation and replay. The intended filename and credential fixtures match the literal art: `the FINAL Assignment v3.pdf`, username `steve098`, password `dQw4w9WgXcQ`.

All files and interactions are fictional. No real authentication, system file picker, uploads, backend, or external navigation occurs. See [the current plan](../../docs/IMPLEMENTATION_HANDOFF.md) for behavior and [the source inventory](../../docs/ART_CATALOG.md) for original paths.

## Painted file-picker interaction

The native list scrolls by wheel or Up/Down through the existing painted body. Camera viewport clipping keeps it inside that window; no source PNG crop or resize occurs. Its 490-pixel content has 220 pixels of scroll travel in the 270-pixel viewport. Click a painted row to choose/open it directly, or use the painted explorer Back arrow to cancel. There are no added Open/Cancel buttons, selection highlight, arrows, or scrollbar. Row 6, `the FINAL Assignment v3.pdf` (`04/20 15:47`), is the intended file.

## Painted verification interaction

The original `recaptcha_page.png` renders whole at `(246,140)` and already contains the prompt “Touch all images of grass:”. Its painted body `(640,425,400,320)` is a camera viewport over a 1500 × 1500 world of nine native 500 × 500 photos. Pan horizontally and vertically with arrows or wheel input. Camera viewport clipping limits the view to that existing body; no photo PNG is cropped, resized, or edited. Grass clicks replace the image with an already-supplied clear photo; after five such choices the assignment opens automatically. No new prompt/frame/Verify button is drawn, and the blocked login input is removed while this overlay is active.
