import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 140)); });
await page.setViewport({ width: 1440, height: 900 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const y = () => page.evaluate(() => Math.round(scrollY));

await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await wait(1200);
console.log("lenis active:", await page.evaluate(() => document.documentElement.classList.contains("lenis")));

// one wheel notch: with easing the page should glide, not jump
await page.mouse.move(700, 500);
await page.mouse.wheel({ deltaY: 400 });
const trail = [];
for (let i = 0; i < 8; i++) { await wait(60); trail.push(await y()); }
console.log("scrollY after one wheel notch (every 60ms):", trail.join(" -> "));
await wait(800);
console.log("settled at:", await y());

// back to top glides
await page.mouse.wheel({ deltaY: 1500 });
await wait(1200);
console.log("scrolled down to:", await y(), "| to-top button shown:", await page.$eval(".to-top", (e) => e.dataset.show));
await page.click(".to-top");
const back = [];
for (let i = 0; i < 6; i++) { await wait(200); back.push(await y()); }
console.log("back-to-top trail:", back.join(" -> "));

// navigating to another page starts at the top
await page.mouse.wheel({ deltaY: 900 });
await wait(900);
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
await wait(600);
console.log("after navigation scrollY:", await y());

// palette: open with Ctrl+K, page behind must not scroll while it is open
await page.keyboard.down("Control"); await page.keyboard.press("k"); await page.keyboard.up("Control");
await wait(500);
const before = await y();
await page.mouse.wheel({ deltaY: 600 });
await wait(700);
console.log("palette open: page moved", (await y()) - before, "px (should be 0)");
await page.keyboard.press("Escape");
await wait(400);
await page.mouse.wheel({ deltaY: 500 });
await wait(900);
console.log("after closing, scrolling works again:", (await y()) > before);
console.log(errors.slice(0, 3).join("\n") || "no errors");
await browser.close();
