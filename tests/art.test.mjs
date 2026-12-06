import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { artRevision, artSources } from '../src/art-map.ts';
import { layout, noteClearX, noteOffscreenX, noteOffsetForPointer, size } from '../src/layout.ts';
import { account, files, target, verificationPhotos } from '../src/fixtures.ts';

// Immutable origin/art@7e112e1 PNG blobs define the presentation. Tests protect
// source bytes and native placements while code follows the painted controls.
const originalBlobs = {
  'laptop_overlay.png': 'dfd7c6de2b7cb2cf8841f3b3e0b21f2e813d44fb',
  'assignment_page.png': '21ea75d45409850331c64cb081777f3317501ba6',
  'default_page.png': '4668036b106b7c888bb7e6bc84b5fcfa43a80b09',
  'login_page.png': 'e07224d9b134d24d790e7bdace9484b2460de70b',
  'tab_overlay.png': 'e56b2c60abd672da6d08bbefa1c17203fd095c1f',
  'password_note.png': '6872e6e7c9981516f498f1123bc970d49cdc590c',
  'shocked_man.png': '8835e616adbeb0e173bfb18545402d335f78bda8',
  'explorer_base.png': '424448e3c06606a4dfd9a8aa0aa86faae44dc1b8',
  'explorer_list.png': '8ff8d11aab07126fea251ce28220edce3536b30b',
  'recaptcha_page.png': '702be8d0360796514c3a4fea2cd59805cbd948c2',
  'grass_1.png': 'f0bae65e714153b9665f7d8278ab58e3b7185099',
  'grass_2.png': 'cbe3c17e014d143351bcd6a22a2b0960d19585dc',
  'grass_3.png': 'c081ce349ebe0c39cfe75ad9f2643b32c9cc3150',
  'grass_4.png': '4c63245d8f4ced2bec864f55c38a27aa6b028460',
  'grass_5.png': 'c1842b28ef786b28562f7c755fe9d2d9eb5aaba0',
  'not_grass_1.png': '54bce7f018f0ac8ba7482ee86429ee130cfd8f8a',
  'not_grass_2.png': '29fd72883f47c9d24ee8e3b024bdb7a1c4118864',
  'not_grass_3.png': '0be5b5720d353a31dcec0c20c75eb7a4f1a160c4',
  'not_grass_4.png': 'f6d6d40d8fadd71d3e226718ee83dbb284d701e0',
};

function inside([x, y, w, h], [bx, by, bw, bh]) {
  return x >= bx && y >= by && w > 0 && h > 0 && x + w <= bx + bw && y + h <= by + bh;
}

test('supplied PNGs retain exact bytes and match their mapped dimensions', () => {
  const files = readdirSync(new URL('../src/art/', import.meta.url)).filter(name => name.endsWith('.png')).sort();
  assert.deepEqual(files, [...Object.keys(originalBlobs), 'notification_1.png', 'notification_2.png'].sort());
  assert.deepEqual(Object.values(artSources).map(source => source.file).sort(), files);
  const canvas = [0, 0, size.width, size.height];
  for (const source of Object.values(artSources)) {
    const png = readFileSync(new URL(`../src/art/${source.file}`, import.meta.url));
    const blob = createHash('sha1').update(`blob ${png.length}\0`).update(png).digest('hex');
    if (source.file in originalBlobs) assert.equal(blob, originalBlobs[source.file], `${source.file} source bytes changed`);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), source.width, `${source.file} width`);
    assert.equal(png.readUInt32BE(20), source.height, `${source.file} height`);
    if (source !== artSources['intro-reaction']) {
      assert.deepEqual(source.bounds.slice(2), [source.width, source.height], `${source.file} placement must be native size`);
    }
    // The native file list and photo grid have a larger scrollable world;
    // dedicated cameras show them inside the existing painted windows.
    const scrollable = source.file === 'explorer_list.png' || /^(not_)?grass_/.test(source.file);
    if (!scrollable) assert.ok(inside(source.bounds, canvas), `${source.file} extends beyond the canvas`);
    assert.equal('crop' in source, false);
  }
  assert.deepEqual(size, { width: 1728, height: 1080 });
  assert.equal(artRevision, '7e112e10aa63bc1f49981e50519c256d529e5cc7');
});

test('the title and laptop art match the fixed canvas and the reaction targets the full canvas', () => {
  const title = readFileSync(new URL('../assets/title_screen.png', import.meta.url));
  assert.deepEqual([title.readUInt32BE(16), title.readUInt32BE(20)], [size.width, size.height]);
  const canvas = [0, 0, size.width, size.height];
  assert.deepEqual(artSources['laptop-bezel'].bounds, canvas);
  assert.deepEqual(artSources['intro-reaction'].bounds, canvas);
});

test('the hand moves right at twice the mouse travel toward the password field', () => {
  assert.equal(noteOffsetForPointer(size.width), 0);
  assert.equal(noteOffsetForPointer(0), noteOffscreenX);
  assert.equal(noteOffsetForPointer(1050) - noteOffsetForPointer(1100), 100);
  const passwordRight = layout.password[0] + layout.password[2];
  assert.ok(noteOffsetForPointer(passwordRight) >= noteClearX);
});

test('both painted notifications fit inside the browser page', () => {
  const browser = artSources['default-page'].bounds;
  const first = artSources['notification-1'];
  const second = artSources['notification-2'];
  assert.ok(inside(first.bounds, browser));
  assert.ok(inside(second.bounds, browser));
  assert.ok(first.bounds[1] + first.height <= second.bounds[1]);
});

test('fictional login and assignment fixtures match the unmodified painted text', () => {
  assert.equal(account.username, 'steve098');
  assert.equal(account.password, 'dQw4w9WgXcQ');
  assert.equal(target.filename, 'the FINAL Assignment v3.pdf');
});

test('invisible interaction bounds follow painted fields, buttons, browser controls, and native photos', () => {
  // Painted regions are intentionally generous at their rough hand-drawn edges.
  assert.ok(inside(layout.password, [836, 590, 350, 85]), 'password input must stay in painted field');
  assert.ok(inside(layout.login, [930, 675, 250, 80]), 'login hit area must follow painted Login');
  assert.ok(inside(layout.choose, [500, 475, 300, 105]), 'Choose File hit area must follow painted button');
  assert.ok(inside(layout.submit, [1040, 685, 260, 85]), 'Submit hit area must follow painted button');
  assert.ok(inside(layout.progress, [450, 575, 730, 100]), 'progress must stay in painted trough');
  assert.ok(inside(layout.browserBack, [246, 215, 50, 65]));
  assert.ok(inside(layout.browserReload, [325, 210, 70, 75]));
  assert.equal(layout.tabs.length, 3);
  for (const tab of layout.tabs) assert.ok(inside(tab, [246, 140, 970, 80]));
  assert.equal(layout.photoTiles.length, 9);
  layout.photoTiles.forEach((bounds, index) => assert.deepEqual(bounds, [640 + (index % 3) * 500, 425 + Math.floor(index / 3) * 500, 500, 500]));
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
  assert.ok(inside(layout.explorerBack, [430, 340, 75, 70]));
  const scrollLimit = layout.fileContentHeight - layout.explorerViewport[3];
  assert.ok(scrollLimit > 0);
  const [x, y, w, h] = layout.fileRows.at(-1);
  assert.ok(inside([x, y - scrollLimit, w, h], layout.explorerViewport), 'last painted row must be reachable by scrolling');
  const list = Object.values(artSources).find(source => source.file === 'explorer_list.png');
  assert.equal(list.bounds[0], 246, 'source list padding must align names and dates with painted headers');
});


test('native nine-photo verification world fits its painted viewport through panning', () => {
  assert.deepEqual(artSources['recaptcha-page'].bounds, [246, 140, 1199, 670]);
  assert.deepEqual(layout.verificationViewport, [640, 425, 400, 320]);
  assert.deepEqual(layout.verificationContent, [1500, 1500]);
  assert.equal(verificationPhotos.length, 9);
  assert.equal(verificationPhotos.filter(photo => photo.grass).length, 5);
  assert.equal(verificationPhotos.filter(photo => !photo.grass).length, 4);
  const assets = verificationPhotos.map(photo => photo.asset);
  assert.equal(new Set(assets).size, 9);
  const expected = Object.entries(artSources).filter(([, source]) => /^(not_)?grass_/.test(source.file)).map(([id]) => id);
  assert.deepEqual([...assets].sort(), expected.sort());
  const [vx, vy, vw, vh] = layout.verificationViewport;
  const [width, height] = layout.verificationContent;
  for (const [index, [x, y, w, h]] of layout.photoTiles.entries()) {
    const source = artSources[verificationPhotos[index].asset];
    assert.deepEqual(source.bounds, [x, y, w, h]);
    assert.deepEqual([w, h], [source.width, source.height]);
    const centerX = x + w / 2, centerY = y + h / 2;
    const scrollX = Math.max(0, Math.min(width - vw, centerX - vx - vw / 2));
    const scrollY = Math.max(0, Math.min(height - vh, centerY - vy - vh / 2));
    assert.ok(centerX - scrollX >= vx && centerX - scrollX <= vx + vw, `photo ${index} horizontal reachability`);
    assert.ok(centerY - scrollY >= vy && centerY - scrollY <= vy + vh, `photo ${index} vertical reachability`);
  }
});
