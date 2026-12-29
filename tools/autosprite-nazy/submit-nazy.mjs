import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const configPath = path.join(__dirname, "nazy-batches.json");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

const args = process.argv.slice(2);
const send = args.includes("--send");
const poll = args.includes("--poll");
const resumeArg = args.find((a) => a.startsWith("--resume="))?.split("=")[1];
const batchArg = args.find((a) => a.startsWith("--batch="))?.split("=")[1];
const onlyArg = args.find((a) => a.startsWith("--only="))?.split("=")[1];
const poseArg = args.find((a) => a.startsWith("--pose="))?.split("=")[1];
const lastPoseArg = args.find((a) => a.startsWith("--last-pose="))?.split("=")[1];
const onlySet = onlyArg ? new Set(onlyArg.split(",").map((s) => s.trim())) : null;

const BASE = "https://www.autosprite.io/api/v1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function validate() {
  let total = 0;
  for (const b of config.batches) {
    if (b.animations.length > 10) {
      throw new Error(`Batch ${b.batchId} exceeds 10 animations (${b.animations.length})`);
    }
    for (const a of b.animations) {
      if (!a.prompt || a.prompt.length > 1000) {
        throw new Error(`Invalid prompt length on ${a.name}: ${a.prompt?.length}`);
      }
      total++;
    }
  }
  return total;
}

async function pollAndDownload(key, runLogPath) {
  const headers = { Authorization: `Bearer ${key}`, "x-api-key": key, Accept: "application/json" };
  const runData = JSON.parse(fs.readFileSync(runLogPath, "utf8"));
  const workflows = runData.workflows || [];
  if (!workflows.length) {
    throw new Error(`No workflows found in ${runLogPath}`);
  }
  const outAutoDir = path.join(repoRoot, "Nazy", "AutoSprite");
  fs.mkdirSync(outAutoDir, { recursive: true });

  const deadline = Date.now() + 20 * 60_000;
  const doneJobs = new Set();

  while (doneJobs.size < workflows.length) {
    if (Date.now() > deadline) throw new Error("Polling timeout reached — use --resume=" + runLogPath);
    for (const wf of workflows) {
      if (doneJobs.has(wf.jobId)) continue;
      const res = await fetch(`${BASE}/jobs/${wf.jobId}`, { headers });
      if (!res.ok) {
        console.log(`Job ${wf.jobId} HTTP ${res.status}, retrying...`);
        continue;
      }
      const job = await res.json();
      console.log(`[${new Date().toISOString().slice(11, 19)}] ${wf.name || wf.jobId}: ${job.status} (${job.progress?.completed ?? 0}/${job.progress?.total ?? "?"})`);
      if (job.status === "failed") {
        console.error(`FAILED ${wf.name || wf.jobId}:`, job.error);
        doneJobs.add(wf.jobId);
      } else if (job.status === "succeeded") {
        for (const sid of job.spritesheetIds || []) {
          const sRes = await fetch(`${BASE}/spritesheets/${sid}`, { headers });
          const sheet = await sRes.json();
          const rawName = (wf.name || sheet.name || sid).replace(/\s+SlowMo.*$/i, "").replace(/\s+/g, "");
          console.log(`  Downloading ${rawName} (${sheet.frameWidth}x${sheet.frameHeight}, ${sheet.frameCount}f)...`);
          const pngBuf = Buffer.from(await (await fetch(sheet.sheetUrl)).arrayBuffer());
          const atlasBuf = Buffer.from(await (await fetch(sheet.atlasUrl)).arrayBuffer());
          fs.writeFileSync(path.join(outAutoDir, `${rawName}.png`), pngBuf);
          fs.writeFileSync(path.join(outAutoDir, `${rawName}.json`), atlasBuf);
          console.log(`  Saved Nazy/AutoSprite/${rawName}.png & ${rawName}.json`);
        }
        doneJobs.add(wf.jobId);
      }
    }
    if (doneJobs.size < workflows.length) {
      await sleep(8000);
    }
  }
  console.log("All workflows finished!");
}

async function main() {
  const key = process.env.AUTOSPRITE_API_KEY;
  if (resumeArg) {
    if (!key) throw new Error("Missing AUTOSPRITE_API_KEY");
    await pollAndDownload(key, resumeArg);
    return;
  }

  const total = validate();
  let batches = config.batches;
  if (batchArg) {
    batches = batches.filter((b) => b.batchId === batchArg);
    if (!batches.length) throw new Error(`Batch not found: ${batchArg}`);
  }
  if (onlySet) {
    const picked = [];
    for (const b of batches) {
      for (const a of b.animations) {
        if (onlySet.has(a.name)) picked.push({ ...a, _frameCount: b.frameCount });
      }
    }
    if (!picked.length) throw new Error(`No matching animations for --only=${onlyArg}`);
    batches = [{ batchId: "custom-selection", frameCount: picked[0]._frameCount, animations: picked.slice(0, 10).map(({ _frameCount, ...rest }) => rest) }];
  }

  const count = batches.reduce((s, b) => s + b.animations.length, 0);
  console.log(`Validated ${total} total prompts in nazy-batches.json.`);
  console.log(`Selected: ${batches.length} batch(es), ${count} animation(s) (${config.defaults.videoTier}, ${config.defaults.frameSize}px).`);
  for (const b of batches) {
    console.log(`  [${b.batchId}] (${b.frameCount}f): ${b.animations.map((a) => a.name).join(", ")}`);
  }

  if (!send) {
    console.log("\nDry-run complete (0 credits spent). Pass --send [--poll] to launch on AutoSprite.");
    return;
  }

  if (!key) throw new Error("Missing AUTOSPRITE_API_KEY in environment");
  const outDir = path.join(__dirname, "runs");
  fs.mkdirSync(outDir, { recursive: true });

  for (const b of batches) {
    const anims = b.animations.map((a) => ({
      ...a,
      ...(poseArg ? { poseId: poseArg } : {}),
      ...(lastPoseArg ? { lastFramePoseId: lastPoseArg } : {}),
    }));
    const body = {
      ...config.defaults,
      frameCount: b.frameCount,
      animations: anims,
    };
    console.log(`\nSubmitting ${b.batchId} (${b.animations.length} animations)...`);
    const res = await fetch(`${BASE}/characters/${config.characterId}/spritesheets`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "x-api-key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    const logFile = path.join(outDir, `${b.batchId}-${Date.now()}.json`);
    fs.writeFileSync(logFile, text);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} on ${b.batchId}: ${text}`);
    }
    console.log(`Accepted ${b.batchId}! Saved response -> ${logFile}`);
    if (poll) {
      await pollAndDownload(key, logFile);
    }
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
