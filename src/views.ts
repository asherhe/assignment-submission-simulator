import { copy } from './copy.ts';
import { account, bookmarks, captcha, files, portal, rules, target } from './fixtures.ts';
import { layout, plates, tileSlot, type Slot } from './layout.ts';
import type { Laptop } from './laptop.ts';
import { clock, duration } from './run.ts';
import { colors, type UI } from './ui.ts';
import { reactionSlot } from './art-map.ts';

export type Beat = 'intro' | 'bookmarks' | 'login' | 'captcha'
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
  const paper = art && plate.asset === 'bookmarks-panel';
  if (paper) ui.box([282, 326, 1100, 112], 0xffffff);
  ui.text(...layout.title, title, { size: 24, bold: true, color: paper ? '#172033' : colors.text });
  if (subtitle) ui.text(...layout.subtitle, subtitle, { size: 14, color: paper ? '#35445b' : colors.muted });
  return art;
}

function loginPlate(ui: UI) {
  const art = ui.slot(plates.login);
  if (art) {
    ui.box(layout.loginLabelsMask, 0xffffff);
    ui.box(layout.userField, 0xffffff);
    ui.box(layout.password, 0xffffff);
    ui.box(layout.loginButtonMask, 0xb2e91a);
  } else {
    ui.box(layout.userField, 0x0b1527).setStrokeStyle(1, colors.edge);
  }
  const ink = art ? '#172033' : colors.text;
  ui.text(...layout.loginTitle, 'Sign in', { size: 18, bold: true, color: ink, wrap: 170 });
  ui.text(...layout.loginHint, copy.loginHint, { size: 12, color: ink, wrap: 170 });
  ui.text(...layout.userLabel, 'Username', { size: 14, bold: true, color: ink });
  ui.text(...layout.userValue, account.username, { color: art ? '#172033' : colors.muted, size: 16 });
  ui.text(...layout.passwordLabel, 'Password', { size: 14, bold: true, color: ink });
  return art;
}

function inactiveLogin(ui: UI) {
  const art = loginPlate(ui);
  if (!art) ui.box(layout.password, 0x0b1527).setStrokeStyle(1, colors.edge);
  ui.text(layout.password[0] + 14, layout.password[1] + 4, '•••••••', { color: art ? '#172033' : colors.muted });
  if (!art) ui.box(layout.login, colors.accent);
  ui.text(layout.login[0] + 42, layout.login[1] + 13, 'Sign in', { bold: true, color: art ? '#172033' : colors.muted });
  ui.box(layout.page, 0x060a14, 0.76);
}

function assignmentPlate(game: Laptop, ui: UI) {
  const art = ui.slot(plates.assignment);
  const ink = art ? '#172033' : colors.text;
  if (art) ui.box(layout.assignmentAttachmentMask, 0xffffff);
  ui.text(...layout.assignmentTitle, target.title, { size: 24, bold: true, color: ink });
  ui.text(...layout.assignmentDue, 'Systems for Beginners · Due today, 11:59 PM', { size: 10, color: ink });
  const attachment = files.find((file) => file.id === game.run.selectedFileId);
  ui.text(...layout.assignmentAttachment, `Attachment:\n${attachment?.name ?? 'none'}`, { size: 12, color: ink, wrap: 540 });
  if (art) {
    ui.box(layout.chooseMask, 0xffffff);
    ui.box(layout.submitMask, 0xb2e91a);
  }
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
      ui.slot(reactionSlot);
      ui.text(...layout.introTitle, copy.introTitle, { size: 26, bold: true, color: '#172033' });
      ui.text(...layout.introSubtitle, copy.introSubtitle, { size: 14, color: '#172033' });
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
      page(ui, plates.bookmarks, 'Bookmarks', copy.bookmarkHint);
      bookmarks.forEach((bookmark, i) => ui.button(layout.bookmarkRows[i], bookmark, () => {
        if (bookmark === portal) game.go('login'); else game.dead(bookmark, 'bookmarks');
      }, { left: true }));
    },
  },
  login: {
    label: 'Bramble College  /  Sign in', back: backTo('bookmarks'),
    draw(game, ui) {
      const art = loginPlate(ui);
      let failures = 0;
      const status = ui.text(...layout.loginStatus, '', { color: art ? '#9b2c18' : colors.warning, size: 12, wrap: 1040 });
      const confirm = (value: string) => {
        if (value === account.password) { game.go('captcha'); return; }
        failures++;
        status.setText(failures >= 2 ? copy.passwordNudge : copy.passwordError);
        field.focus();
        field.select();
      };
      const field = ui.field(layout.password, { label: 'Fictional portal password', type: 'password', maxLength: 40, art, color: art ? '#172033' : colors.text, enter: confirm });
      ui.button(layout.login, 'Sign in', () => confirm(field.value), { art, color: art ? '#172033' : colors.text, primary: true });
    },
  },
  captcha: {
    label: 'Bramble College  /  Sign in', modal: true,
    draw(game, ui) {
      inactiveLogin(ui);
      const art = ui.slot(plates.captcha);
      ui.text(...layout.captchaTitle, copy.captchaPrompt, { size: 20, bold: true, wrap: 300 });
      const status = ui.text(...layout.captchaStatus, copy.captchaHint, { size: 12, color: colors.muted, wrap: 290 });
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
        else {
          game.run.courseId = target.course;
          game.run.assignmentId = target.assignment;
          game.go('assignment');
        }
      }, { art, size: 13, primary: true, enabled: () => !busy() });
    },
  },
  assignment: {
    label: 'Bramble College  /  Hand in assignment',
    draw(game, ui) {
      const art = assignmentPlate(game, ui);
      ui.button(layout.choose, 'Choose File…', () => game.go('downloads'), { art, color: art ? '#172033' : colors.text, primary: true });
      ui.button(layout.submit, 'Submit', () => {}, { art, color: art ? '#172033' : colors.text, enabled: () => false });
      ui.text(...layout.assignmentStatus, game.assignmentStatus || copy.assignmentHint, { size: 12, color: art ? '#172033' : colors.warning, wrap: 650 });
      ui.text(...layout.assignmentReady, copy.assignmentBlocked, { size: 12, color: art ? '#172033' : colors.muted, wrap: 710 });
    },
  },
  downloads: {
    label: 'Bramble College  /  Hand in assignment', modal: true,
    draw(game, ui) {
      assignmentPlate(game, ui);
      ui.box(layout.page, 0x060a14, 0.76);
      const art = ui.slot(plates.downloads);
      ui.text(...layout.downloadsTitle, 'Downloads', { size: 23, bold: true });
      ui.text(...layout.fileNameHeader, 'Name ↑', { size: 13, bold: true });
      ui.text(...layout.fileDateHeader, 'Date Modified', { size: 13, bold: true, align: 'right' });
      let selection: string | undefined;
      const fileButtons = files.map((file, i) => {
        const bounds = layout.fileRows[i];
        const button = ui.button(bounds, file.name, () => {
          selection = file.id;
          fileButtons.forEach((entry) => entry.refresh());
          open.refresh();
        }, { art, size: 14, left: true, selected: () => selection === file.id });
        ui.text(layout.fileDateX, bounds[1] + 5, file.modified, { mono: true, align: 'right', size: 13, color: colors.muted });
        return button;
      });
      ui.button(layout.fileCancel, 'Cancel', () => game.go(game.run.uploadedFileId === target.file ? 'ready' : 'assignment'), { art, size: 14 });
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
      ui.text(...layout.pickerHint, copy.pickerHint, { size: 13, color: colors.muted });
    },
  },
  upload: {
    label: 'Bramble College  /  Hand in assignment', modal: true, back: cancelUpload,
    draw(game, ui) {
      assignmentPlate(game, ui);
      ui.box(layout.page, 0x060a14, 0.76);
      const art = ui.slot(plates.upload);
      ui.text(...layout.uploadTitle, 'Uploading your PDF…', { size: 24, bold: true });
      ui.text(...layout.uploadHint, copy.uploadHint, { align: 'center', size: 15 });
      if (!art) ui.box(layout.uploadBar, 0x0a1324).setStrokeStyle(1, colors.edge);
      const bar = ui.box(layout.uploadBar, 0x72cba8).setScale(0, 1);
      const label = ui.text(...layout.uploadPercent, '', { size: 23, bold: true, mono: true, align: 'center' });
      const feedback = ui.text(...layout.uploadFeedback, copy.uploadPassive, { size: 14, align: 'center', color: colors.muted });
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
    label: 'Bramble College  /  Hand in assignment',
    draw(game, ui) {
      const art = assignmentPlate(game, ui);
      ui.button(layout.choose, 'Choose File…', () => game.go('downloads'), { art, color: art ? '#172033' : colors.text });
      ui.text(...layout.assignmentReady, copy.uploadReady, { size: 12, color: art ? '#172033' : colors.success, wrap: 710 });
      const submit = ui.button(layout.submit, 'Submit', () => {
        if (game.run.submit(game.now())) game.go('receipt');
      }, { art, color: art ? '#172033' : colors.text, primary: true });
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
      ui.text(...layout.receiptStatus, result.late ? copy.receiptLate : copy.receiptOnTime, {
        size: 19, bold: true, color: result.late ? colors.warning : colors.success,
      });
      ui.text(...layout.receiptTime, `Completed ${clock(result.elapsedMs)}    /    Elapsed ${duration(result.elapsedMs)}`, { mono: true });
      ui.text(...layout.nameLabel, 'Display name (optional)', { size: 14, bold: true });
      const status = ui.text(...layout.scoreStatus, game.scoreStatus, { size: 13, color: colors.muted });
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
      field.value = game.run.displayName;
      field.addEventListener('input', () => { game.run.displayName = field.value; });
      field.disabled = game.run.scoreSaved;
      const saveButton = ui.button(layout.save, 'Save score', () => save(field.value), { art, primary: true, enabled: () => !game.run.scoreSaved });
      ui.button(layout.register, 'Teacher register', () => game.go('board'), { art, size: 12 });
      ui.button(layout.replay, 'Play again', () => game.replay(), { art });
    },
  },
  board: {
    label: 'Bramble College  /  Teacher view', back: backTo('receipt'),
    draw(game, ui) {
      const art = page(ui, plates.board, 'Teacher submission register', copy.boardHint);
      const columns = layout.boardColumns;
      ['Rank', 'Display name', 'Finished at', 'Elapsed', 'Status'].forEach((title, i) => ui.text(columns[i], layout.boardHeaderY, title, { size: 12, bold: true }));
      const rowLabels = layout.boardRows.map((bounds, i) => {
        if (!art) ui.box(bounds, i % 2 ? 0x20314f : 0x263955);
        return columns.map((x, col) => ui.text(x, bounds[1] + 3, '', { size: 13, mono: col === 2 || col === 3 }));
      });
      const hint = ui.text(...layout.boardHint, '', { size: 13, color: colors.muted });
      if (!game.register.rows.length) ui.text(...layout.boardEmpty, copy.boardEmpty, { color: colors.muted });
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
