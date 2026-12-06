import assert from 'node:assert/strict';
import test from 'node:test';
import { rules, target } from '../src/fixtures.ts';
import { Run, TeacherRegister } from '../src/run.ts';

function assignmentRun() {
  const run = new Run();
  run.start(0);
  run.courseId = target.course;
  run.assignmentId = target.assignment;
  return run;
}

test('midnight during passive upload permits a separate late submission', () => {
  const run = assignmentRun();
  const uploadStart = rules.deadlineMs - rules.uploadMs / 2;
  run.selectFile(target.file, uploadStart);
  assert.equal(run.isLate(rules.deadlineMs), true);
  assert.equal(run.progress(rules.deadlineMs), 0.2);
  assert.equal(run.submit(rules.deadlineMs), null);
  const stalledAt = uploadStart + rules.uploadMs * rules.uploadSlowdownStart / rules.uploadSpeed + rules.uploadSlowdownMs;
  assert.equal(run.progress(stalledAt), 0.99);
  assert.equal(run.progress(stalledAt + rules.uploadStallMs - 1), 0.99);
  assert.equal(run.progress(stalledAt + rules.uploadStallMs), 1);
  assert.equal(run.result, null);
  const submittedAt = stalledAt + rules.uploadStallMs + 500;
  assert.deepEqual(run.submit(submittedAt), { elapsedMs: submittedAt, late: true });
});

test('midnight on ready screen uses final click time and cannot change the receipt', () => {
  const run = assignmentRun();
  run.selectFile(target.file, 0);
  const passiveUploadMs = rules.uploadMs * rules.uploadSlowdownStart / rules.uploadSpeed + rules.uploadSlowdownMs + rules.uploadStallMs;
  run.progress(passiveUploadMs);
  assert.equal(run.isLate(rules.deadlineMs - 1), false);
  const result = run.submit(rules.deadlineMs);
  assert.deepEqual(result, { elapsedMs: rules.deadlineMs, late: true });
  assert.equal(run.selectFile('old', rules.deadlineMs + 1), false);
  run.cancelUpload();
  assert.equal(run.selectedFileId, target.file);
  assert.equal(run.uploadedFileId, target.file);
  assert.equal(run.boost(rules.deadlineMs + 1), false);
  assert.equal(run.submit(rules.deadlineMs + 1), null);
  assert.equal(run.result, result);
  assert.equal(run.elapsed(rules.deadlineMs * 2), rules.deadlineMs);
});

test('storage read and write failures preserve a single session score and replay leaves it intact', () => {
  const unavailable = {
    getItem() { throw new Error('Read denied'); },
    setItem() { throw new Error('Quota exceeded'); },
  };
  const register = new TeacherRegister(unavailable);
  assert.deepEqual(register.rows, []);
  const run = assignmentRun();
  run.selectFile(target.file, 0);
  const passiveUploadMs = rules.uploadMs * rules.uploadSlowdownStart / rules.uploadSpeed + rules.uploadSlowdownMs + rules.uploadStallMs;
  run.progress(passiveUploadMs);
  run.submit(passiveUploadMs);
  assert.equal(register.save(run, '  A   Student  '), 'session');
  assert.equal(run.displayName, 'A Student');
  assert.equal(register.save(run, 'Duplicate'), 'duplicate');
  assert.equal(register.rows.length, 1);
  const replay = new Run();
  assert.equal(replay.startedAt, null);
  assert.equal(replay.displayName, '');
  assert.equal(replay.result, null);
  assert.equal(register.rows[0].name, 'A Student');
});

test('score imports reject malformed entries and treat names as capped plain text', () => {
  const data = [null, true, {}, { name: 'bad', elapsedMs: -1, late: false },
    { name: 'bad', elapsedMs: '50', late: false }, { name: '  ', elapsedMs: 1, late: false },
    { name: '<script>alert(1)</script>', elapsedMs: 10, late: false }];
  const register = new TeacherRegister({ getItem: () => JSON.stringify(data), setItem() {} });
  assert.deepEqual(register.rows, [{ name: '<script>alert(1)</sc', elapsedMs: 10, late: false }]);
  assert.equal(register.rows[0].name.length, rules.nameLimit);
});
