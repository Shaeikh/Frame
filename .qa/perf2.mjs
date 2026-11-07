import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const variants = {
  baseline: "",
  "no badge blur": ".movie-card__score{backdrop-filter:none !important;-webkit-backdrop-filter:none !important}",
  "no poster grid": ".poster::before{display:none !important}",
  "no reveal": "[data-reveal]{animation:none !important}",
  "no nav blur": ".nav-pill{backdrop-filter:none !important;-webkit-backdrop-filter:none !important}",
  "no fixed backdrop": "body::before,body::after{display:none !important}",
  "no shimmer": ".poster{animation:none !important}",
  "all off": ".movie-card__score{backdrop-filter:none !important}.poster::before{display:none !important}[data-reveal]{animation:none !important}.poster{animation:none !important}",
};
for (const [name, css] of Object.entries(variants)) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
  if (css) await page.addStyleTag({ content: css });
  await new Promise((r) => setTimeout(r, 1200));
  const result = await page.evaluate(async () => {
    const frames = [];
    let last = performance.now();
    let running = true;
    const tick = (now) => { frames.push(now - last); last = now; if (running) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const total = document.documentElement.scrollHeight - innerHeight;
    for (let i = 0; i <= 100; i++) {
      window.scrollTo({ top: (total * i) / 100, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(r));
    }
    running = false;
    return +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(1);
  });
  console.log(name.padEnd(20), result, "ms/frame");
  await page.close();
}
await browser.close();
