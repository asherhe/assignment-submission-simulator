import assert from 'node:assert/strict';
import test from 'node:test';
import { shuffleVerificationPhotos, verificationPhotos } from '../src/fixtures.ts';
import { drawView } from '../src/views.ts';

test('shuffle changes the order while preserving all nine unique photos', () => {
  const shuffled = shuffleVerificationPhotos(() => 0);
  assert.notDeepEqual(shuffled, verificationPhotos);
  assert.deepEqual(new Set(shuffled), new Set(verificationPhotos));
  assert.equal(shuffled.length, 9);
});

test('verification advances after the final tween only if exactly the grass tiles remain selected', () => {
  const tiles = [];
  let completions = 0;
  drawView({ beat: 'verification', finishVerification: () => completions++ }, {
    image() {},
    photoChoice(slot, toggle) {
      const tile = { ...slot, selected: false, toggle };
      tiles.push(tile);
      return (value, onComplete) => { tile.selected = value; tile.onComplete = onComplete; };
    },
  });
  assert.equal(tiles.length, 9);
  const grass = tiles.filter(tile => tile.asset.startsWith('grass-'));
  const other = tiles.find(tile => tile.asset.startsWith('clear-'));
  for (const tile of grass.slice(0, -1)) tile.toggle();
  assert.equal(completions, 0);
  other.toggle();
  assert.equal(other.selected, true);
  grass.at(-1).toggle();
  assert.equal(completions, 0, 'an extra selected tile blocks completion');
  other.toggle();
  assert.equal(other.selected, false);
  assert.equal(completions, 0, 'wait for the final tile animation');
  const staleCompletion = other.onComplete;
  grass[0].toggle();
  staleCompletion();
  assert.equal(completions, 0, 'a newer edit cancels the previous successful selection');
  grass[0].toggle();
  grass[0].onComplete();
  assert.equal(completions, 1);
});
