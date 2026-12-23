/* Genera texture PNG realistiche (albedo + normal map) e spritesheet fiamme pixelate in demo-stages/assets/.
 * Zero dipendenze esterne: usa solo Node.js built-in (fs, path, zlib). */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const OUT_DIR = path.join(__dirname, 'assets');
fs.mkdirSync(OUT_DIR, { recursive: true });

// --- Scrittore PNG minimale (RGBA 8-bit) ---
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
  const t = Buffer.from(type, 'ascii');
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function writePNG(filePath, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filter None
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(filePath, png);
  console.log(`  baked ${path.basename(filePath)} (${w}x${h}, ${(png.length / 1024).toFixed(1)} KB)`);
}

// --- Noise deterministico periodico (tileable) ---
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
    val += amp * tileNoise(u, v, px << i, py << i, seed + i * 31);
    sum += amp;
    amp *= 0.5;
  }
  return val / sum;
}
function worleyTile(u, v, px, py, seed) {
  const x = ((u % 1) + 1) % 1 * px;
  const y = ((v % 1) + 1) % 1 * py;
  const xi = Math.floor(x), yi = Math.floor(y);
  let d1 = 9, d2 = 9;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ((xi + dx) % px + px) % px;
      const cy = ((yi + dy) % py + py) % py;
      const rx = xi + dx + hash2(cx, cy, seed);
      const ry = yi + dy + hash2(cx, cy, seed + 17);
      const d = Math.hypot(x - rx, y - ry);
      if (d < d1) { d2 = d1; d1 = d; }
      else if (d < d2) d2 = d;
    }
  }
  return { d1, edge: d2 - d1 };
}

function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mix3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

// Converte una heightmap [0..1] in normal map tangent-space RGBA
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

// 1. LEGNO RURALE INVECCHIATO (assi verticali con venature, nodi, crepe, chiodi arrugginiti)
function bakeWeatheredWood() {
  const S = 512;
  const rgba = Buffer.alloc(S * S * 4);
  const hmap = new Float32Array(S * S);
  const planks = 6;

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const pPos = u * planks;
      const pIdx = Math.floor(pPos);
      const pLocal = pPos - pIdx;
      const pSeed = pIdx * 97 + 13;

      // Giunto tra le assi
      const seamDist = Math.min(pLocal, 1 - pLocal);
      const seam = clamp01(seamDist / 0.045);

      // Venature longitudinali distorte + nodi
      const warp = tileFbm(u + pIdx * 0.17, v + pIdx * 0.31, 4, 4, 4, pSeed) * 0.28;
      const grain = Math.sin((pLocal * 18 + warp * 14) * Math.PI * 2) * 0.5 + 0.5;
      const fine = tileFbm(u * 4, v * 0.5, 32, 8, 4, pSeed + 5);
      const micro = tileFbm(u, v, 64, 16, 3, 401);

      // Crepe scure longitudinali
      const crackNoise = tileFbm(u * 2, v * 0.35, 24, 4, 3, pSeed + 19);
      const crack = crackNoise < 0.24 ? (0.24 - crackNoise) / 0.24 : 0;

      // Variazione di tonalità per singola asse
      const plankTone = 0.82 + hash2(pIdx, 0, 77) * 0.34;
      const weather = tileFbm(u, v, 4, 4, 4, 888);

      let col = mix3([58, 43, 33], [108, 84, 64], grain * 0.55 + fine * 0.45);
      // Patina grigia-argento da intemperie
      col = mix3(col, [78, 76, 74], clamp01((weather - 0.48) * 1.6) * 0.55);
      col = col.map(c => c * plankTone);

      // Chiodi arrugginiti vicino ai bordi orizzontali
      let nailH = 0;
      for (const ny of [0.16, 0.84]) {
        for (const nx of [0.18, 0.82]) {
          const d = Math.hypot((pLocal - nx) / planks, v - ny);
          if (d < 0.011) {
            const k = 1 - d / 0.011;
            col = mix3(col, [48, 30, 22], k * 0.9);
            nailH = Math.max(nailH, k * 0.25);
          } else if (v > ny && v < ny + 0.08 && Math.abs(pLocal - nx) < 0.07) {
            // Colatura di ruggine sotto il chiodo
            const streak = (1 - (v - ny) / 0.08) * (1 - Math.abs(pLocal - nx) / 0.07);
            col = mix3(col, [95, 44, 22], streak * 0.42);
          }
        }
      }

      // Scurisci giunti e crepe
      const occ = (0.22 + 0.78 * seam) * (1 - crack * 0.65) * (0.86 + 0.14 * micro);
      const i = (y * S + x) * 4;
      rgba[i] = Math.min(255, Math.round(col[0] * occ));
      rgba[i + 1] = Math.min(255, Math.round(col[1] * occ));
      rgba[i + 2] = Math.min(255, Math.round(col[2] * occ));
      rgba[i + 3] = 255;

      hmap[y * S + x] = clamp01(seam * (0.45 + grain * 0.25 + fine * 0.2 + micro * 0.1) - crack * 0.4 + nailH);
    }
  }
  writePNG(path.join(OUT_DIR, 'wood_weathered.png'), S, S, rgba);
  writePNG(path.join(OUT_DIR, 'wood_weathered_nrm.png'), S, S, heightToNormal(hmap, S, S, 3.8));
}

// 2. LEGNO CARBONIZZATO + FASCIATURE + BRACI INCANDESCENTI (per le croci in fiamme)
function bakeCharredWood() {
  const S = 512;
  const rgba = Buffer.alloc(S * S * 4);
  const hmap = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      // Crepe a "pelle di alligatore" tipiche del legno bruciato (Worley)
      const wCell = worleyTile(u, v, 14, 28, 303);
      const crackMask = clamp01(1 - wCell.edge / 0.14);
      const grain = tileFbm(u * 2, v * 0.5, 16, 8, 4, 512);
      const soot = tileFbm(u, v, 8, 8, 4, 619);

      // Fasciature diagonali di tela/iuta imbevuta d'olio avvolte attorno al palo
      const wrapCoord = (v * 6 + u * 1.4) % 1;
      const burlap = wrapCoord > 0.36 && wrapCoord < 0.62 ? 1 : 0;
      const weave = burlap ? ((Math.sin(u * 180) * Math.sin(v * 180)) * 0.5 + 0.5) : 0;

      // Base carbone nero-bruno
      let col = mix3([16, 13, 12], [44, 30, 22], grain * 0.7 + soot * 0.3);
      if (burlap) {
        col = mix3(col, [58, 42, 28], 0.55 + weave * 0.25);
      }

      // Braci vive nelle crepe profonde del legno carbonizzato
      const emberIntensity = crackMask * clamp01((soot - 0.22) * 1.8) * (burlap ? 0.5 : 1.0);
      if (emberIntensity > 0.05) {
        const hot = mix3([165, 36, 8], [255, 155, 35], clamp01(emberIntensity * 1.5));
        col = mix3(col, hot, clamp01(emberIntensity * 1.35));
      }

      const i = (y * S + x) * 4;
      rgba[i] = Math.min(255, Math.round(col[0]));
      rgba[i + 1] = Math.min(255, Math.round(col[1]));
      rgba[i + 2] = Math.min(255, Math.round(col[2]));
      // Alpha = maschera emissiva braci (usata nello shader o opaca, qui teniamo 255 e usiamo canale rosso/emissive)
      rgba[i + 3] = 255;

      hmap[y * S + x] = clamp01((1 - crackMask * 0.7) * (0.45 + grain * 0.35) + burlap * (0.22 + weave * 0.12));
    }
  }
  writePNG(path.join(OUT_DIR, 'wood_charred.png'), S, S, rgba);
  writePNG(path.join(OUT_DIR, 'wood_charred_nrm.png'), S, S, heightToNormal(hmap, S, S, 4.5));
}

// 3. TERRENO FANGOSO DEL MISSISSIPPI (argilla rosso-bruna, solchi profondi, paglia, pozzanghere)
function bakeMississippiGround() {
  const S = 512;
  const rgba = Buffer.alloc(S * S * 4);
  const hmap = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const macro = tileFbm(u, v, 4, 4, 5, 101);
      const detail = tileFbm(u, v, 16, 16, 4, 202);
      const pebbles = worleyTile(u, v, 24, 24, 309);

      // Solchi orizzontali di carro / terreno arato
      const rutWave = Math.sin((v * 4 + (macro - 0.5) * 0.35) * Math.PI * 2);
      const rut = rutWave * 0.5 + 0.5;
      const lowBasin = clamp01((0.46 - (macro * 0.65 + rut * 0.35)) * 3.0);

      // Argilla rosso-bruna del Mississippi + zone umide più scure + zolle secche
      let col = mix3([58, 38, 27], [102, 68, 46], detail * 0.65 + macro * 0.35);
      // Chiazze di erba calpestata e fango scuro nei solchi
      const grassPatch = clamp01((tileFbm(u, v, 6, 6, 4, 405) - 0.56) * 3.2) * (1 - lowBasin);
      col = mix3(col, [58, 62, 34], grassPatch * 0.65);
      col = mix3(col, [28, 20, 16], lowBasin * 0.72); // fango bagnato

      // Sassolini e granelli
      const stone = pebbles.d1 < 0.18 ? (1 - pebbles.d1 / 0.18) * 0.35 : 0;
      col = mix3(col, [126, 104, 84], stone * (1 - lowBasin));

      // Filamenti di paglia secca
      const straw = tileFbm(u * 3, v * 0.8, 32, 8, 2, 707);
      if (straw > 0.78 && lowBasin < 0.3) {
        col = mix3(col, [146, 122, 76], (straw - 0.78) * 3.2);
      }

      const i = (y * S + x) * 4;
      rgba[i] = Math.min(255, Math.round(col[0]));
      rgba[i + 1] = Math.min(255, Math.round(col[1]));
      rgba[i + 2] = Math.min(255, Math.round(col[2]));
      // Alpha memorizza la maschera di umidità/pozzanghera (per speculare nello shader)
      rgba[i + 3] = 255;

      hmap[y * S + x] = clamp01(rut * 0.38 + macro * 0.28 + detail * 0.24 + stone * 0.2 - lowBasin * 0.35);
    }
  }
  writePNG(path.join(OUT_DIR, 'ground_mud.png'), S, S, rgba);
  writePNG(path.join(OUT_DIR, 'ground_mud_nrm.png'), S, S, heightToNormal(hmap, S, S, 4.2));
}

// 4. TETTO IN LAMIERA ONDULATA ARRUGGINITA (fienile)
function bakeRustyTin() {
  const S = 512;
  const rgba = Buffer.alloc(S * S * 4);
  const hmap = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const wave = Math.sin(u * 24 * Math.PI * 2) * 0.5 + 0.5;
      const rustNoise = tileFbm(u, v, 6, 6, 5, 911);
      const grime = tileFbm(u, v, 16, 8, 4, 922);
      const seam = Math.abs(((v * 3) % 1) - 0.5) < 0.014 ? 0.35 : 1.0;

      // Zinco ossidato grigio-blu + ruggine arancio-bruna
      let col = mix3([72, 78, 86], [116, 122, 128], wave * 0.5 + grime * 0.5);
      const rust = clamp01((rustNoise - 0.38) * 2.4);
      const rustCol = mix3([118, 52, 24], [156, 74, 32], grime);
      col = mix3(col, rustCol, rust * 0.85);
      col = col.map(c => c * seam);

      const i = (y * S + x) * 4;
      rgba[i] = Math.min(255, Math.round(col[0]));
      rgba[i + 1] = Math.min(255, Math.round(col[1]));
      rgba[i + 2] = Math.min(255, Math.round(col[2]));
      rgba[i + 3] = 255;

      hmap[y * S + x] = clamp01(wave * 0.72 + grime * 0.16 - rust * 0.12) * seam;
    }
  }
  writePNG(path.join(OUT_DIR, 'roof_tin.png'), S, S, rgba);
  writePNG(path.join(OUT_DIR, 'roof_tin_nrm.png'), S, S, heightToNormal(hmap, S, S, 4.8));
}

// 5. SPRITESHEET FIAMME PIXELATE REALISTICHE (8x2 = 16 frame seamless, 64x64/cella = 512x128)
// Usa noise turbolento periodico nel tempo + rampa blackbody realistica + dithering arcade!
function bakePixelFireSpritesheet() {
  const cols = 8, rows = 2;
  const cell = 64;
  const W = cols * cell, H = rows * cell;
  const rgba = Buffer.alloc(W * H * 4);
  const totalFrames = cols * rows;

  // Bayer 4x4 per dithering pixel art croccante stile CPS3/MK
  const bayer = [
    0, 8, 2, 10,
    12, 4, 14, 6,
    3, 11, 1, 9,
    15, 7, 13, 5
  ].map(v => (v / 16 - 0.5) * 0.085);

  // Palette blackbody realistica a 10 livelli (pixel art ad alto contrasto)
  const palette = [
    [0, 0, 0],
    [48, 8, 2],
    [118, 20, 4],
    [186, 42, 6],
    [232, 82, 10],
    [255, 132, 18],
    [255, 186, 46],
    [255, 228, 115],
    [255, 250, 195],
    [255, 255, 245]
  ];

  for (let f = 0; f < totalFrames; f++) {
    const fc = f % cols;
    const fr = Math.floor(f / cols);
    const t = f / totalFrames; // [0..1) loop perfetto!

    for (let py = 0; py < cell; py++) {
      // yNorm: 0 alla base, 1 in cima
      const yNorm = 1 - py / (cell - 1);
      for (let px = 0; px < cell; px++) {
        // xNorm: -1..+1 dal centro
        const xNorm = (px / (cell - 1)) * 2 - 1;

        // Scorrimento verticale continuo e seamless nel tempo
        const scrollV = ((yNorm * 1.0 - t * 2.0) % 1 + 1) % 1;
        const scrollV2 = ((yNorm * 1.0 - t * 3.0) % 1 + 1) % 1;

        // Lingue turbolente che ondeggiano lateralmente
        const sway = Math.sin(yNorm * 4.5 - t * Math.PI * 2) * 0.14 * yNorm;
        const u = ((xNorm * 0.42 + sway + 0.5) % 1 + 1) % 1;

        const n1 = tileFbm(u, scrollV, 4, 4, 4, 1201);
        const n2 = tileFbm(((u * 1.7 + 0.3) % 1), scrollV2, 6, 6, 3, 1307);
        const turb = n1 * 0.62 + n2 * 0.38;

        // Sagoma a goccia/lingua più larga alla base e affusolata in cima
        const halfWidth = lerp(0.68, 0.08, Math.pow(yNorm, 0.72));
        const dx = Math.abs(xNorm - sway * 0.7) / Math.max(halfWidth, 0.05);
        const baseFade = clamp01(yNorm / 0.11);
        const topFade = clamp01((1 - yNorm) / 0.22);

        // Calore combinato
        let heat = (1.18 - dx * 0.95) * (1.0 - yNorm * 0.62) * baseFade * topFade;
        heat = heat * 0.62 + turb * 0.68 - yNorm * 0.34 - dx * 0.22;

        // Scintille pixelate che salgono sopra la punta della fiamma
        const sparkCell = hash2(Math.floor(px / 2), Math.floor((py + f * 4) / 2), 991);
        const isSpark = sparkCell > 0.991 && Math.abs(xNorm) < 0.62 && yNorm > 0.42 && yNorm < 0.96;

        const dither = bayer[(py & 3) * 4 + (px & 3)];
        const val = isSpark ? 0.84 : clamp01(heat + dither);

        const gx = fc * cell + px;
        const gy = fr * cell + py;
        const i = (gy * W + gx) * 4;

        if (val < 0.24) {
          rgba[i] = rgba[i + 1] = rgba[i + 2] = rgba[i + 3] = 0;
        } else {
          const norm = clamp01((val - 0.24) / 0.76);
          const idx = Math.min(palette.length - 1, Math.max(1, Math.round(norm * (palette.length - 1))));
          const c = palette[idx];
          rgba[i] = c[0];
          rgba[i + 1] = c[1];
          rgba[i + 2] = c[2];
          rgba[i + 3] = Math.round(clamp01((val - 0.22) * 3.8) * 255);
        }
      }
    }
  }
  writePNG(path.join(OUT_DIR, 'fire_spritesheet.png'), W, H, rgba);
}

// 6. ALBERI DEL MISSISSIPPI (cipressi & querce con muschio spagnolo, RGBA con alpha pulito)
function bakeCypressTrees() {
  const W = 1024, H = 512;
  const rgba = Buffer.alloc(W * H * 4);

  function setPx(x, y, r, g, b, a) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    const i = (iy * W + ix) * 4;
    const sa = a / 255;
    const da = rgba[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    rgba[i] = Math.round((r * sa + rgba[i] * da * (1 - sa)) / oa);
    rgba[i + 1] = Math.round((g * sa + rgba[i + 1] * da * (1 - sa)) / oa);
    rgba[i + 2] = Math.round((b * sa + rgba[i + 2] * da * (1 - sa)) / oa);
    rgba[i + 3] = Math.round(oa * 255);
  }

  function drawLine(x0, y0, x1, y1, thick0, thick1, col) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = lerp(x0, x1, t), y = lerp(y0, y1, t);
      const r = lerp(thick0, thick1, t) * 0.5;
      const ri = Math.ceil(r);
      for (let dy = -ri; dy <= ri; dy++) {
        for (let dx = -ri; dx <= ri; dx++) {
          if (dx * dx + dy * dy <= r * r + 0.5) setPx(x + dx, y + dy, col[0], col[1], col[2], 255);
        }
      }
    }
  }

  function drawCanopyBlob(cx, cy, rx, ry, seed) {
    const x0 = Math.floor(cx - rx - 4), x1 = Math.ceil(cx + rx + 4);
    const y0 = Math.floor(cy - ry - 4), y1 = Math.ceil(cy + ry + 4);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const n = tileFbm((x / 128) % 1, (y / 128) % 1, 8, 8, 3, seed);
        const d = Math.hypot(dx, dy) + (n - 0.5) * 0.52;
        if (d < 0.96) {
          // Rim light lunare leggero sul bordo superiore della chioma
          const moonRim = clamp01((-dy + 0.5) * 0.65) * clamp01((d - 0.55) * 2.2);
          const r = 14 + moonRim * 34 + n * 8;
          const g = 20 + moonRim * 42 + n * 10;
          const b = 28 + moonRim * 58 + n * 12;
          setPx(x, y, r, g, b, 255);
        }
      }
    }
  }

  // Sottobosco basso continuo
  for (let x = 0; x < W; x++) {
    const ridge = H - 70 - Math.sin(x * 0.015) * 22 - tileFbm(x / W, 0.2, 16, 2, 3, 44) * 58;
    for (let y = Math.floor(ridge); y < H; y++) {
      setPx(x, y, 12, 16, 22, 255);
    }
  }

  // 11 alberi grandi (cipressi e querce) con rami e muschio spagnolo pendente
  for (let i = 0; i < 11; i++) {
    const bx = 48 + i * 92 + (hash2(i, 1, 81) - 0.5) * 44;
    const h = 230 + hash2(i, 2, 81) * 195;
    const topY = H - h;
    const lean = (hash2(i, 3, 81) - 0.5) * 42;

    // Tronco nodoso
    drawLine(bx, H, bx + lean * 0.5, H - h * 0.55, 22, 13, [13, 15, 20]);
    drawLine(bx + lean * 0.5, H - h * 0.55, bx + lean, topY + 45, 13, 6, [13, 15, 20]);

    // Rami principali
    const branchCount = 4 + Math.floor(hash2(i, 4, 81) * 3);
    for (let b = 0; b < branchCount; b++) {
      const side = b % 2 === 0 ? -1 : 1;
      const by = topY + 40 + b * 28;
      const len = 48 + hash2(i, b + 10, 81) * 62;
      const ex = bx + lean * 0.7 + side * len;
      const ey = by - 12 - hash2(i, b + 20, 81) * 24;
      drawLine(bx + lean * 0.7, by, ex, ey, 7, 2.5, [12, 14, 19]);
      drawCanopyBlob(ex, ey, 42 + hash2(i, b + 30, 81) * 26, 24 + hash2(i, b + 40, 81) * 16, 200 + i * 13 + b);

      // Muschio spagnolo pendente dai rami
      for (let m = 0; m < 4; m++) {
        const mx = lerp(bx + lean * 0.7, ex, 0.35 + m * 0.2) + (hash2(i, m + b * 7, 99) - 0.5) * 14;
        const my = lerp(by, ey, 0.35 + m * 0.2) + 6;
        const mLen = 35 + hash2(i, m + b * 11, 99) * 65;
        drawLine(mx, my, mx + (hash2(i, m, 55) - 0.5) * 8, my + mLen, 4, 1.2, [18, 24, 30]);
      }
    }
    drawCanopyBlob(bx + lean, topY + 26, 54, 34, 600 + i);
  }

  writePNG(path.join(OUT_DIR, 'cypress_trees.png'), W, H, rgba);
}

// 7. RUOTA DI CARRO IN LEGNO (prop 256x256 con alpha)
function bakeWagonWheel() {
  const S = 256;
  const rgba = Buffer.alloc(S * S * 4);
  const cx = S / 2, cy = S / 2;
  const R = 108, rimW = 15, hubR = 22;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x - cx, dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const grain = tileFbm(x / S, y / S, 12, 12, 3, 731);

      let hit = false;
      let col = [76, 54, 38];

      // Cerchione esterno in ferro arrugginito + legno
      if (dist >= R - rimW && dist <= R) {
        hit = true;
        const isIron = dist > R - 4.5;
        col = isIron
          ? mix3([62, 38, 28], [108, 56, 30], grain)
          : mix3([58, 42, 30], [98, 72, 50], grain);
      }
      // Mozzo centrale
      if (dist <= hubR) {
        hit = true;
        col = dist < 8 ? [24, 18, 15] : mix3([54, 38, 28], [90, 66, 46], grain);
      }
      // 10 raggi (uno spezzato per realismo)
      if (!hit && dist > hubR - 2 && dist < R - rimW + 2) {
        const spokes = 10;
        const sector = ((ang + Math.PI) / (Math.PI * 2)) * spokes;
        const sIdx = Math.floor(sector);
        const sDist = Math.abs(sector - sIdx - 0.5) * (Math.PI * 2 / spokes) * dist;
        const broken = sIdx === 3 && dist > 62;
        if (!broken && sDist < 4.5) {
          hit = true;
          col = mix3([52, 36, 26], [92, 68, 48], grain);
        }
      }

      if (hit) {
        const i = (y * S + x) * 4;
        rgba[i] = Math.round(col[0]);
        rgba[i + 1] = Math.round(col[1]);
        rgba[i + 2] = Math.round(col[2]);
        rgba[i + 3] = 255;
      }
    }
  }
  writePNG(path.join(OUT_DIR, 'wagon_wheel.png'), S, S, rgba);
}

// 8. ERBA ALTA & STELI DI COTONE DEL MISSISSIPPI (256x256 con alpha)
function bakeFieldGrass() {
  const S = 256;
  const rgba = Buffer.alloc(S * S * 4);

  function setPx(x, y, r, g, b, a) {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || ix >= S || iy < 0 || iy >= S) return;
    const i = (iy * S + ix) * 4;
    if (rgba[i + 3] < a) {
      rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = a;
    }
  }

  for (let b = 0; b < 72; b++) {
    const bx = 24 + hash2(b, 1, 412) * (S - 48);
    const h = 80 + hash2(b, 2, 412) * 165;
    const bend = (hash2(b, 3, 412) - 0.5) * 72;
    const isDry = hash2(b, 4, 412) > 0.45;
    const baseCol = isDry ? [96, 82, 52] : [58, 66, 38];
    const tipCol = isDry ? [146, 128, 86] : [92, 98, 56];
    const hasCotton = b % 11 === 0 && h > 155;

    for (let s = 0; s <= h; s++) {
      const t = s / h;
      const px = bx + bend * t * t;
      const py = S - 1 - s;
      const w = lerp(3.0, 0.7, t);
      const col = mix3(baseCol, tipCol, t);
      for (let dx = -Math.ceil(w); dx <= Math.ceil(w); dx++) {
        if (Math.abs(dx) <= w) setPx(px + dx, py, Math.round(col[0]), Math.round(col[1]), Math.round(col[2]), 255);
      }
      // Batuffolo di cotone / spiga secca in cima ad alcuni steli
      if (hasCotton && s === Math.floor(h)) {
        for (let dy = -7; dy <= 7; dy++) {
          for (let dx = -7; dx <= 7; dx++) {
            const d = Math.hypot(dx, dy);
            if (d < 6.5) {
              const shade = 0.75 + 0.25 * (1 - d / 6.5);
              setPx(px + dx, py + dy, Math.round(212 * shade), Math.round(204 * shade), Math.round(188 * shade), 255);
            }
          }
        }
      }
    }
  }
  writePNG(path.join(OUT_DIR, 'field_grass.png'), S, S, rgba);
}

console.log('Baking HD-2D stage assets into demo-stages/assets/ ...');
bakeWeatheredWood();
bakeCharredWood();
bakeMississippiGround();
bakeRustyTin();
bakePixelFireSpritesheet();
bakeCypressTrees();
bakeWagonWheel();
bakeFieldGrass();
console.log('Done.');
