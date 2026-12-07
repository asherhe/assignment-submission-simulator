import Phaser from 'phaser';
import musicUrl from '../assets/music/if-i-had-a-chicken.mp3?url';
import { Laptop } from './laptop.ts';
import { size } from './layout.ts';
import { startBackgroundMusic } from './music.ts';
import { interfaceTextStyle } from './ui.ts';

async function startGame() {
  // Start during loading, before the font wait and Phaser's scene preload.
  const music = new Audio(musicUrl);
  const stopMusic = startBackgroundMusic(music, window);
  // Phaser rasterizes text, so load Comic Neue Bold before creating the canvas.
  // If a font fails to load, the game still starts with the fallback stack.
  const { fontStyle, fontFamily } = interfaceTextStyle;
  await document.fonts.load(`${fontStyle} 1em ${fontFamily}`).catch(() => undefined);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    ...size,
    backgroundColor: '#ffffff',
    // FIT scales the display only, keeping the native 1728 × 1080 canvas.
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: new Laptop(() => !music.paused && music.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
      ? music.currentTime * 1000 : undefined),
    banner: false,
    input: { keyboard: false },
  });
  game.events.once(Phaser.Core.Events.DESTROY, stopMusic);
}

const gameInfo = document.querySelector<HTMLDetailsElement>('#game-info');
if (gameInfo) {
  window.addEventListener('click', event => {
    if (gameInfo.open && !event.composedPath().includes(gameInfo)) gameInfo.open = false;
  }, { capture: true, passive: true });
}

void startGame();
