import puppeteer from "puppeteer-core";
const out = "/tmp/claude-1000/-home-shaeikh-MovieRecommendation/c678ee66-9288-42ff-b7aa-d360e74d8df3/scratchpad/";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// filters at several widths
for (const w of [1680, 1280, 1000, 800, 600, 400]) {
  await page.setViewport({ width: w, height: 900 });
  await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
  await wait(300);
  const info = await page.evaluate(() => {
    const g = document.querySelector(".filters__grid");
    const tops = [...g.querySelectorAll(".field")].map((c) => Math.round(c.getBoundingClientRect().top));
    const acts = g.querySelector(".filters__actions").getBoundingClientRect();
    return { fieldTops: tops.join(","), actionsTop: Math.round(acts.top), gapBetweenButtons: (() => { const b = g.querySelectorAll(".filters__actions > *"); return Math.round(b[1].getBoundingClientRect().left - b[0].getBoundingClientRect().right); })() };
  });
  console.log(w, JSON.stringify(info));
}

await page.setViewport({ width: 1440, height: 900 });
await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
await wait(800);
await page.screenshot({ path: out + "p-browse.png", clip: { x: 0, y: 0, width: 1440, height: 520 } });

await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await wait(1200);
await page.click(".nav-account .icon-btn");
await wait(900);
await page.screenshot({ path: out + "p-open.png" });
await page.keyboard.type("spid", { delay: 60 });
await wait(900);
await page.screenshot({ path: out + "p-live.png" });
await page.keyboard.press("ArrowDown");
await wait(300);
await page.screenshot({ path: out + "p-nav.png", clip: { x: 300, y: 80, width: 840, height: 520 } });
await page.keyboard.press("Enter");
await page.waitForNavigation({ waitUntil: "networkidle2" }).catch(() => {});
console.log("enter ->", new URL(page.url()).pathname, "| dialog open:", await page.evaluate(() => document.querySelector(".palette").open));

await page.goto("http://localhost:3000/", { waitUntil: "networkidle2" });
await wait(800);
await page.keyboard.down("Control");
await page.keyboard.press("k");
await page.keyboard.up("Control");
await wait(500);
await page.keyboard.type("zzzzqq", { delay: 40 });
await wait(900);
await page.screenshot({ path: out + "p-empty.png", clip: { x: 300, y: 80, width: 840, height: 420 } });
await page.keyboard.press("Escape");
await wait(300);
console.log("esc closes:", await page.evaluate(() => !document.querySelector(".palette").open));
console.log(errors.slice(0, 3).join("\n") || "no errors");
await browser.close();
