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
    hit() {},
    progress: () => ({ set() {} }),
  });
  return layers[0];
}

test('the assignment page shows the filename only after the correct file is selected', () => {
  const run = new Run();
  assert.equal(assignmentArt(run), 'portal-assignment-blank');
  assert.equal(run.selectFile('wrong', 0), false);
  assert.equal(assignmentArt(run), 'portal-assignment-blank');
  assert.equal(run.selectFile(target.file, 0), true);
  assert.equal(assignmentArt(run), 'portal-assignment');
  run.cancelUpload();
  assert.equal(assignmentArt(run), 'portal-assignment-blank');
});

for (const late of [false, true]) {
  test(`a valid ${late ? 'late' : 'on-time'} submission shows its frozen in-game clock time`, () => {
    const run = new Run();
    run.start(0);
    run.assignmentId = target.assignment;
    run.selectFile(target.file, 0);
    let now = 0;
    const messages = [];
    let submit;
    const game = { beat: 'assignment', run, now: () => now, showSubmission: (message) => messages.push(message) };
    const ui = {
      image() {},
      progress: () => ({ set() {} }),
      hit(bounds, action) { if (bounds === layout.submit) submit = action; },
    };
    const tick = drawView(game, ui);
    submit();
    assert.deepEqual(messages, [], 'an unfinished upload cannot show a result');
    const rampMs = rules.uploadMs * rules.uploadSlowdownStart / rules.uploadSpeed + rules.uploadSlowdownMs;
    for (let i = 0; i < Math.ceil(rampMs / rules.boostMs); i++) run.boost(now);
    now = rules.uploadStallMs;
    tick(now);
    assert.deepEqual(messages, [], 'upload completion is not a submission');
    now = rules.deadlineMs + (late ? 2_000 : -1);
    tick(now);
    submit();
    const message = `you submitted${late ? ' late' : ''} on ${clock24(now)}`;
    assert.deepEqual(messages, [message]);
    now += 5_000;
    submit();
    assert.deepEqual(messages, [message], 'repeated submits do not redraw or change the result');
    drawView(game, ui);
    assert.deepEqual(messages, [message, message], 'redrawing keeps the original time');
  });
}
