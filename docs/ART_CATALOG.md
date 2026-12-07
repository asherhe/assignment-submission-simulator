# Assignment Submission Simulator — supplied art inventory

The PNGs are the complete visible specification. The base snapshot is art commit `7e112e10aa63bc1f49981e50519c256d529e5cc7`, with newer login, verification, and assignment exports. Keep every file byte-for-byte unchanged; use native placement for the assignment layers and crop the painted fill as the upload advances. The deliberately rough appearance, painted labels, and composition are intentional.

## Core and page PNGs

| Branch source | Native dimensions | Use |
| --- | --- | --- |
| `assets/laptop_overlay.png` | 1728 × 1080 | Whole laptop frame at `(0,0)` |
| `assets/password_note.png` | 1728 × 1080 | Original note modal at `(0,0)` |
| `assets/shocked_man.png` | 930 × 529 | Original reaction drawing |
| `assets/layout/tab_overlay.png` | 1199 × 670 | Whole browser overlay at `(246,140)` |
| `assets/layout/default_page.png` | 1199 × 670 | Whole default browser page at `(246,140)` |
| `assets/layout/login_page.png`, `assets/layout/login_page_login.png`, `assets/layout/login_page_incorrect.png` | 1199 × 670 | Login base, button, and incorrect-password overlay, all at `(246,140)` |
| `assets/layout/assignment_page_base.png`, `assets/layout/assignment_page_upload.png`, `assets/layout/assignment_page_progbar.png` | 1199 × 670 | Aligned at `(246,140)`: base controls, selected-file overlay, and left-to-right cropped progress fill |
| `assets/layout/recaptcha_page.png` | 1199 × 670 | Whole verification frame and painted prompt at `(246,140)` |
| `assets/layout/explorer_base.png` | 1199 × 670 | Whole explorer base at `(246,140)` |
| `assets/layout/explorer_list.png` | 1199 × 670 | Native list at `(246,462)`, clipped to the Explorer cutout |

## Verification photos

The nine photo PNGs under `assets/recaptcha/` are **500 × 500** and are used unchanged:

- `grass_1.png` through `grass_5.png`
- `not_grass_1.png` through `not_grass_4.png`

Use the updated `recaptcha_page.png` with its painted “Touch all images of grass:” prompt. The blank body `(606,444,384,314)` holds a shuffled **3 × 3 grid**. The nine 500 × 500 source photos are scaled uniformly, with no cropping, to fit. Players toggle selected tiles. The 540 × 540 `assets/recaptcha/frame.png` shares each photo center and scale, while selected photos tween to 90% size and 60% opacity. The challenge completes after the final tween when the selection matches all five grass photos and no others. Only a correct password then opens the assignment. No Verify control is needed. Authentication-code 2FA remains removed.

## Code follows the artwork

The native canvas is **1728 × 1080**. Phaser FIT may scale the complete canvas uniformly for the viewport. Do not crop, slice, stretch, edit, or re-export the source PNGs. Verification photos are scaled at render time. Native image placement and invisible hit bounds belong in `src/layout.ts`; source-file mapping belongs in `src/art-map.ts`.

Only controls already painted in the images receive hit areas. Do not add custom text, shapes, headers, tray, masks, panels, close/back buttons, or placeholders beyond the requested countdown clock inside the top-right corner of the display. Keep the supplied username and password clue visible as drawn. The code fixture agrees with them: username `steve098`, password `dQw4w9WgXcQ`, intended file `the FINAL Assignment v3.pdf`.

The native password input occupies the existing painted field. Upload/progress/final-result content stays inside the existing painted assignment bar. The note opens as its full original overlay, covers the rendered input where they overlap, and dismisses via its paper or Escape without an added Close button. Painted browser tabs, back, and reload provide navigation/replay.

There are no separate receipt, leaderboard, chat, or custom modal-panel PNGs in this snapshot, so the code does not create substitutes. The supplied explorer art is used instead of a code-drawn file dialog. See [the installed asset guide](../assets/README.md) and [validation log](IMPLEMENTATION_CHECKLIST.md).

The Explorer opens over the existing browser view. The unmodified Explorer frame covers the edges of the scrolling list, which is clipped at render time to the painted cutout. A fixed white backing keeps the list readable without making the source PNG opaque. Eight painted rows are accessible over 220 pixels of scroll travel. Clicking a row opens a file; Escape closes the picker. The painted arrows are decorative. No code-drawn selection highlight, arrows, or scrollbar is added.

PNG hashes and dimension contracts for the installed artwork are recorded and tested in `tests/art.test.mjs`. Current production verification is recorded in [the evidence log](IMPLEMENTATION_CHECKLIST.md).
