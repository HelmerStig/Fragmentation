/* Genera sprite pixel-art animati per i dettagli vivi dello stage Campo di Cotone (uccelli, cane, campana, foglie). */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const OUT_DIR = path.join(__dirname, 'assets', 'cotton');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function writePNG(filePath, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })), pngChunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(filePath, png);
  console.log(`  baked cotton/${path.basename(filePath)} (${w}x${h}, ${(png.length / 1024).toFixed(1)} KB)`);
}

const lerp = (a, b, t) => a + (b - a) * t;
function makePixel(pw, ph) {
  const buf = Buffer.alloc(pw * ph * 4);
  function px(x, y, col) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || ix >= pw || iy < 0 || iy >= ph) return;
    const i = (iy * pw + ix) * 4;
    buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 255;
  }
  function line(x0, y0, x1, y1, r, col) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.6));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, cx = lerp(x0, x1, t), cy = lerp(y0, y1, t), ri = Math.ceil(r);
      for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++)
        if (dx * dx + dy * dy <= r * r + 0.2) px(cx + dx, cy + dy, col);
    }
  }
  function ell(cx, cy, rx, ry, col) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) px(x, y, col);
      }
  }
  function outline(col = [32, 20, 14]) {
    const copy = Buffer.from(buf);
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const i = (y * pw + x) * 4;
      if (copy[i + 3] > 0) continue;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < pw && ny >= 0 && ny < ph && copy[(ny * pw + nx) * 4 + 3] > 0) { px(x, y, col); break; }
      }
    }
  }
  return { buf, px, line, ell, outline };
}

// 1. AVVOLTOIO / UCCELLO IN VOLO (2 frame: ali alte / ali basse, 64x48)
function bakeBird(frame) {
  const W = 64, H = 48, g = makePixel(W, H);
  const dark = [46, 32, 24], mid = [82, 58, 40], gold = [158, 114, 62];
  // Corpo e coda
  g.ell(34, 26, 9, 4.2, dark);
  g.ell(33, 25, 6, 2.2, mid);
  g.line(24, 27, 13, 30, 2.2, dark);
  // Testa + becco verso destra
  g.ell(44, 24, 3.6, 3.0, [110, 62, 46]);
  g.line(47, 24, 52, 26, 1.2, [196, 168, 108]);
  // Ali (frame 0 = ali alte, frame 1 = ali basse planate)
  if (frame === 0) {
    g.line(33, 24, 18, 9, 3.2, dark);
    g.line(18, 9, 7, 13, 2.4, dark);
    g.line(32, 23, 19, 11, 1.6, mid);
    g.line(19, 10, 10, 13, 1.0, gold);
    g.line(37, 23, 46, 11, 2.6, dark);
    g.line(46, 11, 56, 14, 2.0, mid);
  } else {
    g.line(33, 26, 18, 38, 3.2, dark);
    g.line(18, 38, 8, 34, 2.2, dark);
    g.line(32, 26, 19, 35, 1.4, mid);
    g.line(37, 26, 47, 36, 2.4, dark);
    g.line(47, 36, 56, 33, 1.8, mid);
  }
  g.outline([26, 16, 12]);
  writePNG(path.join(OUT_DIR, `bird_flap_${frame}.png`), W, H, g.buf);
}

// 2. CANE DA FATTORIA / SEGUGIO CHE TROTTA (3 frame ciclo corsa verso destra, 96x64)
function bakeHound(frame) {
  const W = 96, H = 64, g = makePixel(W, H);
  const furD = [98, 56, 32], furM = [148, 88, 48], furL = [194, 132, 74], belly = [212, 174, 126], ear = [66, 36, 22];
  const bob = frame === 1 ? -2 : 0;

  // Coda alzata scodinzolante
  g.line(22, 28 + bob, 9, 18 + (frame === 2 ? -3 : 2), 2.5, furD);
  g.line(21, 27 + bob, 11, 19 + (frame === 2 ? -3 : 2), 1.2, furL);

  // Zampe posteriori e anteriori animate (3 pose del trotto)
  const poses = [
    // [back1X, back2X, front1X, front2X]
    [16, 34, 62, 78],
    [24, 28, 66, 70],
    [34, 18, 76, 60]
  ][frame];
  const [b1, b2, f1, f2] = poses;

  // Zampe lato lontano (più scure)
  g.line(26, 36 + bob, b2, 58, 3.0, furD);
  g.line(64, 36 + bob, f2, 58, 2.8, furD);

  // Corpo snello da segugio del sud
  g.ell(45, 31 + bob, 23, 10.5, furD);
  g.ell(44, 29 + bob, 20, 8.2, furM);
  g.ell(42, 26 + bob, 14, 4.2, furL);
  g.ell(46, 37 + bob, 14, 3.5, belly);

  // Zampe lato vicino
  g.line(28, 35 + bob, b1, 59, 3.4, furM);
  g.line(27, 35 + bob, b1 - 1, 56, 1.4, furL);
  g.line(62, 35 + bob, f1, 59, 3.2, furM);
  g.line(61, 35 + bob, f1 - 1, 56, 1.4, furL);

  // Collo, collare rosso logoro, testa e orecchie lunghe cadenti
  g.line(62, 28 + bob, 72, 18 + bob, 6.2, furM);
  g.line(63, 25 + bob, 70, 21 + bob, 2.4, [156, 42, 30]); // collare
  g.ell(76, 18 + bob, 9, 6.8, furM);
  g.ell(84, 20 + bob, 6.5, 4.2, furL); // muso
  g.ell(89, 19 + bob, 2.2, 2.0, [28, 20, 18]); // tartufo
  g.px(78, 16 + bob, [28, 20, 18]); // occhio
  g.ell(71, 21 + bob, 4.2, 7.8, ear); // orecchio lungo cadente

  g.outline([32, 18, 12]);
  writePNG(path.join(OUT_DIR, `hound_run_${frame}.png`), W, H, g.buf);
}

// 3. CAMPANA DA CAMPO IN GHISA (64x64)
function bakeFieldBell() {
  const S = 64, g = makePixel(S, S);
  const ironD = [46, 44, 46], ironM = [78, 76, 78], ironL = [122, 118, 114], wood = [118, 84, 54];
  // Giogo superiore in legno/ferro
  g.line(16, 12, 48, 12, 3.5, wood);
  g.line(32, 10, 32, 22, 2.5, ironD);
  // Corpo campana svasato
  for (let y = 18; y <= 48; y++) {
    const t = (y - 18) / 30;
    const hw = 7 + Math.pow(t, 1.45) * 16;
    g.line(32 - hw, y, 32 + hw, y, 1.0, ironD);
    g.line(32 - hw * 0.72, y, 32 + hw * 0.55, y, 1.0, ironM);
    g.line(32 - hw * 0.45, y, 32 - hw * 0.15, y, 1.0, ironL);
  }
  // Batacchio inferiore
  g.ell(32, 52, 4.5, 4.2, ironD);
  g.ell(31, 51, 2.2, 2.0, ironL);
  g.outline([26, 18, 14]);
  writePNG(path.join(OUT_DIR, 'field_bell.png'), S, S, g.buf);
}

// 4. FOGLIA SECCA (24x24)
function bakeDryLeaf() {
  const S = 24, g = makePixel(S, S);
  g.ell(12, 12, 7, 4.2, [142, 86, 38]);
  g.ell(11, 11, 5, 2.4, [196, 134, 58]);
  g.line(5, 13, 19, 11, 0.7, [92, 54, 24]);
  g.outline([36, 22, 14]);
  writePNG(path.join(OUT_DIR, 'dry_leaf.png'), S, S, g.buf);
}

console.log('Baking Cotton Field animated life sprites ...');
bakeBird(0); bakeBird(1);
bakeHound(0); bakeHound(1); bakeHound(2);
bakeFieldBell();
bakeDryLeaf();
console.log('Done.');
