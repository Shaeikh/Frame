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
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
await page.setViewport({ width: 1440, height: 900 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await wait(1800);
await page.screenshot({ path: out + "n-home.png" });
const links = await page.$$(".nav-link");
await links[2].hover();
await wait(700);
await page.screenshot({ path: out + "n-nav-hover.png", clip: { x: 0, y: 0, width: 1440, height: 100 } });
console.log("indicator:", await page.$eval(".nav-links", (e) => [e.style.getPropertyValue("--ind-x"), e.style.getPropertyValue("--ind-w")].join(" ")));
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
await wait(1200);
await page.screenshot({ path: out + "n-browse.png" });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await page.evaluate(async () => {
  for (let y = 0; y <= document.body.scrollHeight; y += 300) {
    window.scrollTo({ top: y, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 70));
  }
});
await wait(300);
await page.evaluate(() => document.querySelector(".ticker").scrollIntoView({ block: "center" }));
await wait(900);
await page.screenshot({ path: out + "n-ticker.png" });
await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: "instant" }));
await wait(1000);
await page.screenshot({ path: out + "n-footer.png" });
console.log(errors.slice(0, 3).join("\n") || "no errors");
await browser.close();
