import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await wait(1500);
const read = () => page.$eval(".nav-links", (e) => [e.style.getPropertyValue("--ind-x"), e.style.getPropertyValue("--ind-w"), e.style.getPropertyValue("--ind-o")].join(" "));
console.log("initial:", await read());
const links = await page.$$(".nav-link");
const box = await links[2].boundingBox();
console.log("link box:", JSON.stringify(box));
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
await wait(400);
console.log("after mouse move:", await read());
console.log("elementFromPoint tag:", await page.evaluate((x, y) => { const el = document.elementFromPoint(x, y); return el && (el.className || el.tagName); }, box.x + box.width / 2, box.y + box.height / 2));
await browser.close();
