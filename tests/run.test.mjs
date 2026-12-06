import assert from 'node:assert/strict';
import test from 'node:test';
import { account, files, rules, target, verificationPhotos } from '../src/fixtures.ts';
import { clock, clock24, duration, Run, TeacherRegister } from '../src/run.ts';

function onAssignment(start = 100) {
  const run = new Run();
  run.start(start);
  run.assignmentId = target.assignment;
  return run;
}

test('every nonempty password gets a CAPTCHA, but only a correct password passes after solving it', () => {
  const run = new Run();
  assert.equal(run.beginVerification(''), false);
  assert.equal(run.completeVerification(), false);
  assert.equal(run.beginVerification('wrong'), true);
  assert.equal(run.completeVerification(), false);
  assert.equal(run.beginVerification(account.password), true);
  assert.equal(run.completeVerification(), true);
  assert.equal(run.completeVerification(), false, 'the completed attempt cannot be reused');
  assert.equal(run.beginVerification(account.password), true);
  run.cancelVerification();
  assert.equal(run.completeVerification(), false, 'backing out discards the attempt');
});

test('the shared clock starts once, crosses midnight and freezes on final submit', () => {
  const run = new Run();
  assert.equal(clock(run.elapsed(75)), '11:59:30 PM');
  assert.equal(clock24(run.elapsed(75)), '23:59:30');
  run.start(100);
  run.start(500);
  run.assignmentId = target.assignment;
  run.selectFile(target.file, 100);
  const slowdownAt = 100 + rules.uploadMs * rules.uploadSlowdownStart / rules.uploadSpeed;
  assert.equal(run.progress(slowdownAt), rules.uploadSlowdownStart);
  const halfwayThroughSlowdown = slowdownAt + rules.uploadSlowdownMs / 2;
  assert.equal(run.progress(halfwayThroughSlowdown), rules.uploadSlowdownStart + (0.99 - rules.uploadSlowdownStart) * 0.75);
  assert.equal(run.submit(halfwayThroughSlowdown), null);
  const uploadReadyAt = slowdownAt + rules.uploadSlowdownMs;
  assert.equal(run.progress(uploadReadyAt), 0.99);
  assert.equal(run.progress(uploadReadyAt + rules.uploadStallMs - 1), 0.99);
  assert.equal(run.progress(uploadReadyAt + rules.uploadStallMs), 1);
  assert.equal(clock(run.elapsed(100 + rules.deadlineMs - 1)), '11:59:59 PM');
  assert.equal(clock24(run.elapsed(100 + rules.deadlineMs - 1)), '23:59:59');
  assert.equal(clock(run.elapsed(100 + rules.deadlineMs)), '12:00:00 AM');
  assert.equal(clock24(run.elapsed(100 + rules.deadlineMs)), '00:00:00');
  assert.equal(run.isLate(100 + rules.deadlineMs - 1), false);
  assert.deepEqual(run.submit(100 + rules.deadlineMs), { elapsedMs: rules.deadlineMs, late: true });
  assert.equal(run.elapsed(999_999), rules.deadlineMs);
  assert.equal(run.submit(999_999), null);
  assert.equal(duration(62_314), '1:02.314');
});

test('wrong files and canceled uploads cannot be submitted, and boosts clamp at completion', () => {
  const run = onAssignment();
  assert.equal(run.selectFile('old', 100), false);
  assert.equal(run.selectedFileId, null);
  assert.equal(run.progress(20_000), 0);
  assert.equal(run.submit(20_000), null);
  assert.equal(run.selectFile(target.file, 20_000), true);
  assert.equal(run.boost(20_000), true);
  assert.equal(run.progress(20_000), rules.boostMs * rules.uploadSpeed / rules.uploadMs);
  assert.equal(run.selectFile('old', 20_000), false);
  assert.equal(run.selectedFileId, target.file);
  assert.equal(run.progress(20_000), rules.boostMs * rules.uploadSpeed / rules.uploadMs);
  run.cancelUpload();
  assert.equal(run.selectedFileId, null);
  assert.equal(run.submit(50_000), null);
  run.selectFile(target.file, 25_000);
  const rampMs = rules.uploadMs * rules.uploadSlowdownStart / rules.uploadSpeed + rules.uploadSlowdownMs;
  for (let i = 0; i < Math.ceil(rampMs / rules.boostMs); i++) run.boost(25_000);
  assert.equal(run.progress(25_000), 0.99);
  assert.equal(run.boost(25_000), false);
  assert.equal(run.progress(25_000 + rules.uploadStallMs - 1), 0.99);
  assert.equal(run.progress(25_000 + rules.uploadStallMs), 1);
  assert.equal(run.result, null);
  assert.equal(run.submit(25_000 + rules.uploadStallMs)?.late, false);
});

test('photo verification uses every supplied photo and the painted intended file is unique', () => {
  const assets = new Set(verificationPhotos.map(photo => photo.asset));
  assert.equal(verificationPhotos.length, 9);
  assert.equal(verificationPhotos.filter(photo => photo.grass).length, 5);
  assert.deepEqual([...assets].sort(), ['clear-1', 'clear-2', 'clear-3', 'clear-4', 'grass-1', 'grass-2', 'grass-3', 'grass-4', 'grass-5']);
  assert.equal(files.filter(file => file.id === target.file).length, 1);
  assert.equal(files.find(file => file.id === target.file).name, target.filename);
  const latest = [...files].sort((a, b) => b.modified.localeCompare(a.modified))[0];
  assert.equal(latest.id, target.file);
});

test('the register handles corrupt storage, ranks scores, caps the list, and prevents duplicates', () => {
  let data = '{broken';
  const store = { getItem: () => data, setItem: (_key, value) => { data = value; } };
  const register = new TeacherRegister(store);
  assert.deepEqual(register.rows, []);
  const late = onAssignment(0);
  late.result = { elapsedMs: 120_000, late: true };
  const early = onAssignment(0);
  early.result = { elapsedMs: 100_000, late: false };
  assert.equal(register.save(late, 'Late'), 'saved');
  assert.equal(register.save(early, '  '), 'empty');
  assert.equal(register.save(early, '  Fast    Fox  '), 'saved');
  assert.equal(register.save(early, 'Duplicate'), 'duplicate');
  assert.deepEqual(new TeacherRegister(store).rows.map((row) => row.name), ['Fast Fox', 'Late']);
  for (let i = 0; i < 25; i++) {
    const run = new Run();
    run.result = { elapsedMs: i * 1000, late: false };
    register.save(run, `Student ${i}`);
  }
  assert.equal(register.rows.length, rules.scoreLimit);
  assert.equal(register.rows[0].name, 'Student 0');
  assert.equal(register.rows.at(-1).name, 'Student 19');
  const inMemory = new TeacherRegister(undefined);
  assert.equal(inMemory.save(new Run(), 'Unfinished'), 'unfinished');
  const replay = new Run();
  replay.result = { elapsedMs: 300, late: false };
  assert.equal(inMemory.save(replay, 'Session'), 'session');
});
