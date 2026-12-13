"use strict";
// Optional documentation renderer; no runtime dependency of the skills harness.
// npm install --prefix <scratch-dir> playwright-core, or use an existing module.
// PLAYWRIGHT_MODULE=<module path> BROWSER_PATH=<chromium executable> node docs/demo/render.cjs
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn, spawnSync } = require("node:child_process");
const { once } = require("node:events");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core");

function ffmpeg(args) {
  const p = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { windowsHide: true, encoding: "utf8" });
  if (p.status !== 0) throw new Error(p.stderr || String(p.error));
}

(async () => {
  const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: "chrome" });
  let encoder;
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 620 }, deviceScaleFactor: 1 });
    await page.addInitScript(() => { window.RENDER_MODE = true; });
    await page.goto(pathToFileURL(path.join(__dirname, "overview.html")).href);
    await page.evaluate(() => { document.body.classList.add("render"); window.renderAt(13.7); });
    await page.screenshot({ path: path.join(__dirname, "poster.png") });
    encoder = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", "12", "-i", "pipe:0", "-an", "-c:v", "libx264", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(__dirname, "overview.mp4")], { windowsHide: true, stdio: ["pipe", "inherit", "inherit"] });
    const ended = new Promise((resolve, reject) => { encoder.once("error", reject); encoder.once("close", code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))); });
    encoder.stdin.on("error", () => {});
    for (let frame = 0; frame < 240; frame++) {
      await page.evaluate(t => window.renderAt(t), frame / 12);
      const png = await page.screenshot();
      if (!encoder.stdin.write(png)) await once(encoder.stdin, "drain");
    }
    encoder.stdin.end();
    await ended;
    ffmpeg(["-i", path.join(__dirname, "overview.mp4"), "-vf", "fps=8,scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=bayer", "-loop", "0", path.join(__dirname, "overview.gif")]);
    console.log("Rendered 20s walkthrough: overview.mp4, overview.gif, poster.png");
  } finally {
    if (encoder && encoder.exitCode === null) encoder.kill();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
