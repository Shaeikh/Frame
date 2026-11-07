import puppeteer from "puppeteer-core";

const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 2500));

const info = await page.evaluate(() => {
  const skip = document.querySelector(".skip-link");
  const rect = skip?.getBoundingClientRect();
  const els = document.elementsFromPoint(10, 374).map((el) => ({
    tag: el.tagName,
    cls: el.className,
    text: (el.textContent || "").slice(0, 40),
  }));
  return {
    skip: rect
      ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height, transform: getComputedStyle(skip).transform }
      : null,
    els,
    bodyScroll: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
});
console.log(JSON.stringify(info, null, 2));

await page.screenshot({ path: "/tmp/opencode/hero-viewport.png", fullPage: false });

// Login flow
await page.goto("http://localhost:3000/login", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 1500));
console.log("login url", page.url());
console.log("login h1", await page.$eval("h1", (el) => el.textContent).catch((e) => e.message));
await page.screenshot({ path: "/tmp/opencode/login-1440.png", fullPage: true });

// Sign in as the existing test user
await page.type("#email", "test@example.com");
await page.type("#password", "password123");
await Promise.all([
  page.waitForNavigation({ waitUntil: "domcontentloaded" }),
  page.click(".auth__form button[type=submit]"),
]);
await new Promise((r) => setTimeout(r, 1500));
console.log("after login", page.url());

// Detail page
await page.goto("http://localhost:3000/movies/2", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 1500));
console.log("detail h1", await page.$eval("h1", (el) => el.textContent));
await page.screenshot({ path: "/tmp/opencode/detail-1440b.png", fullPage: true });

// Rate 9
await page.click('.score-btn[value="9"]');
await new Promise((r) => setTimeout(r, 1200));
// Watchlist: form that contains the movieId hidden field
await page.click('form:has(input[name="movieId"]) button[type="submit"]');
await new Promise((r) => setTimeout(r, 1200));
const pressed = await page.$$eval(".score-btn[aria-pressed=true]", (els) => els.map((e) => e.textContent));
const watchText = await page.$eval('form:has(input[name="movieId"]) button', (el) => el.textContent);
console.log("pressed", pressed, "watch", watchText);
await page.screenshot({ path: "/tmp/opencode/detail-auth-1440b.png", fullPage: true });

await page.goto("http://localhost:3000/for-you", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 1500));
console.log("for-you h1", await page.$eval("h1", (el) => el.textContent).catch((e) => e.message));
await page.screenshot({ path: "/tmp/opencode/for-you-1440b.png", fullPage: true });

await page.goto("http://localhost:3000/watchlist", { waitUntil: "domcontentloaded" });
await new Promise((r) => setTimeout(r, 1500));
console.log("watchlist h1", await page.$eval("h1", (el) => el.textContent).catch((e) => e.message));
await page.screenshot({ path: "/tmp/opencode/watchlist-1440b.png", fullPage: true });

await browser.close();
