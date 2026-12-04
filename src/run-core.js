import {teams,venues} from '../data/league.js';
import {settle} from './simulation.js';

export const MODEL_VERSION='2026-v1';
export const RNG_VERSION='mulberry32-v1';
// Canonical v1 field order. The pool is in deterministic nearest-neighbor order.
export function canonicalInput(scenario,rows,seed=0,n=0){
  return JSON.stringify([MODEL_VERSION,RNG_VERSION,scenario.home,scenario.away,scenario.venueId,
    scenario.kickoff,scenario.cutoff,Boolean(scenario.neutral),Boolean(scenario.hypothetical),
    scenario.gameId??null,scenario.revision??null,seed,n,rows]);
}
export async function sha256(value){
  const bytes=new TextEncoder().encode(value);
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function validateScenario(scenario,now=Date.now()){
  const issues=[];
  if(!teams[scenario.home]||!teams[scenario.away])issues.push('Choose two NFL teams.');
  if(scenario.home===scenario.away)issues.push('Home and away teams must be different.');
  if(!venues.some(v=>v.id===scenario.venueId))issues.push('Choose a known venue.');
  const kickoff=Date.parse(scenario.kickoff),cutoff=Date.parse(scenario.cutoff);
  if(!Number.isFinite(kickoff)||!Number.isFinite(cutoff)||kickoff<=cutoff)issues.push('Kickoff must be after cutoff.');
  if(Number.isFinite(kickoff)&&kickoff<=now)issues.push('Kickoff must be in the future.');
  if(scenario.hypothetical&&Number.isFinite(kickoff)&&
    (kickoff<Date.parse('2026-09-01T00:00:00Z')||kickoff>Date.parse('2027-01-12T00:00:00Z')))
    issues.push('Hypothetical kickoff is outside the supported 2026 regular season.');
  if(Number.isFinite(cutoff)&&cutoff>now)issues.push('Cutoff cannot be in the future.');
  return issues;
}
export function validateLine(value,kind){
  if(value===null||value==='')return null;
  const n=Number(value);
  if(!Number.isFinite(n)||!Number.isInteger(n*2)||Math.abs(n)>150 || (kind==='total'&&n<0))
    throw new RangeError(kind+' must be an integer or half-point in range.');
  return n*2;
}
function weightedQuantile(pairs,q,n){
  const sorted=[...pairs].sort((a,b)=>a[0]-b[0]);let seen=0;
  for(const [value,count] of sorted){seen+=count;if(seen>=Math.ceil(q*n))return value;}
  return sorted.at(-1)[0];
}
export function wilson(success,n){
  if(!n)return null;
  const z=1.96,p=success/n,den=1+z*z/n;
  const center=(p+z*z/(2*n))/den;
  const half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den;
  return [Math.max(0,center-half),Math.min(1,center+half)];
}
export function summarize(hist,spread=null,total=null){
  const n=hist.reduce((s,r)=>s+r[2],0);
  if(!n)throw new RangeError('Histogram is empty.');
  const counts=settle(hist,spread,total);
  const weighted=index=>hist.reduce((s,r)=>s+r[index]*r[2],0)/n;
  const margin=hist.map(([a,h,c])=>[h-a,c]),totals=hist.map(([a,h,c])=>[h+a,c]);
  return {n,counts,expectedHome:weighted(1),expectedAway:weighted(0),
    medianMargin:weightedQuantile(margin,.5,n),medianTotal:weightedQuantile(totals,.5,n),
    margin80:[weightedQuantile(margin,.1,n),weightedQuantile(margin,.9,n)],
    total80:[weightedQuantile(totals,.1,n),weightedQuantile(totals,.9,n)],
    homeWin95:wilson(counts.win[0],n),cover95:counts.ats&&wilson(counts.ats[0],n),
    over95:counts.total&&wilson(counts.total[0],n),scoreRows:hist};
}
