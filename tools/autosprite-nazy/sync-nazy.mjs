import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const CHAR_ID = "cmy8lgq3n001rt1m1gqzmi1zc";
const BASE = "https://www.autosprite.io/api/v1";

// Only the two original crouching kicks had inverted names.
const reviewedNames = {
  cmya4cn8e000je7qqz2d0dfyz: "TotalWar",
  cmya4cngj000ne7qqf5iomdxd: "TotalWarCap",
  cmya4348100amnx9ff8kd6mst: "DominionShoulder",
  cmya4014u009pnx9fqvz6pztz: "ToxicDominion",
  cmya3zwk7001f6xz1u3cmavu1: "DominionCast",
  cmya406hd001q6xz1mo9p6wdh: "DominionBash",
  cmya33ogl0002xdkqrgxub9s5: "FiringSquad",
  cmya24i4f002jha7plop8o05l: "HellsBreath",
  cmya24g21000aepqdodawvbuw: "HellsBreathMedium",
  cmya249sm0006epqd1odxqqi4: "HellsBreathHeavy",
  cmya1c6d8000pv2kzh9ydaeyf: "ToxicCurtain",
  cmya0rs96000m5n3yo9vuwj7w: "FinalWarning",
  cmy9zmp3w00ajn2w5khxc8ehu: "DriveImpact",
  cmy91u2jw00ajgjib9is635sp: "CrouchingMediumKick",
  cmy91npar001emwhiqxe4gsns: "CrouchingHeavyKick",
  cmy909qgh00o4v06pqwr5i55i: "JumpBackward",
  cmy91mg8700awvozp1nlk2y5s: "StandingLightKick",
  cmy8zwtpi0013gxagg76tl4ea: "AirHurt",
  cmy97xvgp0009w91lccphxk68: "CrouchingHeavyKick",
  cmy97xj0q004q10jy17s2zwd7: "CrouchingLightKick",
  cmy97xq960004w91letuzlojj: "JumpingMediumKick",
  cmy97yirf0027w91lubqs1iue: "JumpingHeavyPunch",
  cmy97xlj1005510jy8sav1uv6: "JumpingLightKick",
  cmy9zam1w0120tbby198ze5xg: "JumpingLightKick",
};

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
    if (s.id === "cmy9zk6yk0053o07kbdrz7an3") continue; // Punch with baked sparks.
    // The first knee take extends into a duplicate medium kick.
    if (s.id === "cmy9z88xj007ldo3ns3du8vwt") continue;
    // Exclude takes with clipped heads or hands.
    if (["cmy906ob10008vozpdvlqzfcb","cmy90axvr004g133a91w1s954","cmy92cqbh00308fun5b6m98mc"].includes(s.id)) continue;
    const move = reviewedNames[s.id] || normalizeName(s.name);
    const prev = byMove.get(move);
    const sTrimmed = s.loopStart != null || s.loopEnd != null;
    const pTrimmed = prev ? (prev.loopStart != null || prev.loopEnd != null) : false;
    if (!prev || new Date(s.createdAt) > new Date(prev.createdAt) || (s.createdAt === prev.createdAt && sTrimmed && !pTrimmed)) {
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
    if (s.id === "cmy91tl2100eep8sdwga2pzd3")
      selection[move].windup={source:"Crouch", start:0, count:14};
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
