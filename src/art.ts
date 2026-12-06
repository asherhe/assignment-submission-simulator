import Phaser from 'phaser';
import titleAssignmentUrl from '../assets/title/assignment.png?url';
import titleBaseUrl from '../assets/title/base.png?url';
import titleSimulatorUrl from '../assets/title/simulator.png?url';
import titleStartUrl from '../assets/title/start.png?url';
import titleSubmissionUrl from '../assets/title/submission.png?url';
import yippeeFramesUrl from '../assets/yippee/yippee-frames.webp?url';
import passwordDotsUrl from '../assets/password_dot.png?url';
import { artSources, passwordDots, titleArt, yippeeAnimation } from './art-map.ts';
const urls = import.meta.glob<string>([
  '../assets/{laptop_overlay,lock_in,password_note,shocked_man}.png',
  '../assets/{layout,notifs,recaptcha}/*.png',
], { eager: true, query: '?url', import: 'default' });
const assetManifest = Object.fromEntries(Object.entries(artSources).map(([id, source]) => {
  const url = urls[`../assets/${source.file}`];
  if (!url) throw new Error(`Missing artwork for ${id}: assets/${source.file}`);
  return [id, url];
}));
export function loadArt(scene: Phaser.Scene) {
  scene.load.image(titleArt.base.asset, titleBaseUrl);
  scene.load.image(titleArt.assignment.asset, titleAssignmentUrl);
  scene.load.image(titleArt.submission.asset, titleSubmissionUrl);
  scene.load.image(titleArt.simulator.asset, titleSimulatorUrl);
  scene.load.image(titleArt.start.asset, titleStartUrl);
  scene.load.image(passwordDots.key, passwordDotsUrl);
  for (const [id, url] of Object.entries(assetManifest)) scene.load.image(id, url);
  scene.load.spritesheet(yippeeAnimation.key, yippeeFramesUrl, { frameWidth: yippeeAnimation.frameSize });
}
