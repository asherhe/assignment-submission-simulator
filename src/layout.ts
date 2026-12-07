export type Rect = readonly [x: number, y: number, width: number, height: number];
export type Slot = { asset: string; bounds: Rect };
// The laptop art defines the fixed render size; viewport resizing is display-only.
export const size = Object.freeze({ width: 1728, height: 1080 });
export const canvasBounds: Rect = [0, 0, size.width, size.height];
export const screen: Rect = [246, 140, 1199, 670];

// Rectangular inset of the white area below the painted CAPTCHA prompt.
const verificationBody: Rect = [606, 444, 384, 314];
const photoGap = 8;
const photoPadding = 8; // Keep the larger selection frame clear of the white area's edges.
const photoSize = Math.floor((Math.min(verificationBody[2], verificationBody[3]) - 2 * photoPadding - 2 * photoGap) / 3);
const gridSize = 3 * photoSize + 2 * photoGap;
const photoLeft = verificationBody[0] + (verificationBody[2] - gridSize) / 2;
const photoTop = verificationBody[1] + (verificationBody[3] - gridSize) / 2;

// Three rectangles cover the hand-painted cutout without spilling past the outer frame.
// The opaque rim, drawn above these bands, hides their rectangular edges.
export const explorerPaneBands: readonly Rect[] = [
  [463, 435, 857, 34],
  [455, 469, 890, 275],
  [455, 744, 289, 7],
];

export function explorerListCrop([x, y, w, h]: Rect, [imageX, imageY, , imageH]: Rect, scroll: number): Rect | undefined {
  const top = Math.max(0, y - imageY + scroll);
  const bottom = Math.min(imageH, y + h - imageY + scroll);
  return bottom > top ? [x - imageX, top, w, bottom - top] : undefined;
}

export function isInExplorerPane(x: number, y: number) {
  return explorerPaneBands.some(([left, top, width, height]) =>
    x >= left && x < left + width && y >= top && y < top + height);
}

// Positions use the same fixed coordinate system as the painted controls.
const [screenX, screenY, screenWidth] = screen;
export const layout = {
  // Inset past the irregular bezel, to the right of the painted tabs.
  clock: { x: screenX + screenWidth - 24, y: screenY + 24 },
  // Just inside the opaque bezel, past the right edge of the visible monitor.
  notificationEntryX: 1425,
  password: [849, 609, 306, 47] as Rect,
  login: [960, 683, 229, 58] as Rect, // Painted extents of the standalone button, in canvas coordinates.
  passwordLabel: [570, 610, 230, 55] as Rect,
  noteDismiss: [1110, 450, 320, 395] as Rect,
  choose: [506, 483, 286, 90] as Rect,
  submit: [1054, 696, 234, 61] as Rect,
  // Nontransparent extent of assignment_page_progbar.png, in canvas coordinates.
  progress: [screenX + 222, screenY + 459, 690, 63] as Rect,
  browserBack: [251, 222, 38, 52] as Rect,
  browserReload: [330, 218, 51, 57] as Rect,
  tabs: [[256, 145, 300, 63], [586, 145, 304, 63], [918, 145, 230, 63]] as Rect[],
  verificationBody,
  photoTiles: Array.from({ length: 9 }, (_, i) => [
    photoLeft + (i % 3) * (photoSize + photoGap),
    photoTop + Math.floor(i / 3) * (photoSize + photoGap),
    photoSize, photoSize,
  ] as Rect),
  // Keep the existing scroll range and keyboard row alignment inside the irregular cutout.
  explorerViewport: [441, 462, 900, 270] as Rect,
  fileContentHeight: 490,
  fileRows: [12, 73, 129, 190, 253, 311, 371, 431].map(y => [441, 462 + y, 900, 50] as Rect),
};

// Leftmost painted pixel of the hand/note overlay, in canvas coordinates.
const noteLeft = 1002;
export const noteOffscreenX = size.width - noteLeft;
const noteHideStartX = size.width / 2;

export function noteOffsetForPointer(pointerX: number) {
  return Math.max(0, Math.min(noteOffscreenX, 2 * (pointerX - noteHideStartX)));
}

export function noteLissajousOffset(phase: number, slideX: number) {
  const amplitude = 5;
  // Taper the drift at the right edge so the note can still slide fully offscreen.
  const strength = Math.max(0, Math.min(1, (noteOffscreenX - slideX) / amplitude));
  return {
    x: strength * amplitude * Math.sin(2 * phase),
    y: strength * amplitude * Math.sin(phase),
  };
}

const submissionWaves = {
  title: { period: 2350, wavelength: 420, amplitude: 9 },
  time: { period: 1850, wavelength: 300, amplitude: 4 },
};

export type SubmissionTextField = keyof typeof submissionWaves;

export function submissionGlyphOffset(field: SubmissionTextField, x: number, elapsedMs: number) {
  const { amplitude, wavelength, period } = submissionWaves[field];
  return amplitude * Math.sin(2 * Math.PI * (x / wavelength - elapsedMs / period));
}

export function replayButtonOffset(phase: number) {
  return {
    x: 20 * Math.sin(3 * phase),
    y: 5 * Math.sin(4 * phase + Math.PI / 4),
  };
}

export const titleStartDriftX = 8;
export const titleStartDriftY = 5;

export function titleStartOffset(phase: number) {
  return {
    x: titleStartDriftX * Math.sin(3 * phase),
    y: titleStartDriftY * Math.sin(4 * phase + Math.PI / 4),
  };
}
