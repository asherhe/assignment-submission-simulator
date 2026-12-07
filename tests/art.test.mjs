import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { artRevision, artSources, passwordDots } from '../src/art-map.ts';
import { explorerListCrop, explorerPaneBands, isInExplorerPane, layout, noteOffscreenX, noteOffsetForPointer, size } from '../src/layout.ts';
import { account, files, target, verificationPhotos } from '../src/fixtures.ts';

// Protect the source bytes and native placements of gameplay artwork, including
// the updated verification and login exports installed after origin/art@7e112e1.
const expectedBlobs = {
  'laptop_overlay.png': 'dfd7c6de2b7cb2cf8841f3b3e0b21f2e813d44fb',
  'layout/assignment_page_base.png': '31aaa41aa80155e8ef08a27b14a31e1d0bf97386',
  'layout/assignment_page_upload.png': '019191119f05e5d1a040a8508cbb17ed9f35c070',
  'layout/assignment_page_progbar.png': 'dcff4526c3b0e65cc9306d2c51afd2c63b5b34e2',
  'layout/default_page.png': '4668036b106b7c888bb7e6bc84b5fcfa43a80b09',
  'layout/login_page.png': '7600696d2fbf4d3f86c4652763ad628702e422be',
  'layout/login_page_login.png': 'db79fd2817adc2d4a66e2810b27d3d9d4d3db4db',
  'layout/login_page_incorrect.png': 'e20d8f8052798cd7122b88e31a77a871d1384f3a',
  'layout/tab_overlay.png': 'e56b2c60abd672da6d08bbefa1c17203fd095c1f',
  'password_note.png': '6872e6e7c9981516f498f1123bc970d49cdc590c',
  'shocked_man.png': '8835e616adbeb0e173bfb18545402d335f78bda8',
  'layout/explorer_base.png': '424448e3c06606a4dfd9a8aa0aa86faae44dc1b8',
  'layout/explorer_list.png': '8ff8d11aab07126fea251ce28220edce3536b30b',
  'layout/recaptcha_page.png': '2090d1ad6a05984e681127922760a33caeed99e8',
  'recaptcha/frame.png': 'a29558f3a38e81d45cd24e896e3b2cee7c03f8fe',
  'recaptcha/grass_1.png': 'f0bae65e714153b9665f7d8278ab58e3b7185099',
  'recaptcha/grass_2.png': 'cbe3c17e014d143351bcd6a22a2b0960d19585dc',
  'recaptcha/grass_3.png': 'c081ce349ebe0c39cfe75ad9f2643b32c9cc3150',
  'recaptcha/grass_4.png': '4c63245d8f4ced2bec864f55c38a27aa6b028460',
  'recaptcha/grass_5.png': 'c1842b28ef786b28562f7c755fe9d2d9eb5aaba0',
  'recaptcha/not_grass_1.png': '54bce7f018f0ac8ba7482ee86429ee130cfd8f8a',
  'recaptcha/not_grass_2.png': '29fd72883f47c9d24ee8e3b024bdb7a1c4118864',
  'recaptcha/not_grass_3.png': '0be5b5720d353a31dcec0c20c75eb7a4f1a160c4',
  'recaptcha/not_grass_4.png': 'f6d6d40d8fadd71d3e226718ee83dbb284d701e0',
};

function inside([x, y, w, h], [bx, by, bw, bh]) {
  return x >= bx && y >= by && w > 0 && h > 0 && x + w <= bx + bw && y + h <= by + bh;
}

test('supplied PNGs retain exact bytes and match their mapped dimensions', () => {
  assert.deepEqual(Object.values(artSources).map(source => source.file).sort(),
    [...Object.keys(expectedBlobs), 'notifs/notif_1.png', 'notifs/notif_2.png', 'lock_in.png'].sort());
  const canvas = [0, 0, size.width, size.height];
  for (const source of Object.values(artSources)) {
    const png = readFileSync(new URL(`../assets/${source.file}`, import.meta.url));
    const blob = createHash('sha1').update(`blob ${png.length}\0`).update(png).digest('hex');
    if (source.file in expectedBlobs) assert.equal(blob, expectedBlobs[source.file], `${source.file} source bytes changed`);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), source.width, `${source.file} width`);
    assert.equal(png.readUInt32BE(20), source.height, `${source.file} height`);
    if (source !== artSources['intro-reaction'] && source !== artSources['intro-lock-in']) {
      assert.deepEqual(source.bounds.slice(2), [source.width, source.height], `${source.file} placement must be native size`);
    }
    // Only the file list extends past the canvas and is clipped at render time.
    const scrollable = source.file === 'layout/explorer_list.png';
    if (!scrollable) assert.ok(inside(source.bounds, canvas), `${source.file} extends beyond the canvas`);
    assert.equal('crop' in source, false);
  }
  assert.deepEqual(size, { width: 1728, height: 1080 });
  assert.equal(artRevision, '7e112e10aa63bc1f49981e50519c256d529e5cc7');
});

test('the five title layers and the laptop art match the fixed canvas and the reaction targets it', () => {
  for (const layer of ['base', 'assignment', 'submission', 'simulator', 'start']) {
    const title = readFileSync(new URL(`../assets/title/${layer}.png`, import.meta.url));
    assert.deepEqual([title.readUInt32BE(16), title.readUInt32BE(20)], [size.width, size.height]);
  }
  const canvas = [0, 0, size.width, size.height];
  assert.deepEqual(artSources['laptop-bezel'].bounds, canvas);
  assert.deepEqual(artSources['intro-reaction'].bounds, canvas);
  assert.deepEqual(artSources['intro-lock-in'].bounds, canvas);
});

test('password dot artwork contains four horizontal 32 × 48 slices', () => {
  const sheet = readFileSync(new URL('../assets/password_dot.png', import.meta.url));
  assert.deepEqual([passwordDots.count, passwordDots.width, passwordDots.height], [4, 32, 48]);
  assert.deepEqual([sheet.readUInt32BE(16), sheet.readUInt32BE(20)], [passwordDots.count * passwordDots.width, passwordDots.height]);
});

test('the three Login layers use the same native placement', () => {
  const base = artSources['portal-login'];
  for (const asset of ['portal-login-button', 'portal-login-incorrect']) {
    assert.deepEqual(artSources[asset].bounds, base.bounds);
  }
});

test('the clock is inset from the top-right corner of the painted browser', () => {
  const [left, top, width] = artSources['browser-frame'].bounds;
  assert.deepEqual(layout.clock, { x: left + width - 24, y: top + 24 });
});

test('the password note stays visible on the left and moves offscreen to the right', () => {
  assert.equal(noteOffsetForPointer(0), 0);
  assert.equal(noteOffsetForPointer(size.width / 2), 0);
  assert.equal(noteOffsetForPointer(1050) - noteOffsetForPointer(1000), 100);
  assert.equal(noteOffsetForPointer(size.width), noteOffscreenX);
});

test('the supplied notification PNGs are mapped in order and fit inside the browser page', () => {
  for (const n of [1, 2]) assert.equal(artSources[`notification-${n}`].file, `notifs/notif_${n}.png`);
  const browser = artSources['default-page'].bounds;
  const first = artSources['notification-1'];
  const second = artSources['notification-2'];
  assert.ok(inside(first.bounds, browser));
  assert.ok(inside(second.bounds, browser));
  assert.equal(second.bounds[1] - (first.bounds[1] + first.height), 12, 'gap between stacked notification sprites');
});

test('fictional login and assignment fixtures match the unmodified painted text', () => {
  assert.equal(account.username, 'steve098');
  assert.equal(account.password, 'dQw4w9WgXcQ');
  assert.equal(target.filename, 'the FINAL Assignment v3.pdf');
});

test('invisible interaction bounds follow painted fields, buttons, browser controls, and native photos', () => {
  // Painted regions are intentionally generous at their rough hand-drawn edges.
  assert.ok(inside(layout.password, [836, 590, 350, 85]), 'password input must stay in painted field');
  assert.deepEqual(layout.login, [960, 683, 229, 58], 'hit area must cover the full painted Login button');
  assert.ok(inside(layout.choose, [500, 475, 300, 105]), 'Choose File hit area must follow painted button');
  assert.ok(inside(layout.submit, [1040, 685, 260, 85]), 'Submit hit area must follow painted button');
  const [barX, barY] = artSources['portal-assignment-progbar'].bounds;
  assert.deepEqual(layout.progress, [barX + 222, barY + 459, 690, 63], 'crop and hit area must follow the painted fill');
  assert.ok(inside(layout.browserBack, [246, 215, 50, 65]));
  assert.ok(inside(layout.browserReload, [325, 210, 70, 75]));
  assert.equal(layout.tabs.length, 3);
  for (const tab of layout.tabs) assert.ok(inside(tab, [246, 140, 970, 80]));
  assert.ok(inside(layout.noteDismiss, [0, 0, size.width, size.height]));
});


test('painted explorer rows preserve filenames and scroll to the uniquely intended PDF', () => {
  assert.deepEqual(files.map(file => file.name), [
    'Assignment.pdf',
    'Assignment(1).pdf',
    'Assignment v2.pdf',
    'Assignment v3.pdf',
    'FINAL Assignment v3.pdf',
    'the FINAL Assignment v3.pdf',
    'FINAL FINAL Assignment v3.pdf',
    'Yo this is the FINAL Assignment.pdf',
  ]);
  assert.equal(files[5].id, target.file);
  assert.equal(files.filter(file => file.name === target.filename).length, 1);
  assert.equal(layout.fileRows.length, files.length);
  assert.ok(inside(layout.explorerViewport, [420, 450, 930, 300]));
  const scrollLimit = layout.fileContentHeight - layout.explorerViewport[3];
  assert.ok(scrollLimit > 0);
  const [x, y, w, h] = layout.fileRows.at(-1);
  assert.ok(inside([x, y - scrollLimit, w, h], layout.explorerViewport), 'last painted row must be reachable by scrolling');
  const list = Object.values(artSources).find(source => source.file === 'layout/explorer_list.png');
  assert.equal(list.bounds[0], 246, 'source list padding must align names and dates with painted headers');
});


test('the scrolling list stays inside the fixed cutout bands at either scroll limit', () => {
  const { bounds: list } = artSources['explorer-list'];
  const maxScroll = layout.fileContentHeight - layout.explorerViewport[3];
  assert.deepEqual(explorerPaneBands, [[463, 435, 857, 34], [455, 469, 890, 275], [455, 744, 289, 7]]);
  assert.equal(isInExplorerPane(700, 435), true);
  assert.equal(isInExplorerPane(700, 434), false);
  assert.equal(isInExplorerPane(700, 750), true);
  assert.equal(isInExplorerPane(1200, 750), false, 'backing and ink must not spill outside the lower-right rim');
  assert.equal(isInExplorerPane(700, 751), false);
  for (const scroll of [0, maxScroll / 2, maxScroll]) {
    for (const [x, y, w, h] of explorerPaneBands) {
      const [sx, sy, sw, sh] = explorerListCrop([x, y, w, h], list, scroll);
      assert.ok(inside([sx, sy, sw, sh], [0, 0, list[2], list[3]]));
      assert.deepEqual([list[0] + sx, list[1] - scroll + sy, sw, sh],
        [x, Math.max(y, list[1] - scroll), w, y + h - Math.max(y, list[1] - scroll)]);
    }
  }
});


test('all nine square photos fit as a fixed 3 × 3 grid inside the painted body', () => {
  assert.deepEqual(artSources['recaptcha-page'].bounds, [246, 140, 1199, 670]);
  assert.deepEqual(layout.verificationBody, [606, 444, 384, 314]);
  assert.equal(layout.photoTiles.length, 9);
  const frameRatio = artSources['recaptcha-selection-frame'].width / artSources['grass-1'].width;
  layout.photoTiles.forEach((tile, i) => {
    assert.deepEqual(tile, [649 + (i % 3) * 102, 452 + Math.floor(i / 3) * 102, 94, 94]);
    const [x, y, w, h] = tile;
    const overhang = w * (frameRatio - 1) / 2;
    assert.ok(inside([x - overhang, y - overhang, w * frameRatio, h * frameRatio], layout.verificationBody));
  });
  for (const { asset } of verificationPhotos) {
    assert.equal(artSources[asset].width, artSources[asset].height);
  }
});
