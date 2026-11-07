import puppeteer from "puppeteer-core";
const base = process.argv[2] || "http://localhost:3000";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

for (const route of ["/", "/browse"]) {
  await page.goto(base + route, { waitUntil: "networkidle2" });
  await wait(1500);
  const result = await page.evaluate(async () => {
    const frames = [];
    let last = performance.now();
    let running = true;
    const tick = (now) => {
      frames.push(now - last);
      last = now;
      if (running) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const total = document.documentElement.scrollHeight - innerHeight;
    const steps = 120;
    for (let i = 0; i <= steps; i++) {
      window.scrollTo({ top: (total * i) / steps, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(r));
    }
    running = false;
    const sorted = [...frames].sort((a, b) => a - b);
    const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
    return {
      frames: frames.length,
      avgMs: +avg.toFixed(1),
      p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
      over33: frames.filter((f) => f > 33).length,
      over50: frames.filter((f) => f > 50).length,
      pageHeight: Math.round(total + innerHeight),
    };
  });
  console.log(route, JSON.stringify(result));
}
const metrics = await page.metrics();
console.log("heap MB:", Math.round(metrics.JSHeapUsedSize / 1e6), "| layout count:", metrics.LayoutCount, "| recalcs:", metrics.RecalcStyleCount);
await browser.close();
