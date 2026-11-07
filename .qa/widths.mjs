import puppeteer from "puppeteer-core";
const browser = await puppeteer.launch({
  executablePath: "/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
for (const w of [1680, 1440, 1280, 1150, 1000, 900, 700, 600, 500]) {
  await page.setViewport({ width: w, height: 900 });
  await page.goto("http://localhost:3000/browse", { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 400));
  const info = await page.evaluate(() => {
    const g = document.querySelector(".filters__grid");
    const cs = getComputedStyle(g);
    const kids = [...g.children].map((c) => Math.round(c.getBoundingClientRect().top));
    return { cols: cs.gridTemplateColumns.split(" ").length, tops: kids.join(","), h: Math.round(g.getBoundingClientRect().height) };
  });
  console.log(w, JSON.stringify(info));
}
await browser.close();
