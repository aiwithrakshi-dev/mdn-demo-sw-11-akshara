// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium, type Browser, type Page } from "playwright-core";

const BASE_URL = process.env.AUDIT_URL || "http://127.0.0.1:3000";
const WORK_DIR = "/tmp/akshara-video";
const RAW_DIR = path.join(WORK_DIR, "raw");
const OUT_MP4 = path.resolve(process.cwd(), "docs/Akshara_Full_Walkthrough_mydesignnexus.mp4");

fs.mkdirSync(RAW_DIR, { recursive: true });

function getAudioDurationSec(wavPath: string): number {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    wavPath,
  ])
    .toString()
    .trim();
  return parseFloat(out);
}

async function login(page: Page, email: string) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', "Demo@12345");
  await Promise.all([
    page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 }),
    page.click('button[type="submit"]'),
  ]);
  await page.waitForLoadState("networkidle");
}

async function recordScene(
  browser: Browser,
  sceneId: string,
  targetSec: number,
  action: (page: Page, waitUntilElapsed: (frac: number) => Promise<void>) => Promise<void>
): Promise<string> {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: RAW_DIR, size: { width: 1280, height: 720 } },
  });
  const page = await ctx.newPage();
  const startMs = Date.now();
  const targetMs = Math.ceil(targetSec * 1000);

  const waitUntilElapsed = async (frac: number) => {
    const goal = startMs + Math.round(targetMs * frac);
    const rem = goal - Date.now();
    if (rem > 0) await page.waitForTimeout(rem);
  };

  try {
    await action(page, waitUntilElapsed);
    await waitUntilElapsed(1.02);
  } finally {
    const video = page.video();
    await ctx.close();
    const rawPath = await video!.path();
    const destPath = path.join(WORK_DIR, `${sceneId}.webm`);
    fs.renameSync(rawPath, destPath);
    return destPath;
  }
}

async function smoothScroll(page: Page, y: number, steps = 16, delayMs = 60) {
  const current = await page.evaluate(() => window.scrollY);
  const delta = (y - current) / steps;
  for (let i = 1; i <= steps; i++) {
    await page.evaluate((pos) => window.scrollTo(0, pos), current + delta * i);
    await page.waitForTimeout(delayMs);
  }
}

function buildSyncedSceneMp4(sceneId: string, webmPath: string, wavPath: string, durationSec: number): string {
  const outPath = path.join(WORK_DIR, `${sceneId}_synced.mp4`);
  const durStr = (durationSec + 0.15).toFixed(2);
  // Crisp "mydesignnexus" watermark top-right + website & WhatsApp badge bottom-right
  const vf = [
    "scale=1280:720:force_original_aspect_ratio=decrease",
    "pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#FBF7EE",
    "fps=30",
    "tpad=stop_mode=clone:stop_duration=4",
    "drawbox=x=iw-210:y=16:w=194:h=34:color=black@0.48:t=fill",
    "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='mydesignnexus':fontcolor=white@0.95:fontsize=18:x=w-196:y=24",
    "drawbox=x=iw-455:y=ih-36:w=440:h=26:color=black@0.52:t=fill",
    "drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='mydesignnexus.in  |  WhatsApp\\: +91 8861 241984':fontcolor=white@0.92:fontsize=14:x=w-443:y=h-30",
  ].join(",");

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      webmPath,
      "-i",
      wavPath,
      "-vf",
      vf,
      "-t",
      durStr,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "21",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-ar",
      "44100",
      "-ac",
      "2",
      outPath,
    ],
    { stdio: "inherit" }
  );
  return outPath;
}

async function run() {
  const scenes = ["s1", "s2", "s3", "s4", "s5", "s6"];
  const durations: Record<string, number> = {};
  for (const s of scenes) {
    const wav = path.join(WORK_DIR, `${s}.wav`);
    durations[s] = getAudioDurationSec(wav);
    console.log(`[walkthrough] ${s}.wav duration = ${durations[s].toFixed(2)}s`);
  }

  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const syncedClips: string[] = [];

  try {
    // Scene 1: Landing Page (3D wooden tiles, 5-step rhythm, Story Together ribbon, NIPUN Lakshya, Child Safety, Footer)
    const s1Webm = await recordScene(browser, "s1", durations.s1, async (page, wait) => {
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await wait(0.32);
      await smoothScroll(page, 850);
      await wait(0.55);
      await smoothScroll(page, 1650);
      await wait(0.75);
      await smoothScroll(page, 2500);
      await wait(0.92);
      await smoothScroll(page, 3800);
    });
    syncedClips.push(buildSyncedSceneMp4("s1", s1Webm, path.join(WORK_DIR, "s1.wav"), durations.s1));

    // Scene 2: Parent Login -> Dashboard -> Child Progress Detail (WCPM Chart, Skill Map, PDF & DPDP Rights)
    const s2Webm = await recordScene(browser, "s2", durations.s2, async (page, wait) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
      await wait(0.18);
      await page.fill('input[type="email"]', "parent@gowda.demo");
      await page.fill('input[type="password"]', "Demo@12345");
      await Promise.all([
        page.waitForURL((u) => u.pathname.startsWith("/app"), { timeout: 20000 }),
        page.click('button[type="submit"]'),
      ]);
      await page.waitForLoadState("networkidle");
      await wait(0.45);
      await page.click('button:has-text("Progress")');
      await page.waitForURL(/\/app\/children\//, { timeout: 15000 });
      await page.waitForSelector("text=Reading fluency (WCPM)", { timeout: 10000 });
      await wait(0.72);
      await smoothScroll(page, 620);
      await wait(0.88);
      await smoothScroll(page, 1250);
    });
    syncedClips.push(buildSyncedSceneMp4("s2", s2Webm, path.join(WORK_DIR, "s2.wav"), durations.s2));

    // Scene 3: Child Mode — Profile Picker -> Home Path (Gini, Ribbon, Stickers, ParentalGate) -> Letters -> Tracing
    const s3Webm = await recordScene(browser, "s3", durations.s3, async (page, wait) => {
      await login(page, "parent@gowda.demo");
      await page.goto(`${BASE_URL}/play`, { waitUntil: "networkidle" });
      await wait(0.24);
      await page.locator("main button.kid-tile").first().click();
      await page.waitForURL(/\/play\//, { timeout: 15000 });
      await page.waitForLoadState("networkidle");
      const childId = page.url().split("/play/")[1].split("/")[0];
      await wait(0.58);
      await page.goto(`${BASE_URL}/play/${childId}/letters`, { waitUntil: "networkidle" });
      await wait(0.80);
      const bundle = await page.evaluate(async () => {
        const r = await fetch("/api/v1/curriculum/bundle?language=kn", { credentials: "include" });
        return r.json();
      });
      const firstSkillId = bundle.skills?.[0]?.id;
      if (firstSkillId) {
        await page.goto(`${BASE_URL}/play/${childId}/trace/${firstSkillId}`, { waitUntil: "networkidle" });
      }
    });
    syncedClips.push(buildSyncedSceneMp4("s3", s3Webm, path.join(WORK_DIR, "s3.wav"), durations.s3));

    // Scene 4: Timed Reading Check — Passage, Listening Buddy, Simulated Reader, Confirm & Save -> WCPM & NIPUN Band
    const s4Webm = await recordScene(browser, "s4", durations.s4, async (page, wait) => {
      await login(page, "parent@gowda.demo");
      const cData = await page.evaluate(async () => (await fetch("/api/v1/children", { credentials: "include" })).json());
      const childId = cData.children[0].id;
      await page.goto(`${BASE_URL}/play/${childId}/check`, { waitUntil: "networkidle" });
      await page.waitForSelector('button:has-text("Simulated reader")', { timeout: 10000 });
      await wait(0.38);
      await page.click('button:has-text("Simulated reader")');
      await wait(0.66);
      await page.click('button:has-text("Confirm & save check")');
      await page.waitForSelector("text=Reading check saved", { timeout: 10000 });
    });
    syncedClips.push(buildSyncedSceneMp4("s4", s4Webm, path.join(WORK_DIR, "s4.wav"), durations.s4));

    // Scene 5: Numeracy Games — Coins, Ten-Frame, Place Value Sticks, Shapes
    const s5Webm = await recordScene(browser, "s5", durations.s5, async (page, wait) => {
      await login(page, "parent@gowda.demo");
      const cData = await page.evaluate(async () => (await fetch("/api/v1/children", { credentials: "include" })).json());
      const childId = cData.children[0].id;
      await page.goto(`${BASE_URL}/play/${childId}/numbers/counting`, { waitUntil: "networkidle" });
      await wait(0.25);
      await page.goto(`${BASE_URL}/play/${childId}/numbers/place_value`, { waitUntil: "networkidle" });
      await page.click('button:has-text("+10 bundle")').catch(() => {});
      await wait(0.50);
      await page.goto(`${BASE_URL}/play/${childId}/numbers/ten_frame`, { waitUntil: "networkidle" });
      await wait(0.72);
      await page.goto(`${BASE_URL}/play/${childId}/numbers/coins`, { waitUntil: "networkidle" });
      await page.click('button:has-text("₹10")').catch(() => {});
      await page.click('button:has-text("₹5")').catch(() => {});
      await wait(0.90);
      await page.goto(`${BASE_URL}/play/${childId}/numbers/shapes`, { waitUntil: "networkidle" });
    });
    syncedClips.push(buildSyncedSceneMp4("s5", s5Webm, path.join(WORK_DIR, "s5.wav"), durations.s5));

    // Scene 6: Teacher ClassGrid (24 students + 4 WhatsApp consent links) -> Reviewer Queue -> Platform Admin -> Contact Us
    const s6Webm = await recordScene(browser, "s6", durations.s6, async (page, wait) => {
      await login(page, "teacher@sahyadrischool.demo");
      const clsData = await page.evaluate(async () => (await fetch("/api/v1/classes", { credentials: "include" })).json());
      const classId = clsData.classes?.[0]?.id;
      if (classId) {
        await page.goto(`${BASE_URL}/app/classes/${classId}`, { waitUntil: "networkidle" });
      }
      await wait(0.36);
      await login(page, "reviewer@akshara.demo");
      await page.goto(`${BASE_URL}/app/review`, { waitUntil: "networkidle" });
      await wait(0.62);
      await login(page, "admin@akshara.demo");
      await page.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
      await wait(0.84);
      await smoothScroll(page, 400);
    });
    syncedClips.push(buildSyncedSceneMp4("s6", s6Webm, path.join(WORK_DIR, "s6.wav"), durations.s6));
  } finally {
    await browser.close();
  }

  // Concatenate all synced scene MP4s cleanly
  const concatListPath = path.join(WORK_DIR, "concat.txt");
  fs.writeFileSync(concatListPath, syncedClips.map((p) => `file '${p}'`).join("\n"));

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatListPath,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      OUT_MP4,
    ],
    { stdio: "inherit" }
  );

  console.log(`[walkthrough] Created audio-synced watermarked video: ${OUT_MP4}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
