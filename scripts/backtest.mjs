import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {preparePool} from '../src/simulation.js';

// Pinned finals make this audit reproducible without a changing network response.
// The archive contains revised finals, so it does not establish point-in-time availability.
const canonical=text=>text.replace(/\r\n/g,'\n');
const raw=canonical(readFileSync(new URL('../data/backtest-finals.json',import.meta.url),'utf8'));
const all=JSON.parse(raw);
if(new Set(all.map(g=>g.id)).size!==all.length) throw Error('Duplicate game ID');
if(all.length!==1359) throw Error('Unexpected pinned finals count');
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
function calibration(rows){
  const sorted=[...rows].sort((a,b)=>a.model.home-b.model.home);
  return Array.from({length:10},(_,i)=>{
    const bin=sorted.slice(Math.floor(i*rows.length/10),Math.floor((i+1)*rows.length/10));
    return {games:bin.length,meanPredictedHomeWin:bin.reduce((s,r)=>s+r.model.home,0)/bin.length,
      observedHomeWin:bin.filter(r=>r.actual>0).length/bin.length};
  });
}
function pairedBootstrap(rows,key,reference,iterations=2000){
  // Game-level resampling is descriptive; games within a season are dependent.
  let state=0x43524153;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const differences=rows.map(r=>r[key].brier-r[reference].brier);
  const draws=[];
  for(let i=0;i<iterations;i++){
    let sum=0;
    for(let j=0;j<differences.length;j++) sum+=differences[Math.floor(random()*differences.length)];
    draws.push(sum/differences.length);
  }
  draws.sort((a,b)=>a-b);
  return {mean:differences.reduce((a,b)=>a+b,0)/differences.length,
    percentile95:[draws[Math.floor(.025*iterations)],draws[Math.floor(.975*iterations)]],
    unit:'Brier points; model minus reference; negative favors model',method:'paired game-level bootstrap, 2000 resamples'};
}
const hash=x=>createHash('sha256').update(x).digest('hex');
const evaluationRows=observed.filter(r=>r.season>=2024);
const evaluation={...summary(evaluationRows),calibration:calibration(evaluationRows),
  brierDifferenceVsElo:pairedBootstrap(evaluationRows,'model','elo'),
  brierDifferenceVsLeague:pairedBootstrap(evaluationRows,'model','league'),
  gates:{sampleAtLeast500:evaluationRows.length>=500,homeWinECELessThan005:summary(evaluationRows).homeWinECE<.05,
    pointInTimeInputs:false}};
console.log(JSON.stringify({source:'nflverse/nfldata@807a5c56ef0e8b3cac6d2dbff92c678165ecac81',
  archiveHash:hash(raw),modelHash:hash(canonical(readFileSync(new URL('../src/simulation.js',import.meta.url),'utf8'))),
  testMembershipHash:hash(evaluationRows.map(r=>r.id).join('\n')),finals:all.length,excluded,
  limitations:['Revised finals lack original publication and correction timestamps.',
    'Same-season game results may not match the data available before each historical kickoff.',
    'The paired bootstrap treats games as independent and is descriptive only.',
    '2024 and 2025 have different regular-season overtime rules.'],
  development:summary(observed.filter(r=>r.season<2024)),evaluation,
  seasons:Object.fromEntries([2021,2022,2023,2024,2025].map(s=>[s,summary(observed.filter(r=>r.season===s))]))},null,2));
