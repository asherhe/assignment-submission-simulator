export const rules = {
  startSeconds: 23 * 3600 + 58 * 60,
  deadlineMs: 120_000,
  introMs: 5_200,
  secondMessageMs: 1_550,
  tileMs: 620,
  firstCodeMs: 1_650,
  codeMs: 5_800,
  uploadMs: 9_000,
  boostMs: 520,
  nameLimit: 20,
  scoreLimit: 20,
  storageKey: 'assignment-simulator.scores.v1',
};

export const target = { course: 'systems', assignment: 'systems-3', title: 'Assignment 3', file: 'final' };
export const portal = 'Bramble College Portal';
export const account = { username: 'sam.student', password: 'M0ssIvy' };
export const chat = [
  'Riley: Did you submit Systems for Beginners: Assignment 3? It’s worth 69% of the grade!',
  'You: Oh no. It’s finished and still in Downloads. I need to hand it in before midnight.',
];
export const bookmarks = ['Weather for Desk Plants', portal, 'Infinite Spoon Museum', 'Definitely Not Homework'];
export const dashboard = ['Grades', 'Tuition', 'Courses', 'Inbox (81)', 'Calendar', 'Settings'];
export const courses = [
  { id: 'ethics', title: 'Ethics of Office Supplies', assignments: [{ id: 'ethics-1', title: 'Assignment 1', due: 'Due next week' }, { id: 'ethics-3', title: 'Assignment 3', due: 'Closed' }] },
  { id: 'systems', title: 'Systems for Beginners', assignments: [{ id: 'systems-2', title: 'Assignment 2', due: 'Closed' }, { id: 'systems-3', title: target.title, due: 'Due today, 11:59 PM' }, { id: 'systems-4', title: 'Assignment 4', due: 'Due next week' }] },
  { id: 'clouds', title: 'Applied Cloud Appreciation', assignments: [{ id: 'clouds-3', title: 'Assignment 3', due: 'Due Friday' }, { id: 'clouds-4', title: 'Assignment 4', due: 'Draft' }] },
];
export const files = [
  { id: 'slides', name: 'lecture-03.pdf', modified: 'Dec 5, 11:47 PM' },
  { id: 'final', name: 'systems-a3-final (2).pdf', modified: 'Dec 5, 11:55 PM' },
  { id: 'draft', name: 'systems-a3-final-final.pdf', modified: 'Dec 5, 10:03 PM' },
  { id: 'old', name: 'systems-a3-FINAL.pdf', modified: 'Dec 5, 9:12 PM' },
  { id: 'menu', name: 'takeout-menu.pdf', modified: 'Dec 5, 11:57 PM' },
];

const grass = (n: number) => ({ grass: true, asset: `captcha-grass-0${n}` });
const clear = (n: number) => ({ grass: false, asset: `captcha-clear-0${n}` });
export const captcha = [
  [grass(1), grass(5), clear(1)], [clear(2)], [grass(2), clear(3)],
  [clear(4)], [grass(3), grass(6), clear(5)], [clear(6)],
  [clear(2)], [grass(4), clear(1)], [clear(3)],
];
export const codes = ['083917', '045281', '731059', '286403', '609172', '182046', '906735', '573016'];
