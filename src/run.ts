import { codes, rules, target } from './fixtures.ts';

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
  scoreSaved = false;
  private upload: { startedAt: number; boostMs: number } | null = null;

  start(now: number): void {
    this.startedAt ??= now;
  }

  elapsed(now: number): number {
    return this.result?.elapsedMs ?? (this.startedAt === null ? 0 : Math.max(0, now - this.startedAt));
  }

  isLate(now: number): boolean {
    return this.elapsed(now) >= rules.deadlineMs;
  }

  selectFile(file: string, now: number): boolean {
    this.selectedFileId = file;
    this.uploadedFileId = null;
    this.upload = file === target.file ? { startedAt: now, boostMs: 0 } : null;
    return this.upload !== null;
  }

  cancelUpload(): void {
    this.upload = null;
    this.selectedFileId = null;
    this.uploadedFileId = null;
  }

  progress(now: number): number {
    if (this.uploadedFileId === target.file) return 1;
    if (!this.upload) return 0;
    const progress = Math.min(1, (now - this.upload.startedAt + this.upload.boostMs) / rules.uploadMs);
    if (progress === 1) {
      this.uploadedFileId = this.selectedFileId;
      this.upload = null;
    }
    return progress;
  }

  boost(now: number): boolean {
    if (!this.upload || this.progress(now) === 1) return false;
    this.upload.boostMs += rules.boostMs;
    this.progress(now);
    return true;
  }

  submit(now: number): Result | null {
    if (this.result || this.startedAt === null || this.assignmentId !== target.assignment || this.uploadedFileId !== target.file) return null;
    return (this.result = { elapsedMs: this.elapsed(now), late: this.isLate(now) });
  }
}

export function authCode(elapsed: number) {
  const remaining = rules.firstCodeMs - elapsed;
  if (remaining > 0) return { code: codes[0], remaining };
  const afterFirst = -remaining;
  const i = 1 + Math.floor(afterFirst / rules.codeMs);
  return { code: codes[i % codes.length], remaining: rules.codeMs - (afterFirst % rules.codeMs) };
}

export function clock(elapsedMs: number): string {
  const seconds = (rules.startSeconds + Math.floor(elapsedMs / 1000)) % 86_400;
  const hours = Math.floor(seconds / 3600);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${hours % 12 || 12}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)} ${hours >= 12 ? 'PM' : 'AM'}`;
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
    run.scoreSaved = true;
    try {
      if (!this.storage) return 'session';
      this.storage.setItem(rules.storageKey, JSON.stringify(this.rows));
      return 'saved';
    } catch { return 'session'; }
  }
}
