const deadlineMs = 45_000;
export const rules = {
  startSeconds: 24 * 3600 - deadlineMs / 1_000,
  deadlineMs,
  uploadTransferMs: 27_000,
  uploadPacketCount: 22,
  uploadPacketSkipChance: 0.15,
  uploadPacketTweenMs: 120,
  uploadStallMs: 3_000,
  boostMs: 520,
  nameLimit: 20,
  scoreLimit: 20,
  storageKey: 'assignment-simulator.scores.v1',
};
export const target = { course: 'educate', assignment: 'assignment-v3', title: 'Assignment v3', file: 'final', filename: 'the FINAL Assignment v3.pdf' };
// Literal painted values; the images are never patched to show other values.
export const account = { username: 'steve098', password: 'dQw4w9WgXcQ' };
export const files = [
  { id: 'v1', name: 'Assignment.pdf', modified: '04/02 21:38' },
  { id: 'copy', name: 'Assignment(1).pdf', modified: '04/17 16:07' },
  { id: 'v2', name: 'Assignment v2.pdf', modified: '04/18 12:15' },
  { id: 'v3', name: 'Assignment v3.pdf', modified: '04/19 23:45' },
  { id: 'older-final', name: 'FINAL Assignment v3.pdf', modified: '04/20 08:15' },
  { id: 'final', name: target.filename, modified: '04/20 15:47' },
  { id: 'double-final', name: 'FINAL FINAL Assignment v3.pdf', modified: '04/20 12:36' },
  { id: 'yo-final', name: 'Yo this is the FINAL Assignment.pdf', modified: '04/20 13:34' },
];
const grass = (n: number) => ({ asset: `grass-${n}`, grass: true });
const clear = (n: number) => ({ asset: `clear-${n}`, grass: false });
export const verificationPhotos = [
  grass(1), clear(1), grass(2), clear(2), grass(3), clear(3), grass(4), clear(4), grass(5),
];

export function shuffleVerificationPhotos(random = Math.random) {
  const photos = [...verificationPhotos];
  for (let i = photos.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [photos[i], photos[j]] = [photos[j], photos[i]];
  }
  return photos;
}
