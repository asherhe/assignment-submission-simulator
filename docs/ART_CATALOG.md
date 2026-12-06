# Assignment Submission Simulator — supplied art inventory

The PNGs are the complete visible specification. This pass is pinned to art commit `9bf904f77d571aba396d97ae7556127819c26cf0`, containing **18 PNGs**. Keep every file byte-for-byte unchanged and render whole images at their native dimensions. The deliberately rough appearance, painted labels, and composition are intentional.

## Core and page PNGs

| Branch source | Native dimensions | Use |
| --- | --- | --- |
| `assets/laptop_overlay.png` | 1728 × 1080 | Whole laptop frame at `(0,0)` |
| `assets/password_note.png` | 1728 × 1080 | Original note modal at `(0,0)` |
| `assets/shocked_man.png` | 930 × 529 | Original reaction drawing |
| `assets/layout/tab_overlay.png` | 1199 × 670 | Whole browser overlay at `(246,140)` |
| `assets/layout/default_page.png` | 1199 × 670 | Whole default browser page at `(246,140)` |
| `assets/layout/login_page.png` | 1199 × 670 | Whole login page at `(246,140)` |
| `assets/layout/assignment_page.png` | 1199 × 670 | Whole assignment page at `(246,140)` |
| `assets/layout/explorer_base.png` | 1199 × 670 | Whole explorer base at `(246,140)` |
| `assets/layout/explorer_list.png` | 1199 × 670 | Native list at `(441,462)`, scrolled inside painted body `(441,462,875,270)` |

## Verification photos

All nine PNGs under `assets/2fa/` are **500 × 500** and are used unchanged:

- `grass_1.png` through `grass_5.png`
- `not_grass_1.png` through `not_grass_4.png`

Display two native-size photos at `(300,245)` and `(825,245)` using the deterministic five-pair sequence in [the plan](IMPLEMENTATION_HANDOFF.md). The directory name does not reintroduce the removed authentication-code screen. No new prompt, frame, Verify control, answer label, or selection decoration is added.

## Code follows the artwork

The native canvas is **1728 × 1080**. Phaser FIT may scale the complete canvas uniformly for the viewport. Do not resize, crop, slice, stretch, edit, or re-export individual PNGs. Native image placement and invisible hit bounds belong in `src/layout.ts`; source-file mapping belongs in `src/art-map.ts`.

Only controls already painted in the images receive hit areas. Do not add custom text, shapes, headers, clock/tray, masks, panels, close/back buttons, or placeholders. Keep the supplied username and password clue visible as drawn. The code fixture agrees with them: username `steve098`, password `dQw4w9WgXcQ`, intended file `the FINAL Assignment v3.pdf`.

The native password input occupies the existing painted field. Upload/progress/final-result content stays inside the existing painted assignment bar. The note opens as its full original overlay, hides blocked native input, and dismisses via its paper or Escape without an added Close button. Painted browser tabs, back, and reload provide navigation/replay.

There are no separate receipt, leaderboard, chat, or custom modal-panel PNGs in this snapshot, so the code does not create substitutes. The supplied explorer art is used instead of a code-drawn file dialog. See [the installed asset guide](../src/art/README.md) and [validation log](IMPLEMENTATION_CHECKLIST.md).

The explorer’s camera viewport clips the scrolling list to the existing painted body; it does not crop or resize the source PNG. Eight painted rows are accessible over 220 pixels of scroll travel. No Open/Cancel buttons are painted, so row click opens a file and the painted Back arrow cancels. No code-drawn selection highlight, arrows, or scrollbar is added.
