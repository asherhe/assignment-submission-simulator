import assert from 'node:assert/strict';
import test from 'node:test';
import { artSlot, yippeeAnimation } from '../src/art-map.ts';
import { shuffleVerificationPhotos, verificationPhotos } from '../src/fixtures.ts';
import { layout } from '../src/layout.ts';
import { drawView } from '../src/views.ts';

test('shuffle changes the order while preserving all nine unique photos', () => {
  const shuffled = shuffleVerificationPhotos(() => 0);
  assert.notDeepEqual(shuffled, verificationPhotos);
  assert.deepEqual(new Set(shuffled), new Set(verificationPhotos));
  assert.equal(shuffled.length, 9);
});

test('verification overlays the existing login and offers dismissal outside the painted panel', () => {
  const images = [];
  const transitions = [];
  let dismiss;
  drawView({ beat: 'verification', go: beat => transitions.push(beat) }, {
    image: slot => images.push(slot),
    dismissOutside(slot, close) {
      assert.equal(slot, images[0]);
      dismiss = close;
    },
    photoChoice() {},
  });
  assert.deepEqual(images, [artSlot('recaptcha-page')]);
  dismiss();
  assert.deepEqual(transitions, ['login']);
});

test('exactly five grass tiles trigger one celebration after the final tween and before dismissal', () => {
  const tiles = [];
  const cues = [];
  let finishAnimation;
  let celebrated = false;
  drawView({
    beat: 'verification',
    beginVerificationCelebration() {
      if (celebrated) return false;
      celebrated = true;
      return true;
    },
    effects: { play: key => cues.push(['sound', key]) },
    finishVerification: () => cues.push(['finish']),
  }, {
    image() {},
    dismissOutside() {},
    playAnimationOnce(asset, bounds, duration, onComplete) {
      cues.push(['animation', asset, bounds, duration]);
      finishAnimation = onComplete;
    },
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
  assert.deepEqual(cues, []);
  other.toggle();
  assert.equal(other.selected, true);
  grass.at(-1).toggle();
  assert.deepEqual(cues, [], 'an extra selected tile blocks completion');
  other.toggle();
  assert.equal(other.selected, false);
  assert.deepEqual(cues, [], 'wait for the final tile animation');
  const staleCompletion = other.onComplete;
  grass[0].toggle();
  staleCompletion();
  assert.deepEqual(cues, [], 'a newer edit cancels the previous successful selection');
  grass[0].toggle();
  grass[0].onComplete();
  assert.deepEqual(cues, [
    ['sound', 'yippee'],
    ['animation', yippeeAnimation.key, layout.verificationBody, yippeeAnimation.durationMs],
  ]);
  grass[0].onComplete();
  assert.equal(cues.length, 2, 'a second completion cannot replay the celebration');
  finishAnimation(); // The challenge closes without an audio-completion event.
  assert.deepEqual(cues.at(-1), ['finish']);
});
