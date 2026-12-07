import { artSlot, yippeeAnimation } from './art-map.ts';
import { backInEaseOut, cubicInOut } from './easing.ts';
import { layout, type Slot } from './layout.ts';
import { rules, shuffleVerificationPhotos, target } from './fixtures.ts';
import { clock24, type Result } from './run.ts';
import type { Laptop } from './laptop.ts';
import { drawTitle } from './title.ts';
import type { UI } from './ui.ts';

export type Beat = 'title' | 'intro' | 'reaction' | 'lock-in' | 'default' | 'login' | 'verification' | 'assignment' | 'downloads';

const reactionCameraMs = 1_000;
const reactionZoomPullback = 1.4;
const reactionZoomOutPower = 5;
const reactionPeakMs = 285; // Loudest part of the trimmed boom, relative to playback start.
const reactionFadeMs = 1_000;
const reactionDurationMs = reactionCameraMs + reactionPeakMs + reactionFadeMs;
const lockInDurationMs = 1_500;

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

export function drawView(game: Laptop, ui: UI, introLeadInMs = 0): void | ((now: number) => void) {
  switch (game.beat) {
    case 'title':
      return drawTitle(ui, globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, game.readMusicTime);
    case 'intro': {
      ui.image(artSlot('default-page'));
      ui.image(artSlot('browser-frame'));
      const upper = artSlot('notification-1');
      const lower = artSlot('notification-2');
      const bottomY = lower.bounds[1];
      let first: ReturnType<typeof slideNotification>;
      ui.after(introLeadInMs + 500, () => {
        first = slideNotification(ui, upper, bottomY);
        game.effects.play('notification');
      });
      ui.after(introLeadInMs + 2000, () => {
        slideNotification(ui, lower, bottomY);
        // Clear the bottom slot quickly as the incoming notification slides into it.
        if (first) ui.tween({ targets: first, y: upper.bounds[1], duration: 240, ease: 'Quart.Out' });
        game.effects.play('notification');
      });
      const untilReaction = ui.after(introLeadInMs + 4_000, () => game.go('reaction'));
      // Count through the reaction and lock-in so login begins with the full time limit.
      return () => game.showClock(-(untilReaction.getRemaining() + reactionDurationMs + lockInDurationMs));
    }
    case 'reaction': {
      const portrait = ui.image(artSlot('intro-reaction'), 'cover')?.setAlpha(0);
      const untilLockIn = ui.after(reactionDurationMs, () => {
        portrait?.setAlpha(0);
        game.go('lock-in');
      });
      const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      let boomAt: number | undefined;
      return () => {
        const remaining = untilLockIn.getRemaining();
        const elapsed = reactionDurationMs - remaining;
        game.showClock(-(remaining + lockInDurationMs));
        const cameraTime = reducedMotion ? 1 : Math.min(1, elapsed / reactionCameraMs);
        const zoomProgress = backInEaseOut(cameraTime, reactionZoomPullback, reactionZoomOutPower);
        game.frameReaction(ui, cubicInOut(cameraTime), zoomProgress);
        if (cameraTime < 1) return;
        if (boomAt === undefined) {
          boomAt = elapsed;
          game.effects.play('reaction');
        }
        const fadeStart = boomAt + reactionPeakMs;
        // A late frame can delay the boom; still finish the fade by the cut.
        const fadeEnd = Math.min(fadeStart + reactionFadeMs, reactionDurationMs);
        const alpha = elapsed <= fadeStart
          ? 0.5 * (elapsed - boomAt) / reactionPeakMs
          : 0.5 * Math.max(0, (fadeEnd - elapsed) / (fadeEnd - fadeStart));
        portrait?.setAlpha(alpha);
      };
    }
    case 'lock-in':
      ui.image(artSlot('intro-lock-in'), 'cover');
      game.effects.play('lock-in');
      ui.after(lockInDurationMs, () => game.go('login'));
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
      const field = ui.passwordField(layout.password, {
        label: 'Painted password field', maxLength: 64,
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
      const page = ui.image(artSlot('portal-assignment-base'));
      if (game.run.selectedFileId === target.file) ui.image(artSlot('portal-assignment-upload'));
      browser(game, ui);
      const progress = ui.progress(artSlot('portal-assignment-progbar'), layout.progress);
      ui.hit(layout.choose, () => game.go('downloads'), { enabled: () => !game.run.result });
      ui.hit(layout.progress, () => game.run.boost(game.now()), {
        enabled: () => !game.run.result && game.run.selectedFileId === target.file && !game.run.uploadedFileId,
      });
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
      const openedAt = game.now();
      let packetFrom = game.run.progress(openedAt);
      let packetTo = packetFrom;
      let packetAt = openedAt;
      const tick = (now: number) => {
        const value = game.run.progress(now);
        const t = Math.min(1, (now - packetAt) / rules.uploadPacketTweenMs);
        let shown = t === 1 ? packetTo : packetFrom + (packetTo - packetFrom) * t;
        if (value !== packetTo) {
          // Rebase from the visible fill if a click delivers another packet mid-transition.
          if (value === 0 || value === 1) shown = value;
          packetFrom = shown;
          packetTo = value;
          packetAt = now;
        }
        progress.set(shown, shown > 0 ? `${Math.floor(shown * 100)}%` : '');
        submit.refresh();
        if (value === 1 && !wasComplete) game.effects.play('upload-complete');
        wasComplete = value === 1;
      };
      tick(openedAt);
      return tick;
    }
  }
}
