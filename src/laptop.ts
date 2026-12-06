import Phaser from 'phaser';
import { loadArt } from './art.ts';
import { artSlot } from './art-map.ts';
import { account, files, target } from './fixtures.ts';
import { layout, size } from './layout.ts';
import { Run } from './run.ts';
import { Focus, UI } from './ui.ts';
import { drawView, type Beat } from './views.ts';

export class Laptop extends Phaser.Scene {
  run = new Run();
  beat: Beat = 'intro';
  authenticated = false;
  verificationRound = 0;
  assignmentStatus = '';
  private noteSeen = false;
  private pageRoot!: Phaser.GameObjects.Container;
  private listRoot!: Phaser.GameObjects.Container;
  private overlayRoot!: Phaser.GameObjects.Container;
  private listCamera!: Phaser.Cameras.Scene2D.Camera;
  private focus!: Focus;
  private frame!: UI;
  private view?: UI;
  private listView?: UI;
  private noteView?: UI;
  private tick?: (now: number) => void;
  private listScroll = 0;

  get noteOpen() { return !!this.noteView; }
  now() { return Math.floor(performance.now()); }
  preload() { loadArt(this); }

  create() {
    this.pageRoot = this.add.container();
    this.listRoot = this.add.container();
    const bezelRoot = this.add.container();
    this.overlayRoot = this.add.container();
    this.cameras.main.ignore(this.listRoot);
    const [x, y, w, h] = layout.explorerViewport;
    this.listCamera = this.cameras.add(x, y, w, h).setScroll(x, y).ignore([this.pageRoot, bezelRoot, this.overlayRoot]);
    this.listCamera.visible = this.listCamera.inputEnabled = false;
    const canvas = this.game.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Assignment Submission Simulator. Painted controls support Tab and Enter. Escape dismisses the note. Arrow keys scroll the file list.');
    this.focus = new Focus(canvas, () => this.noteView?.controls ?? [...(this.view?.controls ?? []), ...(this.listView?.controls ?? [])]);
    this.frame = new UI(this, bezelRoot, () => false, () => {});
    this.frame.image(artSlot('laptop-bezel'));

    const key = (event: KeyboardEvent) => {
      if (event.target !== canvas && !(event.target instanceof HTMLInputElement && event.target.classList.contains('game-input'))) return;
      if (this.focus.key(event)) return;
      if (event.target !== canvas || event.repeat) return;
      if (event.key === 'Escape') {
        if (this.noteOpen) this.closeNote();
        else if (this.beat === 'downloads') this.go('assignment');
        else if (this.beat === 'verification') this.go('login');
        else return;
        event.preventDefault();
      } else if (this.beat === 'downloads' && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        this.scrollFiles((event.key === 'ArrowDown' || event.key === 'PageDown' ? 1 : -1) * (event.key.startsWith('Page') ? 220 : 60));
      } else if (this.beat === 'intro' && event.key === ' ') {
        event.preventDefault(); this.go('default');
      }
    };
    const outside = (event: FocusEvent) => { if (event.target !== canvas) this.focus.clear(); };
    const wheel = (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      if (this.beat === 'downloads' && !this.noteOpen) this.scrollFiles(dy);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('focusin', outside);
    this.input.on('wheel', wheel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('focusin', outside);
      this.input.off('wheel', wheel);
      this.clearView();
      this.frame.destroy();
    });
    this.go('intro');
  }

  update() { this.tick?.(this.now()); }

  private clearView() {
    this.focus.clear();
    this.tick = undefined;
    this.noteView?.destroy(); this.noteView = undefined;
    this.view?.destroy(); this.view = undefined;
    this.listView?.destroy(); this.listView = undefined;
    this.listCamera.visible = this.listCamera.inputEnabled = false;
  }

  go(beat: Beat, redraw = false) {
    if (this.view && this.beat === beat && !redraw) return;
    this.clearView();
    this.beat = beat;
    const root = this.add.container(); this.pageRoot.add(root);
    this.view = new UI(this, root, () => !this.noteOpen, () => this.focus.pointer());
    this.tick = drawView(this, this.view) ?? undefined;
    if (beat === 'default') this.run.start(this.now());
    if (beat === 'downloads') this.drawFiles();
    this.game.canvas.focus({ preventScroll: true });
    if (beat === 'login' && !this.noteSeen) { this.noteSeen = true; this.openNote(); }
  }

  browserBack() {
    if (this.beat === 'assignment') {
      if (!this.run.uploadedFileId && this.run.selectedFileId === target.file) this.run.cancelUpload();
      this.go('login');
    } else this.go('default');
  }

  openAssignment() { this.go(this.authenticated ? 'assignment' : 'login'); }

  confirmPassword(value: string, field: HTMLInputElement) {
    if (value !== account.password) {
      field.setAttribute('aria-invalid', 'true'); field.focus(); field.select(); return;
    }
    this.verificationRound = 0;
    this.go('verification');
  }

  finishVerification() {
    this.authenticated = true;
    this.run.courseId = target.course;
    this.run.assignmentId = target.assignment;
    this.go('assignment');
  }

  openNote() {
    if (this.beat !== 'login' || this.noteOpen) return;
    this.focus.pointer();
    for (const input of this.view?.fields ?? []) input.hidden = true;
    const root = this.add.container(); this.overlayRoot.add(root);
    const ui = new UI(this, root, () => this.noteOpen, () => this.focus.pointer());
    this.noteView = ui;
    ui.image(artSlot('password-note'));
    ui.hit(layout.noteDismiss, () => this.closeNote());
  }

  private closeNote() {
    this.focus.pointer();
    this.noteView?.destroy(); this.noteView = undefined;
    for (const input of this.view?.fields ?? []) input.hidden = false;
  }

  private drawFiles() {
    const root = this.add.container(); this.listRoot.add(root);
    const ui = new UI(this, root, () => this.beat === 'downloads' && !this.noteOpen, () => this.focus.pointer());
    this.listView = ui;
    ui.image(artSlot('explorer-list'));
    layout.fileRows.forEach((bounds, index) => {
      const control = ui.hit(bounds, () => this.chooseFile(index));
      control.focus = focused => {
        if (!focused) return;
        const [, vy, , vh] = layout.explorerViewport;
        if (bounds[1] - this.listScroll < vy) this.scrollFiles(bounds[1] - this.listScroll - vy);
        else if (bounds[1] + bounds[3] - this.listScroll > vy + vh) this.scrollFiles(bounds[1] + bounds[3] - this.listScroll - vy - vh);
      };
    });
    this.listScroll = 0;
    const [x, y] = layout.explorerViewport;
    this.listCamera.setScroll(x, y);
    this.listCamera.visible = this.listCamera.inputEnabled = true;
  }

  scrollFiles(delta: number) {
    this.listScroll = Math.max(0, Math.min(layout.fileContentHeight - layout.explorerViewport[3], this.listScroll + delta));
    this.listCamera.setScroll(layout.explorerViewport[0], layout.explorerViewport[1] + this.listScroll);
  }

  private chooseFile(index: number) {
    if (this.beat !== 'downloads') return;
    const correct = this.run.selectFile(files[index].id, this.now());
    this.assignmentStatus = correct ? '' : 'Wrong file';
    this.go('assignment');
  }

  replay() {
    this.run = new Run(); this.authenticated = false; this.verificationRound = 0;
    this.assignmentStatus = ''; this.noteSeen = false;
    this.go('intro', true);
  }
}
