import Phaser from 'phaser';
import { Laptop } from './laptop.ts';
import { size } from './layout.ts';
import { interfaceTextStyle } from './ui.ts';
import './style.css';

async function startGame() {
  // Phaser rasterizes text, so load Comic Neue Bold before creating the canvas.
  // If a font fails to load, the game still starts with the fallback stack.
  const { fontStyle, fontFamily } = interfaceTextStyle;
  await document.fonts.load(`${fontStyle} 1em ${fontFamily}`).catch(() => undefined);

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
}

void startGame();
