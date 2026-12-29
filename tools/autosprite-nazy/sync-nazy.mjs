import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const CHAR_ID = "cmy8lgq3n001rt1m1gqzmi1zc";
const BASE = "https://www.autosprite.io/api/v1";

function normalizeName(name) {
  return String(name || "")
    .replace(/\s+SlowMo.*$/i, "")
    .replace(/\s+/g, "");
}

async function main() {
  const key = process.env.AUTOSPRITE_API_KEY;
  if (!key) throw new Error("Missing AUTOSPRITE_API_KEY in environment");
  const headers = { Authorization: `Bearer ${key}`, "x-api-key": key, Accept: "application/json" };

  const res = await fetch(`${BASE}/characters/${CHAR_ID}/spritesheets?limit=100`, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const sheets = data.spritesheets || [];

  // Keep the latest saved version per move name (preferring sheets that have loopStart/loopEnd trimmed if same timestamp).
  const byMove = new Map();
  for (const s of sheets) {
    if (!s.sheetUrl || !s.atlasUrl) continue;
    // Discard the two generations with clipped heads.
    if (["cmy906ob10008vozpdvlqzfcb","cmy90axvr004g133a91w1s954"].includes(s.id)) continue;
    const move = s.id === "cmy909qgh00o4v06pqwr5i55i" ? "JumpBackward" :
      s.id === "cmy91mg8700awvozp1nlk2y5s" ? "StandingLightKick" : normalizeName(s.name);
    const prev = byMove.get(move);
    const sTrimmed = s.loopStart != null || s.loopEnd != null;
    const pTrimmed = prev ? (prev.loopStart != null || prev.loopEnd != null) : false;
    if (!prev || new Date(s.createdAt) > new Date(prev.createdAt) || (sTrimmed && !pTrimmed)) {
      byMove.set(move, s);
    }
  }

  const outDir = path.join(repoRoot, "Nazy", "AutoSprite");
  fs.mkdirSync(outDir, { recursive: true });

  const selection = {};
  for (const [move, s] of byMove.entries()) {
    console.log(
      `Syncing ${move} (${s.id}): ${s.frameWidth}x${s.frameHeight}, ${s.frameCount}f, loop=${s.loopStart ?? "0"}..${s.loopEnd ?? s.frameCount - 1}, speed=${s.speedMultiplier ?? 1}x`
    );
    const pngBuf = Buffer.from(await (await fetch(s.sheetUrl)).arrayBuffer());
    const atlasBuf = Buffer.from(await (await fetch(s.atlasUrl)).arrayBuffer());
    fs.writeFileSync(path.join(outDir, `${move}.png`), pngBuf);
    fs.writeFileSync(path.join(outDir, `${move}.json`), atlasBuf);
    selection[move] = {
      id: s.id,
      frameCount: s.frameCount,
      loopStart: s.loopStart ?? null,
      loopEnd: s.loopEnd ?? null,
      speedMultiplier: s.speedMultiplier ?? 1,
    };
    // With a fixed crown, the two deep crouches look like extra jumps.
    if (s.id === "cmy8zm4hv004carxqyn06qs3u")
      selection[move].sequence = [0,5,9,10,29,30,31,32,33,34,35,36,37,38,39,40,41,11,10,9,5,0];
    // Only trim the standing lead-in on the reviewed source sheets.
    if (s.id === "cmy8zwtpi0013gxagg76tl4ea")
      Object.assign(selection[move], {loopStart:7, windup:{source:"Jump", start:39, count:2}});
    if (s.id === "cmy8zwpww0005o19rig28uox2")
      Object.assign(selection[move], {loopStart:7, windup:{source:"Crouch", start:35, count:3}});
  }

  fs.writeFileSync(path.join(outDir, "selection.json"), JSON.stringify(selection, null, 2) + "\n");
  console.log(`Saved Nazy/AutoSprite/selection.json (${Object.keys(selection).length} moves).`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
