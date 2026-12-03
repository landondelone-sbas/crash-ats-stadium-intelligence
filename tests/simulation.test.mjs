import test from 'node:test';
import assert from 'node:assert/strict';
import {draw,settle,preparePool} from '../src/simulation.js';
const pool={rows:[{score:[20,24],limit:.4},{score:[20,23],limit:.75},{score:[20,22],limit:1}]};
test('seeded histograms replay exactly, extend monotonically and account for every trial',()=>{
 const short=draw(pool,100,42),long=draw(pool,500,42);
 assert.deepEqual(long,draw(pool,500,42));
 short.forEach(([a,h,n])=>assert.ok(long.find(r=>r[0]===a&&r[1]===h)[2]>=n));
 assert.equal(draw(pool,100000,0xffffffff).reduce((s,r)=>s+r[2],0),100000);
 for(const n of [0,1.5,100001])assert.throws(()=>draw(pool,n,42));
 for(const seed of [-1,1.5,2**32])assert.throws(()=>draw(pool,1,seed));
});
test('signed scenario lines settle the same paired finals including pushes and ties',()=>{
 const h=[[20,24,1],[20,23,1],[20,22,1],[24,24,1],[24,22,1]];
 assert.deepEqual(settle(h,-3,44),{win:[3,1,1],ats:[1,1,3],total:[2,1,2]});
 assert.deepEqual(settle([[24,22,1]],3,null).ats,[1,0,0]);
 assert.deepEqual(settle([[24,24,1]],0,null).ats,[0,1,0]);
 assert.equal(settle(h,null,null).ats,null);
});
test('pool excludes later finals, neutral mismatches and games outside the pregame window',()=>{
 const g={date:'2026-10-10',kickoff:'2026-10-10T18:00Z',home:'H',away:'A'};
 const checked='2026-10-08T14:00Z',now=Date.parse(checked);
 const rows=Array.from({length:40},(_,i)=>({...g,id:String(i),date:'2026-10-01',final:[21,24]}));
 const clean=preparePool(rows,g,checked,now);
 assert.equal(clean.rows.length,40);
 assert.deepEqual(preparePool([...rows,{...g,final:[0,99]}],g,checked,now),clean);
 assert.match(preparePool(rows,{...g,site:'london'},checked,now).reason,/Insufficient/);
 assert.ok(preparePool(rows,g,checked,Date.parse(g.kickoff)).reason);
});
