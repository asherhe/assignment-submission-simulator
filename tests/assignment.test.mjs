import assert from 'node:assert/strict';
import test from 'node:test';
import { target } from '../src/fixtures.ts';
import { Run } from '../src/run.ts';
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
