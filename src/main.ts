import Phaser from 'phaser';
import { Laptop } from './laptop.ts';
import { size } from './layout.ts';
import './style.css';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  ...size,
  backgroundColor: '#ffffff',
  // FIT scales the display only, keeping the native 1728 × 1080 canvas.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: Laptop,
  banner: false,
  input: { keyboard: false },
});
