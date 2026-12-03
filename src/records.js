export function priorRecord(games,team,target,checked) {
  // Only count finals from an earlier Eastern calendar date, as of this feed.
  if (!target.date) return null;
  const cutoff=[target.date,checked.slice(0,10)].sort()[0];
  let w=0,l=0,t=0,points=0,allowed=0;
  for (const g of games) {
    if (!g.final || !g.date || g.date>=cutoff || (g.home!==team && g.away!==team)) continue;
    const home=g.home===team;
    const [pf,pa]=home?[g.final[1],g.final[0]]:g.final;
    points+=pf;allowed+=pa;
    if(pf>pa) w++; else if(pf<pa) l++; else t++;
  }
  return {w,l,t,points,allowed};
}
