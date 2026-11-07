import puppeteer from "puppeteer-core";

const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

async function shot(path, fullPage = true) {
  await page.screenshot({ path, fullPage });
  console.log("shot", path);
}

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 1500));
await shot("/tmp/opencode/home-1440.png");

await page.goto("http://localhost:3000/browse", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 800));
await shot("/tmp/opencode/browse-1440.png");

await page.goto("http://localhost:3000/movies/2", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 800));
await shot("/tmp/opencode/detail-1440.png");

await page.goto("http://localhost:3000/signup", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 500));
await page.type("#displayName", "Test Viewer");
await page.type("#email", "test@example.com");
await page.type("#password", "password123");
await shot("/tmp/opencode/signup-1440.png");
await Promise.all([
  page.waitForNavigation({ waitUntil: "domcontentloaded" }),
  page.click("button[type=submit]"),
]);
await new Promise((r) => setTimeout(r, 1000));
console.log("after signup:", page.url());

await page.goto("http://localhost:3000/movies/2", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 500));
await page.click('.score-btn[value="9"]');
await new Promise((r) => setTimeout(r, 1200));
await page.click('form[action] button[type=submit]');
await new Promise((r) => setTimeout(r, 1200));
await shot("/tmp/opencode/detail-auth-1440.png");

await page.goto("http://localhost:3000/for-you", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 800));
await shot("/tmp/opencode/for-you-1440.png");

await page.goto("http://localhost:3000/watchlist", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 800));
await shot("/tmp/opencode/watchlist-1440.png");

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 800));
await shot("/tmp/opencode/home-390.png");
await page.goto("http://localhost:3000/browse", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 800));
await shot("/tmp/opencode/browse-390.png");

console.log("errors", errors);
await browser.close();
