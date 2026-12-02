/** Browser/GPU regression suite. Requires installed Chrome (or QUALITY_BROWSER=msedge).
 * Starts an isolated Vite server; writes visual review sheets to artifacts/quality. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const output = new URL('../artifacts/quality/', import.meta.url);
await mkdir(output, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: process.env.QUALITY_BROWSER || 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Import the real app modules without mounting the animated app/thumbnails.
  await page.route('**/quality-harness', route => route.fulfill({ contentType: 'text/html', body: '<title>Source quality</title>' }));
  await page.goto(`${server.resolvedUrls.local[0]}quality-harness`);
  const result = await page.evaluate(async () => {
    const { prepareSource, oklab } = await import('/src/engine/source.ts');
    const { Renderer } = await import('/src/engine/renderer.ts');
    const { BUILT_IN_PRESETS } = await import('/src/model/presets.ts');
    const { useStore } = await import('/src/store.ts');
    const checks = [];
    const check = (condition, name) => { if (!condition) throw new Error(name); checks.push(name); };
    const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const pale = canvas(240, 240), ctx = pale.getContext('2d');
    ctx.fillStyle = '#e5f3f5'; ctx.fillRect(0, 0, 240, 240);
    ctx.fillStyle = '#72a6bc'; ctx.strokeStyle = '#182c3c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(120, 125, 80, 95, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Interior deliberately matches the background exactly, enclosed by the subject.
    ctx.fillStyle = '#e5f3f5'; ctx.beginPath(); ctx.ellipse(120, 135, 55, 68, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#182c3c';
    for (const x of [95, 145]) { ctx.beginPath(); ctx.arc(x, 110, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#eead53'; ctx.fillRect(111, 130, 18, 9);
    const paleBitmap = await createImageBitmap(pale);
    const prepared = prepareSource(paleBitmap);
    const mask = prepared.features.getContext('2d').getImageData(0, 0, 240, 240).data;
    check(mask[(150 * 240 + 120) * 4] === 255, 'Enclosed pale interior remains foreground');
    check(mask[(10 * 240 + 10) * 4] === 0, 'Connected exterior is separated');
    check(prepared === prepareSource(paleBitmap), 'Source analysis is reused');
    check(prepared.illustration, 'Flat illustration is recognized');
    check(Math.abs(oklab([1, 1, 1])[2]) < .00001, 'Neutral colours remain neutral in Oklab');

    const transparent = canvas(240, 240), tc = transparent.getContext('2d');
    tc.drawImage(pale, 40, 30, 160, 180);
    tc.clearRect(100, 100, 20, 20);
    const transparentBitmap = await createImageBitmap(transparent);
    const transparentSource = prepareSource(transparentBitmap);
    const alpha = transparentSource.features.getContext('2d').getImageData(0, 0, 240, 240).data;
    check(alpha[3] === 0 && alpha[(105 * 240 + 105) * 4 + 3] === 0, 'Exterior and interior transparency survive analysis');
    const photo = await createImageBitmap(await (await fetch('/review/test-image.jpg')).blob());
    check(!prepareSource(photo).illustration, 'Detailed photograph is recognized');
    const c = canvas(480, 480), r = new Renderer(c, 480, 480);
    const read = () => { const data = new Uint8Array(c.width * c.height * 4); r.gl.readPixels(0, 0, c.width, c.height, r.gl.RGBA, r.gl.UNSIGNED_BYTE, data); return data; };
    const render = look => { r.render(look, 0); check(r.gl.getError() === 0, `${look.name}: valid GPU render`); return read(); };
    const lookFor = name => structuredClone(BUILT_IN_PRESETS.find(p => p.name === name));
    const sheets = [];
    const target = BUILT_IN_PRESETS.filter(p => p.pattern.type === 'cells' || p.pattern.type === 'garden');
    for (const [name, bitmap] of [['pale', paleBitmap], ['transparent', transparentBitmap], ['photo', photo]]) {
      const sheet = canvas(280 * (target.length + 1), 308), sc = sheet.getContext('2d');
      sc.fillStyle = '#17171a'; sc.fillRect(0, 0, sheet.width, sheet.height); sc.font = '14px sans-serif';
      sc.drawImage(bitmap, 0, 28, 280, 280); sc.fillStyle = '#fff'; sc.fillText('Original', 8, 19);
      r.setPhoto(bitmap);
      for (const [i, preset] of target.entries()) {
        render(preset); sc.drawImage(c, (i + 1) * 280, 28, 280, 280);
        sc.fillStyle = '#fff'; sc.fillText(preset.name, (i + 1) * 280 + 8, 19);
      }
      sheets.push({ name, png: sheet.toDataURL().split(',')[1] });
    }
    r.setPhoto(paleBitmap);
    const garden = lookFor('Pixel Garden');
    garden.pattern.subject = false; garden.pattern.gardenShimmer = 0;
    r.resize(1080, 1080); const full = render(garden);
    r.resize(540, 540); const half = render(garden);
    let mismatches = 0;
    for (let y = 0; y < 540; y++) for (let x = 0; x < 540; x++) for (let ch = 0; ch < 3; ch++) {
      if (half[(y * 540 + x) * 4 + ch] !== full[(y * 2 * 1080 + x * 2) * 4 + ch]) mismatches++;
    }
    check(mismatches === 0, 'Pixel Garden grid/colours match at preview and export resolutions');
    check(Math.abs(half[0] - 229) <= 2 && Math.abs(half[1] - 243) <= 2 && Math.abs(half[2] - 245) <= 2, 'Pale background retains its source colour');
    garden.pattern.keep = false; const recoloured = render(garden);
    check(recoloured.some((v, i) => v !== half[i]), 'Custom palette changes Pixel Garden');
    garden.pattern.keep = true;
    r.setPhoto(photo); garden.pattern.gardenShimmer = 1;
    const shimmer0 = render(garden); r.render(garden, .24); const shimmer1 = read();
    check(shimmer0.some((v, i) => v !== shimmer1[i]), 'Optional shimmer animates photographic colours');

    r.setPhoto(paleBitmap); r.resize(480, 480);
    const rain = lookFor('Square Rain'); rain.pattern.preserve = 1;
    const protectedImage = render(rain);
    const lumAt = (pixels, x, y) => { const i = ((479 - y * 2) * 480 + x * 2) * 4; return pixels[i] * .299 + pixels[i + 1] * .587 + pixels[i + 2] * .114; };
    check(lumAt(protectedImage, 120, 150) > lumAt(protectedImage, 10, 10) + 50, 'Square Rain retains the pale face against its background');
    check(lumAt(protectedImage, 120, 150) > lumAt(protectedImage, 95, 110) + 40, 'Square Rain retains dark eyes inside the pale face');
    rain.pattern.preserve = 0; const artistic = render(rain);
    check(artistic.some((v, i) => v !== protectedImage[i]), 'Feature protection can be adjusted');
    rain.pattern.thin = 8; const thin = render(rain);
    check(thin.some((v, i) => v !== artistic[i]), 'Keep thin still works with direct source sampling');

    // All presets share the changed mask path, so compile and render every one.
    for (const preset of BUILT_IN_PRESETS) render(preset);
    r.setPhoto(null);
    for (const preset of target.filter(p => p.pattern.type === 'cells')) render(preset);
    r.dispose();

    // Large upload keeps the original file while using a smaller live bitmap.
    const large = canvas(3000, 1000), lc = large.getContext('2d');
    lc.fillStyle = '#426c95'; lc.fillRect(0, 0, 3000, 1000);
    lc.fillStyle = '#fff'; lc.fillRect(1500, 0, 1, 1000);
    const blob = await new Promise(resolve => large.toBlob(resolve));
    const file = new File([blob], 'large-source.png', { type: 'image/png' });
    await useStore.getState().setPhotoFile(file);
    const upload = useStore.getState().photo;
    check(upload.sourceWidth === 3000 && upload.bitmap.width === 2048 && upload.file === file, 'Large upload preserves original and caps only the preview');
    const exportBitmap = await createImageBitmap(upload.file);
    check(exportBitmap.width === 3000, 'Export source decodes at original resolution');
    exportBitmap.close();
    // Deterministically delay one upload, then clear / replace it.
    const realDecode = window.createImageBitmap.bind(window);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    window.createImageBitmap = async (...args) => { if (args[0] === file) await gate; return realDecode(...args); };
    try {
      const pending = useStore.getState().setPhotoFile(file);
      useStore.getState().clearPhoto(); release(); await pending;
      check(useStore.getState().photo === null, 'Clearing cancels a pending upload');
    } finally { window.createImageBitmap = realDecode; }
    const smallBlob = await new Promise(resolve => pale.toBlob(resolve));
    const smallFile = new File([smallBlob], 'newer.png', { type: 'image/png' });
    let releaseOlder;
    const olderGate = new Promise(resolve => { releaseOlder = resolve; });
    window.createImageBitmap = async (...args) => { if (args[0] === file) await olderGate; return realDecode(...args); };
    try {
      const older = useStore.getState().setPhotoFile(file);
      await useStore.getState().setPhotoFile(smallFile); releaseOlder(); await older;
      check(useStore.getState().photo.file === smallFile, 'A slow earlier upload cannot replace a newer one');
    } finally { window.createImageBitmap = realDecode; useStore.getState().clearPhoto(); }
    paleBitmap.close(); transparentBitmap.close(); photo.close();
    return { checks, sheets, presets: BUILT_IN_PRESETS.length, uploadPng: large.toDataURL().split(',')[1] };
  });
  for (const sheet of result.sheets) await writeFile(new URL(`${sheet.name}.png`, output), Buffer.from(sheet.png, 'base64'));
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByRole('button', { name: 'Pause animation', exact: true }).click();
  await page.getByLabel('Search presets').fill('Pixel Garden');
  await page.getByRole('button', { name: 'Apply Pixel Garden', exact: true }).click();
  await page.getByLabel('Upload image', { exact: true }).setInputFiles({ name: 'large-source.png', mimeType: 'image/png', buffer: Buffer.from(result.uploadPng, 'base64') });
  await page.getByText('3000 \u00d7 1000 source', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Adapt to illustration', exact: true }).click();
  assert.equal(await page.getByRole('slider', { name: 'Preserve features', exact: true }).inputValue(), '1');
  result.checks.push('Upload dimensions and suggested illustration settings work in the UI');
  await page.evaluate(async () => {
    const { Renderer } = await import('/src/engine/renderer.ts');
    const setPhoto = Renderer.prototype.setPhoto;
    window.exportSourceWidths = [];
    Renderer.prototype.setPhoto = function (photo) { if (photo) window.exportSourceWidths.push(photo.width); return setPhoto.call(this, photo); };
  });
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const pngDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG', exact: true }).click();
  const png = await pngDownload;
  const pngBytes = await readFile(await png.path());
  assert.equal(pngBytes.subarray(1, 4).toString(), 'PNG');
  assert.equal(pngBytes.readUInt32BE(16), 1920);
  assert.equal(pngBytes.readUInt32BE(20), 640);
  assert.ok(await page.evaluate(() => window.exportSourceWidths.includes(3000)), 'PNG renderer receives full original upload');
  result.checks.push('PNG download uses the original 3000px upload at requested output dimensions');
  // Exercise the actual encoder without waiting for a default six-second clip.
  const mp4Download = page.waitForEvent('download');
  await page.evaluate(async () => {
    const { exportMP4 } = await import('/src/export/video.ts');
    const { useStore } = await import('/src/store.ts');
    const look = structuredClone(useStore.getState().look);
    look.size = { w: 320, h: 180 }; look.motion.loopSeconds = 1; look.motion.fps = 12;
    const photo = await createImageBitmap(useStore.getState().photo.file);
    try { await exportMP4(look, { photo, quality: 'draft' }); } finally { photo.close(); }
  });
  const mp4 = await mp4Download;
  const mp4Bytes = await readFile(await mp4.path());
  assert.equal(mp4Bytes.subarray(4, 8).toString(), 'ftyp');
  assert.ok(mp4Bytes.length > 1000);
  result.checks.push('MP4 encoder downloads a valid container using the original upload');
  assert.deepEqual(errors, [], 'No browser runtime errors');
  await writeFile(new URL('results.json', output), JSON.stringify({ checks: result.checks, presets: result.presets }, null, 2));
  console.log(`PASS: ${result.checks.length} checks; ${result.presets} presets rendered. Visual sheets: artifacts/quality/`);
} finally {
  await browser?.close();
  await server.close();
}
