import Phaser from 'phaser';
import { loadArt } from './art.ts';
import { artSlot } from './art-map.ts';
import { backInEaseOut } from './easing.ts';
import { files, target } from './fixtures.ts';
import {
  explorerListCrop, explorerPaneBands, isInExplorerPane, layout,
  noteLissajousOffset, noteOffscreenX, noteOffsetForPointer, size,
} from './layout.ts';
import { clock24, Run } from './run.ts';
import { Effects, loadEffects } from './sfx.ts';
import { scrollTitleTextAway } from './title.ts';
import { Focus, interfaceTextStyle, UI } from './ui.ts';
import { drawView, type Beat } from './views.ts';

const introPanMs = 1_200;
const introPanPullback = 0.7;
const introPanEase = (t: number) => backInEaseOut(t, introPanPullback);

type NotebookView = {
  ui: UI;
  dismiss: ReturnType<UI['hit']>;
  motion: 'entering' | 'tracking' | 'closing';
};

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
  private outgoingTitle?: UI;
  private reactionView?: UI;
  private verificationView?: UI;
  private celebratingVerification = false;
  private listView?: UI;
  private noteView?: NotebookView;
  private submissionView?: UI;
  private pointerX?: number;
  private tick?: (now: number) => void;
  private listScroll = 0;
  private screenShake?: Animation;

  constructor(readonly readMusicTime?: () => number | undefined) { super(); }

  get noteOpen() { return !!this.noteView && this.noteView.motion !== 'closing'; }
  now() { return Math.floor(performance.now()); }
  preload() { loadArt(this); loadEffects(this); }

  create() {
    // Page art and field text go under the bezel; the notebook hand goes over it.
    this.pageRoot = this.add.container();
    const bezelRoot = this.add.container();
    this.overlayRoot = this.add.container();
    const canvas = this.game.canvas;
    const gameRoot = canvas.parentElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Assignment Submission Simulator. Press any key to start from the title screen. Painted controls support Tab and Enter. Escape dismisses the note or CAPTCHA. Arrow keys scroll the file list.');
    this.focus = new Focus(canvas, () => this.submissionView?.controls ?? this.verificationView?.controls ?? this.listView?.controls ?? [
      ...(this.view?.controls ?? []), ...(this.noteView?.ui.controls ?? []),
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

    const isGameInput = (target: EventTarget | null) =>
      target === canvas || (target instanceof HTMLInputElement && target.classList.contains('game-input'));
    const key = (event: KeyboardEvent) => {
      // Let the page handle its own controls, and allow Tab to reach them from the title.
      if (event.target instanceof Element && event.target.closest('#game-info')) return;
      if (this.beat === 'title' && event.key === 'Tab') return;
      if (this.beat !== 'title' && !isGameInput(event.target)) return;
      if (!event.repeat && !event.isComposing) this.effects.play('key');
      if (this.beat === 'title') {
        if (event.repeat || event.isComposing) return;
        event.preventDefault();
        this.go('intro');
        return;
      }
      if (this.focus.key(event)) return;
      if (event.key === 'Escape' && this.beat === 'login' && this.noteOpen && !event.repeat) {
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
    const startsIntroFrom = (target: EventTarget | null) => this.beat === 'title' && (target === canvas || target === gameRoot);
    const press = (event: PointerEvent) => {
      // Play the mouse sound on press; the controls still activate on release.
      if (event.pointerType === 'mouse' && event.button === 0 &&
          (startsIntroFrom(event.target) || isGameInput(event.target))) this.effects.play('click');
    };
    const click = (event: MouseEvent) => {
      const startsIntro = startsIntroFrom(event.target);
      if (startsIntro || isGameInput(event.target)) {
        // Touch and keyboard-generated clicks do not play the press sound above.
        if (event.detail === 0 || ('pointerType' in event && event.pointerType !== 'mouse')) this.effects.play('click');
      }
      if (startsIntro) this.go('intro');
    };
    const outside = (event: FocusEvent) => { if (event.target !== canvas) this.focus.clear(); };
    const wheel = (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      if (this.beat === 'downloads') this.scrollFiles(dy);
    };
    // Follow the visual cycle directly so the sound cannot drift from the pulse.
    const heartbeat = (event: AnimationEvent) => {
      if (event.target === gameRoot && event.pseudoElement === '::before' &&
          event.animationName === 'midnight-vignette-pulse' && !this.run.result &&
          gameRoot?.classList.contains('after-midnight')) this.effects.play('heartbeat');
    };
    gameRoot?.addEventListener('animationstart', heartbeat);
    gameRoot?.addEventListener('animationiteration', heartbeat);
    window.addEventListener('keydown', key);
    window.addEventListener('pointerdown', press, true);
    window.addEventListener('click', click, true);
    window.addEventListener('focusin', outside);
    this.input.on('wheel', wheel);
    window.addEventListener('pointermove', this.trackPointer);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointerdown', press, true);
      window.removeEventListener('click', click, true);
      gameRoot?.removeEventListener('animationstart', heartbeat);
      gameRoot?.removeEventListener('animationiteration', heartbeat);
      this.effects.destroy();
      window.removeEventListener('focusin', outside);
      this.input.off('wheel', wheel);
      window.removeEventListener('pointermove', this.trackPointer);
      this.clearView();
      this.frame.destroy();
      canvas.parentElement?.classList.remove('after-midnight', 'vignette-paused');
    });
    this.go('title');
    canvas.parentElement?.classList.remove('loading-title');
  }

  update() {
    const now = this.now();
    this.tick?.(now);
    if (this.beat === 'intro' || this.beat === 'reaction') return; // Keep the cutscene clock.
    this.game.canvas.parentElement?.classList.toggle('after-midnight', this.run.isLate(now));
    if (this.run.startedAt !== null) this.showClock(this.run.elapsed(now));
    else this.clockText.setVisible(false);
  }

  showClock(elapsedMs: number) {
    this.clockText.setText(clock24(elapsedMs)).setVisible(true);
  }

  frameReaction(ui: UI, panProgress: number, zoomProgress: number) {
    const camera = this.cameras.main;
    const clock = this.clockText;
    const halfWidth = camera.width / 2;
    const halfHeight = camera.height / 2;
    const centerX = Phaser.Math.Linear(halfWidth, clock.x - clock.width / 2, panProgress);
    const centerY = Phaser.Math.Linear(halfHeight, clock.y + clock.height / 2, panProgress);
    const targetZoom = 0.3 * camera.width / Math.max(1, clock.width);
    const zoom = Phaser.Math.Linear(1, targetZoom, zoomProgress);
    // Move the world-space camera center first; magnification pivots around that center.
    camera.centerOn(centerX, centerY).setZoom(zoom);
    // Undo the camera transform for the full-screen reaction overlay only.
    ui.root.setPosition(centerX - halfWidth / zoom, centerY - halfHeight / zoom).setScale(1 / zoom);
  }

  private finishIntroPan() {
    if (!this.outgoingTitle) return;
    this.outgoingTitle.destroy();
    this.outgoingTitle = undefined;
    const camera = this.cameras.main;
    if (camera) camera.scrollY = 0;
  }

  private clearView() {
    this.focus.clear();
    this.tick = undefined;
    this.screenShake?.cancel(); this.screenShake = undefined;
    this.noteView?.ui.destroy(); this.noteView = undefined;
    this.submissionView?.destroy(); this.submissionView = undefined;
    this.verificationView?.destroy(); this.verificationView = undefined;
    this.celebratingVerification = false;
    if (this.reactionView) {
      this.effects.stop('reaction');
      this.reactionView.destroy(); this.reactionView = undefined;
      this.cameras.main?.setZoom(1).setScroll(0, 0);
    }
    this.view?.destroy(); this.view = undefined;
    this.finishIntroPan();
    this.listView?.destroy(); this.listView = undefined;
    this.positionFileList = undefined;
  }

  go(beat: Beat, redraw = false) {
    if (this.celebratingVerification || (this.view && this.beat === beat && !redraw)) return;
    const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (beat === 'verification' && this.beat === 'login' && this.view) {
      // Preserve the native input and its painted text beneath the challenge.
      this.focus.clear();
      this.beat = beat;
      this.slideNoteAway();
      const field = this.view.fields[0];
      if (field) field.hidden = true; // The hidden DOM input must not intercept overlay clicks.
      const root = this.add.container(); this.pageRoot.add(root);
      const ui = new UI(this, root,
        () => this.beat === 'verification' && root.scaleX === 1 && !this.celebratingVerification,
        () => this.focus.pointer(),
      );
      this.verificationView = ui;
      drawView(this, ui);
      if (!reducedMotion) {
        const [x, y, width, height] = layout.login;
        const pivotX = x + width / 2;
        const pivotY = y + height / 2;
        const zoom = { scale: 0 };
        const place = () => {
          // Keep the button center fixed while scaling the panel's canvas coordinates.
          const { scale } = zoom;
          root.setPosition((1 - scale) * pivotX, (1 - scale) * pivotY)
            .setScale(scale).setVisible(scale > 0);
        };
        place();
        ui.tween({ targets: zoom, scale: 1, duration: 280, ease: 'Cubic.Out', onUpdate: place, onComplete: place });
      }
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
      this.openNote();
      return;
    }
    if (beat === 'downloads' && this.beat === 'assignment') {
      // Keep the actual browser scene underneath the picker, including live upload progress.
      this.focus.clear();
      this.beat = beat;
      this.drawFiles();
      return;
    }
    if (beat === 'reaction') {
      if (this.beat !== 'intro' || !this.view) return;
      // Leave the laptop and its notifications in place beneath the reaction overlay.
      this.beat = beat;
      this.reactionView = new UI(this, this.add.container(), () => false, () => {});
      this.tick = drawView(this, this.reactionView) ?? undefined;
      this.tick?.(this.now());
      return;
    }
    const outgoingTitle = beat === 'intro' && this.beat === 'title' && !reducedMotion ? this.view : undefined;
    if (outgoingTitle) this.view = undefined; // Keep the title visible while the camera leaves it.
    this.clearView();
    if (this.beat === 'verification' && beat !== 'verification') this.run.cancelVerification();
    this.beat = beat;
    this.frame.root.setVisible(beat !== 'title' && beat !== 'lock-in');
    const root = this.add.container(); this.pageRoot.add(root);
    this.view = new UI(this, root, () => this.beat !== 'verification', () => this.focus.pointer());
    if (outgoingTitle) {
      this.outgoingTitle = outgoingTitle;
      // Keep the gap between the outgoing title and the laptop.
      const camera = this.cameras.main;
      outgoingTitle.root.y = camera.scrollY = -1.2 * size.height;
      scrollTitleTextAway(outgoingTitle);
      this.view.tween({
        targets: camera, scrollY: 0, duration: introPanMs, ease: introPanEase,
        onComplete: () => this.finishIntroPan(),
      });
    }
    this.tick = drawView(this, this.view, outgoingTitle ? introPanMs : 0) ?? undefined;
    if (beat === 'intro') this.tick?.(this.now());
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
    this.game.canvas.parentElement?.classList.add('vignette-paused');
    this.effects.stop('heartbeat');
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
      this.playErrorFeedback();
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
    const note = this.noteView ?? this.createNote();
    this.noteView = note;
    const { ui } = note;
    this.tweens.killTweensOf(ui.root);
    note.motion = 'entering';
    note.dismiss.refresh();
    ui.tween({ targets: ui.root, x: 0, duration: 450, ease: 'Cubic.Out', onComplete: () => {
      // Leave the fully revealed note in place until the pointer next moves.
      note.motion = 'tracking';
    } });
  }

  private createNote(): NotebookView {
    const root = this.add.container(noteOffscreenX, 0); this.overlayRoot.add(root);
    const ui = new UI(this, root, () => this.beat === 'login' && this.noteOpen, () => this.focus.pointer());
    // Drift the art and its hit area together without changing the slide position.
    const floating = this.add.container(); root.add(floating);
    const image = ui.image(artSlot('password-note'));
    if (image) floating.add(image);
    const dismiss = ui.hit(layout.noteDismiss, () => this.closeNote(), { parent: floating });
    const motion = { phase: 0 };
    ui.tween({ targets: motion, phase: 2 * Math.PI, duration: 3000, repeat: -1, ease: 'Linear', onUpdate: () => {
      const { x, y } = noteLissajousOffset(motion.phase, root.x);
      floating.setPosition(x, y);
    } });
    return { ui, dismiss, motion: 'entering' };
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
    if (note?.motion !== 'tracking' || this.pointerX === undefined) return;
    note.ui.root.x = noteOffsetForPointer(this.pointerX);
  }

  private closeNote() {
    if (!this.noteOpen) return;
    this.focusPassword();
    this.slideNoteAway();
  }

  private slideNoteAway() {
    const note = this.noteView;
    if (!note || note.motion === 'closing') return;
    note.motion = 'closing';
    note.dismiss.refresh(); // The moving note must not intercept CAPTCHA clicks.
    const { ui } = note;
    this.tweens.killTweensOf(ui.root);
    ui.tween({ targets: ui.root, x: noteOffscreenX, duration: 350, ease: 'Quad.In', onComplete: () => {
      if (this.noteView !== note) return;
      ui.destroy(); this.noteView = undefined;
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
      this.playErrorFeedback();
      return;
    }
    this.go('assignment');
  }

  private playErrorFeedback() {
    this.effects.play('warning-buzz');
    // Animate the composed canvas so page art, text, and overlays all move together.
    this.screenShake?.cancel();
    this.screenShake = this.game.canvas.animate(
      [0, -7, 7, -5, 5, -2, 0].map(x => ({ transform: `translateX(${x}px)` })),
      { duration: 250 },
    );
  }

  replay(startImmediately = false) {
    this.effects.stop('heartbeat');
    this.game.canvas.parentElement?.classList.remove('after-midnight', 'vignette-paused');
    this.run = new Run(); this.authenticated = false;
    this.noteSeen = false;
    this.go(startImmediately ? 'intro' : 'title', true);
  }
}
