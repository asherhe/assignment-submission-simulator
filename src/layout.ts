export type Rect = readonly [x: number, y: number, width: number, height: number];
const rect = (x: number, y: number, w: number, h: number): Rect => [x, y, w, h];
const rows = (x: number, y: number, w: number, h: number, step: number, count: number) =>
  Array.from({ length: count }, (_, i) => rect(x, y + step * i, w, h));

export const size = { width: 960, height: 540 };
export const screen = rect(46, 34, 868, 436);
const page = rect(62, 96, 836, 328);
export const layout = {
  backdrop: rect(0, 0, 960, 540),
  bezel: rect(0, 0, 960, 540),
  chrome: rect(62, 45, 836, 47),
  chromeBack: rect(73, 53, 83, 30),
  chromeLabel: [171, 60] as const,
  tray: rect(62, 430, 836, 32),
  chatButton: rect(70, 433, 144, 27),
  clock: [886, 436] as const,
  page, title: [86, 114] as const, subtitle: [86, 151] as const,
  skip: rect(720, 362, 138, 36),
  introChat: [rect(104, 193, 748, 57), rect(142, 263, 710, 57)],
  chatPanel: rect(80, 120, 800, 277),
  reopenChat: [rect(104, 173, 748, 57), rect(142, 243, 710, 57)],
  closeChat: rect(723, 342, 129, 35),
  bookmarkRows: rows(86, 186, 785, 42, 51, 4),
  userField: rect(109, 201, 341, 37),
  password: rect(109, 270, 341, 38),
  login: rect(109, 325, 162, 40),
  loginStatus: [109, 382] as const,
  note: rect(683, 474, 210, 61),
  captcha: rect(279, 97, 402, 322),
  tiles: Array.from({ length: 9 }, (_, i) => rect(360 + (i % 3) * 80, 161 + Math.floor(i / 3) * 62, 58, 58)),
  verify: rect(553, 372, 106, 32),
  captchaBack: rect(301, 372, 92, 32),
  auth: rect(278, 108, 404, 301),
  authPhone: rect(460, 158, 194, 200),
  codeField: rect(300, 219, 143, 39),
  confirmCode: rect(300, 273, 143, 34),
  authBack: rect(300, 317, 143, 34),
  tilesDashboard: Array.from({ length: 6 }, (_, i) => rect(87 + (i % 3) * 264, 187 + Math.floor(i / 3) * 104, 249, 87)),
  courseRows: rows(86, 183, 785, 48, 60, 3),
  choose: rect(86, 265, 183, 42),
  submit: rect(86, 337, 183, 44),
  downloads: rect(146, 101, 668, 317),
  fileRows: rows(167, 177, 626, 31, 34, 5),
  fileCancel: rect(588, 363, 95, 37),
  fileOpen: rect(695, 363, 97, 37),
  upload: rect(196, 116, 568, 291),
  uploadBoost: rect(216, 174, 528, 160),
  uploadBar: rect(249, 210, 462, 20),
  uploadClose: rect(625, 352, 118, 35),
  nameField: rect(86, 279, 326, 38),
  save: rect(86, 376, 139, 34),
  register: rect(237, 376, 164, 34),
  replay: rect(413, 376, 139, 34),
  boardRows: rows(86, 190, 783, 23, 23, 8),
  boardPrevious: rect(86, 381, 90, 31),
  boardNext: rect(188, 381, 90, 31),
  boardBack: rect(574, 381, 142, 31),
  boardReplay: rect(728, 381, 141, 31),
};

export type Plane = 'backdrop' | 'screen' | 'bezel';
export type Slot = { asset: string; bounds: Rect; layer: Plane; label?: string };
const slot = (asset: string, bounds: Rect, layer: Plane = 'screen', label?: string): Slot => ({ asset, bounds, layer, label });
export const plates = {
  backdrop: slot('desktop-backdrop', layout.backdrop, 'backdrop'),
  bezel: slot('laptop-bezel', layout.bezel, 'bezel'),
  chrome: slot('browser-frame', layout.chrome),
  note: slot('sticky-note', layout.note, 'bezel'),
  bookmarks: slot('bookmarks-panel', page),
  login: slot('portal-login', page),
  captcha: slot('captcha-dialog', layout.captcha),
  phone: slot('auth-phone', layout.authPhone),
  dashboard: slot('portal-dashboard', page),
  courses: slot('portal-courses', page),
  course: slot('portal-course', page),
  assignment: slot('portal-assignment', page),
  downloads: slot('downloads-window', layout.downloads),
  upload: slot('upload-panel', layout.upload),
  receipt: slot('submit-receipt', page),
  board: slot('teacher-register', page),
  dead: slot('portal-dead-end', page),
};
export const chatSlot = (bounds: Rect) => slot('chat-bubble', bounds);
export const tileSlot = (index: number, item: { asset: string; grass: boolean }) =>
  slot(item.asset, layout.tiles[index], 'screen', item.grass ? 'GRASS' : 'NO GRASS');
