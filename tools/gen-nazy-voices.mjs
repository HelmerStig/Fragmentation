/* Genera le voci tedesche di Nazy tramite Gemini 3.8 Flash TTS + Voice Design (REST v1beta).
 * Salva automaticamente WAV 48 kHz mono 16-bit normalizzati e rifilati dal silenzio
 * in demo-moves/audio/ e game/generated/.
 * Uso: node tools/gen-nazy-voices.mjs --block=1 [--only=breath,power] [--force] */
import fs from 'node:fs';
import path from 'node:path';

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Errore: variabile GEMINI_API_KEY non impostata.');
  process.exit(1);
}

const ROOT = process.cwd();
const DEMO_AUDIO = path.join(ROOT, 'demo-moves', 'audio');
const GAME_AUDIO = path.join(ROOT, 'game', 'generated');
const VOICE_STATE = path.join(ROOT, 'tools', 'nazy-voice-id.json');

const args = process.argv.slice(2);
const blockArg = args.find(a => a.startsWith('--block='))?.split('=')[1] || '1';
const modelArg = args.find(a => a.startsWith('--model='))?.split('=')[1] || 'gemini-3.8-flash-tts';
const onlyArg = args.find(a => a.startsWith('--only='))?.split('=')[1];
const onlySet = onlyArg ? new Set(onlyArg.split(',').map(s => s.trim())) : null;
const force = args.includes('--force');

// Definizione completa dei blocchi vocali di Nazy (tedesco)
const BLOCKS = {
  '1': [
    // Versi di combattimento base (6 tipi x 2 varianti)
    { id: 'breath',   file: 'voice-nazy-breath.wav',   text: '<breath> Hmph!',   style: 'short sharp gruff exhale, light martial arts jab effort, crisp and brief' },
    { id: 'breath-b', file: 'voice-nazy-breath-b.wav', text: 'Hah!',             style: 'very brief sharp gruff breath grunt, quick light punch effort' },
    { id: 'effort',   file: 'voice-nazy-effort.wav',   text: '<grunt> Hrah!',    style: 'forceful medium fighting game attack grunt, assertive and punchy' },
    { id: 'effort-b', file: 'voice-nazy-effort-b.wav', text: 'Rrah!',            style: 'gruff heavy medium-attack exertion bark, short and aggressive' },
    { id: 'power',    file: 'voice-nazy-power.wav',    text: 'Haaagh!',          style: 'powerful heavy fighting game attack shout, booming and fierce' },
    { id: 'power-b',  file: 'voice-nazy-power-b.wav',  text: 'Jawohl! Raaah!',   style: 'short ferocious heavy strike battle cry, explosive' },
    { id: 'gasp',     file: 'voice-nazy-gasp.wav',     text: '<gasp> Ugh!',      style: 'sharp winded gut-punch impact gasp, brief startled pain' },
    { id: 'gasp-b',   file: 'voice-nazy-gasp-b.wav',   text: '<grunt> Guh!',     style: 'short winded rib-hit recoil grunt, sudden impact' },
    { id: 'hurt',     file: 'voice-nazy-hurt.wav',     text: '<groan> Gaaah!',   style: 'heavy painful fighting game hit scream, sharp recoil' },
    { id: 'hurt-b',   file: 'voice-nazy-hurt-b.wav',   text: 'Aargh!',           style: 'loud gruff heavy damage shout, knocked back in pain' },
    { id: 'ko',       file: 'voice-nazy-ko.wav',       text: 'Neeein... aaaargh!', style: 'dramatic arcade fighting game KO defeat scream fading out' },
    { id: 'ko-b',     file: 'voice-nazy-ko-b.wav',     text: 'Unmöglich... gaaah!', style: 'theatrical booming arcade KO fall shout, defeated' }
  ],
  '2': [
    { id: 'intro-1', file: 'voice-nazy-intro-1.wav', text: 'Stillgestanden! Der Kampf beginnt!', style: 'commanding arrogant arcade intro bark, booming and crisp' },
    { id: 'intro-2', file: 'voice-nazy-intro-2.wav', text: 'Du wagst es, dich mir in den Weg zu stellen?', style: 'pompous contemptuous villain challenge, slow then sharp' },
    { id: 'intro-3', file: 'voice-nazy-intro-3.wav', text: 'Ordnung wird heute mit Gewalt geschaffen!', style: 'booming theatrical villain declaration, stern authority' }
  ],
  '3': [
    { id: 'final-warning', file: 'voice-nazy-final-warning.wav', text: 'Letzte Warnung! Feuer!', style: 'sharp commanding battle cry, explosive final word' },
    { id: 'toxic-curtain', file: 'voice-nazy-toxic-curtain.wav', text: 'Giftnebel! Erstick daran!', style: 'cruel barking special move callout, intense' },
    { id: 'hells-breath',  file: 'voice-nazy-hells-breath.wav',  text: 'Höllenfeuer! Verbrenn!', style: 'maniacal booming special move shout, fiery intensity' }
  ],
  '4': [
    { id: 'firing-squad',   file: 'voice-nazy-firing-squad.wav',   text: 'Anlegen... <short pause> FEUER!', style: 'dramatic military super-move command, explosive climax' },
    { id: 'toxic-dominion', file: 'voice-nazy-toxic-dominion.wav', text: 'Atme das Gift ein... TOTALE KONTROLLE!', style: 'sinister pompous super-move shout, booming climax' }
  ],
  '5': [
    { id: 'total-war-01', file: 'voice-nazy-total-war-01.wav', text: 'Genug gespielt!', style: 'furious snapping command, super-move activation' },
    { id: 'total-war-02', file: 'voice-nazy-total-war-02.wav', text: 'Alle Geschütze ausrichten!', style: 'booming battlefield order, urgent escalation' },
    { id: 'total-war-03', file: 'voice-nazy-total-war-03.wav', text: 'TOTALER KRIEG!', style: 'maximum intensity thunderous climax war cry' },
    { id: 'total-war-04', file: 'voice-nazy-total-war-04.wav', text: 'Nichts bleibt übrig!', style: 'cold arrogant victory scoff after devastation' }
  ],
  '6': [
    { id: 'announcer-nazy-wins', file: 'announcer-nazy-wins.wav', gameFile: path.join(ROOT, 'game', 'announcer', 'nazy-wins.wav'), voiceId: 'voice_3k34wgpvc7mu', text: 'NAZY WINS!', style: 'booming classic 90s arcade fighting game announcer victory callout, energetic and dramatic' }
  ]
};

async function ensureVoiceId() {
  if (fs.existsSync(VOICE_STATE)) {
    const saved = JSON.parse(fs.readFileSync(VOICE_STATE, 'utf8'));
    if (saved.id) return saved.id;
  }
  console.log('Creazione voce persistente tedesca per Nazy...');
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/voices', {
    method: 'POST',
    headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      store: true,
      voice: {
        type: 'prompted',
        display_name: 'Fragmentation Nazy Commander',
        language_code: 'de-DE',
        prompted: {
          input: 'Deep, gravelly, pompous German male baritone in his 50s, theatrical 90s arcade fighting game villain commander, stern booming gruff voice with arrogant authority'
        }
      }
    })
  });
  const json = await res.json();
  if (!res.ok) throw new Error('Voices API error ' + res.status + ': ' + JSON.stringify(json));
  const id = json.id || json.voice?.id;
  if (!id) throw new Error('No voice id returned: ' + JSON.stringify(json));
  fs.writeFileSync(VOICE_STATE, JSON.stringify({ id, display_name: 'Fragmentation Nazy Commander', language_code: 'de-DE', createdAt: new Date().toISOString() }, null, 2));
  console.log('Voce creata e salvata:', id);
  return id;
}

// Decodifica WAV PCM 16-bit -> { sr, samples: Float32Array }
function decodeWav(buf) {
  let off = 12, sr = 24000, ch = 1, dataOff = 44, dataLen = buf.length - 44;
  while (off < buf.length - 8) {
    const id = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (id === 'fmt ') {
      ch = buf.readUInt16LE(off + 10);
      sr = buf.readUInt32LE(off + 12);
    } else if (id === 'data') {
      dataOff = off + 8;
      dataLen = sz;
      break;
    }
    off += 8 + sz + (sz & 1);
  }
  const nFrames = Math.floor(dataLen / (2 * ch));
  const mono = new Float32Array(nFrames);
  for (let i = 0; i < nFrames; i++) {
    let sum = 0;
    for (let c = 0; c < ch; c++) sum += buf.readInt16LE(dataOff + (i * ch + c) * 2) / 32768;
    mono[i] = sum / ch;
  }
  return { sr, samples: mono };
}

// Trim silenzio + resample lineare a 48 kHz + peak normalize
function processTo48kWav(rawBuf, targetPeak = 0.88) {
  const { sr, samples } = decodeWav(rawBuf);
  const thr = 0.012;
  let start = 0, end = samples.length - 1;
  while (start < samples.length && Math.abs(samples[start]) < thr) start++;
  while (end > start && Math.abs(samples[end]) < thr) end--;
  const padStart = Math.max(0, start - Math.floor(sr * 0.012));
  const padEnd = Math.min(samples.length - 1, end + Math.floor(sr * 0.045));
  const trimmed = samples.subarray(padStart, padEnd + 1);

  const outSR = 48000;
  const outLen = Math.max(1, Math.round(trimmed.length * outSR / sr));
  const resampled = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = (i * sr) / outSR;
    const i0 = Math.floor(pos);
    const i1 = Math.min(trimmed.length - 1, i0 + 1);
    const f = pos - i0;
    resampled[i] = trimmed[i0] * (1 - f) + trimmed[i1] * f;
  }
  // Micro fade-in/out 4ms per evitare click
  const fade = Math.min(Math.floor(outSR * 0.004), Math.floor(outLen / 4));
  for (let i = 0; i < fade; i++) {
    resampled[i] *= i / fade;
    resampled[outLen - 1 - i] *= i / fade;
  }
  let peak = 0.001;
  for (let i = 0; i < outLen; i++) if (Math.abs(resampled[i]) > peak) peak = Math.abs(resampled[i]);
  const gain = targetPeak / peak;

  const dataBytes = outLen * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + dataBytes, 4); wav.write('WAVE', 8);
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(outSR, 24); wav.writeUInt32LE(outSR * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < outLen; i++) {
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, resampled[i] * gain)) * 32767), 44 + i * 2);
  }
  return { wav, durSec: (outLen / outSR).toFixed(2) };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function synthLine(voiceId, item) {
  let activeModel = modelArg;
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'x-goog-api-key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: activeModel,
        input: [{
          type: 'user_input',
          content: [{
            type: 'text',
            text: item.text,
            annotations: [{ type: 'speech_metadata', style: item.style }]
          }]
        }],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: voiceId }]
        }
      })
    });
    const json = await res.json();
    if (res.status === 429) {
      const msg = json.error?.message || '';
      if (/per day/i.test(msg) && activeModel !== 'gemini-3.8-flash-lite-tts') {
        console.log(`  [429] quota giornaliera esaurita su ${activeModel}, passo a gemini-3.8-flash-lite-tts...`);
        activeModel = 'gemini-3.8-flash-lite-tts';
        continue;
      }
      if (/per day/i.test(msg)) {
        throw new Error(`Quota giornaliera esaurita anche su ${activeModel}: ${msg}`);
      }
      const m = msg.match(/retry in (\d+)s/i);
      const waitSec = m ? Number(m[1]) + 2 : 25;
      console.log(`  [429] rate limit su ${item.id} (${activeModel}), attendo ${waitSec}s (tentativo ${attempt}/6)...`);
      await sleep(waitSec * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`TTS error ${res.status} on ${item.id}: ` + JSON.stringify(json));
    let b64 = json.output_audio?.data;
    if (!b64 && Array.isArray(json.steps)) {
      for (const st of json.steps) {
        if (st.type === 'model_output' && Array.isArray(st.content)) {
          const aud = st.content.find(c => c.type === 'audio' && c.data);
          if (aud) b64 = aud.data;
        }
      }
    }
    if (!b64 && Array.isArray(json.outputs)) {
      const aud = json.outputs.find(c => c.type === 'audio' && c.data);
      if (aud) b64 = aud.data;
    }
    if (!b64) throw new Error(`No audio data returned for ${item.id}: ` + JSON.stringify(json).slice(0, 400));
    return Buffer.from(b64, 'base64');
  }
  throw new Error(`Troppi 429 su ${item.id}`);
}

async function main() {
  const blockIds = blockArg.split(',').map(s => s.trim()).filter(Boolean);
  const items = [];
  for (const b of blockIds) {
    if (!BLOCKS[b]) throw new Error('Blocco non valido: ' + b);
    items.push(...BLOCKS[b]);
  }
  const voiceId = await ensureVoiceId();
  for (const item of items) {
    if (onlySet && !onlySet.has(item.id)) continue;
    const dstDemo = path.join(DEMO_AUDIO, item.file);
    const dstGame = item.gameFile || path.join(GAME_AUDIO, item.file);
    if (!force && fs.existsSync(dstDemo) && fs.existsSync(dstGame)) {
      console.log(`  [skip] ${item.file} già presente`);
      continue;
    }
    const raw = await synthLine(item.voiceId || voiceId, item);
    const { wav, durSec } = processTo48kWav(raw);
    fs.mkdirSync(path.dirname(dstGame), { recursive: true });
    fs.writeFileSync(dstDemo, wav);
    fs.writeFileSync(dstGame, wav);
    console.log(`  saved ${item.file} (${durSec}s, ${(wav.length / 1024).toFixed(1)} KB)`);
  }
  console.log(`Blocchi ${blockIds.join(',')} completati! Voice ID: ${voiceId}`);
}

main().catch(err => { console.error(err.message); process.exit(1); });
