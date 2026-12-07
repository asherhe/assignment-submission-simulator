import { canvasBounds, size, type Rect } from './layout.ts';

export const artRevision = '7e112e10aa63bc1f49981e50519c256d529e5cc7';
const titleLayer = (name: string, inkBounds: Rect) => ({ asset: `title-${name}`, bounds: canvasBounds, inkBounds });
// Each PNG is canvas-sized; the painted bounds determine entrances and the spin pivot.
export const titleArt = {
  base: { asset: 'title-base', bounds: canvasBounds },
  assignment: titleLayer('assignment', [222, 49, 889, 194]),
  submission: titleLayer('submission', [794, 171, 689, 122]),
  simulator: titleLayer('simulator', [127, 293, 1438, 121]),
  start: titleLayer('start', [480, 925, 732, 95]),
};
export const yippeeAnimation = { key: 'yippee-frames', frameSize: 240, durationMs: 1_160 };
export const passwordDots = { key: 'password-dots', width: 32, height: 48, count: 4, scale: 0.75 };
export const artSources: Record<string, { file: string; width: number; height: number; bounds: Rect }> = {
  'laptop-bezel': { file: 'laptop_overlay.png', ...size, bounds: canvasBounds },
  'browser-frame': { file: 'layout/tab_overlay.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'default-page': { file: 'layout/default_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-login': { file: 'layout/login_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-login-button': { file: 'layout/login_page_login.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-login-incorrect': { file: 'layout/login_page_incorrect.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-assignment-base': { file: 'layout/assignment_page_base.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-assignment-upload': { file: 'layout/assignment_page_upload.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-assignment-progbar': { file: 'layout/assignment_page_progbar.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'password-note': { file: 'password_note.png', width: 1728, height: 1080, bounds: [0, 0, 1728, 1080] },
  // Keep the second notification at its authored position and stack the first above it.
  'notification-1': { file: 'notifs/notif_1.png', width: 361, height: 179, bounds: [1007, 411, 361, 179] },
  'notification-2': { file: 'notifs/notif_2.png', width: 361, height: 179, bounds: [1007, 602, 361, 179] },
  'intro-reaction': { file: 'shocked_man.png', width: 930, height: 529, bounds: canvasBounds },
  'intro-lock-in': { file: 'lock_in.png', width: 930, height: 529, bounds: canvasBounds },
  'recaptcha-page': { file: 'layout/recaptcha_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'recaptcha-selection-frame': { file: 'recaptcha/frame.png', width: 540, height: 540, bounds: [0, 0, 540, 540] },
  'explorer-base': { file: 'layout/explorer_base.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'explorer-list': { file: 'layout/explorer_list.png', width: 1199, height: 670, bounds: [246, 462, 1199, 670] },
  // The randomized verification grid supplies each photo's render bounds.
  ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`grass-${i + 1}`, { file: `recaptcha/grass_${i + 1}.png`, width: 500, height: 500, bounds: [0, 0, 500, 500] }])),
  ...Object.fromEntries(Array.from({ length: 4 }, (_, i) => [`clear-${i + 1}`, { file: `recaptcha/not_grass_${i + 1}.png`, width: 500, height: 500, bounds: [0, 0, 500, 500] }])),
};

export function artSlot(asset: string, bounds = artSources[asset].bounds) { return { asset, bounds }; }
