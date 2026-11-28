import { chromium } from "@playwright/test";
import * as fs from "fs";
import * as path from "path";
import * as http from "http";
import { execSync } from "child_process";

async function recordScenario(
  port: number,
  reducedMotion: "reduce" | "no-preference",
  outputDir: string
) {
  const tempDir = path.join(outputDir, "raw-" + reducedMotion);
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: reducedMotion,
    recordVideo: { dir: tempDir, size: { width: 1280, height: 800 } }
  });

  const page = await context.newPage();
  await page.goto(`http://localhost:${port}/index.html#video`);

  const firstCard = page.locator(".masonry-item").first();
  await firstCard.waitFor({ state: "visible" });
  await page.waitForTimeout(600);

  // 1. Clica no card para abrir o Lightbox
  console.log(`[${reducedMotion}] Clicking video project card...`);
  await firstCard.click();

  // Aguarda transição de abertura (450ms) + handoff do poster (180ms) + exibição do player
  await page.waitForTimeout(2000);

  // 2. Fecha o Lightbox
  console.log(`[${reducedMotion}] Closing Lightbox...`);
  const closeBtn = page.locator("#lightbox-close");
  await closeBtn.waitFor({ state: "visible" });
  await closeBtn.click();

  // Aguarda transição reversa (350ms)
  await page.waitForTimeout(1400);

  await context.close();
  await browser.close();

  const webmFiles = fs.readdirSync(tempDir).filter((f) => f.endsWith(".webm"));
  const latestWebm = webmFiles.sort((a, b) => {
    return fs.statSync(path.join(tempDir, b)).mtimeMs - fs.statSync(path.join(tempDir, a)).mtimeMs;
  })[0];

  const rawVideoPath = path.join(tempDir, latestWebm);
  const mp4Path = path.join(outputDir, `lightbox-shared-element-${reducedMotion}.mp4`);
  const slowMp4Path = path.join(outputDir, `lightbox-shared-element-${reducedMotion}-slowmotion-0.3x.mp4`);

  try {
    execSync(`ffmpeg -y -i "${rawVideoPath}" -c:v libx264 -pix_fmt yuv420p "${mp4Path}"`, {
      stdio: "ignore"
    });
    execSync(`ffmpeg -y -i "${mp4Path}" -vf "setpts=3.333*PTS" -c:v libx264 -pix_fmt yuv420p "${slowMp4Path}"`, {
      stdio: "ignore"
    });
    console.log(`[${reducedMotion}] Created videos:\n  ${mp4Path}\n  ${slowMp4Path}`);
  } catch (err) {
    console.error(`[${reducedMotion}] FFmpeg error:`, err);
  }
}

async function main() {
  const outputDir = path.resolve(process.cwd(), "artifacts/lightbox-shared-element-recordings");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const distDir = path.resolve(process.cwd(), "dist");
  const port = 8103;

  const server = http.createServer((req, res) => {
    let reqPath = req.url?.split("?")[0] || "/";
    if (reqPath === "/") reqPath = "/index.html";
    const filePath = path.join(distDir, reqPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      const mimeTypes: Record<string, string> = {
        ".html": "text/html",
        ".js": "application/javascript",
        ".css": "text/css",
        ".jpg": "image/jpeg",
        ".png": "image/png",
        ".svg": "image/svg+xml"
      };
      res.writeHead(200, { "Content-Type": mimeTypes[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    } else {
      res.writeHead(404);
      res.end("Not Found");
    }
  });

  await new Promise<void>((resolve) => server.listen(port, resolve));
  console.log(`Server listening on port ${port}`);

  await recordScenario(port, "no-preference", outputDir);
  await recordScenario(port, "reduce", outputDir);

  server.close();
  console.log("All scenarios recorded successfully!");
}

main().catch(console.error);
