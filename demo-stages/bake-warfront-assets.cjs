/* Genera tutti gli asset HD-2D dello stage di Nazy (demo-stages/assets/warfront/):
 * - Texture tileable + normal map tangent-space: terreno fango/ciottoli, cemento bunker,
 *   corazza carro armato rivettata, sacchi di sabbia, casse munizioni.
 * - Sprite trasparenti: skyline macerie europee, filo spinato foreground, fari antiaerei,
 *   esplosioni artiglieria, palloni frenati, aerei, stendardi strappati, cratere d'obice, elmetto.
 * Zero dipendenze esterne (solo Node built-in fs, path, zlib). */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const DIR = path.join(__dirname, 'assets', 'warfront');
fs.mkdirSync(DIR, { recursive: true });

// --- PNG writer (RGBA 8-bit) ---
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
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function writePNG(filePath, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(filePath, png);
  console.log(`  baked ${path.basename(filePath)} (${w}x${h}, ${(png.length / 1024).toFixed(1)} KB)`);
}

// --- Noise deterministico tileable ---
function hash2(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function tileNoise(u, v, px, py, seed) {
  const x = ((u % 1) + 1) % 1 * px;
  const y = ((v % 1) + 1) % 1 * py;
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
    val += amp * tileNoise(u, v, px << i, py << i, seed + i * 37);
    sum += amp;
    amp *= 0.5;
  }
  return val / sum;
}
function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function lerp(a, b, t) { return a + (b - a) * t; }

function heightToNormal(heights, w, h, strength = 3.0) {
  const out = Buffer.alloc(w * h * 4);
  const at = (x, y) => heights[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = at(x - 1, y), r = at(x + 1, y);
      const t = at(x, y - 1), b = at(x, y + 1);
      let nx = (l - r) * strength;
      let ny = (t - b) * strength;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv; ny *= inv; nz *= inv;
      const i = (y * w + x) * 4;
      out[i] = Math.round((nx * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}

// --- Helper disegno 2D RGBA ---
function createCanvas(w, h) {
  return { w, h, data: Buffer.alloc(w * h * 4) };
}
function blendPixel(cv, x, y, r, g, b, a) {
  const ix = Math.round(x), iy = Math.round(y);
  if (ix < 0 || ix >= cv.w || iy < 0 || iy >= cv.h || a <= 0) return;
  const i = (iy * cv.w + ix) * 4;
  const sa = Math.min(1, a / 255);
  const da = cv.data[i + 3] / 255;
  const oa = sa + da * (1 - sa);
  if (oa <= 0) return;
  cv.data[i] = Math.round((r * sa + cv.data[i] * da * (1 - sa)) / oa);
  cv.data[i + 1] = Math.round((g * sa + cv.data[i + 1] * da * (1 - sa)) / oa);
  cv.data[i + 2] = Math.round((b * sa + cv.data[i + 2] * da * (1 - sa)) / oa);
  cv.data[i + 3] = Math.round(oa * 255);
}
function drawDisc(cv, cx, cy, rad, r, g, b, a) {
  const r2 = rad * rad;
  for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++) {
    for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) {
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d2 <= r2) blendPixel(cv, x, y, r, g, b, a);
    }
  }
}
function drawLine(cv, x0, y0, x1, y1, thick, r, g, b, a) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    drawDisc(cv, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick, r, g, b, a);
  }
}
function fillRect(cv, x0, y0, w, h, r, g, b, a = 255) {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(cv.h, Math.ceil(y0 + h)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(cv.w, Math.ceil(x0 + w)); x++) {
      blendPixel(cv, x, y, r, g, b, a);
    }
  }
}

// --- 1. Terreno di guerra: fango, ciottoli spaccati, solchi di cingoli e bossoli (512x512) ---
function bakeGroundWarfront() {
  const w = 512, h = 512;
  const rgba = Buffer.alloc(w * h * 4);
  const heights = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const mud = tileFbm(u, v, 6, 6, 5, 101);
      const grit = tileFbm(u, v, 24, 24, 3, 211);
      const patch = tileFbm(u, v, 3, 3, 4, 307);

      // Ciottoli spaccati che affiorano dal fango
      const row = Math.floor(v * 16);
      const cu = (u * 12 + (row % 2) * 0.5) % 1;
      const cv = (v * 16) % 1;
      const stoneEdge = Math.min(Math.min(cu, 1 - cu) * 2.2, Math.min(cv, 1 - cv) * 2.2);
      const stoneMask = clamp01((stoneEdge - 0.14) * 5.0) * clamp01((patch - 0.42) * 4.5);

      // Solchi di cingoli orizzontali
      const rut = Math.exp(-Math.pow((v - 0.34) / 0.055, 2)) + Math.exp(-Math.pow((v - 0.68) / 0.055, 2));
      const treadRib = 0.5 + 0.5 * Math.sin(u * Math.PI * 48);
      const rutDepth = rut * (0.28 + 0.12 * treadRib);

      const ht = clamp01(mud * 0.55 + grit * 0.2 + stoneMask * 0.32 - rutDepth * 0.45);
      heights[y * w + x] = ht;

      // Palette fango caldo-grigio leggibile (contrasto pulito per Nazy scuro e KKK bianco)
      let r = lerp(74, 112, mud) + (grit - 0.5) * 18;
      let g = lerp(65, 97, mud) + (grit - 0.5) * 15;
      let b = lerp(58, 84, mud) + (grit - 0.5) * 14;

      // Ciottoli grigio pietra
      if (stoneMask > 0.02) {
        const sTone = 104 + grit * 34;
        r = lerp(r, sTone * 1.03, stoneMask * 0.78);
        g = lerp(g, sTone * 1.00, stoneMask * 0.78);
        b = lerp(b, sTone * 0.96, stoneMask * 0.78);
      }

      // Solchi umidi più scuri
      r *= (1 - rutDepth * 0.38);
      g *= (1 - rutDepth * 0.38);
      b *= (1 - rutDepth * 0.34);

      const i = (y * w + x) * 4;
      rgba[i] = Math.round(clamp01(r / 255) * 255);
      rgba[i + 1] = Math.round(clamp01(g / 255) * 255);
      rgba[i + 2] = Math.round(clamp01(b / 255) * 255);
      rgba[i + 3] = 255;
    }
  }

  // Piccoli bossoli d'ottone sparsi nel fango
  const cv = { w, h, data: rgba };
  for (let s = 0; s < 38; s++) {
    const bx = hash2(s, 1, 901) * w;
    const by = hash2(s, 2, 901) * h;
    const ang = hash2(s, 3, 901) * Math.PI;
    const dx = Math.cos(ang) * 3.5, dy = Math.sin(ang) * 3.5;
    drawLine(cv, bx - dx, by - dy, bx + dx, by + dy, 1.3, 188, 152, 68, 225);
  }

  writePNG(path.join(DIR, 'ground_warfront.png'), w, h, rgba);
  writePNG(path.join(DIR, 'ground_warfront_nrm.png'), w, h, heightToNormal(heights, w, h, 3.2));
}

// --- 2. Cemento armato danneggiato per bunker e macerie (256x256) ---
function bakeConcreteRuin() {
  const w = 256, h = 256;
  const rgba = Buffer.alloc(w * h * 4);
  const heights = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n1 = tileFbm(u, v, 4, 4, 5, 411);
      const n2 = tileFbm(u, v, 16, 16, 3, 419);
      const seam = (Math.abs((v * 4) % 1 - 0.5) > 0.47) ? 0.25 : 0;
      const crack = Math.max(0, 1 - Math.abs(tileFbm(u, v, 5, 5, 4, 431) - 0.5) * 34);
      const grime = Math.pow(v, 1.6) * 0.35;

      const ht = clamp01(0.62 + (n1 - 0.5) * 0.25 + (n2 - 0.5) * 0.14 - seam - crack * 0.45);
      heights[y * w + x] = ht;

      const base = lerp(82, 132, n1) + (n2 - 0.5) * 20;
      const dark = 1 - seam * 0.55 - crack * 0.65 - grime;
      const i = (y * w + x) * 4;
      rgba[i] = Math.round(clamp01((base * 1.01 * dark) / 255) * 255);
      rgba[i + 1] = Math.round(clamp01((base * 0.99 * dark) / 255) * 255);
      rgba[i + 2] = Math.round(clamp01((base * 0.95 * dark) / 255) * 255);
      rgba[i + 3] = 255;
    }
  }
  // Fori di proiettile
  const cv = { w, h, data: rgba };
  for (let b = 0; b < 14; b++) {
    const bx = hash2(b, 5, 505) * w;
    const by = hash2(b, 6, 505) * h;
    drawDisc(cv, bx, by, 3.2, 42, 40, 38, 220);
    drawDisc(cv, bx, by, 1.6, 16, 15, 14, 250);
  }
  writePNG(path.join(DIR, 'concrete_ruin.png'), w, h, rgba);
  writePNG(path.join(DIR, 'concrete_ruin_nrm.png'), w, h, heightToNormal(heights, w, h, 3.4));
}

// --- 3. Corazza carro armato rivettata (256x256) ---
function bakeTankArmor() {
  const w = 256, h = 256;
  const rgba = Buffer.alloc(w * h * 4);
  const heights = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const n1 = tileFbm(u, v, 5, 5, 4, 601);
      const rust = clamp01((tileFbm(u, v, 8, 8, 3, 613) - 0.62) * 3.5);
      const pu = (u * 2) % 1, pv = (v * 2) % 1;
      const seam = (pu < 0.025 || pu > 0.975 || pv < 0.025 || pv > 0.975) ? 0.35 : 0;

      // Rivetti lungo i bordi delle piastre
      let rivet = 0;
      const nearEdgeU = Math.min(Math.abs(pu - 0.08), Math.abs(pu - 0.92));
      const nearEdgeV = Math.min(Math.abs(pv - 0.08), Math.abs(pv - 0.92));
      if (nearEdgeU < 0.025 && Math.abs(((pv * 6) % 1) - 0.5) < 0.14) rivet = 0.25;
      if (nearEdgeV < 0.025 && Math.abs(((pu * 6) % 1) - 0.5) < 0.14) rivet = 0.25;

      heights[y * w + x] = clamp01(0.55 + (n1 - 0.5) * 0.12 - seam + rivet);

      // Grigio-acciaio militare / oliva scuro con ruggine
      let r = lerp(56, 78, n1) * (1 - seam * 0.6) + rivet * 48;
      let g = lerp(62, 84, n1) * (1 - seam * 0.6) + rivet * 46;
      let b = lerp(58, 76, n1) * (1 - seam * 0.6) + rivet * 42;
      r = lerp(r, 98, rust * 0.65);
      g = lerp(g, 54, rust * 0.65);
      b = lerp(b, 34, rust * 0.65);

      const i = (y * w + x) * 4;
      rgba[i] = Math.round(clamp01(r / 255) * 255);
      rgba[i + 1] = Math.round(clamp01(g / 255) * 255);
      rgba[i + 2] = Math.round(clamp01(b / 255) * 255);
      rgba[i + 3] = 255;
    }
  }
  writePNG(path.join(DIR, 'tank_armor.png'), w, h, rgba);
  writePNG(path.join(DIR, 'tank_armor_nrm.png'), w, h, heightToNormal(heights, w, h, 3.6));
}

// --- 4. Sacchi di sabbia in tela grezza infangata (256x256) ---
function bakeSandbags() {
  const w = 256, h = 256;
  const rgba = Buffer.alloc(w * h * 4);
  const heights = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const row = Math.floor(v * 6);
      const bu = (u * 3 + (row % 2) * 0.5) % 1;
      const bv = (v * 6) % 1;
      const pillow = Math.sin(bu * Math.PI) * Math.sin(bv * Math.PI);
      const weave = (Math.sin(u * Math.PI * 110) * 0.5 + Math.sin(v * Math.PI * 110) * 0.5) * 0.04;
      const dirt = tileFbm(u, v, 6, 6, 4, 709);

      heights[y * w + x] = clamp01(pillow * 0.78 + weave + (dirt - 0.5) * 0.14);

      const shade = 0.52 + pillow * 0.55;
      const r = (128 + (dirt - 0.5) * 32) * shade;
      const g = (112 + (dirt - 0.5) * 26) * shade;
      const b = (82 + (dirt - 0.5) * 20) * shade;
      const i = (y * w + x) * 4;
      rgba[i] = Math.round(clamp01(r / 255) * 255);
      rgba[i + 1] = Math.round(clamp01(g / 255) * 255);
      rgba[i + 2] = Math.round(clamp01(b / 255) * 255);
      rgba[i + 3] = 255;
    }
  }
  writePNG(path.join(DIR, 'sandbag_burlap.png'), w, h, rgba);
  writePNG(path.join(DIR, 'sandbag_burlap_nrm.png'), w, h, heightToNormal(heights, w, h, 4.0));
}

// --- 5. Casse munizioni in legno militare (256x256) ---
function bakeAmmoCrate() {
  const w = 256, h = 256;
  const rgba = Buffer.alloc(w * h * 4);
  const heights = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const plank = Math.abs(((v * 5) % 1) - 0.5) > 0.45 ? 0.35 : 0;
      const border = (u < 0.09 || u > 0.91 || v < 0.09 || v > 0.91) ? 0.25 : 0;
      const grain = tileFbm(u, v * 4, 4, 16, 3, 811);
      heights[y * w + x] = clamp01(0.55 + border - plank + (grain - 0.5) * 0.14);

      const stripe = (v > 0.44 && v < 0.56 && u > 0.16 && u < 0.84);
      let r = lerp(66, 86, grain) + (border ? 12 : 0);
      let g = lerp(74, 92, grain) + (border ? 10 : 0);
      let b = lerp(48, 60, grain) + (border ? 8 : 0);
      if (stripe) { r = 152; g = 132; b = 64; }
      r *= (1 - plank * 0.65);
      g *= (1 - plank * 0.65);
      b *= (1 - plank * 0.65);
      const i = (y * w + x) * 4;
      rgba[i] = Math.round(clamp01(r / 255) * 255);
      rgba[i + 1] = Math.round(clamp01(g / 255) * 255);
      rgba[i + 2] = Math.round(clamp01(b / 255) * 255);
      rgba[i + 3] = 255;
    }
  }
  writePNG(path.join(DIR, 'ammo_crate.png'), w, h, rgba);
  writePNG(path.join(DIR, 'ammo_crate_nrm.png'), w, h, heightToNormal(heights, w, h, 3.0));
}

// --- 6. Skyline macerie europee in controluce (1024x360) ---
function bakeRuinsSkyline() {
  const cv = createCanvas(1024, 360);
  // Edifici bombardati lungo tutta la fascia con finestre sfondate, archi e travi
  const buildings = [
    { x: 0, w: 120, h: 175, jagged: 1 },
    { x: 105, w: 145, h: 245, jagged: 2, arch: true },
    { x: 235, w: 95, h: 155, jagged: 3 },
    { x: 315, w: 160, h: 270, jagged: 4, tower: true },
    { x: 465, w: 130, h: 185, jagged: 5, arch: true },
    { x: 585, w: 150, h: 235, jagged: 6 },
    { x: 725, w: 110, h: 165, jagged: 7 },
    { x: 825, w: 199, h: 255, jagged: 8, arch: true }
  ];

  for (const b of buildings) {
    for (let x = b.x; x < Math.min(1024, b.x + b.w); x++) {
      const tx = (x - b.x) / b.w;
      const crumble = Math.sin(tx * Math.PI * 3.5 + b.jagged) * 26
        + Math.cos(tx * Math.PI * 9.0 + b.jagged * 2) * 14
        - Math.pow(Math.abs(tx - 0.5) * 1.4, 2) * 32;
      const topY = Math.max(24, Math.round(360 - b.h - crumble));
      for (let y = topY; y < 360; y++) {
        // Finestre sfondate (lasciano trasparire il cielo arancione!)
        const wy = (y - topY - 26);
        const wx = ((x - b.x) % 34);
        const isWin = wy > 16 && (wy % 46) < 22 && wx > 8 && wx < 22 && y < 310;
        if (isWin && hash2(Math.floor(x / 34), Math.floor(y / 46), b.jagged + 9) > 0.28) continue;

        const fireRim = Math.pow(Math.max(0, (y - 190) / 170), 1.6);
        const noise = hash2(x >> 2, y >> 2, 77) * 10;
        const r = Math.round(20 + noise + fireRim * 42);
        const g = Math.round(20 + noise + fireRim * 18);
        const bCol = Math.round(25 + noise + fireRim * 6);
        blendPixel(cv, x, y, r, g, bCol, 255);
      }
    }
    // Travi spezzate che sporgono dal tetto
    const rx = b.x + b.w * 0.42;
    const ry = 360 - b.h + 15;
    drawLine(cv, rx, ry, rx + 26, ry - 32, 2.2, 26, 24, 26, 255);
    drawLine(cv, rx + 18, ry + 8, rx + 44, ry - 18, 1.8, 24, 22, 25, 255);
  }
  // Cumuli di macerie continui alla base
  for (let x = 0; x < 1024; x++) {
    const mound = 305 + Math.sin(x * 0.025) * 14 + Math.cos(x * 0.07) * 8;
    for (let y = Math.round(mound); y < 360; y++) {
      blendPixel(cv, x, y, 22, 20, 22, 255);
    }
  }
  writePNG(path.join(DIR, 'ruins_skyline.png'), cv.w, cv.h, cv.data);
}

// --- 7. Sprite trasparenti vari (filo spinato FG, fari, esplosioni, palloni, aerei, stendardi, cratere, elmetto) ---
function bakeProps() {
  // Filo spinato arrotolato in silhouette per il primo piano (512x220)
  {
    const cv = createCanvas(512, 220);
    for (let strand = 0; strand < 3; strand++) {
      const baseY = 126 + strand * 22;
      const amp = 48 - strand * 8;
      const freq = 0.044 + strand * 0.008;
      const phase = strand * 2.1;
      let px = 0, py = baseY + Math.sin(phase) * amp;
      for (let x = 2; x <= 512; x += 2) {
        const y = baseY + Math.sin(x * freq + phase) * amp + Math.cos(x * 0.017 + strand) * 12;
        const col = strand === 0 ? [20, 17, 16] : strand === 1 ? [34, 26, 22] : [14, 13, 14];
        drawLine(cv, px, py, x, y, strand === 0 ? 2.8 : 2.1, col[0], col[1], col[2], 248);
        if (x % 24 === 0) {
          drawLine(cv, x - 7, y - 7, x + 7, y + 7, 1.5, 28, 22, 19, 252);
          drawLine(cv, x + 7, y - 7, x - 7, y + 7, 1.5, 28, 22, 19, 252);
        }
        px = x; py = y;
      }
    }
    writePNG(path.join(DIR, 'barbed_wire_fg.png'), cv.w, cv.h, cv.data);
  }

  // Fascio faro antiaereo (searchlight cone, 128x512)
  {
    const cv = createCanvas(128, 512);
    for (let y = 0; y < 512; y++) {
      const ty = 1 - y / 511;
      const halfW = 5 + ty * 56;
      const vertFade = Math.pow(1 - ty, 1.18) * Math.min(1, ty * 14);
      for (let x = 0; x < 128; x++) {
        const dx = Math.abs(x - 63.5) / halfW;
        if (dx >= 1) continue;
        const edge = Math.pow(1 - dx * dx, 1.7);
        const alpha = Math.round(Math.min(255, edge * vertFade * 165));
        const i = (y * 128 + x) * 4;
        cv.data[i] = 220; cv.data[i + 1] = 234; cv.data[i + 2] = 255; cv.data[i + 3] = alpha;
      }
    }
    writePNG(path.join(DIR, 'searchlight_beam.png'), cv.w, cv.h, cv.data);
  }

  // Esplosione d'artiglieria sull'orizzonte (256x256)
  {
    const cv = createCanvas(256, 256);
    const cx = 128, cy = 176;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const dx = (x - cx) / 112;
        const dy = (y - cy) / 98;
        const ang = Math.atan2(dy, dx);
        const spike = 1 + 0.18 * Math.sin(ang * 7) + 0.12 * Math.cos(ang * 13 + 1.2);
        const d = Math.hypot(dx, dy) / spike;
        if (d >= 1.15) continue;
        const core = Math.max(0, 1 - d * 2.1);
        const fire = Math.max(0, 1 - d * 1.05);
        const i = (y * 256 + x) * 4;
        cv.data[i] = Math.min(255, Math.round(255 * Math.pow(fire, 0.45)));
        cv.data[i + 1] = Math.min(255, Math.round(120 * fire + 135 * core));
        cv.data[i + 2] = Math.min(255, Math.round(28 * fire + 195 * core * core));
        cv.data[i + 3] = Math.min(255, Math.round(Math.pow(Math.max(0, 1 - d / 1.15), 1.45) * 255));
      }
    }
    writePNG(path.join(DIR, 'explosion_flash.png'), cv.w, cv.h, cv.data);
  }

  // Pallone frenato antiaereo (barrage balloon, 256x160)
  {
    const cv = createCanvas(256, 160);
    const cx = 120, cy = 60;
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 256; x++) {
        const dx = (x - cx) / 76;
        const dy = (y - cy) / 34;
        const d = dx * dx + dy * dy;
        if (d <= 1.0) {
          const shade = Math.max(0, 1 - d * 0.55);
          const bottomGlow = Math.max(0, dy) * 0.72;
          blendPixel(cv, x, y,
            Math.round(42 * shade + bottomGlow * 58),
            Math.round(46 * shade + bottomGlow * 30),
            Math.round(54 * shade + bottomGlow * 14), 248);
        }
      }
    }
    drawLine(cv, 174, 40, 210, 20, 8, 36, 40, 48, 248);
    drawLine(cv, 174, 80, 210, 100, 8, 46, 38, 36, 248);
    drawLine(cv, 180, 60, 218, 60, 6, 34, 38, 45, 248);
    drawLine(cv, 114, 94, 114, 159, 1.2, 26, 28, 34, 175);
    writePNG(path.join(DIR, 'barrage_balloon.png'), cv.w, cv.h, cv.data);
  }

  // Aereo militare in silhouette (192x96)
  {
    const cv = createCanvas(192, 96);
    drawLine(cv, 28, 52, 162, 48, 5.5, 24, 26, 32, 248);
    drawLine(cv, 162, 48, 176, 49, 2.5, 24, 26, 32, 248);
    drawLine(cv, 84, 48, 122, 16, 6.0, 28, 30, 36, 248);
    drawLine(cv, 86, 52, 126, 82, 5.5, 20, 22, 28, 248);
    drawLine(cv, 32, 52, 16, 30, 4.0, 26, 28, 34, 248);
    drawLine(cv, 34, 52, 20, 64, 3.0, 22, 24, 30, 248);
    drawDisc(cv, 110, 32, 4.5, 36, 36, 40, 250);
    drawDisc(cv, 112, 67, 4.5, 32, 32, 36, 250);
    writePNG(path.join(DIR, 'warplane.png'), cv.w, cv.h, cv.data);
  }

  // Stendardo militare strappato (nessun simbolo reale, 128x256)
  {
    const cv = createCanvas(128, 256);
    drawLine(cv, 16, 8, 16, 250, 3.5, 42, 40, 38, 255);
    drawLine(cv, 16, 16, 112, 16, 3.0, 48, 45, 42, 255);
    for (let y = 20; y < 235; y++) {
      for (let x = 22; x < 108; x++) {
        const tx = (x - 22) / 86;
        const ty = (y - 20) / 215;
        const tear = 0.72 + 0.24 * Math.sin(tx * 16.5) + 0.08 * Math.cos(tx * 33.0);
        if (ty > tear) continue;
        const stripe = (tx > 0.14 && tx < 0.24) || (tx > 0.76 && tx < 0.86);
        const fold = 0.85 + 0.15 * Math.sin(tx * 12 + ty * 4);
        const soot = Math.max(0, (ty - 0.55) * 1.4);
        const r = Math.round((stripe ? 32 : 128) * fold * (1 - soot * 0.65));
        const g = Math.round((stripe ? 28 : 26) * fold * (1 - soot * 0.65));
        const b = Math.round((stripe ? 28 : 24) * fold * (1 - soot * 0.65));
        blendPixel(cv, x, y, r, g, b, 248);
      }
    }
    writePNG(path.join(DIR, 'tattered_banner.png'), cv.w, cv.h, cv.data);
  }

  // Cratere d'obice sul terreno (256x256)
  {
    const cv = createCanvas(256, 256);
    const cx = 128, cy = 128;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const dx = (x - cx) / 112;
        const dy = (y - cy) / 112;
        const ang = Math.atan2(dy, dx);
        const wobble = 1 + 0.09 * Math.sin(ang * 5) + 0.06 * Math.cos(ang * 9);
        const d = Math.hypot(dx, dy) / wobble;
        if (d > 1.0) continue;
        const rim = Math.exp(-Math.pow((d - 0.74) / 0.16, 2));
        const pit = Math.max(0, 1 - d / 0.72);
        const ember = pit > 0.65 ? Math.max(0, Math.sin(x * 0.7 + y * 0.5) - 0.7) * 3 : 0;
        const i = (y * 256 + x) * 4;
        cv.data[i] = Math.min(255, Math.round(24 * (1 - pit * 0.65) + rim * 56 + ember * 195));
        cv.data[i + 1] = Math.min(255, Math.round(20 * (1 - pit * 0.65) + rim * 48 + ember * 74));
        cv.data[i + 2] = Math.min(255, Math.round(18 * (1 - pit * 0.65) + rim * 40 + ember * 12));
        cv.data[i + 3] = Math.round(Math.min(1, (1 - d) * 3.2) * 238);
      }
    }
    writePNG(path.join(DIR, 'shell_crater.png'), cv.w, cv.h, cv.data);
  }

  // Elmetto abbandonato in primo piano (128x128)
  {
    const cv = createCanvas(128, 128);
    for (let y = 34; y < 96; y++) {
      for (let x = 20; x < 108; x++) {
        const dx = (x - 64) / 38;
        const dy = (y - 74) / 34;
        const d = dx * dx + dy * dy;
        if (d <= 1.0 && y <= 84) {
          const hi = Math.max(0, 1 - Math.hypot(dx + 0.35, dy + 0.45) * 1.15);
          blendPixel(cv, x, y, Math.round(40 + hi * 52), Math.round(44 + hi * 50), Math.round(42 + hi * 44), 255);
        }
      }
    }
    drawLine(cv, 16, 84, 112, 86, 4.5, 32, 35, 34, 255);
    drawLine(cv, 48, 56, 66, 64, 1.5, 96, 98, 94, 225);
    writePNG(path.join(DIR, 'helmet_prop.png'), cv.w, cv.h, cv.data);
  }
}

console.log('Baking Warfront HD-2D stage assets...');
bakeGroundWarfront();
bakeConcreteRuin();
bakeTankArmor();
bakeSandbags();
bakeAmmoCrate();
bakeRuinsSkyline();
bakeProps();
console.log('Done!');
