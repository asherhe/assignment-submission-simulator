import Phaser from 'phaser';
import { loadArt } from './art.ts';
import { artSlot } from './art-map.ts';
import { account, files, target, verificationPhotos } from './fixtures.ts';
import { layout, noteOffscreenX, noteOffsetForPointer, size } from './layout.ts';
import { Run } from './run.ts';
import { Effects, loadEffects } from './sfx.ts';
import { Focus, UI } from './ui.ts';
import { drawView, type Beat } from './views.ts';

export class Laptop extends Phaser.Scene {
  run = new Run();
  readonly effects = new Effects(this);
  beat: Beat = 'title';
  authenticated = false;
  verificationCleared = new Set<number>();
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
  private noteMotion: 'entering' | 'tracking' | 'closing' = 'tracking';
  private notePointerX?: number;
  private tick?: (now: number) => void;
  private listScroll = 0;
  private photoScrollX = 0;

  get noteOpen() { return !!this.noteView; }
  now() { return Math.floor(performance.now()); }
  preload() { loadArt(this); loadEffects(this); }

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
    this.focus = new Focus(canvas, () => [
      ...(this.view?.controls ?? []), ...(this.listView?.controls ?? []), ...(this.noteView?.controls ?? []),
    ]);
    this.frame = new UI(this, bezelRoot, () => false, () => {});
    this.frame.image(artSlot('laptop-bezel'));

    const isGameInput = (target: EventTarget | null) =>
      target === canvas || (target instanceof HTMLInputElement && target.classList.contains('game-input'));
    const key = (event: KeyboardEvent) => {
      if (this.beat !== 'title' && !isGameInput(event.target)) return;
      if (!event.repeat && !event.isComposing) this.effects.play('key');
      if (this.beat === 'title') {
        if (event.repeat || event.isComposing) return;
        event.preventDefault();
        this.go('intro');
        return;
      }
      if (this.focus.key(event)) return;
      if (event.key === 'Escape' && this.noteOpen && !event.repeat) {
        event.preventDefault(); this.closeNote(); return;
      }
      if (event.target !== canvas || event.repeat) return;
      if (event.key === 'Escape') {
        if (this.beat === 'downloads') this.go('assignment');
        else if (this.beat === 'verification') this.go('login');
        else return;
        event.preventDefault();
      } else if (this.beat === 'downloads' && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        this.scrollFiles((event.key === 'ArrowDown' || event.key === 'PageDown' ? 1 : -1) * (event.key.startsWith('Page') ? 220 : 60));
      } else if (this.beat === 'verification' && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        this.scrollPhotos(event.key === 'ArrowRight' ? 500 : event.key === 'ArrowLeft' ? -500 : 0, event.key === 'ArrowDown' ? 500 : event.key === 'ArrowUp' ? -500 : event.key === 'PageDown' ? 320 : event.key === 'PageUp' ? -320 : 0);
      }
    };
    const click = (event: MouseEvent) => {
      const startsIntro = this.beat === 'title' && (event.target === canvas || event.target === canvas.parentElement);
      if (startsIntro || isGameInput(event.target)) this.effects.play('click');
      if (startsIntro) this.go('intro');
    };
    const outside = (event: FocusEvent) => { if (event.target !== canvas) this.focus.clear(); };
    const wheel = (_pointer: Phaser.Input.Pointer, _objects: unknown[], dx: number, dy: number) => {
      if (this.beat === 'downloads' && !this.noteOpen) this.scrollFiles(dy);
      else if (this.beat === 'verification' && !this.noteOpen) this.scrollPhotos(dx, dy);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('click', click, true);
    window.addEventListener('focusin', outside);
    this.input.on('wheel', wheel);
    window.addEventListener('pointermove', this.trackNote);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('click', click, true);
      this.effects.destroy();
      window.removeEventListener('focusin', outside);
      this.input.off('wheel', wheel);
      window.removeEventListener('pointermove', this.trackNote);
      this.clearView();
      this.frame.destroy();
      canvas.parentElement?.classList.remove('show-title');
    });
    this.go('title');
  }

  update() { this.tick?.(this.now()); }

  private clearView() {
    this.focus.clear();
    this.tick = undefined;
    this.notePointerX = undefined;
    this.noteView?.destroy(); this.noteView = undefined;
    this.view?.destroy(); this.view = undefined;
    this.listView?.destroy(); this.listView = undefined;
    this.listCamera.visible = this.listCamera.inputEnabled = false;
  }

  go(beat: Beat, redraw = false) {
    if (this.view && this.beat === beat && !redraw) return;
    this.clearView();
    this.beat = beat;
    this.game.canvas.parentElement?.classList.toggle('show-title', beat === 'title');
    this.frame.root.setVisible(beat !== 'title' && beat !== 'reaction');
    const root = this.add.container(); this.pageRoot.add(root);
    this.view = new UI(this, root, () => true, () => this.focus.pointer());
    this.tick = drawView(this, this.view) ?? undefined;
    if (beat === 'login') this.run.start(this.now());
    if (beat === 'downloads') this.drawFiles();
    if (beat === 'verification') this.drawPhotos();
    if (beat !== 'login') this.game.canvas.focus({ preventScroll: true });
    else if (!this.noteSeen) { this.noteSeen = true; this.openNote(); }
    else this.focusPassword();
  }

  browserBack() {
    if (this.beat === 'assignment') {
      if (!this.run.uploadedFileId && this.run.selectedFileId === target.file) this.run.cancelUpload();
      this.go('login');
    } else this.go('default');
  }

  openAssignment() { this.go(this.authenticated ? 'assignment' : 'login'); }

  private focusPassword() {
    this.view?.fields[0]?.focus({ preventScroll: true });
  }

  confirmPassword(value: string, field: HTMLInputElement) {
    if (value !== account.password) {
      field.setAttribute('aria-invalid', 'true');
      this.focusPassword();
      return;
    }
    this.verificationCleared.clear();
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
    this.focusPassword();
    const root = this.add.container(noteOffscreenX, 0); this.overlayRoot.add(root);
    const ui = new UI(this, root, () => this.noteOpen && this.noteMotion !== 'closing', () => this.focus.pointer());
    this.noteView = ui;
    this.notePointerX = undefined;
    this.noteMotion = 'entering';
    ui.image(artSlot('password-note'));
    ui.hit(layout.noteDismiss, () => this.closeNote());
    ui.tween({ targets: root, x: 0, duration: 450, ease: 'Cubic.Out', onComplete: () => {
      this.noteMotion = 'tracking';
      this.moveNote();
    } });
  }

  private trackNote = (event: PointerEvent) => {
    if (!this.noteOpen || this.noteMotion === 'closing' || event.pointerType !== 'mouse' || event.buttons) return;
    const viewport = this.game.canvas.getBoundingClientRect();
    if (!viewport.width || event.clientX < viewport.left || event.clientX > viewport.right ||
        event.clientY < viewport.top || event.clientY > viewport.bottom) return;
    this.notePointerX = (event.clientX - viewport.left) * size.width / viewport.width;
    this.moveNote();
  };

  private moveNote() {
    const note = this.noteView;
    if (!note || this.noteMotion !== 'tracking' || this.notePointerX === undefined) return;
    note.root.x = noteOffsetForPointer(this.notePointerX);
  }

  private closeNote() {
    const note = this.noteView;
    if (!note || this.noteMotion === 'closing') return;
    this.noteMotion = 'closing';
    this.focusPassword();
    this.tweens.killTweensOf(note.root);
    note.tween({ targets: note.root, x: noteOffscreenX, duration: 350, ease: 'Quad.In', onComplete: () => {
      if (this.noteView !== note) return;
      this.focus.clear();
      note.destroy(); this.noteView = undefined;
    } });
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
    this.listCamera.setViewport(x, y, layout.explorerViewport[2], layout.explorerViewport[3]).setScroll(x, y);
    this.listCamera.visible = this.listCamera.inputEnabled = true;
  }

  private drawPhotos() {
    const root = this.add.container(); this.listRoot.add(root);
    const ui = new UI(this, root, () => this.beat === 'verification', () => this.focus.pointer());
    this.listView = ui;
    verificationPhotos.forEach((photo, index) => {
      const bounds = layout.photoTiles[index];
      const image = ui.image(artSlot(photo.asset, bounds));
      const control = ui.hit(bounds, () => {
        if (!photo.grass || this.verificationCleared.has(index)) return;
        this.verificationCleared.add(index);
        image?.setTexture('clear-1');
        if (this.verificationCleared.size === verificationPhotos.filter(item => item.grass).length) this.finishVerification();
      });
      control.focus = focused => {
        if (!focused) return;
        const viewport = layout.verificationViewport;
        const targetX = bounds[0] - viewport[0] + (bounds[2] - viewport[2]) / 2;
        const targetY = bounds[1] - viewport[1] + (bounds[3] - viewport[3]) / 2;
        this.scrollPhotos(targetX - this.photoScrollX, targetY - this.listScroll);
      };
    });
    this.listScroll = this.photoScrollX = 0;
    const [x, y, w, h] = layout.verificationViewport;
    this.listCamera.setViewport(x, y, w, h).setScroll(x, y);
    this.listCamera.visible = this.listCamera.inputEnabled = true;
  }

  scrollPhotos(dx: number, dy: number) {
    const [x, y, w, h] = layout.verificationViewport;
    this.photoScrollX = Math.max(0, Math.min(layout.verificationContent[0] - w, this.photoScrollX + dx));
    this.listScroll = Math.max(0, Math.min(layout.verificationContent[1] - h, this.listScroll + dy));
    this.listCamera.setScroll(x + this.photoScrollX, y + this.listScroll);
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
    this.run = new Run(); this.authenticated = false; this.verificationCleared.clear();
    this.assignmentStatus = ''; this.noteSeen = false;
    this.go('title', true);
  }
}
