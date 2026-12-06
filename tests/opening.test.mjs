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
  assert.equal(pending.length, 3);
  const [first, second, reaction] = pending.map(({ ms }) => ms);
  assert.ok(0 < first && first < second && second < reaction);
  assert.deepEqual(cues, []);
  next();
  assert.deepEqual(images.slice(2), ['notification-1']);
  assert.deepEqual(cues, ['notification']);
  next();
  assert.deepEqual(images.slice(2), ['notification-1', 'notification-2']);
  assert.deepEqual(cues, ['notification', 'notification']);
  assert.deepEqual(transitions, []);
  next();
  assert.deepEqual(transitions, ['reaction']);

  game.beat = 'reaction';
  drawView(game, ui);
  assert.deepEqual(images.at(-1), ['intro-reaction', 'cover']);
  assert.deepEqual(cues, ['notification', 'notification', 'reaction']);
  assert.equal(pending.length, 1);
  assert.ok(pending[0].ms > 0);
  next();
  assert.deepEqual(transitions, ['reaction', 'login']);
});

test('login displays and submits the actual typed password text', () => {
  const field = { value: 'example!' };
  const attempts = [];
  let options;
  const hits = [];
  drawView({ beat: 'login', confirmPassword: (value, input) => attempts.push([value, input]) }, {
    image() {},
    hit: (_bounds, action) => hits.push(action),
    field: (_bounds, config) => { options = config; return field; },
  });
  assert.equal(options.type, 'text');
  options.enter(field.value);
  hits.at(-2)();
  assert.deepEqual(attempts, [[field.value, field], [field.value, field]]);
});
