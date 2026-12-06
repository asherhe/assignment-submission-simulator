import Phaser from 'phaser';
import musicUrl from '../assets/music/if-i-had-a-chicken.mp3?url';
import { loadArt } from './art.ts';
import { artSlot } from './art-map.ts';
import { files, target } from './fixtures.ts';
import { explorerListCrop, explorerPaneBands, isInExplorerPane, layout, noteOffscreenX, noteOffsetForPointer, size } from './layout.ts';
import { clock24, Run } from './run.ts';
import { Effects, loadEffects } from './sfx.ts';
import { Focus, interfaceTextStyle, UI } from './ui.ts';
import { drawView, type Beat } from './views.ts';

export class Laptop extends Phaser.Scene {
  run = new Run();
  readonly effects = new Effects(this);
  beat: Beat = 'title';
  authenticated = false;
  private noteSeen = false;
  private pageRoot!: Phaser.GameObjects.Container;
  private overlayRoot!: Phaser.GameObjects.Container;
  private clockText!: Phaser.GameObjects.Text;
  private positionFileList?: (scroll: number) => void;
  private focus!: Focus;
  private frame!: UI;
  private view?: UI;
  private verificationView?: UI;
  private celebratingVerification = false;
  private listView?: UI;
  private noteView?: UI;
  private submissionView?: UI;
  private noteMotion: 'entering' | 'tracking' | 'closing' = 'tracking';
  private pointerX?: number;
  private tick?: (now: number) => void;
  private listScroll = 0;
  private screenShake?: Animation;

  get noteOpen() { return !!this.noteView; }
  now() { return Math.floor(performance.now()); }
  preload() { loadArt(this); loadEffects(this); }

  create() {
    // Page art and field text go under the bezel; the notebook hand goes over it.
    this.pageRoot = this.add.container();
    const bezelRoot = this.add.container();
    this.overlayRoot = this.add.container();
    const canvas = this.game.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Assignment Submission Simulator. Painted controls support Tab and Enter. Escape dismisses the note or CAPTCHA. Arrow keys scroll the file list.');
    this.focus = new Focus(canvas, () => this.submissionView?.controls ?? this.verificationView?.controls ?? this.listView?.controls ?? [
      ...(this.view?.controls ?? []), ...(this.noteView?.controls ?? []),
    ]);
    this.frame = new UI(this, bezelRoot, () => false, () => {});
    this.frame.image(artSlot('laptop-bezel'));
    this.clockText = this.add.text(layout.clock.x, layout.clock.y, '', {
      ...interfaceTextStyle,
      fontSize: '34px',
      color: '#000000',
      align: 'right',
    }).setOrigin(1, 0).setVisible(false);
    this.overlayRoot.add(this.clockText);

    // The same loop plays across views and replays, independently of sound effects.
    const music = new Audio(musicUrl);
    music.loop = true;
    music.volume = 0.25;
    const startMusic = () => {
      // If autoplay is blocked, retry synchronously on game input.
      if (music.paused) void music.play().catch(() => undefined);
    };

    const isGameInput = (target: EventTarget | null) =>
      target === canvas || (target instanceof HTMLInputElement && target.classList.contains('game-input'));
    const key = (event: KeyboardEvent) => {
      if (this.beat !== 'title' && !isGameInput(event.target)) return;
      if (!event.repeat && !event.isComposing) {
        startMusic();
        this.effects.play('key');
      }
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
      }
    };
    const click = (event: MouseEvent) => {
      const startsIntro = this.beat === 'title' && (event.target === canvas || event.target === canvas.parentElement);
      if (startsIntro || isGameInput(event.target)) {
        startMusic();
        this.effects.play('click');
      }
      if (startsIntro) this.go('intro');
    };
    const outside = (event: FocusEvent) => { if (event.target !== canvas) this.focus.clear(); };
    const wheel = (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      if (this.beat === 'downloads') this.scrollFiles(dy);
    };
    window.addEventListener('keydown', key);
    window.addEventListener('click', click, true);
    window.addEventListener('focusin', outside);
    this.input.on('wheel', wheel);
    window.addEventListener('pointermove', this.trackPointer);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('click', click, true);
      music.pause();
      this.effects.destroy();
      window.removeEventListener('focusin', outside);
      this.input.off('wheel', wheel);
      window.removeEventListener('pointermove', this.trackPointer);
      this.clearView();
      this.frame.destroy();
      canvas.parentElement?.classList.remove('show-title', 'after-midnight');
    });
    this.go('title');
    startMusic();
  }

  update() {
    const now = this.now();
    this.tick?.(now);
    if (this.beat === 'intro') return; // The intro view uses the cutscene clock.
    this.game.canvas.parentElement?.classList.toggle('after-midnight', this.run.isLate(now));
    if (this.run.startedAt !== null) this.showClock(this.run.elapsed(now));
    else this.clockText.setVisible(false);
  }

  showClock(elapsedMs: number) {
    this.clockText.setText(clock24(elapsedMs)).setVisible(true);
  }

  private clearView() {
    this.focus.clear();
    this.tick = undefined;
    this.screenShake?.cancel(); this.screenShake = undefined;
    this.noteView?.destroy(); this.noteView = undefined;
    this.submissionView?.destroy(); this.submissionView = undefined;
    this.verificationView?.destroy(); this.verificationView = undefined;
    this.celebratingVerification = false;
    this.view?.destroy(); this.view = undefined;
    this.listView?.destroy(); this.listView = undefined;
    this.positionFileList = undefined;
  }

  go(beat: Beat, redraw = false) {
    if (this.celebratingVerification || (this.view && this.beat === beat && !redraw)) return;
    if (beat === 'verification' && this.beat === 'login' && this.view) {
      // Preserve the native input and its painted text beneath the challenge.
      this.focus.clear();
      this.beat = beat;
      this.noteView?.destroy(); this.noteView = undefined;
      const field = this.view.fields[0];
      if (field) field.hidden = true; // The hidden DOM input must not intercept overlay clicks.
      const root = this.add.container(); this.pageRoot.add(root);
      this.verificationView = new UI(this, root, () => this.beat === 'verification' && !this.celebratingVerification, () => this.focus.pointer());
      drawView(this, this.verificationView);
      this.game.canvas.focus({ preventScroll: true });
      return;
    }
    if (beat === 'login' && this.verificationView) {
      this.focus.clear();
      this.run.cancelVerification();
      this.verificationView.destroy(); this.verificationView = undefined;
      this.beat = beat;
      const field = this.view?.fields[0];
      if (field) field.hidden = false;
      this.focusPassword();
      return;
    }
    if (beat === 'downloads' && this.beat === 'assignment') {
      // Keep the actual browser scene underneath the picker, including live upload progress.
      this.focus.clear();
      this.beat = beat;
      this.drawFiles();
      return;
    }
    this.clearView();
    if (this.beat === 'verification' && beat !== 'verification') this.run.cancelVerification();
    this.beat = beat;
    this.game.canvas.parentElement?.classList.toggle('show-title', beat === 'title');
    this.frame.root.setVisible(beat !== 'title' && beat !== 'reaction');
    const root = this.add.container(); this.pageRoot.add(root);
    this.view = new UI(this, root, () => this.beat !== 'verification', () => this.focus.pointer());
    this.tick = drawView(this, this.view) ?? undefined;
    if (beat === 'login') this.run.start(this.now());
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

  showSubmission(message: string, late: boolean) {
    if (this.submissionView) return;
    const root = this.add.container(); this.overlayRoot.add(root);
    this.focus.clear();
    this.submissionView = new UI(this, root, () => true, () => this.focus.pointer());
    this.submissionView.submission(message, late, () => this.replay(true));
  }

  private focusPassword() {
    this.view?.fields[0]?.focus({ preventScroll: true });
  }

  confirmPassword(value: string) {
    if (this.beat === 'login' && this.run.beginVerification(value)) {
      this.view?.fields[0]?.removeAttribute('aria-invalid');
      this.go('verification');
    }
  }

  beginVerificationCelebration() {
    if (this.beat !== 'verification' || this.celebratingVerification) return false;
    this.celebratingVerification = true;
    this.focus.clear();
    return true;
  }

  finishVerification() {
    if (this.beat !== 'verification' || !this.celebratingVerification) return;
    this.celebratingVerification = false;
    if (!this.run.completeVerification()) {
      this.view?.fields[0]?.setAttribute('aria-invalid', 'true');
      this.go('login');
      this.shakeScreen();
      return;
    }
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
    this.noteMotion = 'entering';
    ui.image(artSlot('password-note'));
    ui.hit(layout.noteDismiss, () => this.closeNote());
    ui.tween({ targets: root, x: 0, duration: 450, ease: 'Cubic.Out', onComplete: () => {
      this.noteMotion = 'tracking';
      this.moveNote();
    } });
  }

  private trackPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const viewport = this.game.canvas.getBoundingClientRect();
    if (!viewport.width || event.clientX < viewport.left || event.clientX > viewport.right ||
        event.clientY < viewport.top || event.clientY > viewport.bottom) return;
    this.pointerX = (event.clientX - viewport.left) * size.width / viewport.width;
    if (!event.buttons) this.moveNote();
  };

  private moveNote() {
    const note = this.noteView;
    if (!note || this.noteMotion !== 'tracking' || this.pointerX === undefined) return;
    note.root.x = noteOffsetForPointer(this.pointerX);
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
    const root = this.add.container(); this.pageRoot.add(root);
    const ui = new UI(this, root, () => this.beat === 'downloads', () => this.focus.pointer());
    this.listView = ui;
    // Block pointer input to the visible but inactive browser without adding a visual scrim.
    root.add(this.add.zone(0, 0, size.width, size.height).setOrigin(0).setInteractive());
    const backing = this.add.graphics().fillStyle(0xffffff);
    for (const band of explorerPaneBands) backing.fillRect(...band);
    root.add(backing);
    const slot = artSlot('explorer-list');
    const list = explorerPaneBands.map(band => ({ band, image: ui.image(slot) }));
    const frame = artSlot('explorer-base');
    ui.image(frame);
    const rows = this.add.container(); root.add(rows);
    layout.fileRows.forEach((bounds, index) => {
      const control = ui.hit(bounds, () => this.chooseFile(index), {
        parent: rows,
        clip: (x, y) => {
          const screenY = y - this.listScroll;
          return isInExplorerPane(x, screenY) &&
            this.textures.getPixelAlpha(Math.floor(x - frame.bounds[0]), Math.floor(screenY - frame.bounds[1]), frame.asset) === 0;
        },
      });
      control.focus = focused => {
        if (!focused) return;
        const [, vy, , vh] = layout.explorerViewport;
        if (bounds[1] - this.listScroll < vy) this.scrollFiles(bounds[1] - this.listScroll - vy);
        else if (bounds[1] + bounds[3] - this.listScroll > vy + vh) this.scrollFiles(bounds[1] + bounds[3] - this.listScroll - vy - vh);
      };
    });
    this.positionFileList = scroll => {
      rows.y = -scroll;
      for (const { band, image } of list) {
        if (!image) continue;
        const crop = explorerListCrop(band, slot.bounds, scroll);
        image.setY(slot.bounds[1] - scroll).setVisible(!!crop);
        if (crop) image.setCrop(...crop);
      }
    };
    this.listScroll = 0;
    this.positionFileList(0);
  }

  scrollFiles(delta: number) {
    this.listScroll = Math.max(0, Math.min(layout.fileContentHeight - layout.explorerViewport[3], this.listScroll + delta));
    this.positionFileList?.(this.listScroll);
  }

  private chooseFile(index: number) {
    if (this.beat !== 'downloads') return;
    if (!this.run.selectFile(files[index].id, this.now())) {
      this.shakeScreen();
      return;
    }
    this.go('assignment');
  }

  private shakeScreen() {
    // Animate the composed canvas so page art, text, and overlays all move together.
    this.screenShake?.cancel();
    this.screenShake = this.game.canvas.animate(
      [0, -7, 7, -5, 5, -2, 0].map(x => ({ transform: `translateX(${x}px)` })),
      { duration: 250 },
    );
  }

  replay(startImmediately = false) {
    this.game.canvas.parentElement?.classList.remove('after-midnight');
    this.run = new Run(); this.authenticated = false;
    this.noteSeen = false;
    this.go(startImmediately ? 'intro' : 'title', true);
  }
}
