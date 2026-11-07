import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1000, height: 900 });
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
console.log(await page.evaluate(() => { const chain = []; let n = document.querySelector(".filters__grid"); while (n && n !== document.body) { chain.push((n.className || n.tagName) + ":" + Math.round(n.getBoundingClientRect().width)); n = n.parentElement; } return chain; }));
console.log(await page.evaluate(() => {
  const g = document.querySelector(".filters__grid");
  const cs = getComputedStyle(g);
  return { width: g.getBoundingClientRect().width, cols: cs.gridTemplateColumns, gap: cs.columnGap, rem: getComputedStyle(document.documentElement).fontSize };
}));
await browser.close();
