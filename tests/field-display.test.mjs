import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldPainter } from '../src/field-display.ts';

function harness() {
  const calls = [];
  const context = {
    canvas: { width: 306, height: 47 },
    measureText: value => ({ width: value.length * 10 }),
  };
  for (const method of ['clearRect', 'save', 'beginPath', 'rect', 'clip', 'fillText', 'fillRect', 'restore']) {
    context[method] = (...args) => calls.push([method, ...args]);
  }
  return { calls, paint: fieldPainter(context, 'bold 36px "Comic Neue"', 36, 14) };
}

test('rendered password mirrors the native caret and resets its blink after editing', () => {
  const { calls, paint } = harness();
  const state = { value: 'abc', focused: true, start: 2, end: 2, scroll: 0 };
  assert.equal(paint(state, 0), true);
  assert.deepEqual(calls.filter(([op]) => op === 'fillRect'), [['fillRect', 34, 5.5, 2, 36]]);
  assert.equal(paint(state, 250), false);
  calls.length = 0;
  assert.equal(paint(state, 500), true);
  assert.ok(!calls.some(([op]) => op === 'fillRect'));
  calls.length = 0;
  assert.equal(paint({ ...state, start: 1, end: 1 }, 510), true);
  assert.deepEqual(calls.filter(([op]) => op === 'fillRect'), [['fillRect', 24, 5.5, 2, 36]]);
});

test('rendered password clips and scrolls text and selection to the painted field', () => {
  const { calls, paint } = harness();
  const state = { value: 'abcdef', focused: true, start: 3, end: 5, scroll: 20 };
  assert.equal(paint(state, 0), true);
  assert.deepEqual(calls.slice(2, 7), [
    ['beginPath'], ['rect', 14, 0, 278, 47], ['clip'],
    ['fillRect', 24, 5.5, 20, 36], ['fillText', 'abcdef', -6, 23.5],
  ]);
  calls.length = 0;
  assert.equal(paint({ ...state, focused: false }, 16), true);
  assert.ok(!calls.some(([op]) => op === 'fillRect'));
});
