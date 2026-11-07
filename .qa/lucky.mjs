import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
await wait(800);
console.log("browse scrollY before:", await page.evaluate(() => scrollY));
await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("feeling lucky")).click());
const samples = [];
for (let i = 0; i < 10; i++) {
  await wait(400);
  samples.push(`${new URL(page.url()).pathname}@${Math.round(await page.evaluate(() => scrollY))}`);
}
console.log(samples.join("  "));
console.log("html scroll-behavior:", await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "| data-scroll-behavior:", await page.evaluate(() => document.documentElement.getAttribute("data-scroll-behavior")));
await browser.close();
