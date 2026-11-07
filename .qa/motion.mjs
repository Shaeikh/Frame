import puppeteer from "puppeteer-core";
const out = "/tmp/claude-1000/-home-shaeikh-MovieRecommendation/c678ee66-9288-42ff-b7aa-d360e74d8df3/scratchpad/";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox", "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(1500);
console.log("js class:", await page.evaluate(() => document.documentElement.classList.contains("js")));
console.log("revealed at top:", await page.evaluate(() => document.querySelectorAll("[data-reveal].is-in").length), "of", await page.evaluate(() => document.querySelectorAll("[data-reveal]").length));
await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
await wait(1200);
console.log("after scroll 900 revealed:", await page.evaluate(() => document.querySelectorAll("[data-reveal].is-in").length));
await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
await wait(800);
console.log("nav hidden:", await page.$eval(".nav-pill", (e) => e.dataset.hidden), "| to-top show:", await page.$eval(".to-top", (e) => e.dataset.show), "| --p:", await page.$eval(".to-top", (e) => e.style.getPropertyValue("--p")));
await page.screenshot({ path: out + "m-scroll.png" });
await page.evaluate(() => window.scrollTo({ top: 1300, behavior: "instant" }));
await wait(600);
console.log("nav hidden after scroll up:", await page.$eval(".nav-pill", (e) => e.dataset.hidden));
await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
await wait(700);
const card = await page.$(".rail .movie-card__art");
const box = await card.boundingBox();
await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.2, { steps: 5 });
await wait(700);
console.log("tilt:", await card.evaluate((e) => [e.style.getPropertyValue("--rx"), e.style.getPropertyValue("--ry")].join(" ")));
await page.screenshot({ path: out + "m-tilt.png" });
console.log(errors.slice(0, 4).join("\n") || "no errors");
await browser.close();
