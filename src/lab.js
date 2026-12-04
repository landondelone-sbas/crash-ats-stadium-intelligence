import {teams,venues} from '../data/league.js';
import {gameVenue} from './brief.js';
import {preparePool} from './simulation.js';
import {MODEL_VERSION,RNG_VERSION,canonicalInput,sha256,summarize,validateLine,validateScenario} from './run-core.js';

const el=id=>document.getElementById(id);
const runKey=id=>'crash-ats/lab/run-v2/'+id;
const indexKey='crash-ats/lab/run-v2/index';
const readIndex=()=>{try{return JSON.parse(localStorage.getItem(indexKey))||[];}catch{return [];}};
const readRun=id=>{try{return JSON.parse(localStorage.getItem(runKey(id)));}catch{return null;}};
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
let games=[],selected=null,checked=null,quoted=null,pool=null,scenario=null,result=null,worker=null,request=0,renderVersion=0;

function refreshSaved(){
  const select=el('lab-saved'),current=select.value;
  select.replaceChildren(new Option('Choose a completed run',''));
  for(const id of readIndex()){
    const item=readRun(id);if(!item)continue;
    select.add(new Option(`${item.scenario.home} vs ${item.scenario.away} · ${item.n} trials · ${new Date(item.createdAt).toLocaleString()}`,id));
  }
  if([...select.options].some(o=>o.value===current))select.value=current;
}
function saveRun(run){
  try{
    localStorage.setItem(runKey(run.id),JSON.stringify(run));
    localStorage.setItem(indexKey,JSON.stringify([run.id,...readIndex().filter(id=>id!==run.id)].slice(0,30)));
    refreshSaved();el('lab-saved').value=run.id;
    return true;
  }catch{return false;}
}
function lineValues(){
  const spread=validateLine(el('lab-spread').value,'spread');
  const total=validateLine(el('lab-total').value,'total');
  return {spread:spread===null?null:spread/2,total:total===null?null:total/2};
}
function cell(label,n,den){
  const div=document.createElement('div'),strong=document.createElement('strong');
  strong.textContent=(100*n/den).toFixed(1)+'%';
  div.append(strong,document.createTextNode(label+' · '+fmt(n)));return div;
}
async function render(){
  const version=++renderVersion;
  const output=el('lab-output');output.replaceChildren();
  el('lab-replay').disabled=!result?.pool||Boolean(worker);
  if(!result){el('lab-run-meta').textContent='';return;}
  let line;
  try{line=lineValues();}catch(error){output.textContent=error.message;return;}
  const data=summarize(result.hist,line.spread,line.total);
  el('lab-run-meta').textContent=result.legacy?'Legacy saved run · provenance hash unavailable · replay unavailable':
    `Run ${result.id} · ${result.n.toLocaleString()} trials · seed ${result.seed} · ${MODEL_VERSION} · ${RNG_VERSION}\n`+
    `Cutoff ${result.scenario.cutoff} · input SHA-256 ${result.inputHash} · draws SHA-256 ${result.outputHash}`;
  const caption=document.createElement('p');
  caption.textContent=(result.scenario.hypothetical?'Hypothetical · ':'Scheduled game · ')+
    `home ${result.scenario.home} · away ${result.scenario.away} · ${result.scenario.neutral?'neutral':'home-field'} · `+
    `${result.scenario.venueId} · source checked ${new Date(result.scenario.cutoff).toLocaleString()}`;
  output.append(caption);
  const summary=document.createElement('p');
  summary.textContent=`Expected score ${fmt(data.expectedHome)}–${fmt(data.expectedAway)} · median margin ${data.medianMargin} · `+
    `median total ${data.medianTotal} · central 80% predicted margin ${data.margin80.join(' to ')} · total ${data.total80.join(' to ')}.`;
  output.append(summary);
  const uncertainty=document.createElement('p');uncertainty.className='minor';
  const interval=(name,range)=>range?`${name} ${(100*range[0]).toFixed(1)}–${(100*range[1]).toFixed(1)}%`:null;
  uncertainty.textContent=`95% Wilson sampling intervals: ${[interval('home win',data.homeWin95),interval('home cover',data.cover95),interval('over',data.over95)].filter(Boolean).join(' · ')}; `+
    `fixed experimental model only${data.n===1?' · one trial gives broad uncertainty':''}. Model uncertainty and calibration error are not included.`;
  output.append(uncertainty);
  for(const [labels,bins] of [[[result.scenario.home+' wins','Tie',result.scenario.away+' wins'],data.counts.win],
    [['Home covers','ATS push','Home misses'],data.counts.ats],[['Over','Total push','Under'],data.counts.total]]){
    if(!bins)continue;const row=document.createElement('div');row.className='lab-row';
    labels.forEach((label,i)=>row.append(cell(label,bins[i],data.n)));output.append(row);
  }
  const detail=document.createElement('details'),label=document.createElement('summary'),table=document.createElement('table');
  label.textContent='Paired final-score distribution ('+data.scoreRows.length+' scores)';detail.append(label);
  const body=document.createElement('tbody');
  for(const [away,home,count] of data.scoreRows){
    const tr=document.createElement('tr');
    for(const value of [`${home}–${away}`,String(count),(100*count/data.n).toFixed(1)+'%']){
      const td=document.createElement('td');td.textContent=value;tr.append(td);
    }body.append(tr);
  }
  table.append(body);detail.append(table);output.append(detail);
  const hashNode=document.createElement('p');hashNode.className='minor';output.append(hashNode);
  const current=result;
  const settlementHash=result.legacy?'unavailable':await sha256(JSON.stringify([result.outputHash,line.spread,line.total,data.counts]));
  const quotedLine=result.quote&&line.spread===result.quote.homeSpread&&line.total===result.quote.total;
  const lineSource=quotedLine?`ESPN-listed ${result.quote.provider} · checked ${result.quote.checked}`:'Manual scenario line';
  if(result===current&&version===renderVersion)hashNode.textContent=`${lineSource} · home spread ${line.spread===null?'unavailable':line.spread} / total ${line.total===null?'unavailable':line.total} · settlement SHA-256 ${settlementHash}. Changing lines resettles the same draws.`;
}
function cancel(show=true){
  request++;
  if(worker){worker.terminate();worker=null;}
  el('lab-cancel').hidden=true;
  if(show)el('lab-status').textContent='Run cancelled; no partial result was saved.';
  el('lab-replay').disabled=!result?.pool;
}
function launch(input,n,seed,onDone){
  cancel(false);
  const token=request;
  try{worker=new Worker(new URL('./run-worker.js',import.meta.url),{type:'module'});}
  catch{el('lab-status').textContent='This browser could not start the simulation worker.';return;}
  el('lab-cancel').hidden=false;el('lab-replay').disabled=true;
  el('lab-status').textContent='Running '+n.toLocaleString()+' trials in the local worker…';
  const current=worker;
  current.onmessage=async event=>{
    if(token!==request||worker!==current)return;
    worker=null;current.terminate();el('lab-cancel').hidden=true;
    if(event.data.error){el('lab-status').textContent=event.data.error;return;}
    try{await onDone(event.data.hist);}catch(error){el('lab-status').textContent='Run failed: '+error.message;}
  };
  current.onerror=()=>{if(worker===current){cancel(false);el('lab-status').textContent='Worker failed. Retry the run.';}};
  current.postMessage({pool:input,n,seed});
}
function hypothetical(){
  const kickoffText=el('lab-kickoff').value;
  const kickoff=kickoffText?kickoffText+':00Z':null;
  const date=kickoff?new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(kickoff)):null;
  return {home:el('lab-home').value,away:el('lab-away').value,venueId:el('lab-venue').value,
    kickoff,cutoff:checked,neutral:el('lab-neutral').checked,hypothetical:true,date};
}
function currentScenario(){
  if(el('lab-mode').value==='hypothetical')return hypothetical();
  if(!selected)return null;
  return {home:selected.home,away:selected.away,venueId:gameVenue(selected)?.id,
    kickoff:selected.kickoff,cutoff:checked,neutral:Boolean(selected.site),hypothetical:false,date:selected.date,
    gameId:selected.id,revision:selected.revision??null};
}
function updateContext(){
  el('lab-hypo').hidden=el('lab-mode').value!=='hypothetical';
  scenario=currentScenario();pool=null;
  if(!scenario){el('lab-status').textContent='Select a scheduled game or choose a hypothetical matchup.';el('lab-run').disabled=true;return;}
  const issues=validateScenario(scenario);
  if(issues.length){el('lab-status').textContent=issues.join(' ');el('lab-run').disabled=true;return;}
  const game={home:scenario.home,away:scenario.away,venueId:scenario.venueId,
    date:scenario.date,kickoff:scenario.kickoff,site:scenario.neutral?scenario.venueId:null,id:scenario.gameId||'hypothetical'};
  pool=preparePool(games,game,checked);
  el('lab-status').textContent=pool.reason||`${pool.rows.length} comparable finals · effective sample ${pool.effective.toFixed(1)} games.`;
  el('lab-run').disabled=Boolean(pool.reason);
  el('lab-context').textContent=`${scenario.hypothetical?'Hypothetical':'Scheduled'} · cutoff ${checked||'unavailable'} · model ${MODEL_VERSION} · ${scenario.neutral?'neutral':'home-field'} pool`;
}
export function selectLab(sourceGames,game,sourceChecked,market){
  cancel(false);games=sourceGames;selected=game;checked=sourceChecked;quoted=market?{...market,checked:sourceChecked}:null;result=null;
  el('lab').hidden=false;
  if(game){
    el('lab-home').value=game.home;el('lab-away').value=game.away;
    const venue=gameVenue(game);if(venue)el('lab-venue').value=venue.id;
    if(game.kickoff)el('lab-kickoff').value=game.kickoff.slice(0,16);
  }
  if(!el('lab-kickoff').value)el('lab-kickoff').value=new Date(Math.max(Date.now(),Date.parse(checked)||0)+86400000).toISOString().slice(0,16);
  el('lab-spread').value=Number.isFinite(market?.homeSpread)?market.homeSpread:'';
  el('lab-total').value=Number.isFinite(market?.total)?market.total:'';
  updateContext();
  const saved=readIndex().map(readRun).find(r=>r?.scenario.gameId===game?.id && !r.scenario.hypothetical);
  if(saved){result=saved;el('lab-n').value=saved.n;el('lab-seed').value=saved.seed;el('lab-spread').value=saved.originalLine.spread??'';el('lab-total').value=saved.originalLine.total??'';el('lab-saved').value=saved.id;}
  else if(game){
    try{
      const old=JSON.parse(localStorage.getItem('crash-ats/lab/2026-v1/'+game.id));
      if(old?.home===game.home&&old.away===game.away&&Array.isArray(old.hist)){
        result={legacy:true,scenario:{...currentScenario(),cutoff:old.checked},n:old.n,seed:old.seed,hist:old.hist,
          originalLine:{spread:market?.homeSpread??null,total:market?.total??null}};
        el('lab-n').value=old.n;el('lab-seed').value=old.seed;
      }
    }catch{}
  }
  render();
}
for(const [id,name] of Object.entries(teams))for(const field of ['lab-home','lab-away'])el(field).add(new Option(name,id));
for(const venue of venues)el('lab-venue').add(new Option(venue.name+' · '+venue.city,venue.id));
el('lab-home').value='KC';el('lab-away').value='LA';el('lab-venue').value='inglewood';
el('lab-mode').addEventListener('change',()=>{
  if(el('lab-mode').value==='hypothetical'){el('lab-spread').value='';el('lab-total').value='';}
  else{el('lab-spread').value=Number.isFinite(quoted?.homeSpread)?quoted.homeSpread:'';el('lab-total').value=Number.isFinite(quoted?.total)?quoted.total:'';}
});
for(const id of ['lab-mode','lab-home','lab-away','lab-venue','lab-neutral','lab-kickoff'])el(id).addEventListener('change',()=>{cancel(false);result=null;updateContext();render();});
el('lab-cancel').onclick=()=>cancel();
el('lab-form').onsubmit=async event=>{
  event.preventDefault();updateContext();if(!pool||pool.reason)return;
  const ticket=request;
  const n=el('lab-n').valueAsNumber,seed=el('lab-seed').valueAsNumber;
  if(!Number.isInteger(n)||n<1||n>100000||!Number.isInteger(seed)||seed<0||seed>0xffffffff){el('lab-status').textContent='Enter 1–100,000 trials and a whole-number seed from 0 to 4,294,967,295.';return;}
  let line;try{line=lineValues();}catch(error){el('lab-status').textContent=error.message;return;}
  const frozen=structuredClone(scenario),input={rows:structuredClone(pool.rows),effective:pool.effective,checked:pool.checked};
  const inputHash=await sha256(canonicalInput(frozen,input.rows,seed,n));
  if(ticket!==request)return;
  const existing=readRun(inputHash.slice(0,20));
  if(existing?.inputHash===inputHash){result=existing;el('lab-status').textContent='Reused identical completed run.';render();return;}
  launch(input,n,seed,async hist=>{
    const outputHash=await sha256(JSON.stringify(hist));
    result={id:inputHash.slice(0,20),createdAt:new Date().toISOString(),scenario:frozen,pool:input,
      n,seed,hist,inputHash,outputHash,originalLine:line,quote:frozen.hypothetical?null:quoted};
    const stored=saveRun(result);await render();
    el('lab-status').textContent=stored?'Completed and saved on this device.':'Run completed, but browser storage is full. It will not survive a reload.';
  });
};
el('lab-saved').onchange=()=>{
  const saved=readRun(el('lab-saved').value);if(!saved)return;
  cancel(false);result=saved;
  el('lab-n').value=saved.n;el('lab-seed').value=saved.seed;
  el('lab-spread').value=saved.originalLine.spread??'';el('lab-total').value=saved.originalLine.total??'';
  el('lab-status').textContent='Opened frozen run from this device.';render();
};
el('lab-replay').onclick=()=>{
  const saved=result;if(!saved)return;
  sha256(canonicalInput(saved.scenario,saved.pool.rows,saved.seed,saved.n)).then(inputHash=>{
    if(inputHash!==saved.inputHash){el('lab-status').textContent='Replay refused: saved input hash does not match.';return;}
  launch(saved.pool,saved.n,saved.seed,async hist=>{
    const outputHash=await sha256(JSON.stringify(hist));
    result=saved;await render();
    el('lab-status').textContent=outputHash===saved.outputHash?'Replay verified: histogram and SHA-256 match.':'Replay mismatch: saved draws differ.';
  });
  });
};
for(const id of ['lab-spread','lab-total'])el(id).oninput=render;
refreshSaved();
