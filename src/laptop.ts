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
  private overlayRoot!: Phaser.GameObjects.Container;
  private bezelRoot!: Phaser.GameObjects.Container;
  private focus!: Focus;
  private backdrop!: UI;
  private bezel!: UI;
  private view?: UI;
  private shell?: UI;
  private hud?: UI;
  private noteModal?: UI;
  private conversation?: UI;
  private tick?: (now: number) => void;
  private clockLabel?: Phaser.GameObjects.Text;
  private introSkip?: () => void;
  private allowChrome = true;

  get chatOpen() { return !!this.conversation; }
  get noteOpen() { return !!this.noteModal; }
  get modalOpen() { return this.chatOpen || this.noteOpen; }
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
    this.overlayRoot = this.add.container();
    this.cameras.main.ignore([this.screenRoot, this.bezelRoot, this.overlayRoot]).inputEnabled = false;
    this.cameras.add(x, y, w, h).setScroll(x, y).ignore([bg, this.bezelRoot, this.overlayRoot]);
    this.cameras.add(0, 0, size.width, size.height).ignore([bg, this.screenRoot, this.overlayRoot]).inputEnabled = false;
    this.cameras.add(0, 0, size.width, size.height).ignore([bg, this.screenRoot, this.bezelRoot]);
    const canvas = this.game.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Assignment Submission Simulator. Use Tab to move between controls and Enter to activate.');
    this.focus = new Focus(canvas, () => this.noteModal?.controls ?? this.conversation?.controls ?? [...(this.view?.controls ?? []), ...(this.shell?.controls ?? []), ...(this.hud?.controls ?? [])]);
    this.backdrop = new UI(this, bg, () => false, () => {});
    this.backdrop.slot(plates.backdrop, { color: 0x202f47 });
    this.bezel = new UI(this, this.bezelRoot, () => false, () => {});
    this.bezel.slot(plates.bezel);
    const key = (event: KeyboardEvent) => {
      if (event.target !== canvas && !(event.target instanceof HTMLInputElement && event.target.classList.contains('game-input'))) return;
      if (this.focus.key(event)) return;
      if (event.target !== canvas || event.repeat) return;
      if (event.key === 'Escape' && this.noteOpen) { event.preventDefault(); this.closeNote(); }
      else if (event.key === 'Escape' && this.chatOpen) { event.preventDefault(); this.closeChat(); }
      else if (event.key === ' ' && this.beat === 'intro' && !this.modalOpen) { event.preventDefault(); this.introSkip?.(); }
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
    this.hud?.destroy();
    this.noteModal?.destroy();
    this.noteModal = undefined;
    this.view = this.shell = this.hud = undefined;
  }

  go(beat: Beat, redraw = false) {
    if (this.view && this.beat === beat && !redraw) return;
    this.clearView();
    this.beat = beat;
    const info = beats[beat];
    this.allowChrome = !info.modal || beat === 'upload';
    this.shell = this.layer(this.screenRoot, () => this.allowChrome && !this.modalOpen);
    const shell = this.shell;
    shell.box(screen, 0xffffff);
    const art = beat === 'intro' ? false : shell.slot(plates.chrome, { color: 0x21304c });
    const back = info.back?.(this);
    if (art) shell.box(layout.chromeLabelMask, 0xffffff);
    if (back && this.allowChrome) shell.button(layout.chromeBack, '‹ Back', back, { size: 12 });
    if (beat !== 'intro') shell.text(...layout.chromeLabel, info.label, { size: 14, bold: true, color: art ? '#172033' : colors.muted });
    this.view = this.layer(this.screenRoot, () => !this.modalOpen);
    this.tick = info.draw(this, this.view) ?? undefined;
    // Keep the live tray above transparent page artwork without changing art.
    const hud = this.layer(this.screenRoot, () => this.allowChrome && !this.modalOpen);
    this.hud = hud;
    hud.box(layout.tray, 0x21304c);
    hud.button(layout.chatButton, 'Chat · Riley', () => this.openChat(), { size: 11, enabled: () => this.allowChrome });
    if (beat === 'login') hud.button(layout.noteButton, 'Password note', () => this.openNote(), { size: 11 });
    this.clockLabel = hud.text(...layout.clock, clock(this.run.elapsed(this.now())), { mono: true, size: 11, bold: true, align: 'right' });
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

  private openNote() {
    if (this.beat !== 'login' || this.modalOpen) return;
    this.focus.pointer();
    for (const node of this.view?.fields ?? []) node.hidden = true;
    const ui = this.layer(this.overlayRoot, () => this.noteOpen);
    this.noteModal = ui;
    ui.box(layout.backdrop, 0x050a15, 0.55);
    ui.slot(plates.note, { color: 0xf4d98d, label: false });
    // Dynamic clue stays tied to validation; original PNG is not edited.
    ui.box(layout.notePasswordMask, 0xffffff).setRotation(0.18);
    ui.text(...layout.notePassword, account.password, { color: '#172033', size: 20, bold: true, mono: true }).setRotation(0.18);
    ui.button(layout.noteClose, 'Close note', () => this.closeNote(), { primary: true, size: 18 });
  }

  private closeNote() {
    this.focus.pointer();
    this.noteModal?.destroy();
    this.noteModal = undefined;
    for (const node of this.view?.fields ?? []) node.hidden = false;
  }

  bubble(ui: UI, bounds: Rect, index: number, animate = false) {
    const group = ui.group(animate ? 22 : 0, 0);
    if (animate) group.setAlpha(0);
    ui.slot(chatSlot(bounds), { color: index === 0 ? 0x37476c : 0x2b5361, group, label: false, debugAt: [bounds[0] + bounds[2] - 12, bounds[1] + 5] });
    ui.text(bounds[0] + 20, bounds[1] + 16, chat[index], { size: 14, wrap: bounds[2] - 40 }, group);
    if (animate) ui.tween({ targets: group, x: 0, alpha: 1, duration: 380, ease: 'Sine.Out' });
  }

  private openChat() {
    if (!this.allowChrome || this.modalOpen) return;
    this.focus.pointer();
    for (const node of this.view?.fields ?? []) node.hidden = true;
    const ui = this.layer(this.screenRoot, () => this.chatOpen);
    this.conversation = ui;
    ui.box(screen, 0x050a15, 0.81);
    ui.box(layout.chatPanel, colors.panel).setStrokeStyle(1, colors.edge);
    ui.text(310, 344, 'Messages with Riley', { size: 23, bold: true });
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
