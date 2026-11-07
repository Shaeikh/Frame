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

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function shot(name, fullPage = true) {
  await page.screenshot({ path: `/tmp/opencode/${name}.png`, fullPage });
  console.log("shot", name);
}

async function go(path) {
  await page.goto(`http://localhost:3000${path}`, { waitUntil: "domcontentloaded" });
  await pause(1400);
}

await page.setViewport({ width: 1440, height: 900 });
await go("/");
await shot("r-home-1440");
await go("/browse");
await shot("r-browse-1440");
await go("/movies/2");
await shot("r-detail-1440");
await go("/login");
await shot("r-login-1440");
await go("/signup");
await shot("r-signup-1440");

await go("/login");
await page.type("#email", "test@example.com");
await page.type("#password", "password123");
await Promise.all([
  page.waitForNavigation({ waitUntil: "domcontentloaded" }),
  page.click(".auth__form button[type=submit]"),
]);
await pause(1600);
console.log("after login", page.url());

await go("/for-you");
await shot("r-for-you-1440");
await go("/watchlist");
await shot("r-watchlist-1440");
await go("/movies/2");
await shot("r-detail-auth-1440");

await page.setViewport({ width: 390, height: 844 });
await go("/");
await shot("r-home-390");
await go("/browse");
await shot("r-browse-390");
await go("/movies/2");
await shot("r-detail-390");
await go("/for-you");
await shot("r-for-you-390");
await go("/login");
await shot("r-login-390");

console.log("errors", errors);
await browser.close();
