import {selectLab} from './lab.js';
import {priorRecord} from './records.js';
import {aerialCatalog} from './aerial.js';
import {teams} from '../data/league.js';
import {briefing, localTime, roofContext} from './brief.js';
import {kickoffWeather} from './weather.js';
import {mountGlobe} from './globe.js';

const $ = id => document.getElementById(id);
const set = (id,value) => { $(id).textContent=value; };
const games = await (await fetch('./data/games.json')).json();
const update=await fetch('./data/schedule-update.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>null);
if(update) {
  for(const game of games) Object.assign(game,update.games[game.id]);
  set('checked','ESPN schedule checked '+localTime(update.checked,'America/New_York'));
}
const gamesById = new Map(games.map(g=>[g.id,g]));
let selected;
let globe;
let weatherRequest;
const integers = new Intl.NumberFormat('en-US',{maximumFractionDigits:0});

function clearGlobe(error) {
  console.error('Globe unavailable',error);
  globe=undefined;
  set('shot','Text briefing');
  $('map-error').hidden=false;
  set('globe-reason',String(error?.message || 'WebGL could not start on this device.').slice(0,220));
  $('world').disabled=$('orbit').disabled=$('overview').disabled=$('replay').disabled=true;
}
$('globe-retry').onclick=()=>location.reload();
function fly() {
  globe?.show(selected).catch(clearGlobe);
}
async function updateWeather() {
  weatherRequest?.abort();
  if (!selected) return;
  const request=weatherRequest=new AbortController();
  const {venue}=selected;
  const signal=AbortSignal.any([request.signal,AbortSignal.timeout(12000)]);
  set('weather','Checking kickoff forecast…');
  set('weather-meta','');
  set('exposure',roofContext(venue.roof));
  $('retry').hidden=true;
  try {
    const result=await kickoffWeather(selected,{signal});
    if (request.signal.aborted) return;
    if (!result.available) {
      set('weather',result.reason);
      $('retry').hidden=!result.reason.includes('Retry');
      return;
    }
    const p=result.period;
    const rain=p.probabilityOfPrecipitation?.value;
    set('weather',p.temperature+'°'+p.temperatureUnit+' · '+(p.shortForecast || 'Hourly forecast'));
    set('weather-meta',[
      p.windSpeed ? 'Wind '+[p.windDirection,p.windSpeed].filter(Boolean).join(' ') : 'Wind unavailable',
      Number.isFinite(rain) ? rain+'% precipitation' : 'Precipitation unavailable',
      'NWS updated '+localTime(result.issued,venue.zone),
      'Valid hour '+localTime(p.startTime,venue.zone)
    ].join(' · '));
  } catch {
    if (request.signal.aborted) return;
    set('weather','Forecast request timed out. Retry the forecast.');
    $('retry').hidden=false;
  }
}
function selectGame() {
  const game=gamesById.get($('game').value);
  selected=game ? briefing(game) : undefined;
  selectLab(games,game,update?.checked,game?.odds);
  $('details').hidden=!selected;
  $('orbit').disabled=$('replay').disabled=$('overview').disabled=!selected || !globe;
  $('marks').hidden=!selected;
  $('arrival-card').hidden=!selected;
  if (selected) {
    const codes=[game.away,game.home];
    codes.forEach((id,i)=>$(i?'home-mark':'away-mark').src='./data/logos/'+({LA:'lar',WAS:'wsh'}[id] || id.toLowerCase())+'.png');
    $('arrival-away').src=$('away-mark').src;
    $('arrival-home').src=$('home-mark').src;
    const catalog=aerialCatalog[selected.venue.id];
    set('capture',catalog?'USDA aerial · '+catalog.layers[0][1]+' · estimated 3D relief'+(selected.venue.id==='orchard-park-2026'?' · construction imagery with illustrative bowl':''):'Illustrative stadium model');
    set('records',update && game.date ? codes.map(id=>{
      const r=priorRecord(games,id,game,update.checked);
      return id+'  '+r.w+'–'+r.l+'–'+r.t+'  ·  '+r.points+' PF / '+r.allowed+' PA';
    }).join('\n'):'Pregame comparison unavailable');
    const market=game.odds;
    const spread=market?.homeSpread;
    const total=market?.total;
    set('market-spread',Number.isFinite(spread)?(spread>0?'+':'')+spread:'—');
    set('market-total',Number.isFinite(total)?String(total):'—');
    set('market-source',market?(market.provider+' via ESPN · snapshot checked '+localTime(update?.checked,'America/New_York')+(game.final?' · archived listing':' · lines may move')):
      'No spread or total listed in the latest schedule snapshot.');
    const {venue, origin, miles, shift}=selected;
    set('week-label','NFL 2026  /  Week '+game.week+(game.site?'  /  International':''));
    set('title',teams[game.away].split(' ').at(-1)+' at '+teams[game.home].split(' ').at(-1));
    set('kickoff',localTime(game.kickoff,venue.zone)+(game.kickoff?' · venue time':''));
    set('venue',venue.name);
    set('arrival-venue',venue.name);
    set('arrival-place',venue.city);
    set('arrival-kicker','WEEK '+game.week+' · '+(game.site?'NEUTRAL SITE':'HOME VENUE'));
    $('sofi-preview').hidden=venue.id!=='inglewood';
    set('place',venue.city);
    set('roof',venue.roof);
    set('miles',integers.format(miles));
    set('shift',shift===null?'—':(shift>0?'+':'')+shift);
    set('route',origin.name+' → '+venue.name);
  } else {
    set('week-label','NFL 2026');
    set('title','No scheduled game');
    set('kickoff','Choose another date or week to explore a matchup.');
  }
  updateWeather();
  fly();
}
function options(items, preferred) {
  $('game').replaceChildren(...items.map(g=>new Option(teams[g.away]+' at '+teams[g.home]+
    ' · '+(g.date?.slice(5) || 'Date pending'),g.id)));
  if (!items.length) $('game').add(new Option('No games on this date',''));
  $('game').disabled=!items.length;
  if (items.some(g=>g.id===preferred)) $('game').value=preferred;
  selectGame();
}
function filterDate() {
  const date=$('date').value;
  if (!date) return options(games.filter(g=>g.week===Number($('week').value)));
  const items=games.filter(g=>g.date===date);
  $('week').value=items.length?String(items[0].week):'';
  options(items);
}
for (let i=1;i<=18;i++) $('week').add(new Option('Week '+i,i));
$('week').onchange=()=>{
  $('date').value='';
  options(games.filter(g=>g.week===Number($('week').value)));
};
$('date').onchange=filterDate;
$('game').onchange=selectGame;
$('retry').onclick=updateWeather;
$('replay').onclick=fly;
$('overview').onclick=()=>globe?.overview();
$('world').onclick=()=>globe?.world();
$('orbit').onclick=()=>globe?.orbit().catch(clearGlobe);
function presentation(enabled) {
  document.body.classList.toggle('presenting',enabled);
  $('present').setAttribute('aria-pressed',String(enabled));
  set('present',enabled?'Exit presentation':'Presentation view');
}
$('present').onclick=()=>presentation(!document.body.classList.contains('presenting'));
document.addEventListener('keydown',event=>{
  if (event.key==='Escape') presentation(false);
});

const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const first=games.find(g=>g.date && g.date>=today) || games.findLast(g=>g.date);
$('week').value=String(first.week);
$('date').value='';
options(games.filter(game=>game.week===first.week),first.id);
try {
  await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='./cesium/Cesium.js';
    script.onload=resolve;
    script.onerror=()=>reject(new Error('The 3D engine could not be loaded.'));
    document.head.append(script);
  });
  globe=await mountGlobe($('globe'),$('credits'),$('shot'),clearGlobe);
  $('world').disabled=false;
  $('orbit').disabled=$('overview').disabled=$('replay').disabled=!selected;
  fly();
} catch (error) { clearGlobe(error); }
