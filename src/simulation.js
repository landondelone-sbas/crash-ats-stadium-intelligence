// Experimental 2026 regular-season baseline. Source finals are [away, home].
function features(history,game) {
  const points=history.reduce((sum,g)=>sum+g.final[0]+g.final[1],0);
  const prior=history.length ? points/(2*history.length) : 22;
  function rates(team) {
    const rows=history.filter(g=>g.home===team || g.away===team);
    function average(rows,index) {
      return (4*prior+rows.reduce((sum,g)=>sum+g.final[g.home===team ? 1-index : index],0))/(4+rows.length);
    }
    const last=rows.slice(-5);
    return [average(rows,0),average(rows,1),average(last,0)-average(last,1)];
  }
  const h=rates(game.home),a=rates(game.away);
  const home=(h[0]+a[1])/2,away=(a[0]+h[1])/2;
  return [home-away,home+away,h[2]-a[2]];
}
export function preparePool(games,game,checked,now=Date.now()) {
  const issue=Date.parse(checked),start=Date.parse(game?.kickoff);
  if (!Number.isFinite(issue) || issue>now || !Number.isFinite(start) || start<=now || start<=issue)
    return {reason:'Select an upcoming game with a confirmed kickoff and a pregame schedule snapshot.'};
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(issue);
  const history=games.filter(g=>g.date && g.date<date && g.date<game.date && Array.isArray(g.final) && g.final.length===2 && g.final.every(n=>Number.isInteger(n)&&n>=0))
    .sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  const rows=history.filter(g=>Boolean(g.site)===Boolean(game.site));
  if(rows.length<30) return {reason:'Insufficient comparable history: '+rows.length+' games in the '+(game.site?'neutral-site':'home-field')+' pool (30 required).'};
  const target=features(history,game);
  const candidates=rows.map(g=>({id:g.id,score:g.final,x:features(history.filter(h=>h.date<g.date),g)}));
  const scales=target.map((_,i)=>{
    const mean=candidates.reduce((s,r)=>s+r.x[i],0)/candidates.length;
    return Math.sqrt(candidates.reduce((s,r)=>s+(r.x[i]-mean)**2,0)/candidates.length)||1;
  });
  for(const r of candidates) r.distance=r.x.reduce((s,x,i)=>s+((x-target[i])/scales[i])**2,0);
  const near=candidates.sort((a,b)=>a.distance-b.distance||a.id.localeCompare(b.id)).slice(0,150);
  const weights=near.map(r=>Math.exp(-(r.distance-near[0].distance)/2));
  const total=weights.reduce((a,b)=>a+b);
  const effective=total**2/weights.reduce((s,w)=>s+w*w,0);
  if(effective<30) return {reason:'Insufficient comparable history: effective sample '+effective.toFixed(1)+' (30 required).'};
  let sum=0;
  return {rows:near.map((r,i)=>({id:r.id,score:r.score,limit:(sum+=weights[i])/total})),effective,checked};
}
export function draw(pool,n,seed) {
  if(!Number.isInteger(n)||n<1||n>100000) throw new RangeError('Trials must be 1–100,000.');
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff) throw new RangeError('Random starting number must be a whole number from 0 to 4,294,967,295.');
  let state=seed;
  const histogram=new Map();
  for(let i=0;i<n;i++){
    // Mulberry32, one uniform variate per paired score.
    state=(state+0x6D2B79F5)>>>0;
    let t=Math.imul(state^(state>>>15),state|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    const u=((t^(t>>>14))>>>0)/4294967296;
    const row=pool.rows.find(r=>r.limit>u)||pool.rows.at(-1);
    const key=row.score.join(',');
    histogram.set(key,(histogram.get(key)||0)+1);
  }
  return [...histogram].map(([s,count])=>[...s.split(',').map(Number),count]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
export function settle(hist,spread,total) {
  const result={win:[0,0,0],ats:spread===null?null:[0,0,0],total:total===null?null:[0,0,0]};
  const add=(bins,value,n)=>{if(bins) bins[1-Math.sign(value)]+=n;};
  for(const [away,home,count] of hist){
    add(result.win,home-away,count);
    add(result.ats,home-away+spread,count);
    add(result.total,home+away-total,count);
  }
  return result;
}
