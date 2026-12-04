import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const base=process.env.APP_URL||'http://127.0.0.1:4178';
try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);
  await page.waitForSelector('#map2d-pins button');
  assert.equal(await page.$$eval('#map2d-pins button',pins=>pins.length),30);
  await page.click('#map-view');
  assert.equal(await page.$eval('#map2d',el=>el.hidden),false);
  assert.equal(await page.$eval('#map-view',el=>el.getAttribute('aria-pressed')),'true');
  await page.type('#venue-query','Rams');
  await page.waitForFunction(()=>document.querySelector('#venue-results').textContent.includes('SoFi Stadium'));
  await page.click('#venue-results button');
  assert.match(await page.$eval('#venue-selection-meta',el=>el.textContent),/Inglewood/);
  assert.ok((await page.$$eval('#venue-selection-games button',els=>els.length))>0);
  await page.$eval('#date',el=>{el.value='2026-12-04';el.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.match(await page.$eval('#venue-selection-games',el=>el.textContent),/No game at this venue/);
  await page.$eval('#date',el=>{el.value='2026-12-03';el.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.match(await page.$eval('#records',el=>el.textContent),/played/);
  assert.match(await page.$eval('#game-status',el=>el.textContent),/Status/);
  await page.click('#save-brief');
  const saved=await page.$eval('#saved-content',el=>el.textContent);
  assert.match(saved,/venue: SoFi Stadium/);
  await page.select('#week','14');
  assert.equal(await page.$eval('#saved-content',el=>el.textContent),saved);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#saved-list')?.options.length>1);
  await page.select('#saved-list',await page.$eval('#saved-list',el=>el.options[1].value));
  assert.equal(await page.$eval('#saved-content',el=>el.textContent),saved);
  assert.deepEqual(errors,[]);
  console.log('PASS venue search, 30 accessible pins, date gap, record and status.');

  const fallback=await browser.newPage();
  await fallback.setViewport({width:390,height:844,isMobile:true,deviceScaleFactor:3,hasTouch:true});
  await fallback.setRequestInterception(true);
  fallback.on('request',req=>req.url().endsWith('/cesium/Cesium.js')?req.abort():req.continue());
  const fallbackErrors=[];fallback.on('pageerror',e=>fallbackErrors.push(e.message));
  await fallback.goto(base);
  await fallback.waitForFunction(()=>!document.querySelector('#map2d').hidden);
  assert.equal(await fallback.$eval('#map2d-pins button',el=>el.tagName),'BUTTON');
  assert.equal(await fallback.$eval('#map-view',el=>el.getAttribute('aria-pressed')),'true');
  assert.ok(await fallback.$eval('#map2d',el=>el.getBoundingClientRect().width>300));
  assert.ok(await fallback.evaluate(()=>document.querySelector('#arrival-card').getBoundingClientRect().bottom+4<=document.querySelector('.map-tools').getBoundingClientRect().top));
  assert.deepEqual(fallbackErrors,[]);
  console.log('PASS accessible map when the 3D engine cannot load.');
}finally{await browser.close();}
