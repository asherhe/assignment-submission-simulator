import assert from 'node:assert/strict';
import test from 'node:test';
import { drawView } from '../src/views.ts';

test('opening cutscene shows both notifications before the reaction and login', () => {
  const images = [];
  const transitions = [];
  const pending = [];
  const cues = [];
  const game = { beat: 'title', go: beat => transitions.push(beat), effects: { play: key => cues.push(key) } };
  const ui = {
    image: ({ asset }, fit) => images.push(fit ? [asset, fit] : asset),
    after: (ms, callback) => pending.push({ ms, callback }),
  };
  const next = () => pending.shift().callback();

  drawView(game, ui);
  assert.deepEqual(images, []);
  assert.deepEqual(pending, []); // Title waits for input, not a timer.

  game.beat = 'intro';
  drawView(game, ui);
  assert.deepEqual(images, ['default-page', 'browser-frame']);
  assert.equal(pending.length, 2);
  assert.ok(pending[0].ms > 0 && pending[0].ms < pending[1].ms);
  assert.deepEqual(cues, []);
  next();
  assert.deepEqual(images.slice(2), ['notification-1', 'notification-2']);
  assert.deepEqual(cues, ['notification']);
  assert.deepEqual(transitions, []);
  next();
  assert.deepEqual(transitions, ['reaction']);

  game.beat = 'reaction';
  drawView(game, ui);
  assert.deepEqual(images.at(-1), ['intro-reaction', 'cover']);
  assert.deepEqual(cues, ['notification', 'reaction']);
  assert.equal(pending.length, 1);
  assert.ok(pending[0].ms > 0);
  next();
  assert.deepEqual(transitions, ['reaction', 'login']);
});
