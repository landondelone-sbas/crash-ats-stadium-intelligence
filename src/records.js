export function priorRecord(games,team,target,checked) {
  // Only count finals from an earlier Eastern calendar date, as of this feed.
  if (!target.date) return null;
  const cutoff=[target.date,checked.slice(0,10)].sort()[0];
  let w=0,l=0,t=0,points=0,allowed=0;
  const rows=games.filter(g=>g.final && g.date && g.date<cutoff && (g.home===team || g.away===team))
    .sort((a,b)=>a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id)));
  for (const g of rows) {
    const home=g.home===team;
    const [pf,pa]=home?[g.final[1],g.final[0]]:g.final;
    points+=pf;allowed+=pa;
    if(pf>pa) w++; else if(pf<pa) l++; else t++;
  }
  const gamesPlayed=rows.length;
  const recent=rows.slice(-5);
  const lastFiveRecord={w:0,l:0,t:0};
  for(const g of recent){
    const pf=g.home===team?g.final[1]:g.final[0],pa=g.home===team?g.final[0]:g.final[1];
    if(pf>pa)lastFiveRecord.w++;else if(pf<pa)lastFiveRecord.l++;else lastFiveRecord.t++;
  }
  return {w,l,t,points,allowed,gamesPlayed,pointsPerGame:gamesPlayed?points/gamesPlayed:null,
    allowedPerGame:gamesPlayed?allowed/gamesPlayed:null,lastFive:recent.map(g=>g.id||g.date),lastFiveRecord};
}
