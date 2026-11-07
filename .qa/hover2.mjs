import puppeteer from "puppeteer-core";
const out = "/tmp/claude-1000/-home-shaeikh-MovieRecommendation/c678ee66-9288-42ff-b7aa-d360e74d8df3/scratchpad/";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox", "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
await page.evaluate(() => window.scrollTo(0, 420));
await new Promise((r) => setTimeout(r, 1200));
const cards = await page.$$(".poster-grid .movie-card__link");
await cards[1].hover();
await new Promise((r) => setTimeout(r, 800));
await page.screenshot({ path: out + "h-card.png" });

// sign up a throwaway user to test the rating meter on a film page
const email = `qa${Date.now()}@example.com`;
await page.goto("http://localhost:3000/signup", { waitUntil: "networkidle2" });
await page.type("#displayName", "QA Tester");
await page.type("#email", email);
await page.type("#password", "password123");
await page.click(".password-toggle");
await page.screenshot({ path: out + "h-auth.png" });
await Promise.all([page.waitForNavigation({ waitUntil: "networkidle2" }), page.click(".auth__form button[type=submit]")]);
await page.goto("http://localhost:3000/movies/1", { waitUntil: "networkidle2" });
await new Promise((r) => setTimeout(r, 1200));
const scores = await page.$$(".score-btn");
await scores[6].hover();
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: out + "h-rate-hover.png" });
await scores[7].click();
await new Promise((r) => setTimeout(r, 1500));
await scores[3].hover();
await page.mouse.move(10, 10);
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: out + "h-rate-done.png" });
console.log(await page.$eval(".rating__help", (e) => e.textContent), "|", await page.$eval(".rating .label", (e) => e.textContent));
await browser.close();
