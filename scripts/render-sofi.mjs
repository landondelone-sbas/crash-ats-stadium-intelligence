import puppeteer from 'puppeteer-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage();
 await page.setViewport({width:1120,height:630});
 await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
 await page.goto('http://127.0.0.1:4178/sofi.html');
 await page.waitForSelector('body[data-ready]');
 await page.waitForNetworkIdle();
 await new Promise(r=>setTimeout(r,1200));
 await page.addStyleTag({content:'nav{display:none}'});
 await mkdir('verification/sofi',{recursive:true});
 const enc=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart','verification/sofi/hollywood-park.mp4'],{stdio:['pipe','ignore','inherit']});
 const finished=once(enc,'close');
 for(let i=0;i<384;i++){
   await page.$eval('#position',(el,t)=>{el.value=t;el.dispatchEvent(new Event('input'));},i/24);
   const bytes=await page.screenshot({type:'jpeg',quality:88,...([0,144,288].includes(i)?{path:'verification/sofi/frame-'+i+'.jpg'}:{})});
   if(!enc.stdin.write(bytes))await once(enc.stdin,'drain');
 }
 enc.stdin.end();const [code]=await finished;if(code)throw Error('Encoder exit '+code);
}finally{await browser.close();}
