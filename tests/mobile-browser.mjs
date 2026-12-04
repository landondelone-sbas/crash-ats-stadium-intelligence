import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const executablePath=process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const base=process.env.APP_URL || 'http://127.0.0.1:4178/';
const browser=await puppeteer.launch({executablePath,headless:true,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
  const page=await browser.newPage();
  await page.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#replay:not(:disabled)',{timeout:60000});
  const attributes=await page.$eval('#globe canvas',c=>c.getContext('webgl2').getContextAttributes());
  assert.equal(attributes.powerPreference,'default');
  assert.equal(attributes.preserveDrawingBuffer,false);
  assert.equal(attributes.antialias,false);
  assert.equal(await page.$eval('#map-error',e=>e.hidden),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const touch=await page.$eval('#globe',e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+Math.min(120,r.height/3))};});
  await page.touchscreen.touchStart(touch.x,touch.y);
  await page.touchscreen.touchMove(touch.x+25,touch.y+15);
  await page.touchscreen.touchEnd();
  await page.waitForFunction(()=>document.querySelector('#shot').textContent==='Free camera');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile-sized WebGL context, visible globe, touch camera control and layout.');
} finally {await browser.close();}

const fallbackBrowser=await puppeteer.launch({executablePath,headless:true,
  args:['--disable-webgl','--disable-3d-apis']});
try {
  const page=await fallbackBrowser.newPage();
  await page.setViewport({width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#map-error:not([hidden])',{timeout:20000});
  const reason=await page.$eval('#globe-reason',e=>e.textContent);
  assert.ok(reason.length>5);
  assert.equal(await page.$eval('#details',e=>e.hidden),false);
  console.log('PASS unavailable-WebGL reason and usable text briefing:',reason);
} finally {await fallbackBrowser.close();}
