# Gameplay artwork

The base artwork comes from `7e112e10aa63bc1f49981e50519c256d529e5cc7`. The game reads the PNGs directly from this directory, including the updated login, CAPTCHA, and selection-frame artwork.

| Files | Native dimensions | Placement / use |
| --- | --- | --- |
| `laptop_overlay.png`, `password_note.png` | 1728 × 1080 | Whole overlays at `(0,0)` |
| `tab_overlay.png`, `default_page.png`, `login_page.png`, `recaptcha_page.png` | 1199 × 670 | Whole browser/page overlays at `(246,140)` |
| `login_page_login.png`, `login_page_incorrect.png` | 1199 × 670 | Standalone Login button and error layers at `(246,140)` |
| `assignment_page_base.png`, `assignment_page_upload.png`, `assignment_page_progbar.png` | 1199 × 670 | Aligned at `(246,140)`: base controls, selected-file overlay, and painted fill cropped to upload progress |
| `explorer_base.png` | 1199 × 670 | Whole explorer window at `(246,140)` |
| `explorer_list.png` | 1199 × 670 | Native list at `(246,462)` inside painted body `(441,462,900,270)` |
| `notifs/notif_1.png`, `notifs/notif_2.png` | 361 × 179 | Painted notifications stacked in the default page |
| `shocked_man.png`, `lock_in.png` | 930 × 529 | Centered cover scale across the full canvas, with the laptop overlay hidden |
| `grass_1.png` … `grass_5.png`, `not_grass_1.png` … `not_grass_4.png` | 500 × 500 | Shuffled 3 × 3 grid scaled uniformly to fit the painted `(606,444,384,314)` body |
| `frame.png` | 540 × 540 | Centered on each selected photo and scaled by the same factor as a full-size photo |

The design canvas is **1728 × 1080**. Gameplay art renders at native size except for the verification photos and selection frame, and Phaser FIT uniformly scales the fixed canvas for the viewport. The five PNG layers under `assets/title/` match the canvas; Phaser animates the text and start prompt over the still graphic. The reaction fills the canvas without stretching and is clipped at the sides.

`src/art-map.ts` maps source files; `src/layout.ts` records native placement and invisible hit areas over painted controls. The current flow uses no custom headings, chat, tray, masks, prompts, panels, close/back buttons, receipt page, or leaderboard UI. The clock at the top-right of the display, rendered password field, verification selection marks, and transfer/result content are the only code-rendered additions.

The password note slides in from the right to its original position. It stays visible while the pointer is on the left half of the canvas; moving right slides it offscreen at twice the horizontal travel, and moving left brings it back. The native password field remains active; its masked dots and cursor are drawn on the laptop display beneath the hand and notebook. `assets/password_dot.png` supplies four horizontal 32 × 48 slices that repeat one per character. Clicking the paper or pressing Escape dismisses it; click the painted Password label to reopen. Painted browser controls handle navigation and replay. The intended filename and credential fixtures match the literal art: `the FINAL Assignment v3.pdf`, username `steve098`, password `dQw4w9WgXcQ`.

All files and interactions are fictional. No real authentication, system file picker, uploads, backend, or external navigation occurs. See [the current plan](../docs/IMPLEMENTATION_HANDOFF.md) for behavior and [the source inventory](../docs/ART_CATALOG.md) for original paths.

## Painted file-picker interaction

The browser remains visible behind the Explorer. The native list scrolls by wheel or Up/Down over a fixed white backing and shows through the painted cutout. The list still has 220 pixels of scroll travel. Neither source PNG is edited. Click the correct row to start its upload, or press Escape to close the picker. The painted arrows are decorative. A wrong row shakes the screen and leaves the picker open. There are no added Open/Cancel buttons, selection highlight, arrows, or scrollbar. Row 6, `the FINAL Assignment v3.pdf` (`04/20 15:47`), is the intended file.

## Painted verification interaction

The updated `recaptcha_page.png` renders whole at `(246,140)` and already contains the prompt “Touch all images of grass:”. A shuffled, fully visible 3 × 3 grid fits inside its painted body `(606,444,384,314)` without cropping or editing the source PNGs. Click a tile or use Tab and Enter to toggle it. Selected photos animate to 90% size and 60% opacity, with the painted frame centered above them. When exactly the five grass tiles are selected, the last tile animation triggers a one-shot Yippee animation and sound. When the animation ends, the assignment opens if the password was correct; otherwise the game returns to Login. The sound can finish after the CAPTCHA closes. No Verify button is needed. The login input is hidden but its value is retained while verification is active. When a solved challenge reveals a wrong password, Login shows the painted error layer and the screen shakes.
