import assert from 'node:assert/strict';
import test from 'node:test';
import { passwordPainter } from '../src/field-display.ts';

function harness() {
  const calls = [];
  const sheet = {};
  const context = { canvas: { width: 306, height: 47 } };
  for (const method of ['clearRect', 'save', 'beginPath', 'rect', 'clip', 'drawImage', 'fillRect', 'restore']) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  return { calls, sheet, paint: passwordPainter(context, sheet, 14) };
}

test('the password draws one sprite per character, cycling through all four slices', () => {
  const { calls, sheet, paint } = harness();
  const state = { count: 5, focused: false, start: 5, end: 5, scroll: 0 };
  assert.equal(paint(state, 0), true);
  assert.deepEqual(calls.filter(([op]) => op === 'drawImage'), [0, 32, 64, 96, 0].map((slice, i) =>
    ['drawImage', sheet, slice, 0, 32, 48, 14 + i * 24, 5.5, 24, 36]));
  calls.length = 0;
  assert.equal(paint({ ...state, count: 0, start: 0, end: 0 }, 10), true);
  assert.ok(!calls.some(([op]) => op === 'drawImage'));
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
