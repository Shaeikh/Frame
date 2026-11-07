import puppeteer from "puppeteer-core";
const out = "/tmp/claude-1000/-home-shaeikh-MovieRecommendation/c678ee66-9288-42ff-b7aa-d360e74d8df3/scratchpad/";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox", "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
console.log("hover media:", await page.evaluate(() => matchMedia("(hover: hover)").matches));
await page.evaluate(() => window.scrollTo(0, 640));
await new Promise((r) => setTimeout(r, 900));
const cards = await page.$$(".rail .movie-card__link");
await cards[1].hover();
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: out + "h-card.png", clip: { x: 100, y: 150, width: 900, height: 560 } });
await page.evaluate(() => document.querySelector(".ranked").scrollIntoView({ block: "center" }));
await new Promise((r) => setTimeout(r, 800));
await (await page.$$(".ranked__row"))[2].hover();
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: out + "h-rank.png" });
await browser.close();
