import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {teams,tenancies,venues} from '../data/league.js';
import {briefing,homeOn,offsetMinutes,localTime,roofContext,teamTravelLeg,gameVenue} from '../src/brief.js';
import {greatCircleKm,destinationPoint,initialBearingDeg,wrapLon} from '../src/upstream/geoDistance.js';

const games=JSON.parse(await readFile(new URL('../data/games.json',import.meta.url)));
test('full NFL regular season resolves unique games and every franchise plays 17 times',()=>{
  assert.equal(games.length,272);
  assert.equal(new Set(games.map(g=>g.id)).size,272);
  assert.equal(Object.keys(teams).length,32);
  assert.equal(new Set(Object.keys(teams).map(t=>homeOn(t,'2026-12-03').id)).size,30);
  for (const t of Object.keys(teams)) assert.equal(games.filter(g=>g.home===t || g.away===t).length,17);
  for (const g of games) {
    const b=briefing(g);
    assert.ok(b.origin && b.venue && teams[g.away] && teams[g.home]);
    assert.ok(Number.isFinite(b.miles) && b.miles>=0);
  }
});
test('tenancies are bounded, non-overlapping and handle shared fields and relocations',()=>{
  assert.equal(homeOn('BUF','2026-06-22').id,'orchard-park-1973');
  assert.equal(homeOn('BUF','2026-06-23').id,'orchard-park-2026');
  assert.equal(homeOn('JAX','2027-01-10').id,'jax');
  assert.equal(homeOn('JAX','2027-09-01').id,'orlando');
  assert.equal(homeOn('TEN','2028-09-01'),undefined);
  assert.equal(homeOn('NYJ','2026-12-03'),homeOn('NYG','2026-12-03'));
  assert.equal(homeOn('LAC','2026-12-03'),homeOn('LA','2026-12-03'));
  for (const t of tenancies) {
    assert.equal(tenancies.filter(v=>v.team===t.team && v.from<t.until && t.from<v.until).length,1);
    assert.ok(venues.some(v=>v.id===t.venue));
  }
});
test('international fixtures keep actual venue, 24 pending games suppress date and shift',()=>{
  const international=games.filter(g=>g.site);
  assert.equal(international.length,9);
  assert.equal(new Set(international.map(g=>g.site)).size,8);
  const london=briefing(games.find(g=>g.id==='2026_05_PHI_JAX'));
  assert.equal(london.venue.id,'tottenham');
  const melbourne=briefing(games.find(g=>g.site==='melbourne'));
  assert.match(localTime(melbourne.game.kickoff,melbourne.venue.zone),/Sep 11/);
  assert.equal(games.filter(g=>g.date===null && g.kickoff===null && briefing(g).shift===null).length,24);
});
test('great circle at zero, one degree, antimeridian and invalid coordinates',()=>{
  const p={lat:0,lon:0};
  assert.equal(greatCircleKm(p,p),0);
  assert.ok(Math.abs(greatCircleKm(p,{lat:0,lon:1})-111.195)<.02);
  const a={lat:0,lon:179}, b={lat:0,lon:-179};
  const km=greatCircleKm(a,b);
  assert.ok(km>221 && km<223);
  assert.ok(Math.abs(wrapLon(destinationPoint(a.lat,a.lon,initialBearingDeg(a.lat,a.lon,b.lat,b.lon),km*1000).lon)-b.lon)<1e-6);
  assert.equal(greatCircleKm(p,{lat:91,lon:0}),Infinity);
});
test('DST offsets evaluated at the same kickoff instant, Arizona has no DST',()=>{
  for (const [date,delta] of [['2026-10-31T19:00Z',3],['2026-11-01T19:00Z',2]]) {
    assert.equal((offsetMinutes('America/New_York',date)-offsetMinutes('America/Phoenix',date))/60,delta);
  }
});
test('roof exposure distinguishes covered open sides, enclosed and retractable',()=>{
  assert.match(roofContext('Fixed canopy · open sides'),/open sides/);
  assert.match(roofContext('Fixed dome'),/Enclosed/);
  assert.match(roofContext('Retractable'),/unconfirmed/);
});
test('primary travel starts at each home base while last-game venues remain context',()=>{
  const target={id:'target',date:'2026-12-13',kickoff:'2026-12-13T18:00:00Z',home:'NE',away:'MIN'};
  const earlier=[
    {id:'min-prior',date:'2026-12-06',kickoff:'2026-12-06T18:00:00Z',home:'CHI',away:'MIN',final:[24,17]},
    {id:'ne-prior',date:'2026-12-07',kickoff:'2026-12-07T01:20:00Z',home:'NE',away:'NYJ',final:[21,10]},
    {id:'future',date:'2026-12-14',kickoff:'2026-12-14T01:20:00Z',home:'MIN',away:'NE',final:[10,3]}
  ];
  const b=briefing(target,earlier);
  assert.equal(b.travel.away.origin.id,'min');
  assert.equal(b.travel.away.originKind,'home base');
  assert.equal(b.travel.away.previousVenue.id,'chi');
  assert.ok(b.travel.away.previousGameDistanceKm>0);
  assert.equal(b.travel.away.previousGameShiftHours,1);
  assert.equal(b.travel.away.priorGameId,'min-prior');
  assert.equal(b.travel.home.origin.id,'ne');
  assert.equal(b.travel.home.originKind,'home base');
  assert.equal(b.travel.home.previousVenue.id,'ne');
  assert.equal(b.origin.id,'min');
  assert.equal(b.km,b.travel.away.distanceKm);
  assert.equal(b.travel.away.restLabel,'7.0 days between kickoffs; game end unavailable');
  assert.equal(gameVenue({...target,venueId:'inglewood'}).id,'inglewood');
  assert.equal(teamTravelLeg('MIN',target,[],homeOn('NE',target.date)).previousVenue,null);
});
