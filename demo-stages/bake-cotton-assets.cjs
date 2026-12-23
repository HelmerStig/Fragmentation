/* Genera texture PNG starter (albedo + normal map + prop RGBA) per lo stage di Slave: Campo di Cotone (Estate Torrida). */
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

function hash2(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function tileNoise(u, v, px, py, seed) {
  const x = ((u % 1) + 1) % 1 * px, y = ((v % 1) + 1) % 1 * py;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
  const fx = smooth(x - x0), fy = smooth(y - y0);
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function tileFbm(u, v, px, py, octaves, seed) {
  let val = 0, amp = 0.5, sum = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * tileNoise(u, v, px << i, py << i, seed + i * 31);
    sum += amp; amp *= 0.5;
  }
  return val / sum;
}
function worleyTile(u, v, px, py, seed) {
  const x = ((u % 1) + 1) % 1 * px, y = ((v % 1) + 1) % 1 * py;
  const xi = Math.floor(x), yi = Math.floor(y);
  let d1 = 9, d2 = 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = ((xi + dx) % px + px) % px, cy = ((yi + dy) % py + py) % py;
    const d = Math.hypot(x - (xi + dx + hash2(cx, cy, seed)), y - (yi + dy + hash2(cx, cy, seed + 17)));
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return { d1, edge: d2 - d1 };
}
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function heightToNormal(heights, w, h, strength = 3.2) {
  const out = Buffer.alloc(w * h * 4);
  const at = (x, y) => heights[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let nx = (at(x - 1, y) - at(x + 1, y)) * strength;
    let ny = (at(x, y - 1) - at(x, y + 1)) * strength;
    let nz = 1.0;
    const inv = 1 / Math.hypot(nx, ny, nz);
    const i = (y * w + x) * 4;
    out[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
    out[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
    out[i + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
    out[i + 3] = 255;
  }
  return out;
}

function makeBuf(W, H) {
  const rgba = Buffer.alloc(W * H * 4);
  function setPx(x, y, r, g, b, a = 255) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H || a <= 0) return;
    const i = (iy * W + ix) * 4;
    const sa = a / 255, da = rgba[i + 3] / 255, oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    rgba[i] = Math.round((r * sa + rgba[i] * da * (1 - sa)) / oa);
    rgba[i + 1] = Math.round((g * sa + rgba[i + 1] * da * (1 - sa)) / oa);
    rgba[i + 2] = Math.round((b * sa + rgba[i + 2] * da * (1 - sa)) / oa);
    rgba[i + 3] = Math.round(oa * 255);
  }
  function ell(cx, cy, rx, ry, col, a = 255, seed = 0) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          const n = seed ? (tileFbm((x / 64) % 1, (y / 64) % 1, 8, 8, 3, seed) - 0.5) * 28 : 0;
          setPx(x, y, clamp01((col[0] + n) / 255) * 255, clamp01((col[1] + n) / 255) * 255, clamp01((col[2] + n) / 255) * 255, a);
        }
      }
  }
  function line(x0, y0, x1, y1, t0, t1, col, a = 255) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, x = lerp(x0, x1, t), y = lerp(y0, y1, t), r = lerp(t0, t1, t) * 0.5, ri = Math.ceil(r);
      for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++)
        if (dx * dx + dy * dy <= r * r + 0.4) setPx(x + dx, y + dy, col[0], col[1], col[2], a);
    }
  }
  function rect(x0, y0, w, h, col, a = 255, seed = 0) {
    for (let y = Math.floor(y0); y < Math.floor(y0 + h); y++)
      for (let x = Math.floor(x0); x < Math.floor(x0 + w); x++) {
        const n = seed ? (tileFbm((x / 64) % 1, (y / 64) % 1, 8, 8, 3, seed) - 0.5) * 24 : 0;
        setPx(x, y, clamp01((col[0] + n) / 255) * 255, clamp01((col[1] + n) / 255) * 255, clamp01((col[2] + n) / 255) * 255, a);
      }
  }
  function outline(col = [36, 22, 14]) {
    const copy = Buffer.from(rgba);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (copy[i + 3] > 60) continue;
      let hit = false;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < W && ny >= 0 && ny < H && copy[(ny * W + nx) * 4 + 3] > 120) { hit = true; break; }
      }
      if (hit) setPx(x, y, col[0], col[1], col[2], 255);
    }
  }
  return { rgba, setPx, ell, line, rect, outline };
}

// 1. TERRA ROSSA SECCA E SPACCATA DAL SOLE (512x512 + normal map)
function bakeDryGround() {
  const S = 512, rgba = Buffer.alloc(S * S * 4), hmap = new Float32Array(S * S);
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const macro = tileFbm(u, v, 4, 4, 5, 11);
      const detail = tileFbm(u, v, 16, 16, 4, 22);
      const cracks = worleyTile(u, v, 14, 14, 33);
      const crackMask = clamp01(1 - cracks.edge / 0.085);
      const rut = Math.sin((v * 4 + (macro - 0.5) * 0.28) * Math.PI * 2) * 0.5 + 0.5;

      // Terra rosso-ocra arida bruciata dal sole
      let col = mix3([136, 86, 52], [186, 134, 86], detail * 0.6 + macro * 0.4);
      col = mix3(col, [102, 62, 38], crackMask * 0.65);
      col = mix3(col, [164, 126, 74], clamp01((rut - 0.55) * 2.0) * 0.35);

      // Sassolini chiari e paglia secca
      const peb = worleyTile(u, v, 28, 28, 44);
      if (peb.d1 < 0.16) col = mix3(col, [206, 178, 140], (1 - peb.d1 / 0.16) * 0.45);
      const i = (y * S + x) * 4;
      rgba[i] = Math.round(col[0]); rgba[i + 1] = Math.round(col[1]); rgba[i + 2] = Math.round(col[2]); rgba[i + 3] = 255;
      hmap[y * S + x] = clamp01(rut * 0.3 + macro * 0.3 + detail * 0.25 - crackMask * 0.45);
    }
  }
  writePNG(path.join(OUT_DIR, 'ground_dry.png'), S, S, rgba);
  writePNG(path.join(OUT_DIR, 'ground_dry_nrm.png'), S, S, heightToNormal(hmap, S, S, 3.6));
}

// 2. LEGNO SBIANCATO E SPACCATO DAL SOLE (512x512 + normal map)
function bakeSunWood() {
  const S = 512, rgba = Buffer.alloc(S * S * 4), hmap = new Float32Array(S * S), planks = 6;
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const pPos = u * planks, pIdx = Math.floor(pPos), pLocal = pPos - pIdx;
      const seam = clamp01(Math.min(pLocal, 1 - pLocal) / 0.045);
      const warp = tileFbm(u + pIdx * 0.2, v + pIdx * 0.3, 4, 4, 4, pIdx * 53 + 9) * 0.26;
      const grain = Math.sin((pLocal * 18 + warp * 13) * Math.PI * 2) * 0.5 + 0.5;
      const fine = tileFbm(u * 4, v * 0.5, 32, 8, 4, pIdx * 71 + 3);
      const tone = 0.85 + hash2(pIdx, 0, 55) * 0.28;
      let col = mix3([118, 92, 68], [174, 146, 114], grain * 0.55 + fine * 0.45).map(c => c * tone);
      const occ = 0.28 + 0.72 * seam;
      const i = (y * S + x) * 4;
      rgba[i] = Math.min(255, Math.round(col[0] * occ));
      rgba[i + 1] = Math.min(255, Math.round(col[1] * occ));
      rgba[i + 2] = Math.min(255, Math.round(col[2] * occ));
      rgba[i + 3] = 255;
      hmap[y * S + x] = clamp01(seam * (0.45 + grain * 0.3 + fine * 0.25));
    }
  }
  writePNG(path.join(OUT_DIR, 'wood_sunbleached.png'), S, S, rgba);
  writePNG(path.join(OUT_DIR, 'wood_sunbleached_nrm.png'), S, S, heightToNormal(hmap, S, S, 3.6));
}

// 3. CESPUGLIO DI COTONE CARICO DI BATUFFOLI BIANCHI (256x256 RGBA)
function bakeCottonBush() {
  const S = 256, g = makeBuf(S, S);
  // Rami legnosi scuri
  for (let i = 0; i < 9; i++) {
    const bx = 70 + i * 14, ex = 30 + i * 24, ey = 54 + (i % 3) * 28;
    g.line(bx, 252, ex, ey, 6, 2.5, [76, 54, 34]);
  }
  // Foglie verde-oliva bruciate dal sole
  for (let i = 0; i < 36; i++) {
    const cx = 36 + hash2(i, 1, 701) * 184;
    const cy = 62 + hash2(i, 2, 701) * 168;
    const rx = 16 + hash2(i, 3, 701) * 20, ry = 12 + hash2(i, 4, 701) * 14;
    const col = i % 3 === 0 ? [92, 110, 52] : i % 3 === 1 ? [66, 82, 38] : [118, 128, 62];
    g.ell(cx, cy, rx, ry, col, 255, 700 + i);
  }
  // Batuffoli di cotone bianco-crema illuminati dal sole caldo
  for (let i = 0; i < 16; i++) {
    const cx = 42 + hash2(i, 5, 702) * 172;
    const cy = 54 + hash2(i, 6, 702) * 145;
    const r = 11 + hash2(i, 7, 702) * 9;
    // Calice bruno sotto il batuffolo
    g.ell(cx, cy + r * 0.55, r * 0.9, r * 0.45, [78, 56, 36], 255);
    g.ell(cx - r * 0.35, cy, r * 0.72, r * 0.68, [238, 228, 208], 255);
    g.ell(cx + r * 0.35, cy + 2, r * 0.7, r * 0.65, [232, 220, 198], 255);
    g.ell(cx, cy - r * 0.25, r * 0.82, r * 0.75, [252, 246, 232], 255);
  }
  g.outline([38, 26, 16]);
  writePNG(path.join(OUT_DIR, 'cotton_bush.png'), S, S, g.rgba);
}

// 4. SACCHI DI IUTA STRACOLMI DI COTONE (256x256 RGBA)
function bakeCottonSacks() {
  const S = 256, g = makeBuf(S, S);
  const sackD = [132, 102, 68], sackM = [174, 140, 98], sackL = [206, 174, 128];
  // Sacco posteriore sdraiato
  g.ell(164, 196, 74, 48, sackD, 255, 801);
  g.ell(160, 188, 66, 40, sackM, 255, 802);
  // Sacco verticale principale a sinistra stracolmo di cotone
  g.ell(96, 174, 62, 74, sackD, 255, 803);
  g.ell(92, 168, 54, 66, sackM, 255, 804);
  g.ell(84, 156, 32, 42, sackL, 255, 805);
  // Corda legata vicino alla bocca
  g.line(44, 124, 144, 120, 6, 6, [104, 76, 44]);
  // Cotone che trabocca dalla cima
  for (const [cx, cy, r] of [[72, 102, 22], [100, 92, 26], [122, 106, 20], [88, 78, 20], [186, 158, 20], [204, 166, 18]]) {
    g.ell(cx, cy, r, r * 0.85, [242, 234, 214], 255);
    g.ell(cx - 3, cy - 4, r * 0.72, r * 0.62, [255, 250, 238], 255);
  }
  g.outline([38, 24, 14]);
  writePNG(path.join(OUT_DIR, 'cotton_sacks.png'), S, S, g.rgba);
}

// 5. CARRO DI LEGNO CARICO DI COTONE (512x384 RGBA)
function bakeCottonWagon() {
  const W = 512, H = 384, g = makeBuf(W, H);
  const woodD = [92, 64, 42], woodM = [138, 100, 66], woodL = [172, 132, 92];
  // Montagna di balle di cotone sopra il cassone
  for (const [cx, cy, rx, ry] of [[180, 146, 78, 54], [270, 128, 92, 62], [356, 148, 72, 50], [230, 102, 74, 46], [312, 108, 68, 44]]) {
    g.ell(cx, cy, rx, ry, [232, 220, 198], 255, 830);
    g.ell(cx - 8, cy - 10, rx * 0.78, ry * 0.72, [252, 246, 230], 255);
  }
  // Cassone del carro in legno con assi orizzontali e montanti
  g.rect(96, 178, 324, 88, woodD, 255, 831);
  for (let y = 184; y < 260; y += 22) g.rect(100, y, 316, 16, woodM, 255, 832 + y);
  for (let x = 104; x <= 408; x += 60) g.rect(x, 168, 12, 102, woodL, 255);
  // Timone frontale a sinistra
  g.line(96, 254, 18, 282, 12, 8, woodM);
  // Due grandi ruote a raggi
  for (const [wx, wy, R] of [[168, 294, 74], [356, 288, 82]]) {
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      g.line(wx, wy, wx + Math.cos(ang) * (R - 8), wy + Math.sin(ang) * (R - 8), 6, 5, woodM);
    }
    for (let s = 0; s < 64; s++) {
      const a0 = (s / 64) * Math.PI * 2, a1 = ((s + 1) / 64) * Math.PI * 2;
      g.line(wx + Math.cos(a0) * R, wy + Math.sin(a0) * R, wx + Math.cos(a1) * R, wy + Math.sin(a1) * R, 12, 12, woodD);
    }
    g.ell(wx, wy, 14, 14, woodL, 255);
  }
  g.outline([36, 22, 14]);
  writePNG(path.join(OUT_DIR, 'cotton_wagon.png'), W, H, g.rgba);
}

// 6. VILLA COLONIALE / CASA PADRONALE SULLA COLLINA (512x384 RGBA)
function bakeMansion() {
  const W = 512, H = 384, g = makeBuf(W, H);
  const cream = [234, 224, 204], shade = [184, 170, 148], roof = [86, 62, 52], win = [52, 46, 48];
  // Corpo principale a due piani
  g.rect(58, 164, 396, 214, cream, 255, 851);
  g.rect(58, 260, 396, 118, shade, 110);
  // Tetto scuro a padiglione + comignoli
  g.rect(112, 68, 26, 76, [126, 76, 58], 255);
  g.rect(374, 68, 26, 76, [126, 76, 58], 255);
  for (let y = 104; y < 168; y++) {
    const pad = Math.round((168 - y) * 1.05);
    g.rect(36 + pad, y, 440 - pad * 2, 1, roof, 255);
  }
  // Timpano triangolare centrale del portico
  for (let y = 114; y < 174; y++) {
    const half = Math.round((y - 114) * 2.0);
    g.rect(256 - half, y, half * 2, 1, cream, 255);
  }
  g.line(134, 174, 256, 112, 8, 8, roof);
  g.line(256, 112, 378, 174, 8, 8, roof);
  // Finestre scure con persiane
  for (const wx of [92, 152, 240, 328, 388]) {
    g.rect(wx, 194, 32, 52, win, 255);
    g.rect(wx, 286, 32, 64, win, 255);
  }
  // 6 colonne bianche del portico coloniale
  for (const cx of [144, 188, 232, 280, 324, 368]) {
    g.rect(cx - 7, 174, 14, 204, [246, 240, 226], 255);
    g.rect(cx - 10, 172, 20, 8, cream, 255);
    g.rect(cx - 10, 370, 20, 8, shade, 255);
  }
  // Balconata del secondo piano
  g.rect(136, 258, 240, 10, shade, 255);
  g.outline([48, 34, 24]);
  writePNG(path.join(OUT_DIR, 'plantation_mansion.png'), W, H, g.rgba);
}

// 7. QUERCE DEL SUD DIURNE CON MUSCHIO SPAGNOLO (1024x512 RGBA)
function bakeDayOaks() {
  const W = 1024, H = 512, g = makeBuf(W, H);
  // Sottobosco caldo
  for (let x = 0; x < W; x++) {
    const ridge = H - 64 - Math.sin(x * 0.014) * 22 - tileFbm(x / W, 0.2, 14, 2, 3, 91) * 48;
    for (let y = Math.floor(ridge); y < H; y++) g.setPx(x, y, 52, 64, 34, 255);
  }
  for (let i = 0; i < 10; i++) {
    const bx = 54 + i * 100 + (hash2(i, 1, 92) - 0.5) * 38;
    const h = 225 + hash2(i, 2, 92) * 180;
    const topY = H - h;
    const lean = (hash2(i, 3, 92) - 0.5) * 38;
    g.line(bx, H, bx + lean * 0.5, H - h * 0.52, 24, 14, [66, 48, 34]);
    g.line(bx + lean * 0.5, H - h * 0.52, bx + lean, topY + 46, 14, 7, [76, 56, 38]);
    for (let b = 0; b < 5; b++) {
      const side = b % 2 === 0 ? -1 : 1;
      const by = topY + 42 + b * 26;
      const ex = bx + lean * 0.7 + side * (50 + hash2(i, b + 5, 92) * 58);
      const ey = by - 10 - hash2(i, b + 12, 92) * 22;
      g.line(bx + lean * 0.7, by, ex, ey, 8, 3, [68, 50, 34]);
      // Chioma bicolore (ombra verde scuro + chioma dorata dal sole)
      g.ell(ex, ey + 6, 48, 28, [46, 62, 32], 255, 900 + i * 7 + b);
      g.ell(ex - 6, ey - 6, 42, 22, [96, 114, 48], 255, 950 + i * 7 + b);
      g.ell(ex - 12, ey - 14, 28, 12, [156, 152, 72], 210);
      // Muschio spagnolo pendente
      for (let m = 0; m < 3; m++) {
        const mx = lerp(bx + lean * 0.7, ex, 0.35 + m * 0.25);
        const my = lerp(by, ey, 0.35 + m * 0.25) + 8;
        g.line(mx, my, mx + (hash2(i, m + b * 5, 93) - 0.5) * 6, my + 34 + hash2(i, m, 94) * 52, 4, 1.2, [98, 108, 72]);
      }
    }
    g.ell(bx + lean, topY + 26, 58, 34, [58, 76, 36], 255, 980 + i);
    g.ell(bx + lean - 10, topY + 14, 44, 22, [126, 134, 58], 255, 990 + i);
  }
  writePNG(path.join(OUT_DIR, 'day_oaks.png'), W, H, g.rgba);
}

// 8. SECCHIO D'ACQUA & ZAPPE DA CAMPO (256x256 RGBA)
function bakeFarmTools() {
  const S = 256, g = makeBuf(S, S);
  // Due zappe in legno appoggiate di traverso
  g.line(78, 248, 146, 36, 9, 8, [138, 100, 64]);
  g.rect(126, 26, 46, 26, [84, 78, 76], 255, 871);
  g.line(184, 248, 122, 54, 9, 8, [124, 88, 56]);
  g.rect(102, 44, 42, 24, [96, 86, 80], 255, 872);
  // Secchio di legno con cerchi di ferro e acqua brillante
  g.rect(58, 168, 78, 78, [128, 92, 58], 255, 873);
  g.ell(97, 168, 39, 10, [118, 162, 184], 255);
  g.line(58, 188, 136, 188, 5, 5, [64, 62, 66]);
  g.line(58, 226, 136, 226, 5, 5, [64, 62, 66]);
  // Mestolo di stagno appoggiato sul bordo
  g.line(108, 170, 152, 146, 5, 4, [156, 162, 168]);
  g.outline([36, 22, 14]);
  writePNG(path.join(OUT_DIR, 'farm_tools.png'), S, S, g.rgba);
}

console.log('Baking Slave Cotton Field assets into demo-stages/assets/cotton/ ...');
bakeDryGround();
bakeSunWood();
bakeCottonBush();
bakeCottonSacks();
bakeCottonWagon();
bakeMansion();
bakeDayOaks();
bakeFarmTools();
console.log('Done.');
