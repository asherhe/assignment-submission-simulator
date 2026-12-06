import assert from 'node:assert/strict';
import test from 'node:test';
import { submissionGlyphOffset } from '../src/layout.ts';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);

test('glyphs follow a traveling vertical sine wave', () => {
  for (const [field, wavelength, period, amplitude] of [['title', 420, 2350, 9], ['time', 300, 1850, 4]]) {
    near(submissionGlyphOffset(field, 0, 0), 0);
    near(submissionGlyphOffset(field, wavelength / 4, 0), amplitude);
    near(submissionGlyphOffset(field, 0, period / 4), -amplitude);
    near(submissionGlyphOffset(field, wavelength / 4, period / 4), 0);
    near(submissionGlyphOffset(field, wavelength / 2, period / 4), amplitude);
  }
});
