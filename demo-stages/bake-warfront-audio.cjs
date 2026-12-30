/* Sintetizza le tracce ambientali stereo WAV 16-bit 44.1 kHz per lo stage Fronte di Guerra:
 * 1) warfront_bed.wav    — sirena antiaerea WWII, rombo aerei a elica, vento tra macerie, tuono continuo.
 * 2) warfront_combat.wav — fischi di obice in arrivo, esplosioni pesanti con eco, raffiche di mitragliatrice/flak, colpi di cannone.
 * Seamless loop (wrap circolare su tutta la durata). Zero dipendenze esterne. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = path.join(__dirname, 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SR = 44100;
const DUR = 24; // 24 secondi di loop ricco e vario
const N = SR * DUR;

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function writeStereoWav(filePath, L, R) {
  const dataBytes = N * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let peak = 0.001;
  for (let i = 0; i < N; i++) {
    const a = Math.abs(L[i]), b = Math.abs(R[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const scale = Math.min(1.0, 0.92 / peak);
  let off = 44;
  for (let i = 0; i < N; i++) {
    const sl = Math.max(-1, Math.min(1, Math.tanh(L[i] * scale * 1.15)));
    const sr = Math.max(-1, Math.min(1, Math.tanh(R[i] * scale * 1.15)));
    buf.writeInt16LE(Math.round(sl * 32767), off);
    buf.writeInt16LE(Math.round(sr * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(filePath, buf);
  console.log(`  baked ${path.basename(filePath)} (${DUR}s stereo, ${(buf.length / 1024).toFixed(0)} KB)`);
}

// Aggiunge un suono in wrap circolare così il loop è 100% seamless senza click
function addWrap(L, R, idx, vL, vR) {
  const k = ((idx % N) + N) % N;
  L[k] += vL;
  R[k] += vR;
}

// --- 1. warfront_bed.wav: Sirena antiaerea WWII + Bombardieri + Vento/Rombo continuo ---
function bakeWarfrontBed() {
  const rand = mulberry32(1945);
  const L = new Float32Array(N);
  const R = new Float32Array(N);

  // A) Vento cupo tra le macerie + rombo d'artiglieria lontano continuo (rumore marrone/rosa filtrato)
  let lp1L = 0, lp2L = 0, lp1R = 0, lp2R = 0;
  let windL = 0, windR = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const wL = rand() * 2 - 1;
    const wR = rand() * 2 - 1;
    // Sub-rumble costante (taglio ~95 Hz)
    lp1L += 0.014 * (wL - lp1L);
    lp2L += 0.008 * (lp1L - lp2L);
    lp1R += 0.014 * (wR - lp1R);
    lp2R += 0.008 * (lp1R - lp2R);
    // Vento ululante modulato lentamente
    const gust = 0.55 + 0.45 * Math.sin(2 * Math.PI * (t / DUR) * 2.0 + 0.6);
    windL += 0.045 * (wL - windL);
    windR += 0.045 * (wR - windR);
    L[i] += lp2L * 1.9 + windL * 0.24 * gust;
    R[i] += lp2R * 1.9 + windR * 0.24 * gust;
  }

  // B) Sirena antiaerea WWII (2 cicli drammatici nel loop da 24s, pan leggermente a sinistra con eco a destra)
  let sirenPhase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    // 2 ondate di sirena: una intorno a t=2..10s, una intorno a t=14..22s
    const cyclePos = (t % 12) / 12; // 0..1
    let env = 0;
    let freq = 230;
    if (cyclePos > 0.08 && cyclePos < 0.84) {
      const u = (cyclePos - 0.08) / 0.76; // 0..1
      // Salita lenta fino al picco u=0.45, poi discesa lugubre
      const curve = u < 0.45
        ? Math.pow(u / 0.45, 0.85)
        : Math.pow(1 - (u - 0.45) / 0.55, 1.35);
      freq = 215 + curve * 365; // 215 Hz -> 580 Hz -> 215 Hz
      env = Math.sin(u * Math.PI) * (0.28 + 0.72 * curve);
    }
    sirenPhase += (2 * Math.PI * freq) / SR;
    // Timbro metallico a tromba rotante (fondamentale + armoniche dispari/pari attenuate)
    const tone = (
      Math.sin(sirenPhase) * 0.62 +
      Math.sin(sirenPhase * 2.0) * 0.26 +
      Math.sin(sirenPhase * 3.0) * 0.16 +
      Math.sin(sirenPhase * 4.0) * 0.08
    );
    const sig = tone * env * 0.20;
    // Diretto a sinistra + eco lontana ritardata a destra (340 ms e 680 ms)
    addWrap(L, R, i, sig * 0.78, sig * 0.42);
    addWrap(L, R, i + Math.round(SR * 0.34), sig * 0.18, sig * 0.36);
    addWrap(L, R, i + Math.round(SR * 0.68), sig * 0.12, sig * 0.16);
  }

  // C) Passaggio squadriglia di bombardieri a elica (pan stereo da sinistra a destra con effetto Doppler!)
  let propPhase = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    // Passa al culmine intorno a t = 11.5s
    const d = (t - 11.5) / 5.5;
    const proximity = Math.exp(-d * d * 1.15);
    if (proximity > 0.01) {
      const doppler = 1.0 - 0.09 * Math.tanh(d * 1.4);
      const baseF = 76 * doppler;
      propPhase += (2 * Math.PI * baseF) / SR;
      const buzz = (
        Math.sin(propPhase) * 0.55 +
        Math.sin(propPhase * 2.0) * 0.35 +
        Math.sin(propPhase * 3.0) * 0.22 +
        Math.sin(propPhase * 4.0) * 0.12
      ) * (0.78 + 0.22 * Math.sin(t * 14.5)); // battimento tra 2 motori
      const pan = 0.5 + 0.45 * Math.tanh(d * 1.2); // 0=sinistra -> 1=destra
      const amp = proximity * 0.24;
      L[i] += buzz * amp * (1 - pan * 0.75);
      R[i] += buzz * amp * (0.25 + pan * 0.75);
    }
  }

  writeStereoWav(path.join(OUT_DIR, 'warfront_bed.wav'), L, R);
}

// --- 2. warfront_combat.wav: Fischi obice, Esplosioni pesanti, Cannone carro, Mitragliatrici/Flak ---
function bakeWarfrontCombat() {
  const rand = mulberry32(4410);
  const L = new Float32Array(N);
  const R = new Float32Array(N);

  // Esplosione d'artiglieria pesante (con fischio in arrivo opzionale, punch sub-bass, detriti ed eco lunga)
  function addExplosion(startSec, pan, power = 1.0, withWhistle = true) {
    const startIdx = Math.floor(startSec * SR);
    const gL = (0.5 - pan * 0.42) * power;
    const gR = (0.5 + pan * 0.42) * power;

    // 1. Fischio dell'obice in caduta (0.85s prima dell'impatto)
    if (withWhistle) {
      const wLen = Math.floor(0.82 * SR);
      let ph = 0;
      for (let i = 0; i < wLen; i++) {
        const u = i / wLen;
        const f = 1480 - u * 1020; // scende di tono avvicinandosi
        ph += (2 * Math.PI * f) / SR;
        const env = Math.pow(u, 1.8) * (1 - Math.max(0, (u - 0.92) / 0.08));
        const sig = (Math.sin(ph) * 0.75 + (rand() * 2 - 1) * 0.12) * env * 0.16;
        addWrap(L, R, startIdx - wLen + i, sig * gL, sig * gR);
      }
    }

    // 2. Detonazione principale (3.4s con coda di rombo ed eco)
    const durSamples = Math.floor(3.4 * SR);
    let lpSub = 0, lpMid = 0, lpTail = 0;
    let thumpPhase = 0;
    for (let i = 0; i < durSamples; i++) {
      const t = i / SR;
      const n = rand() * 2 - 1;
      // Pitch-drop sub-bass impact (110 Hz -> 34 Hz)
      const fSub = 34 + 82 * Math.exp(-t * 9.5);
      thumpPhase += (2 * Math.PI * fSub) / SR;
      const subPunch = Math.sin(thumpPhase) * Math.exp(-t * 3.8) * 1.15;

      // Esplosione a larga banda + rombo filtrato
      lpSub += 0.025 * (n - lpSub);
      lpMid += 0.14 * (n - lpMid);
      lpTail += 0.012 * (n - lpTail);

      const crack = n * Math.exp(-t * 28.0) * 0.85;
      const body = lpMid * Math.exp(-t * 4.2) * 1.05;
      const rumble = (lpSub * Math.exp(-t * 1.6) + lpTail * Math.exp(-t * 0.85)) * 2.1;

      const sig = (subPunch + crack + body + rumble) * 0.52;
      addWrap(L, R, startIdx + i, sig * gL, sig * gR);
      // Eco riflessa sul lato opposto dopo 280 ms
      addWrap(L, R, startIdx + i + Math.floor(0.28 * SR), sig * gR * 0.34, sig * gL * 0.34);
    }
  }

  // Colpo di cannone del carro armato (botta secca metallica + rimbombo)
  function addTankCannon(startSec, pan = 0.55) {
    const startIdx = Math.floor(startSec * SR);
    const durSamples = Math.floor(2.2 * SR);
    const gL = (0.5 - pan * 0.40);
    const gR = (0.5 + pan * 0.40);
    let lp = 0, ph = 0;
    for (let i = 0; i < durSamples; i++) {
      const t = i / SR;
      const n = rand() * 2 - 1;
      lp += 0.032 * (n - lp);
      const f = 44 + 135 * Math.exp(-t * 18.0);
      ph += (2 * Math.PI * f) / SR;
      const boom = Math.sin(ph) * Math.exp(-t * 5.2) * 1.25;
      const snap = n * Math.exp(-t * 42.0) * 1.15;
      const tail = lp * Math.exp(-t * 1.55) * 2.0;
      const sig = (boom + snap + tail) * 0.58;
      addWrap(L, R, startIdx + i, sig * gL, sig * gR);
    }
  }

  // Raffica di mitragliatrice pesante / contraerea lontana (rat-tat-tat-tat!)
  function addMachineGunBurst(startSec, shots, rateHz, pan, power = 0.55) {
    const gL = (0.5 - pan * 0.45) * power;
    const gR = (0.5 + pan * 0.45) * power;
    for (let s = 0; s < shots; s++) {
      const shotIdx = Math.floor((startSec + s / rateHz + (rand() - 0.5) * 0.008) * SR);
      const len = Math.floor(0.24 * SR);
      let bp = 0, lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        const n = rand() * 2 - 1;
        lp += 0.18 * (n - lp);
        bp += 0.45 * ((n - lp) - bp);
        const pop = (bp * Math.exp(-t * 58.0) * 1.3 + lp * Math.exp(-t * 14.0) * 0.55) * 0.52;
        addWrap(L, R, shotIdx + i, pop * gL, pop * gR);
        // Slap-back lontano tra i ruderi
        addWrap(L, R, shotIdx + i + Math.floor(0.16 * SR), pop * gR * 0.25, pop * gL * 0.25);
      }
    }
  }

  // Coreografia di 24 secondi di battaglia intensa ma ritmata
  addExplosion(1.1,  -0.65, 1.05, true);
  addMachineGunBurst(3.2, 8, 10.5, 0.55, 0.52);
  addTankCannon(5.1, 0.65);
  addExplosion(6.9,   0.20, 0.92, false);
  addMachineGunBurst(9.0, 6, 9.0, -0.50, 0.48);
  addExplosion(11.4,  0.70, 1.10, true);
  addTankCannon(13.8, 0.60);
  addMachineGunBurst(15.2, 11, 11.2, -0.35, 0.56);
  addExplosion(17.6, -0.25, 1.00, true);
  addExplosion(19.3,  0.55, 0.78, false);
  addMachineGunBurst(21.0, 7, 10.0, 0.45, 0.48);
  addTankCannon(22.5, 0.65);

  writeStereoWav(path.join(OUT_DIR, 'warfront_combat.wav'), L, R);
}

console.log('Synthesizing Warfront ambient audio tracks...');
bakeWarfrontBed();
bakeWarfrontCombat();
console.log('Done!');
