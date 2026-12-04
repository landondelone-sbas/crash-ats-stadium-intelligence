import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.APP_URL||'http://127.0.0.1:4178/');
 await page.waitForSelector('#replay:not(:disabled)');
 await page.select('#week','14');
 await page.select('#game','2026_14_MIN_NE');
 const listed=await page.evaluate(async()=>((await (await fetch('./data/schedule-update.json',{cache:'no-store'})).json()).games['2026_14_MIN_NE'].odds));
 assert.ok(listed);
 assert.equal(await page.$eval('#market-spread',e=>e.textContent),(listed.homeSpread>0?'+':'')+listed.homeSpread);
 assert.equal(await page.$eval('#market-total',e=>e.textContent),String(listed.total));
 assert.equal(await page.$eval('#lab-spread',e=>e.value),String(listed.homeSpread));
 assert.equal(await page.$eval('#lab-total',e=>e.value),String(listed.total));
 await page.click('#lab summary');
 await page.click('#lab-run');
 await page.waitForSelector('.lab-row');
 await page.waitForFunction(()=>document.querySelector('#lab-output').textContent.includes('ESPN-listed'));
 assert.ok(await page.$('.lab-row'));
 assert.match(await page.$eval('#lab-output',e=>e.textContent),/ESPN-listed/);
 assert.deepEqual(errors,[]);
 console.log('PASS sourced spread/total and Lab defaults.');
}finally{await browser.close()}
