import assert from 'node:assert/strict';
import test from 'node:test';
import { startBackgroundMusic } from '../src/music.ts';

function audio(blocked = false) {
  return {
    blocked, paused: true, playCalls: 0,
    play() {
      this.playCalls++;
      if (this.blocked) return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
      this.paused = false;
      return Promise.resolve();
    },
    pause() { this.paused = true; },
  };
}

test('background music begins at startup without any input', async () => {
  const input = new EventTarget();
  const music = audio();
  const stop = startBackgroundMusic(music, input);
  assert.equal(music.playCalls, 1);
  assert.equal(music.paused, false);
  assert.equal(music.loop, true);
  assert.equal(music.volume, 0.25);

  await Promise.resolve();
  input.dispatchEvent(new Event('keydown'));
  assert.equal(music.playCalls, 1);
  stop();
  assert.equal(music.paused, true);
});

test('a blocked autoplay attempt can be retried before the game starts', async () => {
  const input = new EventTarget();
  const music = audio(true);
  const stop = startBackgroundMusic(music, input);
  assert.equal(music.playCalls, 1);
  assert.equal(music.paused, true);
  await Promise.resolve();

  music.blocked = false;
  input.dispatchEvent(new Event('pointerdown'));
  assert.equal(music.playCalls, 2);
  assert.equal(music.paused, false);
  await Promise.resolve();
  stop();
  input.dispatchEvent(new Event('click'));
  assert.equal(music.playCalls, 2);
  assert.equal(music.paused, true);
});
