import puppeteer from "puppeteer-core";
const out = "/tmp/claude-1000/-home-shaeikh-MovieRecommendation/c678ee66-9288-42ff-b7aa-d360e74d8df3/scratchpad/";
const browser = await puppeteer.launch({executablePath:"/home/shaeikh/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome",headless:true,args:["--no-sandbox"]});
const page = await browser.newPage();
await page.setViewport({width:1440,height:900});
await page.goto("http://localhost:3000/",{waitUntil:"networkidle2"});
await page.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,150))}});
await page.evaluate(()=>window.scrollTo(0,1500));
await new Promise(r=>setTimeout(r,1500));
// hover a card and a ranked row
const card = await page.$(".movie-card__link"); 
await page.evaluate(()=>window.scrollTo(0,700)); await new Promise(r=>setTimeout(r,500));
await (await page.$(".rail .movie-card__link")).hover(); await new Promise(r=>setTimeout(r,700));
await page.screenshot({path:out+"hover-card.png"});
await page.evaluate(()=>document.querySelector(".ranked").scrollIntoView({block:"center"}));
await new Promise(r=>setTimeout(r,800));
await (await page.$$(".ranked__row"))[4].hover(); await new Promise(r=>setTimeout(r,600));
await page.screenshot({path:out+"hover-rank.png"});
await browser.close();
