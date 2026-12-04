import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
  ...(process.env.BROWSER_PROFILE?{userDataDir:process.env.BROWSER_PROFILE}:{}),
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage();const errors=[];
  page.on('pageerror',error=>errors.push(error.stack||error.message));
  await page.setViewport({width:1440,height:900});
  await page.goto(process.env.APP_URL||'http://127.0.0.1:4178/');
  await page.waitForSelector('#arrival-card:not([hidden])');
  await page.waitForSelector('#replay:not(:disabled)');
  assert.match(await page.$eval('link[href*="style.css"]',e=>e.href),/style\.css\?v=[a-f0-9]{12}$/,'stylesheet must be versioned');
  assert.equal(await page.$eval('.map-tools',e=>getComputedStyle(e).position),'relative','map controls must use the separate dock');
  const capture=process.env.CAPTURE_DIR;
  if(capture)await mkdir(capture,{recursive:true});
  for(const width of [1440,1024,900,768,512,390,320]){
    await page.setViewport({width,height:width<=512?844:900,deviceScaleFactor:1,isMobile:width<=512,hasTouch:width<=512});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const layout=await page.evaluate(()=>{
      const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};};
      return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,stage:rect('.map-stage'),
        card:rect('#arrival-card'),dock:rect('.map-tools'),buttons:[...document.querySelectorAll('.map-tools button')].map(e=>{
          const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};
        })};
    });
    assert.ok(layout.scroll<=layout.viewport+1,`${width}px horizontal overflow: ${JSON.stringify(layout)}`);
    assert.ok(layout.card.bottom+4<=layout.dock.top,`${width}px venue card overlaps controls: ${JSON.stringify(layout)}`);
    assert.ok(layout.stage.height>=380,`${width}px map stage too short`);
    for(const button of layout.buttons)assert.ok(button.left>=0&&button.right<=layout.viewport+1,`${width}px map button outside viewport`);
    if(capture)await page.screenshot({path:path.join(capture,`layout-${width}.png`),fullPage:width<=512});
  }
  await page.click('#present');
  assert.equal(await page.$eval('body',e=>e.classList.contains('presenting')),true);
  assert.ok(await page.$eval('.map-tools',e=>e.getBoundingClientRect().height>0));
  assert.ok(await page.$eval('.map-stage',e=>e.getBoundingClientRect().height>=380));
  assert.ok(await page.evaluate(()=>document.querySelector('#arrival-card').getBoundingClientRect().bottom+4<=document.querySelector('.map-tools').getBoundingClientRect().top));
  await page.click('#map-view');
  assert.equal(await page.$eval('#map2d',e=>e.hidden),false);
  for(const width of [1440,900,390,320]){
    await page.setViewport({width,height:width<=390?844:900,deviceScaleFactor:1,isMobile:width<=390,hasTouch:width<=390});
    const layout=await page.evaluate(()=>{
      const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right};};
      return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,graphic:box('.map2d-graphic'),detail:box('#map2d-detail'),dock:box('.map-tools')};
    });
    assert.ok(layout.graphic.bottom<=layout.detail.top+1,`${width}px map graphic overlaps detail: ${JSON.stringify(layout)}`);
    assert.ok(layout.detail.bottom<=layout.dock.top+1,`${width}px map detail overlaps controls: ${JSON.stringify(layout)}`);
    assert.ok(layout.scroll<=layout.viewport+1,`${width}px 2D horizontal overflow: ${JSON.stringify(layout)}`);
    if(capture)await page.screenshot({path:path.join(capture,`map2d-${width}.png`)});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS liquid-glass layout at 1440, 1024, 900, 768, 512, 390 and 320 px; presentation and 2D map.');
}finally{await browser.close();}
