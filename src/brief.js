import {tenancies, venues} from '../data/league.js';
import {greatCircleKm} from './upstream/geoDistance.js';

export const venueById = new Map(venues.map(site => [site.id, site]));
export function homeOn(team, date) {
  const active = tenancies.find(row => row.team === team && row.from <= date && date < row.until);
  return venueById.get(active?.venue);
}
export function gameVenue(game) {
  const date=game.date ?? '2027-01-01';
  if (game.venueId !== undefined) return venueById.get(game.venueId);
  return game.site ? venueById.get(game.site) : homeOn(game.home,date);
}

export function offsetMinutes(zone, instant) {
  const label = new Intl.DateTimeFormat('en', {timeZone:zone, timeZoneName:'longOffset'})
    .formatToParts(new Date(instant)).find(part => part.type === 'timeZoneName').value;
  if (label === 'GMT') return 0;
  const [, sign, h, m] = /^GMT([+-])(\d{2}):(\d{2})$/.exec(label);
  return (sign === '-' ? -1 : 1) * (60 * Number(h) + Number(m));
}

export function teamTravelLeg(team,target,games,destination) {
  const date=target.date ?? '2027-01-01';
  const prior=games.filter(g=>g.id!==target.id && Array.isArray(g.final) &&
    (g.home===team || g.away===team) && g.kickoff &&
    (target.kickoff ? Date.parse(g.kickoff)<Date.parse(target.kickoff) : g.date<date))
    .sort((a,b)=>Date.parse(b.kickoff)-Date.parse(a.kickoff))[0];
  const previousVenue=prior && gameVenue(prior);
  const origin=homeOn(team,date);
  if (!origin) throw new Error('Missing home base for ' + team + ' on ' + date);
  const restDays=prior && target.kickoff ? (Date.parse(target.kickoff)-Date.parse(prior.kickoff))/86400000 : null;
  const distanceKm=greatCircleKm(origin,destination);
  const shiftHours=target.kickoff ? (offsetMinutes(destination.zone,target.kickoff)-offsetMinutes(origin.zone,target.kickoff))/60 : null;
  return {team,origin,originKind:'home base',priorGameId:previousVenue?prior.id:null,
    previousVenue:previousVenue||null,
    previousGameDistanceKm:previousVenue?greatCircleKm(previousVenue,destination):null,
    previousGameShiftHours:previousVenue&&target.kickoff?
      (offsetMinutes(destination.zone,target.kickoff)-offsetMinutes(previousVenue.zone,target.kickoff))/60:null,
    distanceKm,shiftHours,restDays,
    restLabel:restDays===null?'Previous-game end unavailable; rest not calculated':
      restDays.toFixed(1)+' days between kickoffs; game end unavailable'};
}
export function briefing(game,games=[]) {
  const venue = gameVenue(game);
  if (!venue) throw new Error('Missing venue for ' + game.id);
  const travel={away:teamTravelLeg(game.away,game,games,venue),home:teamTravelLeg(game.home,game,games,venue)};
  const origin=travel.away.origin,km=travel.away.distanceKm,shift=travel.away.shiftHours;
  return {game, origin, venue, km, miles:km / 1.609344, shift,travel};
}

export function localTime(instant, zone) {
  if (!instant) return 'Kickoff pending';
  return new Intl.DateTimeFormat('en-US', {timeZone:zone, weekday:'short', month:'short', day:'numeric',
    hour:'numeric', minute:'2-digit', timeZoneName:'short'}).format(new Date(instant));
}
export function roofContext(roof) {
  if (roof === 'Fixed dome') return 'Outdoor forecast only. Enclosed field.';
  if (roof === 'Retractable') return 'Outdoor forecast. Game-time roof position unconfirmed.';
  if (roof.startsWith('Fixed canopy')) return 'Outdoor forecast. Covered field with open sides.';
  return 'Outdoor forecast for an open-air field.';
}
