import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {priorRecord} from '../src/records.js';
import {tenancies,teams} from '../data/league.js';
const read=f=>readFile(new URL('../data/'+f,import.meta.url));
test('all 30 active domestic sites have dated aerials and all 32 teams have local marks',async()=>{
 const catalog=JSON.parse(await read('aerials/index.json'));
 const ids=new Set(tenancies.filter(t=>t.from<='2026-12-03' && t.until>'2026-12-03').map(t=>t.venue));
 assert.equal(ids.size,30);
 for(const id of ids){
   assert.ok(catalog[id].layers.length);
   assert.equal((await read('aerials/'+id+'.jpg')).readUInt16BE(),0xffd8);
 }
 for(const team of Object.keys(teams)){
   const key={LA:'lar',WAS:'wsh'}[team] || team.toLowerCase();
   assert.equal((await read('logos/'+key+'.png')).readUInt32BE(),0x89504e47);
 }
});
test('pregame record counts completed earlier games, swaps sides, suppresses pending date',()=>{
 const game={date:'2026-10-01',away:'A',home:'B',final:[14,20]};
 const games=[game,{...game,date:'2026-10-03',final:[42,0]}, {...game,final:null}];
 const r=priorRecord(games,'B',{date:'2026-10-03'},'2026-12-03');
 assert.equal(r.w,1);assert.equal(r.l,0);assert.equal(r.t,0);
 assert.equal(r.points,20);assert.equal(r.allowed,14);
 assert.equal(r.gamesPlayed,1);
 assert.equal(r.pointsPerGame,20);assert.equal(r.allowedPerGame,14);
 assert.deepEqual(r.lastFive,['2026-10-01']);
 assert.deepEqual(r.lastFiveRecord,{w:1,l:0,t:0});
 assert.equal(priorRecord(games,'A',{date:null},'2026-12-03'),null);
});
