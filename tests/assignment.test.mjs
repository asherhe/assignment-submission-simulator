import assert from 'node:assert/strict';
import test from 'node:test';
import { rules, target } from '../src/fixtures.ts';
import { layout } from '../src/layout.ts';
import { clock24, Run } from '../src/run.ts';
import { drawView } from '../src/views.ts';

function assignmentArt(run) {
  const layers = [];
  drawView({ beat: 'assignment', run, now: () => 0 }, {
    image: ({ asset }) => layers.push(asset),
    hit: () => ({ refresh() {} }),
    progress: () => ({ set() {} }),
  });
  return layers;
}

test('the assignment page keeps its base and overlays the upload art only for the correct file', () => {
  const run = new Run();
  const baseLayers = ['portal-assignment-base', 'browser-frame'];
  assert.deepEqual(assignmentArt(run), baseLayers);
  assert.equal(run.selectFile('wrong', 0), false);
  assert.deepEqual(assignmentArt(run), baseLayers);
  assert.equal(run.selectFile(target.file, 0), true);
  assert.deepEqual(assignmentArt(run), ['portal-assignment-base', 'portal-assignment-upload', 'browser-frame']);
  run.cancelUpload();
  assert.deepEqual(assignmentArt(run), baseLayers);
});

test('Submit stays grey with no file and through the 99% pause, then enables at 100%', () => {
  const run = new Run();
  run.start(0);
  run.assignmentId = target.assignment;
  const game = { beat: 'assignment', run, now: () => 0, effects: { play() {} } };
  const states = [];
  const fills = [];
  const render = () => drawView(game, {
    image: slot => slot,
    progress(art, bounds) {
      assert.equal(art.asset, 'portal-assignment-progbar');
      assert.equal(bounds, layout.progress);
      return { set: value => fills.push(value) };
    },
    hit(bounds, _action, config) {
      if (bounds !== layout.submit) return;
      assert.equal(config.paintedOn.asset, 'portal-assignment-base');
      return { refresh: () => states.push(config.enabled()) };
    },
  });
  render();
  run.selectFile(target.file, 0);
  const tick = render();
  const pauseAt = rules.uploadTransferMs;
  tick(pauseAt);
  tick(pauseAt + rules.uploadStallMs - 1);
  tick(pauseAt + rules.uploadStallMs);
  assert.deepEqual(fills, [0, 0, 0, 0.99, 1]);
  assert.deepEqual(states, [false, false, false, false, true]);
});

test('clicking the bar can deliver a packet, then the fill animates linearly and holds', () => {
  const run = new Run(() => 0.99);
  run.selectFile(target.file, 0);
  let clickBar;
  let shown;
  const game = { beat: 'assignment', run, now: () => 0 };
  const tick = drawView(game, {
    image() {},
    hit(bounds, action) {
      if (bounds === layout.progress) clickBar = action;
      return { refresh() {} };
    },
    progress: () => ({ set(value) { shown = value; } }),
  });
  assert.equal(shown, 0);
  clickBar();
  assert.equal(run.progress(0), 0);
  clickBar();
  const packet = run.progress(0);
  assert.ok(packet > 0);
  tick(0);
  assert.equal(shown, 0);
  tick(rules.uploadPacketTweenMs / 2);
  assert.equal(shown, packet / 2);
  tick(rules.uploadPacketTweenMs);
  assert.equal(shown, packet);
  tick(rules.uploadPacketTweenMs + 100);
  assert.equal(shown, packet);
});

test('the bell plays once per upload when the bar first displays 100%', () => {
  const run = new Run();
  const cues = [];
  let label;
  let now = 0;
  const game = { beat: 'assignment', run, now: () => now, effects: { play: key => cues.push([key, label]) } };
  const ui = {
    image() {},
    hit: () => ({ refresh() {} }),
    progress: () => ({ set(_value, text) { label = text; } }),
  };
  const rampMs = rules.uploadTransferMs;
  const finishMs = rampMs + rules.uploadStallMs;
  run.selectFile(target.file, now);
  const tick = drawView(game, ui);
  tick(rampMs);
  tick(finishMs - 1);
  assert.equal(label, '99%');
  assert.deepEqual(cues, []);
  tick(finishMs);
  tick(finishMs + 1);
  now = finishMs + 2;
  drawView(game, ui);
  assert.deepEqual(cues, [['upload-complete', '100%']]);

  run.selectFile(target.file, now);
  const tickNextUpload = drawView(game, ui);
  now += finishMs;
  run.boost(now); // The click can finish the upload before the next frame.
  tickNextUpload(now);
  assert.deepEqual(cues, [['upload-complete', '100%'], ['upload-complete', '100%']]);
});

for (const late of [false, true]) {
  test(`a valid ${late ? 'late' : 'on-time'} submission shows its frozen clock time and plays its result sound once`, () => {
    const run = new Run();
    run.start(0);
    run.assignmentId = target.assignment;
    run.selectFile(target.file, 0);
    let now = 0;
    const screens = [];
    const sounds = [];
    let submit;
    const game = {
      beat: 'assignment', run, now: () => now,
      effects: { play: key => sounds.push([key, screens.length]) },
      showSubmission: (message, late) => screens.push({ message, late }),
    };
    const ui = {
      image() {},
      progress: () => ({ set() {} }),
      hit(bounds, action) {
        if (bounds !== layout.submit) return;
        submit = action;
        return { refresh() {} };
      },
    };
    const tick = drawView(game, ui);
    submit();
    assert.deepEqual(screens, [], 'an unfinished upload cannot show a result');
    assert.deepEqual(sounds, []);
    const rampMs = rules.uploadTransferMs;
    for (let i = 0; i < Math.ceil(rampMs / rules.boostMs); i++) run.boost(now);
    now = rules.uploadStallMs;
    tick(now);
    assert.deepEqual(screens, [], 'upload completion is not a submission');
    assert.deepEqual(sounds, [['upload-complete', 0]]);
    now = rules.deadlineMs + (late ? 2_000 : -1);
    tick(now);
    submit();
    const expected = { message: `you submitted${late ? ' late' : ''} on ${clock24(now)}`, late };
    assert.deepEqual(screens, [expected]);
    const expectedSounds = [['upload-complete', 0], [late ? 'aaauuuughh' : 'yippee', 1]];
    assert.deepEqual(sounds, expectedSounds, 'the cue starts when the result is shown');
    now += 5_000;
    submit();
    assert.deepEqual(screens, [expected], 'repeated submits do not redraw or change the result');
    drawView(game, ui);
    assert.deepEqual(screens, [expected, expected], 'redrawing keeps the original time');
    assert.deepEqual(sounds, expectedSounds, 'resubmission and redraw do not replay the result cue');
  });
}
