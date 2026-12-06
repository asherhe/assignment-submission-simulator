import assert from 'node:assert/strict';
import test from 'node:test';
import { replayButtonOffset } from '../src/layout.ts';

const turn = 2 * Math.PI;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);

test('the replay button travels three horizontal and four vertical cycles per loop', () => {
  const offset = replayButtonOffset(0);
  near(replayButtonOffset(turn / 3).x, offset.x);
  near(replayButtonOffset(turn / 4).y, offset.y);
  near(replayButtonOffset(turn).x, offset.x);
  near(replayButtonOffset(turn).y, offset.y);
  assert.ok(Math.abs(replayButtonOffset(turn / 4).x - offset.x) > 1);
  assert.ok(Math.abs(replayButtonOffset(turn / 3).y - offset.y) > 1);
});

test('the replay button travels 40px horizontally and 10px vertically', () => {
  const samples = Array.from({ length: 480 }, (_, i) => replayButtonOffset(turn * i / 480));
  const range = axis => Math.max(...samples.map(point => point[axis])) - Math.min(...samples.map(point => point[axis]));
  near(range('x'), 40);
  near(range('y'), 10);
});
