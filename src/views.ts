import { artSlot } from './art-map.ts';
import { layout } from './layout.ts';
import { shuffleVerificationPhotos, target } from './fixtures.ts';
import { clock24, type Result } from './run.ts';
import type { Laptop } from './laptop.ts';
import type { UI } from './ui.ts';

export type Beat = 'title' | 'intro' | 'reaction' | 'default' | 'login' | 'verification' | 'assignment' | 'downloads';

function browser(game: Laptop, ui: UI) {
  ui.image(artSlot('browser-frame'));
  ui.hit(layout.browserBack, () => game.browserBack());
  ui.hit(layout.browserReload, () => game.replay());
  ui.hit(layout.tabs[0], () => game.go('default'));
  ui.hit(layout.tabs[1], () => game.go('login'));
  ui.hit(layout.tabs[2], () => game.openAssignment());
}

export function drawView(game: Laptop, ui: UI): void | ((now: number) => void) {
  switch (game.beat) {
    case 'title':
      // CSS shows the title during loading, fitted to the same canvas aspect.
      return;
    case 'intro':
      ui.image(artSlot('default-page'));
      ui.image(artSlot('browser-frame'));
      ui.after(500, () => {
        ui.image(artSlot('notification-1'));
        game.effects.play('notification');
      });
      ui.after(2000, () => {
        ui.image(artSlot('notification-2'));
        game.effects.play('notification');
      });
      ui.after(4000, () => game.go('reaction'));
      return;
    case 'reaction':
      ui.image(artSlot('intro-reaction'), 'cover');
      game.effects.play('reaction');
      ui.after(1_800, () => game.go('login'));
      return;
    case 'default':
      ui.image(artSlot('default-page'));
      browser(game, ui);
      return;
    case 'login': {
      const page = ui.image(artSlot('portal-login'));
      browser(game, ui);
      const field = ui.field(layout.password, {
        label: 'Painted password field', type: 'text', maxLength: 64,
        enter: () => login.activate?.(),
        input: () => login.refresh(),
      });
      const login = ui.hit(layout.login, () => game.confirmPassword(field.value, field), {
        enabled: () => field.value.length > 0,
        paintedOn: page,
      });
      login.refresh();
      ui.hit(layout.passwordLabel, () => game.openNote());
      return;
    }
    case 'verification': {
      ui.image(artSlot('portal-login'));
      ui.image(artSlot('browser-frame'));
      ui.image(artSlot('recaptcha-page'));
      const photos = shuffleVerificationPhotos();
      const selected = new Set<number>();
      photos.forEach((photo, index) => {
        const updateTile = ui.photoChoice(artSlot(photo.asset, layout.photoTiles[index]), () => {
          if (!selected.delete(index)) selected.add(index);
          updateTile(selected.has(index));
          if (photos.every((item, i) => item.grass === selected.has(i))) game.finishVerification();
        });
      });
      return;
    }
    case 'downloads':
      ui.image(artSlot('explorer-base'));
      ui.hit(layout.explorerBack, () => game.go('assignment'));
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
