import puppeteer from "puppeteer-core";
const base = process.argv[2] || "http://localhost:3000";
const runs = Number(process.argv[3] || 7);
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const route of ["/", "/browse", "/movies/235"]) {
  const avgs = [];
  const p95s = [];
  for (let n = 0; n < runs; n++) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(base + route, { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1200));
    const r = await page.evaluate(async () => {
      const frames = [];
      let last = performance.now();
      let running = true;
      const tick = (now) => { frames.push(now - last); last = now; if (running) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      const total = document.documentElement.scrollHeight - innerHeight;
      for (let i = 0; i <= 100; i++) {
        window.scrollTo({ top: (total * i) / 100, behavior: "instant" });
        await new Promise((res) => requestAnimationFrame(res));
      }
      running = false;
      const s = [...frames].sort((a, b) => a - b);
      return [frames.reduce((a, b) => a + b, 0) / frames.length, s[Math.floor(s.length * 0.95)]];
    });
    avgs.push(r[0]);
    p95s.push(r[1]);
    await page.close();
  }
  console.log(route.padEnd(12), `median avg ${median(avgs).toFixed(1)} ms | median p95 ${median(p95s).toFixed(1)} ms | best avg ${Math.min(...avgs).toFixed(1)} ms`);
}
await browser.close();
