/**
 * Square stills (1080 x 1080) for social posts, from the same footage as the
 * videos: a headline, a real picture of the app, and where to find it.
 *
 *   node stills.cjs videos/stills.json      -> out/stills/<name>.png
 *
 * Each still names a picture (`file`, with `at` seconds for a video) and the
 * part of it to show: `x`, `y` and `w` as shares of its width and height. The
 * height follows from the frame. Needs a finished `make.cjs` run (assets.json).
 */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || "../node_modules/playwright",
);

const FRAME = { w: 960, h: 680 };
(async () => {
  const { assets, stills } = JSON.parse(
    fs.readFileSync(process.argv[2], "utf8"),
  );
  const { logoDark } = JSON.parse(
    fs.readFileSync(path.join(__dirname, assets), "utf8"),
  );
  const out = path.join(__dirname, "out/stills");
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(
    process.env.CHROME ? { executablePath: process.env.CHROME } : {},
  );
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1080 },
  });
  for (const {
    name,
    file,
    at,
    say,
    foot = "It all stays on your device",
    x = 0,
    y = 0,
    w = 1,
  } of stills) {
    const picture = path.join(out, "frame.png");
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      ...(at ? ["-ss", String(at)] : []),
      "-i",
      path.join(__dirname, file),
      "-frames:v",
      "1",
      picture,
    ]);
    const data =
      "data:image/png;base64," + fs.readFileSync(picture).toString("base64");
    await page.setContent(`<style>
      body{margin:0;width:1080px;height:1080px;box-sizing:border-box;padding:56px 60px 44px;display:flex;flex-direction:column;justify-content:space-between;
        background:radial-gradient(ellipse at 60% 35%,#16324a 0%,#0a0f1c 78%);color:#f8fafc;font-family:Inter,system-ui,sans-serif}
      h1{margin:0;font-size:84px;line-height:1.06;letter-spacing:-.035em;font-weight:800}
      h1 b{display:block;background:linear-gradient(90deg,#5eead4,#38bdf8);-webkit-background-clip:text;color:transparent}
      .shot{width:${FRAME.w}px;height:${FRAME.h}px;overflow:hidden;border-radius:36px;border:2px solid #334155;box-sizing:border-box;box-shadow:0 30px 80px rgba(0,0,0,.5);background:#0b1120}
      .shot img{display:block;width:${FRAME.w / w}px;transform:translate(${-x * 100}%,${-y * 100}%)}
      footer{display:flex;align-items:center;gap:18px;font-size:32px;font-weight:600;color:#cbd5e1}
      footer img{height:60px} footer span:last-child{margin-left:auto;color:#5eead4;font-weight:700}</style>
      <h1>${say}</h1><div class="shot"><img src="${data}"></div><footer><img src="${logoDark}"><span>${foot}</span><span>vaulted.money</span></footer>`);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(out, name + ".png") });
    fs.rmSync(picture);
    console.log(name);
  }
  await browser.close();
})();
