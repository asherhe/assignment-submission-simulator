import { copy } from './copy.ts';
import { account, bookmarks, captcha, courses, dashboard, files, portal, rules, target } from './fixtures.ts';
import { layout, plates, tileSlot, type Slot } from './layout.ts';
import type { Laptop } from './laptop.ts';
import { authCode, clock, duration } from './run.ts';
import { colors, type UI } from './ui.ts';

export type Beat = 'intro' | 'bookmarks' | 'login' | 'captcha' | 'auth' | 'dashboard' | 'courses' | 'course'
  | 'assignment' | 'downloads' | 'upload' | 'ready' | 'receipt' | 'board' | 'dead';
type Controller = {
  label: string;
  modal?: true;
  back?: (game: Laptop) => () => void;
  draw: (game: Laptop, ui: UI) => void | ((now: number) => void);
};
const backTo = (beat: Beat) => (game: Laptop) => () => game.go(beat);

function page(ui: UI, plate: Slot, title: string, subtitle = '') {
  const art = ui.slot(plate);
  ui.text(...layout.title, title, { size: 28, bold: true });
  if (subtitle) ui.text(...layout.subtitle, subtitle, { color: colors.muted });
  return art;
}

function loginPlate(ui: UI) {
  const art = page(ui, plates.login, 'Campus single sign-on', copy.loginHint);
  ui.text(109, 180, 'Username', { size: 14, bold: true });
  if (!art) ui.box(layout.userField, 0x0b1527).setStrokeStyle(1, colors.edge);
  ui.text(119, 208, account.username, { color: colors.muted, size: 17 });
  ui.text(109, 249, 'Password', { size: 14, bold: true });
  return art;
}

function inactiveLogin(ui: UI) {
  if (!loginPlate(ui)) ui.box(layout.password, 0x0b1527).setStrokeStyle(1, colors.edge);
  ui.text(119, 277, '•••••••', { color: colors.muted });
  ui.box(layout.login, colors.accent);
  ui.text(138, 334, 'Sign in', { bold: true, color: colors.muted });
  ui.box(layout.page, 0x060a14, 0.76);
}

function assignmentPlate(game: Laptop, ui: UI) {
  const art = page(ui, plates.assignment, target.title, 'Systems for Beginners   /   Due today, 11:59 PM');
  ui.text(86, 190, copy.assignmentHint, { size: 17 });
  const attachment = files.find((file) => file.id === game.run.selectedFileId);
  ui.text(86, 230, `Attachment: ${attachment?.name ?? 'none'}`, { color: colors.muted });
  return art;
}

const cancelUpload = (game: Laptop) => () => {
  game.run.cancelUpload();
  game.assignmentStatus = copy.uploadCanceled;
  game.go('assignment');
};

export const beats: Record<Beat, Controller> = {
  intro: {
    label: 'Bramble OS  /  Desktop',
    draw(game, ui) {
      ui.text(86, 115, copy.introTitle, { size: 30, bold: true });
      ui.text(86, 154, copy.introSubtitle, { color: colors.muted });
      const advance = () => { if (game.beat === 'intro') game.go('bookmarks'); };
      game.skipWith(advance);
      game.bubble(ui, layout.introChat[0], 0, true);
      ui.after(rules.secondMessageMs, () => game.bubble(ui, layout.introChat[1], 1, true));
      ui.after(rules.introMs, advance);
      ui.button(layout.skip, 'Skip intro  ›', advance, { primary: true });
    },
  },
  bookmarks: {
    label: 'Bramble Browser  /  New tab',
    draw(game, ui) {
      const art = page(ui, plates.bookmarks, 'Bookmarks', copy.bookmarkHint);
      bookmarks.forEach((bookmark, i) => ui.button(layout.bookmarkRows[i], bookmark, () => {
        if (bookmark === portal) game.go('login'); else game.dead(bookmark, 'bookmarks');
      }, { art, left: true }));
    },
  },
  login: {
    label: 'Bramble College  /  Sign in', back: backTo('bookmarks'),
    draw(game, ui) {
      const art = loginPlate(ui);
      let failures = 0;
      const status = ui.text(...layout.loginStatus, '', { color: colors.warning, size: 14 });
      const confirm = (value: string) => {
        if (value === account.password) { game.go('captcha'); return; }
        failures++;
        status.setText(failures >= 2 ? copy.passwordNudge : copy.passwordError);
        field.focus();
        field.select();
      };
      const field = ui.field(layout.password, { label: 'Fictional portal password', type: 'password', maxLength: 40, art, enter: confirm });
      ui.button(layout.login, 'Sign in', () => confirm(field.value), { art, primary: true });
    },
  },
  captcha: {
    label: 'Bramble College  /  Sign in', modal: true,
    draw(game, ui) {
      inactiveLogin(ui);
      const art = ui.slot(plates.captcha);
      ui.text(301, 117, copy.captchaPrompt, { size: 22, bold: true });
      const status = ui.text(301, 349, copy.captchaHint, { size: 12, color: colors.muted });
      const state = captcha.map(() => ({ position: 0, changing: false }));
      const busy = () => state.some((tile) => tile.changing);
      const containsGrass = () => state.some((tile, i) => captcha[i][tile.position].grass);
      const frames = state.map((tile, i) => {
        const group = ui.group();
        const item = captcha[i][tile.position];
        ui.slot(tileSlot(i, item), { group, color: item.grass ? 0x2c6047 : 0x38526e });
        return group;
      });
      const controls = state.map((tile, i) => ui.button(layout.tiles[i], '', () => {
        const item = captcha[i][tile.position];
        if (!item.grass) {
          status.setText(copy.captchaClearTile).setColor(colors.warning);
          return;
        }
        tile.changing = true;
        status.setText(copy.captchaReplacing).setColor(colors.muted);
        controls[i].refresh();
        verify.refresh();
        ui.tween({ targets: frames[i], alpha: 0.12, duration: rules.tileMs - 80 });
        ui.after(rules.tileMs, () => {
          const next = captcha[i][++tile.position];
          frames[i].removeAll(true).setAlpha(1);
          ui.slot(tileSlot(i, next), { group: frames[i], color: next.grass ? 0x2c6047 : 0x38526e });
          tile.changing = false;
          controls[i].refresh();
          verify.refresh();
          if (!busy()) status.setText(containsGrass() ? copy.captchaCheckAgain : copy.captchaReady);
        });
      }, { surface: false, enabled: () => !tile.changing }));
      ui.button(layout.captchaBack, 'Cancel', () => game.go('login'), { art, size: 13 });
      const verify = ui.button(layout.verify, 'Verify', () => {
        if (containsGrass()) status.setText(copy.captchaError).setColor(colors.warning);
        else game.go('auth');
      }, { art, size: 13, primary: true, enabled: () => !busy() });
    },
  },
  auth: {
    label: 'Bramble College  /  Sign in', modal: true,
    draw(game, ui) {
      inactiveLogin(ui);
      ui.box(layout.auth, colors.panel).setStrokeStyle(1, colors.edge);
      ui.text(300, 123, 'Two-step verification', { size: 22, bold: true });
      ui.text(300, 173, 'Enter the current', { size: 13 });
      ui.text(300, 192, 'six-digit code.', { size: 13 });
      ui.slot(plates.phone, { color: 0x293f62 });
      ui.text(557, 196, 'Bramble Auth', { size: 15, bold: true, align: 'center' });
      const code = ui.text(557, 231, '', { size: 33, mono: true, bold: true, align: 'center' });
      const countdown = ui.text(557, 288, '', { size: 14, mono: true, align: 'center' });
      const status = ui.text(300, 373, '', { size: 13, color: colors.warning });
      const start = game.now();
      const getCode = (now: number) => authCode(now - start);
      const confirm = (value: string) => {
        if (value === getCode(game.now()).code) { game.go('dashboard'); return; }
        status.setText(value.length < 6 ? copy.codeIncomplete : copy.codeError);
        field.focus();
        field.select();
      };
      const field = ui.field(layout.codeField, { label: 'Fictional six-digit code', digits: true, mono: true, maxLength: 6, enter: confirm });
      ui.button(layout.confirmCode, 'Confirm code', () => confirm(field.value), { size: 14, primary: true });
      ui.button(layout.authBack, 'Back to sign in', () => game.go('login'), { size: 13 });
      const tick = (now: number) => {
        const current = getCode(now);
        code.setText(current.code);
        countdown.setText(`New code in ${(Math.ceil(current.remaining / 100) / 10).toFixed(1)}s`).setColor(current.remaining < 1000 ? colors.warning : colors.text);
      };
      tick(start);
      return tick;
    },
  },
  dashboard: {
    label: 'Bramble College  /  Student home',
    draw(game, ui) {
      const art = page(ui, plates.dashboard, 'Student dashboard', copy.dashboardHint);
      dashboard.forEach((item, i) => ui.button(layout.tilesDashboard[i], item, () => {
        if (item === 'Courses') game.go('courses'); else game.dead(item, 'dashboard');
      }, { art, size: 19, left: true }));
    },
  },
  courses: {
    label: 'Bramble College  /  Courses', back: backTo('dashboard'),
    draw(game, ui) {
      const art = page(ui, plates.courses, 'Your courses', copy.courseHint);
      courses.forEach((course, i) => ui.button(layout.courseRows[i], course.title, () => {
        game.run.courseId = course.id;
        game.go('course');
      }, { art, left: true }));
    },
  },
  course: {
    label: 'Bramble College  /  Course assignments', back: backTo('courses'),
    draw(game, ui) {
      const course = courses.find((entry) => entry.id === game.run.courseId)!;
      const art = page(ui, plates.course, course.title, 'Assignments');
      course.assignments.forEach((assignment, i) => {
        const correct = course.id === target.course && assignment.id === target.assignment;
        const bounds = layout.courseRows[i];
        ui.button(bounds, assignment.title, () => {
          if (!correct) { game.dead(assignment.title, 'course'); return; }
          game.run.assignmentId = assignment.id;
          game.go(game.run.uploadedFileId === target.file ? 'ready' : 'assignment');
        }, { art, left: true });
        ui.text(bounds[0] + bounds[2] - 14, bounds[1] + 16, assignment.due, { align: 'right', color: correct ? colors.warning : colors.muted, size: 14 });
      });
    },
  },
  assignment: {
    label: 'Bramble College  /  Hand in assignment', back: backTo('course'),
    draw(game, ui) {
      const art = assignmentPlate(game, ui);
      ui.button(layout.choose, 'Choose File…', () => game.go('downloads'), { art, primary: true });
      ui.button(layout.submit, 'Submit', () => {}, { art, enabled: () => false });
      ui.text(286, 276, game.assignmentStatus, { size: 15, color: colors.warning, wrap: 572 });
      ui.text(286, 350, copy.assignmentBlocked, { size: 14, color: colors.muted });
    },
  },
  downloads: {
    label: 'Bramble College  /  Hand in assignment', modal: true,
    draw(game, ui) {
      assignmentPlate(game, ui);
      ui.box(layout.page, 0x060a14, 0.76);
      const art = ui.slot(plates.downloads);
      ui.text(167, 113, 'Downloads', { size: 23, bold: true });
      ui.text(181, 154, 'Name ↑', { size: 13, bold: true });
      ui.text(778, 154, 'Date Modified', { size: 13, bold: true, align: 'right' });
      let selection: string | undefined;
      const fileButtons = files.map((file, i) => {
        const bounds = layout.fileRows[i];
        const button = ui.button(bounds, file.name, () => {
          selection = file.id;
          fileButtons.forEach((entry) => entry.refresh());
          open.refresh();
        }, { art, size: 14, left: true, selected: () => selection === file.id });
        ui.text(778, bounds[1] + 7, file.modified, { mono: true, align: 'right', size: 13, color: colors.muted });
        return button;
      });
      ui.button(layout.fileCancel, 'Cancel', () => game.go('assignment'), { art, size: 14 });
      const open = ui.button(layout.fileOpen, 'Open', () => {
        if (!selection) return;
        if (game.run.selectFile(selection, game.now())) {
          game.assignmentStatus = '';
          game.go('upload');
        } else {
          game.assignmentStatus = copy.fileError;
          game.go('assignment');
        }
      }, { art, primary: true, size: 14, enabled: () => !!selection });
      ui.text(167, 370, copy.pickerHint, { size: 13, color: colors.muted });
    },
  },
  upload: {
    label: 'Bramble College  /  Hand in assignment', modal: true, back: cancelUpload,
    draw(game, ui) {
      assignmentPlate(game, ui);
      ui.box(layout.page, 0x060a14, 0.76);
      const art = ui.slot(plates.upload);
      ui.text(218, 134, 'Uploading your PDF…', { size: 24, bold: true });
      ui.text(480, 184, copy.uploadHint, { align: 'center', size: 15 });
      if (!art) ui.box(layout.uploadBar, 0x0a1324).setStrokeStyle(1, colors.edge);
      const bar = ui.box(layout.uploadBar, 0x72cba8).setScale(0, 1);
      const label = ui.text(480, 245, '', { size: 23, bold: true, mono: true, align: 'center' });
      const feedback = ui.text(480, 285, copy.uploadPassive, { size: 14, align: 'center', color: colors.muted });
      let boostUntil = 0;
      const boost = ui.button(layout.uploadBoost, '', () => {
        const now = game.now();
        if (game.run.boost(now)) boostUntil = now + 500;
      }, { surface: false, enabled: () => !game.run.uploadedFileId });
      ui.button(layout.uploadClose, 'Cancel upload', cancelUpload(game), { art, size: 13 });
      const tick = (now: number) => {
        const progress = game.run.progress(now);
        bar.setScale(progress, 1);
        label.setText(`${Math.floor(progress * 100)}%`);
        feedback.setText(now < boostUntil ? '+ Speed boost!' : copy.uploadPassive);
        if (progress === 1) {
          boost.refresh();
          if (!game.chatOpen) game.go('ready');
        }
      };
      tick(game.now());
      return tick;
    },
  },
  ready: {
    label: 'Bramble College  /  Hand in assignment', back: backTo('course'),
    draw(game, ui) {
      const art = assignmentPlate(game, ui);
      ui.text(86, 275, copy.uploadReady, { size: 16, color: colors.success });
      const submit = ui.button(layout.submit, 'Submit', () => {
        if (game.run.submit(game.now())) game.go('receipt');
      }, { art, primary: true });
      const tick = (now: number) => submit.text.setText(game.run.isLate(now) ? 'Submit Late' : 'Submit');
      tick(game.now());
      return tick;
    },
  },
  receipt: {
    label: 'Bramble College  /  Submission receipt',
    draw(game, ui) {
      const result = game.run.result!;
      const art = page(ui, plates.receipt, 'Submission receipt', copy.receiptSubtitle);
      ui.text(86, 186, result.late ? copy.receiptLate : copy.receiptOnTime, {
        size: 19, bold: true, color: result.late ? colors.warning : colors.success,
      });
      ui.text(86, 222, `Completed ${clock(result.elapsedMs)}    /    Elapsed ${duration(result.elapsedMs)}`, { mono: true });
      ui.text(86, 255, 'Display name (optional)', { size: 14, bold: true });
      const status = ui.text(86, 321, game.scoreStatus, { size: 13, color: colors.muted });
      const save = (value: string) => {
        const outcome = game.register.save(game.run, value);
        if (outcome === 'empty') { status.setText(copy.nameBlank); field.focus(); return; }
        if (outcome === 'saved') game.scoreStatus = copy.scoreSaved;
        if (outcome === 'session') game.scoreStatus = copy.scoreEphemeral;
        status.setText(game.scoreStatus);
        field.disabled = game.run.scoreSaved;
        saveButton.refresh();
      };
      const field = ui.field(layout.nameField, { label: 'Optional leaderboard display name', maxLength: rules.nameLimit, art, enter: save });
      field.disabled = game.run.scoreSaved;
      const saveButton = ui.button(layout.save, 'Save score', () => save(field.value), { art, primary: true, enabled: () => !game.run.scoreSaved });
      ui.button(layout.register, 'Teacher register', () => game.go('board'), { art });
      ui.button(layout.replay, 'Play again', () => game.replay(), { art });
    },
  },
  board: {
    label: 'Bramble College  /  Teacher view', back: backTo('receipt'),
    draw(game, ui) {
      const art = page(ui, plates.board, 'Teacher submission register', copy.boardHint);
      const columns = [98, 165, 436, 603, 759] as const;
      ['Rank', 'Display name', 'Finished at', 'Elapsed', 'Status'].forEach((title, i) => ui.text(columns[i], 174, title, { size: 12, bold: true }));
      const rowLabels = layout.boardRows.map((bounds, i) => {
        if (!art) ui.box(bounds, i % 2 ? 0x20314f : 0x263955);
        return columns.map((x, col) => ui.text(x, bounds[1] + 3, '', { size: 13, mono: col === 2 || col === 3 }));
      });
      const hint = ui.text(295, 388, '', { size: 13, color: colors.muted });
      if (!game.register.rows.length) ui.text(98, 225, copy.boardEmpty, { color: colors.muted });
      let current = 0;
      const total = Math.max(1, Math.ceil(game.register.rows.length / rowLabels.length));
      const change = (delta: number) => { current += delta; render(); };
      const previous = ui.button(layout.boardPrevious, 'Previous', () => change(-1), { art, size: 13, enabled: () => current > 0 });
      const next = ui.button(layout.boardNext, 'Next', () => change(1), { art, size: 13, enabled: () => current + 1 < total });
      ui.button(layout.boardBack, 'Back to receipt', () => game.go('receipt'), { art, size: 13 });
      ui.button(layout.boardReplay, 'New run', () => game.replay(), { art, primary: true, size: 13 });
      function render() {
        rowLabels.forEach((cells, i) => {
          const index = current * rowLabels.length + i;
          const score = game.register.rows[index];
          const values = score ? [String(index + 1), score.name, clock(score.elapsedMs), duration(score.elapsedMs), score.late ? 'LATE' : 'ON TIME'] : [];
          cells.forEach((cell, col) => cell.setText(values[col] ?? '').setColor(col === 4 ? score?.late ? colors.warning : colors.success : colors.text));
        });
        hint.setText(`Page ${current + 1} / ${total}`);
        previous.refresh();
        next.refresh();
      }
      render();
    },
  },
  dead: {
    label: 'Bramble Browser  /  Dead end', back: (game) => () => game.go(game.deadEnd.back),
    draw(game, ui) {
      page(ui, plates.dead, game.deadEnd.title, copy.deadEnd);
    },
  },
};
