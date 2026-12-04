import {venues,tenancies,teams} from '../data/league.js';
import {searchVenues,gamesAtVenue} from './venue-search.js';

const $=id=>document.getElementById(id);
const button=(label,action)=>{const el=document.createElement('button');el.type='button';el.textContent=label;el.onclick=action;return el;};

export async function mountVenueBrowser(games,{onVenue,onGame}) {
  let chosen=null;
  let displayed=null;
  const date=()=>$('date').value;
  const effectiveDate=()=>date() || '2026-12-04';
  const project=({lon,lat})=>({x:(lon+125)*10,y:(50-lat)*11.5});
  const lines=await (await fetch('./data/boundaries.json')).json();
  const svg=$('map2d-lines');
  for(const line of lines){
    const points=line.filter(pair=>pair[0]>=-126&&pair[0]<=-65&&pair[1]>=24&&pair[1]<=50).map(([lon,lat])=>project({lon,lat}));
    if(points.length<2)continue;
    const path=document.createElementNS('http://www.w3.org/2000/svg','polyline');
    path.setAttribute('points',points.map(p=>`${p.x},${p.y}`).join(' '));svg.append(path);
  }
  const pins=$('map2d-pins');
  const active=new Set(tenancies.filter(t=>t.from<=effectiveDate()&&effectiveDate()<t.until).map(t=>t.venue));
  for(const venue of venues.filter(v=>v.us&&active.has(v.id))){
    const p=project(venue);
    const pin=button('',()=>choose(venue));
    pin.setAttribute('aria-label',venue.name+' in '+venue.city);
    pin.dataset.name=venue.name;
    if(p.x<70)pin.dataset.edge='left';
    if(p.x>530)pin.dataset.edge='right';
    pin.style.left=(p.x/600*100)+'%';pin.style.top=(p.y/300*100)+'%';
    pin.dataset.venue=venue.id;
    pins.append(pin);
  }
  const route=$('map2d-route-line');
  const light=$('map2d-route-light');
  const pinFor=venue=>pins.querySelector(`[data-venue="${venue.id}"]`);
  function highlight(venue){
    pins.querySelectorAll('button').forEach(p=>p.setAttribute('aria-current',String(p.dataset.venue===venue?.id)));
  }
  function detail(venue){
    displayed=venue||null;
    const domestic=venue&&pinFor(venue);
    $('map2d-detail-name').textContent=venue?(domestic?venue.name:'Venue outside this map'):'Choose a stadium';
    $('map2d-detail-meta').textContent=venue?
      (domestic?'':venue.name+' · ')+venue.city+' · '+venue.roof:
      'Select a dot or search by name.';
    $('map2d-games').hidden=!venue;
    highlight(domestic?venue:null);
  }
  function clearRoute(){
    for(const element of [route,light])element.getAnimations().forEach(animation=>animation.cancel());
    route.removeAttribute('d');
    delete route.dataset.origin;
    delete route.dataset.destination;
    light.style.visibility='hidden';
  }
  function drawRoute(brief){
    clearRoute();
    if(!brief?.origin||!brief?.venue||!pinFor(brief.origin)||!pinFor(brief.venue)||brief.origin.id===brief.venue.id)return;
    const a=project(brief.origin),b=project(brief.venue);
    const bend=Math.min(36,Math.abs(b.x-a.x)*.12+10);
    const d=`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${((a.x+b.x)/2).toFixed(1)} ${Math.max(12,(a.y+b.y)/2-bend).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    route.setAttribute('d',d);
    route.dataset.origin=brief.origin.id;
    route.dataset.destination=brief.venue.id;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const length=route.getTotalLength();
    route.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],{duration:1700,easing:'ease-out'});
    light.style.offsetPath=`path('${d}')`;
    light.style.offsetDistance='100%';
    light.style.visibility='visible';
    light.animate([{offsetDistance:'0%',opacity:0},{offsetDistance:'8%',opacity:1},{offsetDistance:'100%',opacity:0}],{duration:1700,easing:'ease-in-out',fill:'forwards'});
  }
  function listGames(venue){
    const target=$('venue-selection-games');target.replaceChildren();
    const matches=gamesAtVenue(games,venue.id,date());
    if(!matches.length){target.textContent=date()?'No game at this venue on the selected date.':'No games listed at this venue.';}
    else for(const game of matches) target.append(button(`${game.date||'Date pending'} · ${teams[game.away]} at ${teams[game.home]}`,()=>onGame(game)));
  }
  function choose(venue){
    chosen=venue;
    detail(venue);
    if(venue.id===currentGame?.venue.id)drawRoute(currentGame);
    else clearRoute();
    $('venue-selection').hidden=false;
    $('venue-selection-name').textContent=venue.name;
    $('venue-selection-meta').textContent=venue.city+' · '+venue.roof;
    listGames(venue);
    onVenue(venue);
  }
  let currentGame=null;
  function showGame(brief){
    currentGame=brief||null;
    detail(brief?.venue);
    drawRoute(brief);
  }
  $('map2d-games').onclick=()=>{
    if(!displayed)return;
    choose(displayed);
    const selection=$('venue-selection');
    selection.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    $('venue-selection-name').focus({preventScroll:true});
  };
  function search(){
    const results=$('venue-results');results.replaceChildren();
    const query=$('venue-query').value.trim();results.hidden=!query;
    if(!query)return;
    const found=searchVenues(query,effectiveDate());
    if(!found.length){results.textContent='No stadium found.';return;}
    for(const venue of found)results.append(button(venue.name+' · '+venue.city,()=>choose(venue)));
  }
  $('venue-query').addEventListener('input',search);
  return {refresh(){search();if(chosen){listGames(chosen);if(!currentGame)detail(chosen);}},choose,showGame};
}
