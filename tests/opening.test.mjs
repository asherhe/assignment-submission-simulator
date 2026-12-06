import assert from 'node:assert/strict';
import test from 'node:test';
import { artSlot, titleArt } from '../src/art-map.ts';
import { canvasBounds, layout } from '../src/layout.ts';
import { clock24 } from '../src/run.ts';
import { drawView } from '../src/views.ts';

test('the title draws both canvas layers and floats only the start prompt in a 4:5 loop', () => {
  const layers = [];
  const tweens = [];
  const tick = drawView({ beat: 'title' }, {
    image(slot) {
      const [x, y] = slot.bounds;
      const layer = { slot, x, y, setPosition(x, y) { this.x = x; this.y = y; } };
      layers.push(layer);
      return layer;
    },
    tween: config => tweens.push(config),
  });
  assert.equal(tick, undefined); // Only player input advances the title.
  assert.deepEqual(layers.map(({ slot }) => slot), [titleArt.base, titleArt.start]);
  for (const { slot } of layers) assert.deepEqual(slot.bounds, canvasBounds);
  assert.equal(tweens.length, 1);
  const [float] = tweens;
  assert.equal(float.duration, 9000);
  assert.equal(float.repeat, -1);
  assert.equal(float.ease, 'Linear');
  const turn = 2 * Math.PI;
  assert.equal(float.phase, turn);
  const [base, start] = layers;
  const at = phase => {
    float.targets.phase = phase;
    float.onUpdate();
    assert.deepEqual([base.x, base.y], [0, 0]);
    return { x: start.x, y: start.y };
  };
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);
  const first = at(Math.PI / 8);
  near(first.x, 18);
  near(at(Math.PI / 20).y, 10);
  near(at(Math.PI / 8 + turn / 4).x, first.x);
  near(at(Math.PI / 8 + turn / 5).y, first.y);
  assert.ok(Math.abs(at(Math.PI / 8 + turn / 5).x - first.x) > 1);
  assert.ok(Math.abs(at(Math.PI / 8 + turn / 4).y - first.y) > 1);
});

test('opening notifications slide in from offscreen and stack before the reaction and login', () => {
  const images = [];
  const transitions = [];
  const tweens = [];
  const pending = [];
  const cues = [];
  const clock = [];
  const game = {
    beat: 'intro', go: beat => transitions.push(beat),
    effects: { play: key => cues.push(key) },
    showClock: elapsed => clock.push(clock24(elapsed)),
  };
  const ui = {
    image: ({ asset, bounds: [x, y] }, fit) => {
      images.push(fit ? [asset, fit] : asset);
      return {
        x, y, visible: true, crop: [],
        setVisible(value) { this.visible = value; return this; },
        setCrop(...rect) { this.crop = rect; return this; },
      };
    },
    tween: config => tweens.push(config),
    after(ms, callback) {
      const timer = { ms, callback, remaining: ms, getRemaining() { return this.remaining; } };
      pending.push(timer);
      return timer;
    },
  };
  const next = () => pending.shift().callback();

  const tickIntro = drawView(game, ui);
  assert.deepEqual(images, ['default-page', 'browser-frame']);
  assert.equal(pending.length, 3);
  const [first, second, reaction] = pending.map(({ ms }) => ms);
  assert.ok(0 < first && first < second && second < reaction);
  const reactionTimer = pending[2];
  tickIntro(0);
  reactionTimer.remaining -= second;
  tickIntro(0); // The cutscene timer, not the gameplay clock, controls the preview.
  assert.deepEqual(clock, ['23:59:24', '23:59:26']);
  assert.deepEqual(cues, []);
  const [, upperY] = artSlot('notification-1').bounds;
  const [leftX, bottomY, , height] = artSlot('notification-2').bounds;
  const right = layout.notificationEntryX;
  next();
  assert.deepEqual(images.slice(2), ['notification-1']);
  assert.deepEqual(cues, ['notification']);
  assert.equal(tweens.length, 1);
  const [firstSlide] = tweens;
  const firstCard = firstSlide.targets;
  assert.equal(firstSlide.ease, 'Cubic.Out');
  assert.equal(firstSlide.x, leftX);
  assert.ok(firstSlide.duration > 0 && first + firstSlide.duration < second);
  assert.deepEqual([firstCard.x, firstCard.y, firstCard.visible], [right, bottomY, false]);
  firstCard.x -= 50;
  firstSlide.onUpdate();
  assert.equal(firstCard.visible, true);
  assert.deepEqual(firstCard.crop, [0, 0, 50, height]);
  firstCard.x = firstSlide.x;
  firstSlide.onComplete();
  assert.deepEqual(firstCard.crop, []);
  next();
  assert.deepEqual(images.slice(2), ['notification-1', 'notification-2']);
  assert.deepEqual(cues, ['notification', 'notification']);
  assert.equal(tweens.length, 3);
  const [, secondSlide, pushUp] = tweens;
  const secondCard = secondSlide.targets;
  assert.deepEqual([secondCard.x, secondCard.y, secondCard.visible], [right, bottomY, false]);
  assert.deepEqual([secondSlide.x, secondSlide.ease, secondSlide.duration], [leftX, firstSlide.ease, firstSlide.duration]);
  assert.equal(pushUp.targets, firstCard);
  assert.equal(firstCard.y, bottomY);
  assert.equal(pushUp.y, upperY);
  assert.ok(pushUp.duration > 0 && second + Math.max(pushUp.duration, secondSlide.duration) < reaction);
  assert.deepEqual(transitions, []);
  next();
  assert.deepEqual(transitions, ['reaction']);

  game.beat = 'reaction';
  assert.equal(drawView(game, ui), undefined); // No preview when the laptop is offscreen.
  assert.deepEqual(images.at(-1), ['intro-reaction', 'cover']);
  assert.deepEqual(cues, ['notification', 'notification', 'reaction']);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].ms, 1_800);
  next();
  assert.deepEqual(transitions, ['reaction', 'login']);
});

test('the standalone Login button is grey and inactive only while the password field is empty', () => {
  const button = { asset: 'portal-login-button' };
  const field = { value: '' };
  const attempts = [];
  const enabledStates = [];
  let options;
  let login;
  drawView({ beat: 'login', confirmPassword: value => attempts.push(value) }, {
    image: slot => slot.asset === button.asset ? button : undefined,
    hit(bounds, action, config) {
      if (bounds !== layout.login) return;
      assert.equal(config.buttonImage, button);
      assert.equal(config.paintedOn, undefined);
      return (login = {
        activate: () => { if (config.enabled()) action(); },
        refresh: () => enabledStates.push(config.enabled()),
      });
    },
    passwordField: (_bounds, config) => { options = config; return field; },
  });
  assert.equal(options.maxLength, 64);
  assert.deepEqual(enabledStates, [false]);
  options.enter();
  login.activate();
  assert.deepEqual(attempts, []);

  field.value = 'example!';
  options.input();
  options.enter();
  login.activate();
  assert.deepEqual(enabledStates, [false, true]);
  assert.deepEqual(attempts, ['example!', 'example!']);

  field.value = '';
  options.input();
  options.enter();
  login.activate();
  assert.deepEqual(enabledStates, [false, true, false]);
  assert.equal(attempts.length, 2);
});

test('the wrong-password layer is visible only while the retained field is marked invalid', () => {
  const visible = [];
  let invalid = null;
  const field = { value: 'still typed', getAttribute: name => name === 'aria-invalid' ? invalid : null };
  const tick = drawView({ beat: 'login' }, {
    image(slot) {
      if (slot.asset !== 'portal-login-incorrect') return;
      return { setVisible(value) { visible.push(value); return this; } };
    },
    hit: () => ({ refresh() {} }),
    passwordField: () => field,
  });
  assert.deepEqual(visible, [false]);
  invalid = 'true';
  tick(0);
  assert.deepEqual(visible, [false, true]);
  assert.equal(field.value, 'still typed');
  invalid = null;
  tick(0);
  assert.deepEqual(visible, [false, true, false]);
});
