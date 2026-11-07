import puppeteer from "puppeteer-core";
const out = "/tmp/claude-1000/-home-shaeikh-MovieRecommendation/c678ee66-9288-42ff-b7aa-d360e74d8df3/scratchpad/";
const browser = await puppeteer.launch({ executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
await page.setViewport({ width: 1440, height: 900 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" }); await wait(1600);
await page.screenshot({ path: out + "r-home.png" });
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" }); await wait(1200);
await page.screenshot({ path: out + "r-browse.png" });
await page.click("#genre"); await wait(500);
await page.screenshot({ path: out + "r-select.png" });
await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
await page.waitForNavigation({ waitUntil: "networkidle2" }).catch(() => {}); await wait(1000);
console.log("after select:", page.url());
await page.click("#q"); await wait(300);
await page.screenshot({ path: out + "r-focus.png", clip: { x: 100, y: 230, width: 1240, height: 120 } });
// footer logged out
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 80)); } window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }); });
await wait(1200);
await page.screenshot({ path: out + "r-footer-out.png" });
// sign up, then logged in checks
const email = `qa${Date.now()}@example.com`;
await page.goto("http://localhost:3000/signup", { waitUntil: "networkidle2" });
await page.type("#displayName", "QA Tester"); await page.type("#email", email); await page.type("#password", "password123");
await Promise.all([page.waitForNavigation({ waitUntil: "networkidle2" }), page.click(".auth__form button[type=submit]")]);
for (const path of ["/login", "/signup", "/login?next=%2Fwatchlist"]) {
  await page.goto("http://localhost:3000" + path, { waitUntil: "networkidle2" });
  console.log(path, "->", new URL(page.url()).pathname);
}
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" }); await wait(1200);
await page.screenshot({ path: out + "r-nav-in.png", clip: { x: 0, y: 0, width: 1440, height: 120 } });
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 80)); } window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }); });
await wait(1200);
await page.screenshot({ path: out + "r-footer-in.png" });
console.log(errors.slice(0, 3).join("\n") || "no errors");
await browser.close();
