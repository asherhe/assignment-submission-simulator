import assert from 'node:assert/strict';
import test from 'node:test';
import { passwordPainter } from '../src/field-display.ts';

function harness(random = () => 0.99) {
  const calls = [];
  const sheet = {};
  const context = { canvas: { width: 306, height: 47 } };
  for (const method of ['clearRect', 'save', 'beginPath', 'rect', 'clip', 'drawImage', 'fillRect', 'restore']) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  return { calls, sheet, paint: passwordPainter(context, sheet, 14, random) };
}

test('password dot sprites are shuffled in groups and keep their variants when redrawn', () => {
  const draws = [0, 0, 0, 0, 0.99, 0.99];
  let nextDraw = 0;
  const { calls, sheet, paint } = harness(() => draws[nextDraw++]);
  const state = { count: 8, focused: false, start: 8, end: 8, scroll: 0 };
  const sprites = [32, 64, 96, 0, 96, 32, 64, 0].map((slice, i) =>
    ['drawImage', sheet, slice, 0, 32, 48, 14 + i * 24, 5.5, 24, 36]);
  const drawn = () => calls.filter(([op]) => op === 'drawImage');
  assert.equal(paint({ ...state, count: 3, start: 3, end: 3 }, 0), true);
  assert.deepEqual(drawn(), sprites.slice(0, 3));
  assert.equal(nextDraw, 3);

  calls.length = 0;
  assert.equal(paint(state, 10), true);
  assert.deepEqual(drawn(), sprites);
  calls.length = 0;
  assert.equal(paint({ ...state, focused: true }, 20), true);
  assert.deepEqual(drawn(), sprites);
  assert.equal(nextDraw, 6);

  calls.length = 0;
  assert.equal(paint({ ...state, count: 0, start: 0, end: 0 }, 30), true);
  assert.deepEqual(drawn(), []);
});

test('the password caret blinks at dot boundaries and resets when moved', () => {
  const { calls, paint } = harness();
  const state = { count: 11, focused: true, start: 11, end: 11, scroll: 0 };
  assert.equal(paint(state, 0), true);
  assert.deepEqual(calls.filter(([op]) => op === 'fillRect'), [['fillRect', 278, 5.5, 2, 36]]);
  assert.equal(paint(state, 250), false);
  calls.length = 0;
  assert.equal(paint(state, 500), true);
  assert.ok(!calls.some(([op]) => op === 'fillRect'));
  calls.length = 0;
  assert.equal(paint({ ...state, start: 1, end: 1 }, 510), true);
  assert.deepEqual(calls.filter(([op]) => op === 'fillRect'), [['fillRect', 38, 5.5, 2, 36]]);
});

test('long passwords clip and scroll dots, selection, and caret within the painted field', () => {
  const { calls, sheet, paint } = harness();
  const state = { count: 14, focused: true, start: 3, end: 5, scroll: 20 };
  assert.equal(paint(state, 0), true);
  assert.deepEqual(calls.slice(2, 7), [
    ['beginPath'], ['rect', 14, 0, 278, 47], ['clip'],
    ['fillRect', 66, 5.5, 48, 36], ['drawImage', sheet, 0, 0, 32, 48, -6, 5.5, 24, 36],
  ]);
  calls.length = 0;
  assert.equal(paint({ ...state, start: 14, end: 14, scroll: 0 }, 16), true);
  assert.deepEqual(calls.filter(([op]) => op === 'fillRect'), [['fillRect', 290, 5.5, 2, 36]]);
  calls.length = 0;
  assert.equal(paint({ ...state, focused: false }, 32), true);
  assert.ok(!calls.some(([op]) => op === 'fillRect'));
});
