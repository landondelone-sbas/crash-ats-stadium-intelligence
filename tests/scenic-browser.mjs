import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage();await page.setViewport({width:1100,height:760});
 await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4178/');
 await page.waitForSelector('#replay:not(:disabled)',{timeout:60000});
 const chosen=await page.evaluate(async()=>{
   const {briefing}=await import('./src/brief.js');
   const games=await (await fetch('./data/games.json')).json();
   const map=new Map();
   for(const g of games){if(!g.site)map.set(briefing(g).venue.id,g);}
   return [...map.entries()];
 });
 assert.equal(chosen.length,30);
 const results=[];
 for(const [venue,game] of chosen){
   await page.select('#week',String(game.week));
   await page.select('#game',game.id);
   await page.waitForFunction(()=>document.querySelector('#shot').textContent==='Stadium aerial',{timeout:60000});
   await page.waitForNetworkIdle({idleTime:250});
   assert.equal(await page.$eval('#map-error',e=>e.hidden),true);
   assert.equal(await page.$eval('#home-mark',e=>e.complete&&e.naturalWidth>0),true);
   if(['inglewood','pit','min','sea','orchard-park-2026'].includes(venue)){
     await mkdir('verification/scenic',{recursive:true});
     await page.screenshot({path:'verification/scenic/'+venue+'.png'});
   }
   results.push({venue,game:game.id,rendered:true});
   console.log('PASS',venue);
 }
 assert.deepEqual(errors,[]);
 await writeFile('verification/scenic/venues.json',JSON.stringify(results,null,2));
}finally{await browser.close();}
