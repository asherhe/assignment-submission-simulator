export type Rect = readonly [x: number, y: number, width: number, height: number];
export type Slot = { asset: string; bounds: Rect };
export const size = { width: 1728, height: 1080 };
export const screen: Rect = [246, 140, 1199, 670];

// All hit regions are native coordinates of controls painted into the PNGs.
export const layout = {
  password: [849, 609, 306, 47] as Rect,
  login: [936, 680, 236, 63] as Rect,
  passwordLabel: [570, 610, 230, 55] as Rect,
  noteDismiss: [1110, 450, 320, 395] as Rect,
  choose: [506, 483, 286, 90] as Rect,
  submit: [1054, 696, 234, 61] as Rect,
  progress: [480, 614, 660, 34] as Rect,
  browserBack: [251, 222, 38, 52] as Rect,
  browserReload: [330, 218, 51, 57] as Rect,
  tabs: [[256, 145, 300, 63], [586, 145, 304, 63], [918, 145, 230, 63]] as Rect[],
  photoTiles: [[300, 245, 500, 500], [825, 245, 500, 500]] as Rect[],
  explorerBack: [441, 348, 55, 50] as Rect,
  explorerViewport: [441, 462, 900, 270] as Rect,
  fileContentHeight: 490,
  fileRows: [12, 73, 129, 190, 253, 311, 371, 431].map(y => [441, 462 + y, 900, 50] as Rect),
};
