import Phaser from 'phaser';
import yippeeFramesUrl from '../assets/yippee/yippee-frames.webp?url';
import { artSources, yippeeAnimation } from './art-map.ts';
const urls = import.meta.glob<string>('./art/*.png', { eager: true, query: '?url', import: 'default' });
export const assetManifest = Object.fromEntries(Object.entries(artSources).map(([id, source]) => [id, urls[`./art/${source.file}`]]));
export function loadArt(scene: Phaser.Scene) {
  for (const [id, url] of Object.entries(assetManifest)) if (url) scene.load.image(id, url);
  scene.load.spritesheet(yippeeAnimation.key, yippeeFramesUrl, { frameWidth: yippeeAnimation.frameSize });
}
