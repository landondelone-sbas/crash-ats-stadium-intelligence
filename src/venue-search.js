import {teams,tenancies,venues} from '../data/league.js';
import {gameVenue} from './brief.js';

export function searchVenues(query,date='2026-12-04') {
  const term=query.trim().toLowerCase();
  if (!term) return [];
  const active=new Set(tenancies.filter(t=>t.from<=date && date<t.until).map(t=>t.venue));
  return venues.filter(v=>active.has(v.id) || !v.us).filter(v=>{
    const tenantNames=tenancies.filter(t=>t.venue===v.id && t.from<=date && date<t.until)
      .map(t=>teams[t.team]);
    return [v.name,v.city,...(v.aliases||[]),...tenantNames].some(s=>s?.toLowerCase().includes(term));
  }).slice(0,12);
}

export function gamesAtVenue(games,venueId,date) {
  return games.filter(g=>(!date || g.date===date) && gameVenue(g)?.id===venueId);
}
