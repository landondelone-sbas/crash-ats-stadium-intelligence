import {createViewer} from './upstream/viewer.js';
import {mountSite} from './aerial.js';
import {venues} from '../data/league.js';
const C=window.Cesium;
const viewer=createViewer(C,document.querySelector('#scene'),document.querySelector('#credits'));
const area=await (await fetch('./data/hollywood-park/extent.json')).json();
const layer=await C.SingleTileImageryProvider.fromUrl('./data/hollywood-park/inglewood.jpg',{
  rectangle:C.Rectangle.fromDegrees(...area.box)
});
viewer.imageryLayers.addImageryProvider(layer);
viewer.scene.globe.showGroundAtmosphere=false;
const venue=venues.find(v=>v.id==='inglewood');
mountSite(C,viewer.scene,venue);
const position=document.querySelector('#position'),button=document.querySelector('#play');
const smooth=t=>t*t*(3-2*t);
let running=false,start=0;
function pose(time){
  const approach=smooth(Math.min(1,time/8));
  const turn=smooth(Math.max(0,(time-8)/8));
  const target=C.Cartesian3.fromDegrees(venue.lon+.0003,venue.lat-.0022*(1-approach),15*approach);
  viewer.camera.lookAt(target,new C.HeadingPitchRange(C.Math.toRadians(-8+15*approach+145*turn),
    C.Math.toRadians(-78+30*approach+3*turn),2250-1550*approach+60*turn));
  document.querySelector('#shot').textContent=time<3.6?'Hollywood Park':time<8?'Lake Park approach':'SoFi Stadium';
  position.value=time;
  viewer.render();
}
function pause(){running=false;button.textContent='Play';}
function frame(now){
  if(!running)return;
  const t=Math.min(16,(now-start)/1000);pose(t);
  if(t>=16){pause();button.textContent='Replay';}else requestAnimationFrame(frame);
}
button.onclick=()=>{
  if(running){pause();return;}
  start=performance.now()-(Number(position.value)>=16?0:Number(position.value))*1000;
  running=true;button.textContent='Pause';requestAnimationFrame(frame);
};
position.oninput=()=>{pause();pose(Number(position.value));};
pose(0);
document.body.dataset.ready='true';
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)button.click();
