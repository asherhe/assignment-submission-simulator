import assert from 'node:assert/strict';
import test from 'node:test';
import { artSlot, titleArt } from '../src/art-map.ts';
import { backInEaseOut } from '../src/easing.ts';
import { canvasBounds, layout, size } from '../src/layout.ts';
import { clock24 } from '../src/run.ts';
import { drawTitle } from '../src/title.ts';
import { drawView } from '../src/views.ts';

function captureTitle(draw) {
  const layers = [];
  const tweens = [];
  const tick = draw({
    image(slot) {
      const [x, y] = slot.bounds;
      const layer = {
        slot, x, y, visible: true, alpha: 1, scale: 1, angle: 0, originX: 0, originY: 0,
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setName(value) { this.name = value; return this; },
        setVisible(value) { this.visible = value; return this; },
        setDisplayOrigin(x, y) { this.originX = x; this.originY = y; return this; },
        setScale(value) { this.scale = value; return this; },
        setAngle(value) { this.angle = value; return this; },
        setAlpha(value) { this.alpha = value; return this; },
      };
      layers.push(layer);
      return layer;
    },
    tween: config => tweens.push(config),
  });
  return { layers, tweens, tick };
}

test('the title starts with the graphic and reveals the four text layers in order', () => {
  const { layers, tweens, tick } = captureTitle(ui => drawView({ beat: 'title' }, ui));
  assert.equal(tick, undefined); // Only player input advances the title.
  assert.deepEqual(layers.map(({ slot }) => slot), Object.values(titleArt));
  for (const { slot } of layers) assert.deepEqual(slot.bounds, canvasBounds);
  const [base, assignment, submission, simulator, start] = layers;
  assert.deepEqual([base.x, base.y], [0, 0]);
  const [assignmentLeft, , assignmentWidth] = titleArt.assignment.inkBounds;
  assert.ok(assignment.x + assignmentLeft + assignmentWidth <= 0);
  assert.ok(submission.x + titleArt.submission.inkBounds[0] >= size.width);
  assert.ok(start.y + titleArt.start.inkBounds[1] >= size.height);
  assert.equal(simulator.alpha, 0);
  assert.ok(simulator.scale > 1);
  assert.notEqual(simulator.angle, 0);
  const [sx, sy, sw, sh] = titleArt.simulator.inkBounds;
  assert.deepEqual([simulator.originX, simulator.originY], [sx + sw / 2, sy + sh / 2]);

  assert.equal(tweens.length, 5);
  const [left, right, spin, up] = tweens;
  assert.equal(spin.targets, simulator);
  for (const slide of [left, right, up]) {
    assert.equal(slide.ease, 'Back.Out');
    assert.ok(slide.easeParams[0] > 0.85);
  }
  assert.equal(left.x, 0);
  assert.equal(right.x, 0);
  assert.ok(0 < left.delay && left.delay < right.delay && right.delay < left.delay + left.duration);
  assert.ok(right.delay < spin.delay && spin.delay < right.delay + right.duration);
  assert.deepEqual([spin.scaleX, spin.scaleY, spin.angle, spin.alpha], [1, 1, 0, 1]);
  assert.ok(spin.delay + spin.duration < up.delay);
  assert.equal(up.y, start.slot.bounds[1]);
  assert.equal(start.visible, false);
  up.onStart();
  assert.equal(start.visible, true);
});

test('title entrances follow the music position, with Simulator and the prompt one beat earlier', () => {
  let musicTime = 900; // The track can already be playing when the title appears.
  const { layers, tweens, tick } = captureTitle(ui => drawView({ beat: 'title', readMusicTime: () => musicTime }, ui));
  tick(0);
  assert.equal(tweens.length, 1); // Only drift is running so far.
  const beat = index => 265 + index * 60_000 / 127;
  const cues = [2, 3, 4, 6];
  for (const [i, index] of cues.entries()) {
    musicTime = beat(index) - 1;
    tick(musicTime - 900);
    assert.equal(tweens.length, 1 + i);
    musicTime = beat(index) + 1;
    tick(musicTime - 900);
    assert.equal(tweens.length, 2 + i);
  }
  const [, assignment, submission, simulator, prompt] = tweens;
  assert.equal(assignment.x, 0);
  assert.equal(submission.x, 0);
  assert.equal(simulator.targets, layers[3]);
  assert.equal(prompt.y, 0);
});

test('title entrances keep their stagger when playback is unavailable', () => {
  const { tweens, tick } = captureTitle(ui => drawTitle(ui, false, () => undefined));
  tick(1000);
  tick(1179);
  assert.equal(tweens.length, 1);
  tick(1180);
  const [, assignment, submission, simulator, prompt] = tweens;
  assert.equal(assignment.delay, 0);
  assert.equal(submission.delay, 180);
  assert.ok(Math.abs(simulator.delay - (960 - 60_000 / 127)) < 1e-9);
  assert.ok(Math.abs(prompt.delay - (2020 - 60_000 / 127)) < 1e-9);
});

test('the start prompt drifts before, during, and after its entrance without resetting', () => {
  const { layers, tweens } = captureTitle(ui => drawTitle(ui, false));
  const start = layers.at(-1);
  const [entrance, float] = tweens.slice(-2);
  assert.equal(float.duration, 6000);
  assert.equal(float.delay ?? 0, 0);
  assert.equal(float.repeat, -1);
  assert.equal(float.ease, 'Linear');
  const turn = 2 * Math.PI;
  assert.equal(float.phase, turn);
  const at = phase => {
    float.targets.phase = phase;
    float.onUpdate();
    return { x: start.x, y: start.y };
  };
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);
  const closestToCanvas = at(5 * Math.PI / 16);
  near(closestToCanvas.y + titleArt.start.inkBounds[1], size.height);
  const sample = Math.PI / 6;
  const waiting = at(sample);
  near(waiting.x, 8);

  const slideStart = entrance.targets.y;
  const slideMid = (slideStart + entrance.y) / 2;
  entrance.targets.y = slideMid;
  entrance.onUpdate();
  near(start.x, waiting.x);
  near(start.y - waiting.y, slideMid - slideStart);
  near(at(Math.PI / 16).y, slideMid + 5);

  const lastSlideFrame = at(sample);
  entrance.targets.y = entrance.y;
  entrance.onUpdate();
  near(start.x, lastSlideFrame.x);
  near(start.y - lastSlideFrame.y, entrance.y - slideMid);
  near(at(Math.PI / 16).y, entrance.y + 5);
  const first = at(sample);
  near(at(sample + turn / 3).x, first.x);
  near(at(sample + turn / 4).y, first.y);
  assert.ok(Math.abs(at(sample + turn / 4).x - first.x) > 1);
  assert.ok(Math.abs(at(sample + turn / 3).y - first.y) > 1);
});

test('the title words drift out of phase on the same loop, including during their entrances', () => {
  const { layers, tweens } = captureTitle(ui => drawTitle(ui, false));
  const [base, ...words] = layers.slice(0, 4);
  const slides = tweens.slice(0, 2);
  const float = tweens.at(-1);
  const at = phase => {
    float.targets.phase = phase;
    float.onUpdate();
    return words.map(({ x, y, originX, originY }, i) => [x - (slides[i]?.targets.x ?? originX), y - originY]);
  };
  const phase = Math.PI / 7;
  const waiting = at(phase);
  for (const slide of slides) {
    slide.targets.x = (slide.targets.x + slide.x) / 2;
    slide.onUpdate();
  }
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9);
  for (const [i, word] of words.slice(0, 2).entries()) {
    near(word.x - slides[i].targets.x, waiting[i][0]);
    near(word.y, waiting[i][1]);
  }
  const during = at(phase + 0.2);
  for (const slide of slides) {
    slide.targets.x = slide.x;
    slide.onUpdate();
  }
  const settled = at(phase);
  const nextLoop = at(phase + float.phase);
  for (const [i, [x, y]] of settled.entries()) {
    near(x, waiting[i][0]);
    near(y, waiting[i][1]);
    near(x, nextLoop[i][0]);
    near(y, nextLoop[i][1]);
    assert.ok(Math.abs(x) <= 4 && Math.abs(y) <= 2.5);
    assert.ok(Math.abs(x - during[i][0]) > 0.1 && Math.abs(y - during[i][1]) > 0.1);
    for (const [otherX, otherY] of settled.slice(i + 1)) {
      assert.ok(Math.hypot(x - otherX, y - otherY) > 0.1);
    }
  }
  assert.deepEqual([base.x, base.y], [0, 0]);
});

test('reduced motion shows the full title without entrance or floating tweens', () => {
  const { layers, tweens } = captureTitle(ui => drawTitle(ui, true));
  assert.deepEqual(layers.map(({ slot }) => slot), Object.values(titleArt));
  for (const layer of layers) assert.deepEqual([layer.x, layer.y, layer.alpha, layer.scale, layer.angle], [0, 0, 1, 1, 0]);
  assert.deepEqual(tweens, []);
});

test('opening notifications slide in from offscreen and stack before the reaction, lock-in, and login', () => {
  const images = [];
  const transitions = [];
  const tweens = [];
  const pending = [];
  const cues = [];
  const clock = [];
  const framing = [];
  const portraitAlpha = [];
  const game = {
    beat: 'intro', go: beat => transitions.push(beat),
    effects: { play: key => cues.push(key) },
    showClock: elapsed => clock.push(clock24(elapsed)),
    frameReaction: (_ui, pan, zoom) => framing.push([pan, zoom]),
  };
  const ui = {
    image: ({ asset, bounds: [x, y] }, fit) => {
      images.push(fit ? [asset, fit] : asset);
      return {
        x, y, visible: true, crop: [],
        setVisible(value) { this.visible = value; return this; },
        setCrop(...rect) { this.crop = rect; return this; },
        setAlpha(value) { portraitAlpha.push(value); return this; },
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

  const leadInMs = 1_200;
  const tickIntro = drawView(game, ui, leadInMs);
  assert.deepEqual(images, ['default-page', 'browser-frame']);
  assert.equal(pending.length, 3);
  const [first, second, reaction] = pending.map(({ ms }) => ms);
  assert.ok(leadInMs < first && first < second && second < reaction);
  const reactionTimer = pending[2];
  tickIntro(0);
  reactionTimer.remaining -= leadInMs;
  tickIntro(0);
  reactionTimer.remaining -= second - leadInMs;
  tickIntro(0); // The cutscene timer, not the gameplay clock, controls the preview.
  assert.deepEqual(clock, ['23:59:21', '23:59:22', '23:59:24']);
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
  const tickReaction = drawView(game, ui);
  assert.deepEqual(images.at(-1), ['intro-reaction', 'cover']);
  assert.equal(pending.length, 1);
  const cut = pending[0];
  const cameraMs = 1_000, peakMs = 285, fadeMs = 1_000;
  assert.equal(cut.ms, cameraMs + peakMs + fadeMs);
  const at = elapsed => { cut.remaining = cut.ms - elapsed; tickReaction(0); };
  at(0);
  assert.deepEqual(framing.at(-1), [0, 0]);
  at(cameraMs / 4);
  const [earlyPan, pullback] = framing.at(-1);
  assert.equal(earlyPan, 1 / 16);
  assert.ok(pullback < 0); // The zoom is already pulling back while the pan starts.
  at(cameraMs / 2);
  const [midPan, midZoom] = framing.at(-1);
  assert.equal(midPan, 0.5);
  assert.ok(midZoom > 0 && midZoom < 1);
  assert.equal(clock.at(-1), '23:59:26');
  at(3 * cameraMs / 4);
  const [latePan, lateZoom] = framing.at(-1);
  assert.equal(latePan, 15 / 16);
  assert.ok(lateZoom > backInEaseOut(0.75, 1.4) && lateZoom < 1);
  let previousZoom = lateZoom;
  for (const t of [0.8, 0.85, 0.9, 0.95, 0.99]) {
    at(cameraMs * t);
    const [, zoom] = framing.at(-1);
    assert.ok(zoom >= previousZoom && zoom <= 1);
    assert.ok(backInEaseOut(t, 1.4, 1) <= 1); // Even a lower power cannot overshoot.
    previousZoom = zoom;
  }
  assert.deepEqual(portraitAlpha, [0]);
  assert.deepEqual(cues, ['notification', 'notification']);

  at(cameraMs);
  assert.deepEqual(framing.at(-1), [1, 1]);
  assert.deepEqual(cues, ['notification', 'notification', 'reaction']);
  assert.equal(portraitAlpha.at(-1), 0);
  at(cameraMs + peakMs);
  assert.equal(portraitAlpha.at(-1), 0.5);
  at(cameraMs + peakMs + fadeMs / 2);
  assert.equal(portraitAlpha.at(-1), 0.25);
  at(cut.ms - 1);
  assert.ok(portraitAlpha.at(-1) > 0 && portraitAlpha.at(-1) < 0.001);
  assert.equal(clock.at(-1), '23:59:28');
  next();
  assert.equal(portraitAlpha.at(-1), 0);
  assert.deepEqual(transitions, ['reaction', 'lock-in']);

  game.beat = 'lock-in';
  assert.equal(drawView(game, ui), undefined);
  assert.deepEqual(images.at(-1), ['intro-lock-in', 'cover']);
  assert.deepEqual(cues, ['notification', 'notification', 'reaction', 'lock-in']);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].ms, 1_500);
  next();
  assert.deepEqual(transitions, ['reaction', 'lock-in', 'login']);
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
