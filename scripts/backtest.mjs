import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {preparePool} from '../src/simulation.js';

// Same-season features and exact pool weights from the running model. No tuning.
const raw=execFileSync('python',[fileURLToPath(new URL('./backtest_input.py',import.meta.url))],{encoding:'utf8',maxBuffer:8e6});
const all=JSON.parse(raw);
if(new Set(all.map(g=>g.id)).size!==all.length) throw Error('Duplicate game ID');
const observed=[],excluded={};
function scores(probs,margin,actual) {
  return {brier:probs.reduce((sum,p,i)=>sum+(p-Number(i===1-Math.sign(actual)))**2,0),mae:Math.abs(margin-actual)};
}
for(const season of [2021,2022,2023,2024,2025]){
  const schedule=all.filter(g=>g.season===season);
  for(const game of schedule){
    const time=Date.parse(game.kickoff)-86400000;
    const cutoff=new Date(time).toISOString();
    const pool=preparePool(schedule,game,cutoff,time);
    if(pool.reason){const k=game.site?'neutral':'home-field';excluded[k]=(excluded[k]||0)+1;continue;}
    const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York'}).format(time);
    const past=schedule.filter(g=>g.date<date);
    const group=past.filter(g=>g.site===game.site);
    const actual=game.final[1]-game.final[0];
    function summarize(rows) {
      const p=[0,0,0];let margin=0;
      for(const [m,w] of rows){p[1-Math.sign(m)]+=w;margin+=m*w;}
      return {...scores(p,margin,actual),home:p[0]};
    }
    let prev=0;
    const model=summarize(pool.rows.map(row=>{
      const w=row.limit-prev;prev=row.limit;return [row.score[1]-row.score[0],w];
    }));
    const league=summarize(group.map(g=>[g.final[1]-g.final[0],1/group.length]));
    const ratings=new Map();
    const rating=t=>ratings.get(t)??1500;
    const edge=g=>rating(g.home)-rating(g.away)+(g.site?0:55);
    const expected=g=>1/(1+10**(-edge(g)/400));
    for(const g of past){
      const delta=20*((1+Math.sign(g.final[1]-g.final[0]))/2-expected(g));
      ratings.set(g.home,rating(g.home)+delta);ratings.set(g.away,rating(g.away)-delta);
    }
    const tie=group.filter(g=>g.final[1]===g.final[0]).length/group.length;
    const h=expected(game);
    const elo=scores([h*(1-tie),tie,(1-h)*(1-tie)],edge(game)/25,actual);
    observed.push({season,id:game.id,actual,model,league,elo});
  }
}
function summary(rows){
  const mean=(key,m)=>rows.reduce((s,r)=>s+r[key][m],0)/rows.length;
  const sorted=[...rows].sort((a,b)=>a.model.home-b.model.home);
  let ece=0;
  for(let i=0;i<10;i++){
    const bin=sorted.slice(Math.floor(i*rows.length/10),Math.floor((i+1)*rows.length/10));
    ece+=Math.abs(bin.reduce((s,r)=>s+r.model.home-Number(r.actual>0),0))/rows.length;
  }
  return {eligible:rows.length,model:mean('model','brier'),league:mean('league','brier'),elo:mean('elo','brier'),modelMarginMAE:mean('model','mae'),leagueMarginMAE:mean('league','mae'),eloMarginMAE:mean('elo','mae'),homeWinECE:ece};
}
const hash=x=>createHash('sha256').update(x).digest('hex');
console.log(JSON.stringify({source:'nflverse/nfldata@807a5c56ef0e8b3cac6d2dbff92c678165ecac81',archiveHash:hash(raw),modelHash:hash(readFileSync(new URL('../src/simulation.js',import.meta.url))),testMembershipHash:hash(observed.filter(r=>r.season>=2024).map(r=>r.id).join('\n')),finals:all.length,excluded,development:summary(observed.filter(r=>r.season<2024)),evaluation:summary(observed.filter(r=>r.season>=2024)),seasons:Object.fromEntries([2021,2022,2023,2024,2025].map(s=>[s,summary(observed.filter(r=>r.season===s))]))},null,2));
