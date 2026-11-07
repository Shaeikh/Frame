import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({ executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: "/tmp/opencode/hero-fix-1440.png", fullPage: false });
await page.screenshot({ path: "/tmp/opencode/home-fix-1440.png", fullPage: true });
const info = await page.evaluate(() => {
  const h1 = document.querySelector("h1").getBoundingClientRect();
  const hero = document.querySelector(".hero").getBoundingClientRect();
  return { h1: { top: h1.top, bottom: h1.bottom, left: h1.left }, hero: { top: hero.top, bottom: hero.bottom } };
});
console.log(info);
await page.setViewport({ width: 390, height: 844 });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle0" });
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: "/tmp/opencode/hero-fix-390.png", fullPage: false });
await browser.close();
