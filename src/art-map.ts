import { layout, type Rect } from './layout.ts';

export const artRevision = '7e112e10aa63bc1f49981e50519c256d529e5cc7';
export const artSources: Record<string, { file: string; width: number; height: number; bounds: Rect }> = {
  'laptop-bezel': { file: 'laptop_overlay.png', width: 1728, height: 1080, bounds: [0, 0, 1728, 1080] },
  'browser-frame': { file: 'tab_overlay.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'default-page': { file: 'default_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-login': { file: 'login_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'portal-assignment': { file: 'assignment_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'password-note': { file: 'password_note.png', width: 1728, height: 1080, bounds: [0, 0, 1728, 1080] },
  'intro-reaction': { file: 'shocked_man.png', width: 930, height: 529, bounds: [380, 250, 930, 529] },
  'recaptcha-page': { file: 'recaptcha_page.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'explorer-base': { file: 'explorer_base.png', width: 1199, height: 670, bounds: [246, 140, 1199, 670] },
  'explorer-list': { file: 'explorer_list.png', width: 1199, height: 670, bounds: [246, 462, 1199, 670] },
  ...Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`grass-${i + 1}`, { file: `grass_${i + 1}.png`, width: 500, height: 500, bounds: layout.photoTiles[i * 2] }])),
  ...Object.fromEntries(Array.from({ length: 4 }, (_, i) => [`clear-${i + 1}`, { file: `not_grass_${i + 1}.png`, width: 500, height: 500, bounds: layout.photoTiles[i * 2 + 1] }])),
};

export function artSlot(asset: string, bounds = artSources[asset].bounds) { return { asset, bounds }; }
