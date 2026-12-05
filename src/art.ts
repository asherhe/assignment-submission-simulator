import Phaser from 'phaser';
import { captcha } from './fixtures.ts';
import { plates } from './layout.ts';

const urls = import.meta.glob<string>('./art/*.png', { eager: true, query: '?url', import: 'default' });
const ids = new Set([...Object.values(plates).map((slot) => slot.asset), 'chat-bubble', ...captcha.flat().map((item) => item.asset)]);
export const assetManifest = Object.fromEntries([...ids].map((id) => [id, urls[`./art/${id}.png`]]));

export function loadArt(scene: Phaser.Scene) {
  for (const [id, url] of Object.entries(assetManifest)) {
    if (url) scene.load.image(id, url);
  }
}
