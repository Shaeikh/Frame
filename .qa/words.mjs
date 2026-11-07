import puppeteer from "puppeteer-core";

const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 1000));

const result = await page.evaluate(() => {
  const vis = (el) => {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const words = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = tw.nextNode())) {
    const p = n.parentElement;
    if (!p || !vis(p) || p.closest('script, style, noscript, svg, [data-slot], [data-credits]')) continue;
    const t = n.textContent.trim();
    if (!t) continue;
    const pr = p.getBoundingClientRect();
    const c = t.split(/\s+/).filter((w) => /[A-Za-z]{2,}/.test(w)).length;
    if (c) words.push({ top: pr.top + scrollY, bottom: pr.bottom + scrollY, c, text: t.slice(0, 60) });
  }
  const H = document.documentElement.scrollHeight;
  let maxWords = 0, at = 0;
  for (let y = 0; y < H; y += 50) {
    const w = Math.round(words.reduce((a, x) => {
      const h = Math.max(1, x.bottom - x.top);
      const ov = Math.max(0, Math.min(x.bottom, y + 900) - Math.max(x.top, y));
      return a + x.c * Math.min(1, ov / h);
    }, 0));
    if (w > maxWords) { maxWords = w; at = y; }
  }
  const inside = words.filter((x) => x.bottom > at && x.top < at + 900);
  const groups = {};
  for (const x of inside) {
    const key = `${Math.round(x.top)}-${Math.round(x.bottom)}`;
    groups[key] = (groups[key] || 0) + x.c;
  }
  return { height: H, maxWords, at, inside };
});
console.log("height", result.height, "max", result.maxWords, "at", result.at);
for (const x of result.inside) console.log(Math.round(x.top), Math.round(x.bottom), x.c, JSON.stringify(x.text));
await browser.close();
