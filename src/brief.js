import {tenancies, venues} from '../data/league.js';
import {greatCircleKm} from './upstream/geoDistance.js';

export const venueById = new Map(venues.map(site => [site.id, site]));
export function homeOn(team, date) {
  const active = tenancies.find(row => row.team === team && row.from <= date && date < row.until);
  return venueById.get(active?.venue);
}

export function offsetMinutes(zone, instant) {
  const label = new Intl.DateTimeFormat('en', {timeZone:zone, timeZoneName:'longOffset'})
    .formatToParts(new Date(instant)).find(part => part.type === 'timeZoneName').value;
  if (label === 'GMT') return 0;
  const [, sign, h, m] = /^GMT([+-])(\d{2}):(\d{2})$/.exec(label);
  return (sign === '-' ? -1 : 1) * (60 * Number(h) + Number(m));
}

export function briefing(game) {
  // Pending games are all in weeks 16–18, inside the same tenancy window.
  const date = game.date ?? '2027-01-01';
  const origin = homeOn(game.away, date);
  const venue = game.site ? venueById.get(game.site) : homeOn(game.home, date);
  if (!venue || !origin) throw new Error('Missing venue for ' + game.id);
  const km = greatCircleKm(origin, venue);
  const shift = game.kickoff ? (offsetMinutes(venue.zone, game.kickoff) - offsetMinutes(origin.zone, game.kickoff)) / 60 : null;
  return {game, origin, venue, km, miles:km / 1.609344, shift};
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
