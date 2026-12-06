import assert from 'node:assert/strict';
import test from 'node:test';
import { noteLissajousOffset, noteOffscreenX } from '../src/layout.ts';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);

test('the visible notebook drifts ±5px on both axes in a 2:1 loop', () => {
  const at = phase => noteLissajousOffset(phase, 0);
  near(at(Math.PI / 4).x, 5);
  near(at(3 * Math.PI / 4).x, -5);
  near(at(5 * Math.PI / 4).x, 5);
  near(at(7 * Math.PI / 4).x, -5);
  near(at(Math.PI / 2).y, 5);
  near(at(3 * Math.PI / 2).y, -5);
  near(at(2 * Math.PI).x, at(0).x);
  near(at(2 * Math.PI).y, at(0).y);
});

test('the drift tapers as the notebook slides offscreen', () => {
  const phase = 3 * Math.PI / 4; // The strongest pull back into view.
  const half = noteLissajousOffset(phase, noteOffscreenX - 2.5);
  near(half.x, -2.5);
  near(half.y, noteLissajousOffset(phase, 0).y / 2);
  const hidden = noteLissajousOffset(phase, noteOffscreenX);
  near(hidden.x, 0);
  near(hidden.y, 0);
});
