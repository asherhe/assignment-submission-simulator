import { account, rules, target } from './fixtures.ts';

const uploadStallProgress = 0.99;
// The last delivery is guaranteed at uploadTransferMs and starts the 99% stall.
const uploadPacketSlots = Array.from({ length: rules.uploadPacketCount - 1 }, (_, index) => {
  const t = (index + 1) / rules.uploadPacketCount;
  return {
    atMs: Math.round(rules.uploadTransferMs * t * (0.58 + 0.42 * t)),
    nominalProgress: uploadStallProgress * (t + 0.8 * t * (1 - t)),
  };
});

function scheduleUploadPackets(random: () => number) {
  let previousNominal = 0;
  let delivered = 0;
  return uploadPacketSlots.flatMap(({ atMs, nominalProgress }) => {
    // Each slot gets its original share of the remaining weight. Skipping it
    // leaves more undelivered weight to distribute across the later slots.
    const share = (nominalProgress - previousNominal) / (uploadStallProgress - previousNominal);
    previousNominal = nominalProgress;
    if (random() < rules.uploadPacketSkipChance) return [];
    delivered += (uploadStallProgress - delivered) * share;
    return [{ atMs, progress: delivered }];
  });
}

export type Result = { elapsedMs: number; late: boolean };
export type Score = Result & { name: string };
export type ScoreStore = Pick<Storage, 'getItem' | 'setItem'>;

export class Run {
  startedAt: number | null = null;
  result: Result | null = null;
  courseId: string | null = null;
  assignmentId: string | null = null;
  selectedFileId: string | null = null;
  uploadedFileId: string | null = null;
  displayName = '';
  scoreSaved = false;
  private pendingPasswordCorrect = false;
  private upload: {
    startedAt: number;
    boostMs: number;
    stalledAt: number | null;
    packets: ReturnType<typeof scheduleUploadPackets>;
  } | null = null;

  constructor(private readonly random: () => number = Math.random) {}

  start(now: number): void {
    this.startedAt ??= now;
  }

  elapsed(now: number): number {
    return this.result?.elapsedMs ?? (this.startedAt === null ? 0 : Math.max(0, now - this.startedAt));
  }

  isLate(now: number): boolean {
    return this.elapsed(now) >= rules.deadlineMs;
  }

  beginVerification(password: string): boolean {
    // All nonempty attempts open the CAPTCHA; only keep the password check's result.
    this.pendingPasswordCorrect = password === account.password;
    return password.length > 0;
  }

  completeVerification(): boolean {
    const correct = this.pendingPasswordCorrect;
    this.cancelVerification();
    return correct;
  }

  cancelVerification(): void {
    this.pendingPasswordCorrect = false;
  }

  selectFile(file: string, now: number): boolean {
    if (this.result || file !== target.file) return false;
    this.selectedFileId = file;
    this.uploadedFileId = null;
    this.upload = { startedAt: now, boostMs: 0, stalledAt: null, packets: scheduleUploadPackets(this.random) };
    return true;
  }

  cancelUpload(): void {
    if (this.result) return;
    this.upload = null;
    this.selectedFileId = null;
    this.uploadedFileId = null;
  }

  progress(now: number): number {
    if (this.uploadedFileId === target.file) return 1;
    if (!this.upload) return 0;
    const upload = this.upload;
    const effectiveMs = Math.max(0, now - upload.startedAt + upload.boostMs);
    if (upload.stalledAt === null && effectiveMs >= rules.uploadTransferMs) {
      upload.stalledAt = upload.startedAt + rules.uploadTransferMs - upload.boostMs;
    }
    if (upload.stalledAt !== null) {
      if (now - upload.stalledAt < rules.uploadStallMs) return uploadStallProgress;
      this.uploadedFileId = this.selectedFileId;
      this.upload = null;
      return 1;
    }
    for (let i = upload.packets.length - 1; i >= 0; i--) {
      const packet = upload.packets[i];
      if (effectiveMs >= packet.atMs) return packet.progress;
    }
    return 0;
  }

  boost(now: number): boolean {
    this.progress(now);
    const upload = this.upload;
    if (!upload || upload.stalledAt !== null) return false;
    upload.boostMs += rules.boostMs;
    // A boost can bring the last packet in early, but the pause starts now.
    if (now - upload.startedAt + upload.boostMs >= rules.uploadTransferMs) upload.stalledAt = now;
    return true;
  }

  submit(now: number): Result | null {
    if (this.result || this.startedAt === null || this.assignmentId !== target.assignment || this.uploadedFileId !== target.file) return null;
    return (this.result = { elapsedMs: this.elapsed(now), late: this.isLate(now) });
  }
}

export function clock(elapsedMs: number): string {
  const seconds = (rules.startSeconds + Math.floor(elapsedMs / 1000)) % 86_400;
  const hours = Math.floor(seconds / 3600);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${hours % 12 || 12}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)} ${hours >= 12 ? 'PM' : 'AM'}`;
}

export function clock24(elapsedMs: number): string {
  const seconds = (rules.startSeconds + Math.floor(elapsedMs / 1000)) % 86_400;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
}

export function duration(elapsedMs: number): string {
  const ms = Math.floor(elapsedMs);
  return `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}

export const cleanName = (value: string) => value.replace(/\s+/g, ' ').trim().slice(0, rules.nameLimit);
const ranked = (scores: Score[]) => scores.sort((a, b) => Number(a.late) - Number(b.late) || a.elapsedMs - b.elapsedMs).slice(0, rules.scoreLimit);

export class TeacherRegister {
  rows: Score[] = [];
  private readonly storage?: ScoreStore;
  constructor(storage: ScoreStore | undefined) {
    this.storage = storage;
    try {
      const data: unknown = JSON.parse(storage?.getItem(rules.storageKey) ?? '[]');
      if (!Array.isArray(data)) return;
      this.rows = ranked(data.flatMap((row): Score[] => {
        if (!row || typeof row.name !== 'string' || typeof row.elapsedMs !== 'number' || !Number.isFinite(row.elapsedMs) || row.elapsedMs < 0 || typeof row.late !== 'boolean') return [];
        const name = cleanName(row.name);
        return name ? [{ name, elapsedMs: row.elapsedMs, late: row.late }] : [];
      }));
    } catch { /* unavailable or corrupt storage: use an empty register */ }
  }

  save(run: Run, rawName: string): 'saved' | 'session' | 'empty' | 'duplicate' | 'unfinished' {
    if (!run.result) return 'unfinished';
    if (run.scoreSaved) return 'duplicate';
    const name = cleanName(rawName);
    if (!name) return 'empty';
    this.rows = ranked([...this.rows, { ...run.result, name }]);
    run.displayName = name;
    run.scoreSaved = true;
    try {
      if (!this.storage) return 'session';
      this.storage.setItem(rules.storageKey, JSON.stringify(this.rows));
      return 'saved';
    } catch { return 'session'; }
  }
}
