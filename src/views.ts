import { artSlot, titleArt, yippeeAnimation } from './art-map.ts';
import { layout, titleStartOffset, type Slot } from './layout.ts';
import { shuffleVerificationPhotos, target } from './fixtures.ts';
import { clock24, type Result } from './run.ts';
import type { Laptop } from './laptop.ts';
import type { UI } from './ui.ts';

export type Beat = 'title' | 'intro' | 'reaction' | 'default' | 'login' | 'verification' | 'assignment' | 'downloads';

const reactionDurationMs = 1_800;

function browser(game: Laptop, ui: UI) {
  ui.image(artSlot('browser-frame'));
  ui.hit(layout.browserBack, () => game.browserBack());
  ui.hit(layout.browserReload, () => game.replay());
  ui.hit(layout.tabs[0], () => game.go('default'));
  ui.hit(layout.tabs[1], () => game.go('login'));
  ui.hit(layout.tabs[2], () => game.openAssignment());
}

function slideNotification(ui: UI, slot: Slot, y: number) {
  const [x, , width, height] = slot.bounds;
  const edge = layout.notificationEntryX;
  const image = ui.image({ ...slot, bounds: [edge, y, width, height] });
  if (!image) return;
  image.setVisible(false);
  ui.tween({
    targets: image,
    x,
    duration: 450,
    ease: 'Cubic.Out',
    onUpdate: () => {
      // Clip behind the bezel so the image can't bleed through its outer painted edges.
      const visibleWidth = Math.min(width, edge - image.x);
      image.setVisible(visibleWidth > 0);
      if (visibleWidth > 0) image.setCrop(0, 0, visibleWidth, height);
    },
    onComplete: () => { image.setCrop().setVisible(true); },
  });
  return image;
}

export function drawView(game: Laptop, ui: UI): void | ((now: number) => void) {
  switch (game.beat) {
    case 'title': {
      ui.image(titleArt.base);
      const start = ui.image(titleArt.start);
      if (!start || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      const [left, top] = titleArt.start.bounds;
      const motion = { phase: 0 };
      const place = () => {
        const { x, y } = titleStartOffset(motion.phase);
        start.setPosition(left + x, top + y);
      };
      place();
      ui.tween({ targets: motion, phase: 2 * Math.PI, duration: 6000, repeat: -1, ease: 'Linear', onUpdate: place });
      return;
    }
    case 'intro': {
      ui.image(artSlot('default-page'));
      ui.image(artSlot('browser-frame'));
      const upper = artSlot('notification-1');
      const lower = artSlot('notification-2');
      const bottomY = lower.bounds[1];
      let first: ReturnType<typeof slideNotification>;
      ui.after(500, () => {
        first = slideNotification(ui, upper, bottomY);
        game.effects.play('notification');
      });
      ui.after(2000, () => {
        slideNotification(ui, lower, bottomY);
        // Clear the bottom slot quickly as the incoming notification slides into it.
        if (first) ui.tween({ targets: first, y: upper.bounds[1], duration: 240, ease: 'Quart.Out' });
        game.effects.play('notification');
      });
      const untilReaction = ui.after(4_000, () => game.go('reaction'));
      // Count toward 23:59:30 using the cutscene timer, without starting the run.
      return () => game.showClock(-(untilReaction.getRemaining() + reactionDurationMs));
    }
    case 'reaction':
      ui.image(artSlot('intro-reaction'), 'cover');
      game.effects.play('reaction');
      ui.after(reactionDurationMs, () => game.go('login'));
      return;
    case 'default':
      ui.image(artSlot('default-page'));
      browser(game, ui);
      return;
    case 'login': {
      ui.image(artSlot('portal-login'));
      const buttonImage = ui.image(artSlot('portal-login-button'));
      const incorrect = ui.image(artSlot('portal-login-incorrect'))?.setVisible(false);
      browser(game, ui);
      const field = ui.field(layout.password, {
        label: 'Painted password field', type: 'text', maxLength: 64,
        enter: () => login.activate?.(),
        input: () => login.refresh(),
      });
      const login = ui.hit(layout.login, () => game.confirmPassword(field.value), {
        enabled: () => field.value.length > 0,
        buttonImage,
      });
      login.refresh();
      ui.hit(layout.passwordLabel, () => game.openNote());
      return () => { incorrect?.setVisible(field.getAttribute('aria-invalid') === 'true'); };
    }
    case 'verification': {
      const panel = artSlot('recaptcha-page');
      ui.image(panel);
      ui.dismissOutside(panel, () => game.go('login'));
      const photos = shuffleVerificationPhotos();
      const selected = new Set<number>();
      let selectionVersion = 0;
      photos.forEach((photo, index) => {
        const updateTile = ui.photoChoice(artSlot(photo.asset, layout.photoTiles[index]), () => {
          if (!selected.delete(index)) selected.add(index);
          const version = ++selectionVersion;
          const correct = photos.every((item, i) => item.grass === selected.has(i));
          // Let the final selection animate; an intervening click invalidates this completion.
          updateTile(selected.has(index), correct ? () => {
            if (version !== selectionVersion || !game.beginVerificationCelebration()) return;
            game.effects.play('yippee');
            ui.playAnimationOnce(yippeeAnimation.key, layout.verificationBody, yippeeAnimation.durationMs,
              () => game.finishVerification());
          } : undefined);
        });
      });
      return;
    }
    case 'downloads':
      // Laptop keeps the assignment view in place and opens the picker above it.
      return;
    case 'assignment': {
      const page = ui.image(artSlot(game.run.selectedFileId === target.file ? 'portal-assignment' : 'portal-assignment-blank'));
      browser(game, ui);
      const progress = ui.progress(layout.progress);
      ui.hit(layout.choose, () => game.go('downloads'), { enabled: () => !game.run.result });
      ui.hit(layout.progress, () => game.run.boost(game.now()), { enabled: () => !game.run.result && !game.run.uploadedFileId });
      const showResult = ({ late, elapsedMs }: Result) => {
        game.showSubmission(`you submitted${late ? ' late' : ''} on ${clock24(elapsedMs)}`, late);
      };
      const submit = ui.hit(layout.submit, () => {
        const result = game.run.submit(game.now());
        if (result) {
          submit.refresh();
          showResult(result);
          game.effects.play(result.late ? 'aaauuuughh' : 'yippee');
        }
      }, {
        enabled: () => !game.run.result && game.run.uploadedFileId === target.file,
        paintedOn: page,
      });
      if (game.run.result) showResult(game.run.result);
      // An already-complete upload should not ding when this view is reopened.
      let wasComplete = game.run.uploadedFileId === target.file;
      const tick = (now: number) => {
        const value = game.run.progress(now);
        progress.set(value, value > 0 ? `${Math.floor(value * 100)}%` : '');
        submit.refresh();
        if (value === 1 && !wasComplete) game.effects.play('upload-complete');
        wasComplete = value === 1;
      };
      tick(game.now());
      return tick;
    }
  }
}
