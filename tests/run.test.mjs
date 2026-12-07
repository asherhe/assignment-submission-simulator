import assert from 'node:assert/strict';
import test from 'node:test';
import { account, files, rules, target, verificationPhotos } from '../src/fixtures.ts';
import { clock, clock24, duration, Run, TeacherRegister } from '../src/run.ts';

function onAssignment(start = 100, random = () => 0.99) {
  const run = new Run(random);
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
  assert.equal(clock(run.elapsed(75)), '11:59:15 PM');
  assert.equal(clock24(run.elapsed(75)), '23:59:15');
  run.start(100);
  run.start(500);
  run.assignmentId = target.assignment;
  run.selectFile(target.file, 100);
  assert.equal(rules.deadlineMs, 45_000);
  const uploadReadyAt = 100 + rules.uploadTransferMs;
  assert.equal(run.progress(uploadReadyAt), 0.99);
  assert.equal(run.submit(uploadReadyAt), null);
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

function observedPackets(run) {
  const packets = [];
  let lastTime = 0;
  let lastProgress = run.progress(0);
  for (let now = 1; now <= rules.uploadTransferMs; now++) {
    const progress = run.progress(now);
    if (progress === lastProgress) continue;
    packets.push({ atMs: now, gap: now - lastTime, size: progress - lastProgress, progress });
    lastTime = now;
    lastProgress = progress;
  }
  return packets;
}

test('without skips, upload packets get smaller and arrive farther apart as the bar approaches 99%', () => {
  const run = onAssignment(0);
  run.selectFile(target.file, 0);
  assert.equal(run.progress(0), 0);
  const packets = observedPackets(run);
  assert.equal(packets.length, rules.uploadPacketCount);
  assert.ok(packets[0].gap > rules.boostMs);
  assert.equal(packets.at(-1).atMs, rules.uploadTransferMs);
  assert.equal(packets.at(-1).progress, 0.99);
  for (const [i, packet] of packets.entries()) {
    if (i === 0) continue;
    assert.ok(packet.gap > packets[i - 1].gap);
    assert.ok(packet.size < packets[i - 1].size);
  }
});

test('a skipped packet redistributes its weight to later deliveries without moving their times', () => {
  const baseline = onAssignment(0);
  baseline.selectFile(target.file, 0);
  const expected = observedPackets(baseline);
  let slot = 0;
  const run = onAssignment(0, () => slot++ === 1 ? 0 : 0.99);
  run.selectFile(target.file, 0);
  const packets = observedPackets(run);
  assert.deepEqual(packets.map(packet => packet.atMs), expected.filter((_, i) => i !== 1).map(packet => packet.atMs));
  assert.deepEqual(packets[0], expected[0]);
  const missed = expected[1];
  const redistributedScale = (0.99 - expected[0].progress) / (0.99 - missed.progress);
  for (let i = 1; i < packets.length; i++) {
    assert.ok(Math.abs(packets[i].size - expected[i + 1].size * redistributedScale) < 1e-12);
  }
  assert.equal(packets.at(-1).progress, 0.99);
});

test('even if every optional packet is skipped, the upload and the 99% pause finish on schedule', () => {
  const run = onAssignment(0, () => 0);
  run.selectFile(target.file, 0);
  assert.equal(run.progress(rules.uploadTransferMs - 1), 0);
  assert.equal(run.progress(rules.uploadTransferMs), 0.99);
  const finishAt = rules.uploadTransferMs + rules.uploadStallMs;
  assert.equal(run.progress(finishAt - 1), 0.99);
  assert.equal(run.progress(finishAt), 1);
});

test('wrong files and canceled uploads cannot be submitted, and boosts clamp at completion', () => {
  const run = onAssignment();
  assert.equal(run.selectFile('old', 100), false);
  assert.equal(run.selectedFileId, null);
  assert.equal(run.progress(20_000), 0);
  assert.equal(run.submit(20_000), null);
  assert.equal(run.selectFile(target.file, 20_000), true);
  const passive = onAssignment(20_000);
  passive.selectFile(target.file, 20_000);
  const boostedProgress = passive.progress(20_000 + 2 * rules.boostMs);
  assert.ok(boostedProgress > 0);
  assert.equal(run.boost(20_000), true);
  assert.equal(run.progress(20_000), 0);
  assert.equal(run.boost(20_000), true);
  assert.equal(run.progress(20_000), boostedProgress);
  assert.equal(run.selectFile('old', 20_000), false);
  assert.equal(run.selectedFileId, target.file);
  assert.equal(run.progress(20_000), boostedProgress);
  run.cancelUpload();
  assert.equal(run.selectedFileId, null);
  assert.equal(run.submit(50_000), null);
  run.selectFile(target.file, 25_000);
  const rampMs = rules.uploadTransferMs;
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
