import Phaser from 'phaser';
import { loadArt } from './art.ts';
import { account, chat } from './fixtures.ts';
import { chatSlot, layout, plates, screen, size, type Rect } from './layout.ts';
import { clock, Run, TeacherRegister } from './run.ts';
import { colors, Focus, UI } from './ui.ts';
import { beats, type Beat } from './views.ts';

export class Laptop extends Phaser.Scene {
  run = new Run();
  register!: TeacherRegister;
  beat: Beat = 'intro';
  deadEnd = { title: '', back: 'bookmarks' as Beat };
  assignmentStatus = '';
  scoreStatus = '';
  private screenRoot!: Phaser.GameObjects.Container;
  private bezelRoot!: Phaser.GameObjects.Container;
  private focus!: Focus;
  private backdrop!: UI;
  private bezel!: UI;
  private view?: UI;
  private shell?: UI;
  private note?: UI;
  private conversation?: UI;
  private tick?: (now: number) => void;
  private clockLabel?: Phaser.GameObjects.Text;
  private introSkip?: () => void;
  private allowChrome = true;

  get chatOpen() { return !!this.conversation; }
  now() { return Math.floor(performance.now()); }

  preload() { loadArt(this); }

  create() {
    let storage: Storage | undefined;
    try { storage = window.localStorage; } catch { /* ephemeral scores */ }
    this.register = new TeacherRegister(storage);
    const [x, y, w, h] = screen;
    const bg = this.add.container();
    this.screenRoot = this.add.container();
    this.bezelRoot = this.add.container();
    this.cameras.main.ignore([this.screenRoot, this.bezelRoot]).inputEnabled = false;
    this.cameras.add(x, y, w, h).setScroll(x, y).ignore([bg, this.bezelRoot]);
    this.cameras.add(0, 0, size.width, size.height).ignore([bg, this.screenRoot]).inputEnabled = false;
    const canvas = this.game.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Assignment Submission Simulator. Use Tab to move between controls and Enter to activate.');
    this.focus = new Focus(canvas, () => this.conversation?.controls ?? [...(this.view?.controls ?? []), ...(this.shell?.controls ?? [])]);
    this.backdrop = new UI(this, bg, () => false, () => {});
    this.backdrop.slot(plates.backdrop, { color: 0x202f47 });
    this.bezel = new UI(this, this.bezelRoot, () => false, () => {});
    this.bezel.slot(plates.bezel);
    const key = (event: KeyboardEvent) => {
      if (event.target !== canvas && !(event.target instanceof HTMLInputElement && event.target.classList.contains('game-input'))) return;
      if (this.focus.key(event)) return;
      if (event.target !== canvas || event.repeat) return;
      if (event.key === 'Escape' && this.chatOpen) { event.preventDefault(); this.closeChat(); }
      else if (event.key === ' ' && this.beat === 'intro' && !this.chatOpen) { event.preventDefault(); this.introSkip?.(); }
    };
    const outside = (event: FocusEvent) => {
      if (event.target !== canvas) this.focus.clear();
    };
    window.addEventListener('keydown', key);
    window.addEventListener('focusin', outside);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('focusin', outside);
      this.clearView();
      this.backdrop.destroy();
      this.bezel.destroy();
    });
    this.go('intro', true);
  }

  update() {
    const now = this.now();
    this.tick?.(now);
    if (this.clockLabel) this.clockLabel.setText(clock(this.run.elapsed(now))).setColor(this.run.isLate(now) ? colors.warning : colors.text);
  }

  private layer(root: Phaser.GameObjects.Container, active: () => boolean) {
    const group = this.add.container();
    root.add(group);
    return new UI(this, group, active, () => this.focus.pointer());
  }

  private clearView() {
    this.focus.clear();
    this.tick = undefined;
    this.introSkip = undefined;
    this.clockLabel = undefined;
    this.conversation?.destroy();
    this.conversation = undefined;
    this.view?.destroy();
    this.shell?.destroy();
    this.note?.destroy();
    this.view = this.shell = this.note = undefined;
  }

  go(beat: Beat, redraw = false) {
    if (this.view && this.beat === beat && !redraw) return;
    this.clearView();
    this.beat = beat;
    const info = beats[beat];
    this.allowChrome = !info.modal || beat === 'upload';
    this.shell = this.layer(this.screenRoot, () => this.allowChrome && !this.chatOpen);
    const shell = this.shell;
    shell.box(screen, colors.screen);
    const art = shell.slot(plates.chrome, { color: 0x21304c });
    const back = info.back?.(this);
    if (back && this.allowChrome) shell.button(layout.chromeBack, '‹ Back', back, { art, size: 14 });
    shell.text(...layout.chromeLabel, info.label, { size: 14, bold: true, color: colors.muted });
    shell.box(layout.tray, 0x21304c);
    shell.button(layout.chatButton, 'Chat · Riley', () => this.openChat(), { size: 13, enabled: () => this.allowChrome });
    this.clockLabel = shell.text(...layout.clock, clock(this.run.elapsed(this.now())), { mono: true, size: 17, bold: true, align: 'right' });
    if (beat === 'login' || beat === 'captcha' || beat === 'auth') this.drawNote();
    this.view = this.layer(this.screenRoot, () => !this.chatOpen);
    this.tick = info.draw(this, this.view) ?? undefined;
    // Start the shared stopwatch only once the bookmark controls have been created.
    if (beat === 'bookmarks') this.run.start(this.now());
    this.game.canvas.focus({ preventScroll: true });
  }

  skipWith(action: () => void) { this.introSkip = action; }

  dead(title: string, back: Beat) {
    this.deadEnd = { title, back };
    this.go('dead');
  }

  replay() {
    this.run = new Run();
    this.assignmentStatus = '';
    this.scoreStatus = '';
    this.go('intro', true);
  }

  private drawNote() {
    const note = this.layer(this.bezelRoot, () => false);
    this.note = note;
    const [x, y] = layout.note;
    note.slot(plates.note, { color: 0xf4d98d });
    note.text(x + 11, y + 9, 'TEMP PASSWORD', { color: '#403820', size: 10, bold: true });
    note.text(x + 11, y + 24, account.password, { color: '#142138', size: 23, mono: true, bold: true });
  }

  bubble(ui: UI, bounds: Rect, index: number, animate = false) {
    const group = ui.group(animate ? 22 : 0, 0);
    if (animate) group.setAlpha(0);
    ui.slot(chatSlot(bounds), { color: index === 0 ? 0x37476c : 0x2b5361, group, debugAt: [bounds[0] + bounds[2] - 12, bounds[1] + 5] });
    ui.text(bounds[0] + 13, bounds[1] + 17, chat[index], { size: 14, wrap: bounds[2] - 26 }, group);
    if (animate) ui.tween({ targets: group, x: 0, alpha: 1, duration: 380, ease: 'Sine.Out' });
  }

  private openChat() {
    if (!this.allowChrome || this.chatOpen) return;
    this.focus.pointer();
    for (const node of this.view?.fields ?? []) node.hidden = true;
    const ui = this.layer(this.screenRoot, () => this.chatOpen);
    this.conversation = ui;
    ui.box(screen, 0x050a15, 0.81);
    ui.box(layout.chatPanel, colors.panel).setStrokeStyle(1, colors.edge);
    ui.text(103, 136, 'Messages with Riley', { size: 23, bold: true });
    layout.reopenChat.forEach((bounds, index) => this.bubble(ui, bounds, index));
    ui.button(layout.closeChat, 'Close chat', () => this.closeChat(), { primary: true });
  }

  private closeChat() {
    this.focus.pointer();
    this.conversation?.destroy();
    this.conversation = undefined;
    for (const node of this.view?.fields ?? []) node.hidden = false;
  }
}
