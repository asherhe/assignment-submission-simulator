import Phaser from 'phaser';
import titleBaseUrl from '../assets/title_screen_base.png?url';
import titleStartUrl from '../assets/title_screen_start.png?url';
import yippeeFramesUrl from '../assets/yippee/yippee-frames.webp?url';
import passwordDotsUrl from '../assets/password_dot.png?url';
import { artSources, passwordDots, titleArt, yippeeAnimation } from './art-map.ts';
const urls = import.meta.glob<string>('./art/*.png', { eager: true, query: '?url', import: 'default' });
export const assetManifest = Object.fromEntries(Object.entries(artSources).map(([id, source]) => [id, urls[`./art/${source.file}`]]));
export function loadArt(scene: Phaser.Scene) {
  scene.load.image(titleArt.base.asset, titleBaseUrl);
  scene.load.image(titleArt.start.asset, titleStartUrl);
  scene.load.image(passwordDots.key, passwordDotsUrl);
  for (const [id, url] of Object.entries(assetManifest)) if (url) scene.load.image(id, url);
  scene.load.spritesheet(yippeeAnimation.key, yippeeFramesUrl, { frameWidth: yippeeAnimation.frameSize });
}
