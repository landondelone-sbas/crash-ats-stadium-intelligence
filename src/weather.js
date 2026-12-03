const DAY = 86_400_000;
const unavailable = reason => ({available:false, reason});

export function matchingPeriod(properties, kickoff, now) {
  const issued = Date.parse(properties?.updateTime);
  if (!Number.isFinite(issued) || issued > now || now - issued > DAY) {
    return unavailable('No recent NWS forecast is available.');
  }
  const period = properties.periods?.find(p => Date.parse(p.startTime) <= kickoff && kickoff < Date.parse(p.endTime));
  if (!period || !Number.isFinite(period.temperature) || !['F','C'].includes(period.temperatureUnit)) {
    return unavailable('No hourly forecast covers kickoff.');
  }
  return {available:true, issued:properties.updateTime, period};
}

export async function kickoffWeather(brief, {now = Date.now(), fetcher = fetch, signal} = {}) {
  const kickoff = Date.parse(brief.game.kickoff);
  if (!Number.isFinite(kickoff)) return unavailable('Kickoff date and time are pending.');
  if (kickoff < now) return unavailable('Kickoff has passed. No archived forecast is available.');
  if (!brief.venue.us) return unavailable('This venue is outside U.S. National Weather Service coverage.');
  if (kickoff - now > 7 * DAY) return unavailable('Kickoff is outside the seven-day NWS forecast window.');
  async function get(url) {
    const response = await fetcher(url, {signal, headers:{Accept:'application/geo+json'}});
    if (!response.ok) throw new Error('Forecast service ' + response.status);
    return (await response.json()).properties;
  }
  try {
    const point = await get('https://api.weather.gov/points/' + brief.venue.lat + ',' + brief.venue.lon);
    const hourly = new URL(point.forecastHourly);
    if (hourly.origin !== 'https://api.weather.gov') return unavailable('No NWS hourly coverage at this venue.');
    return matchingPeriod(await get(hourly), kickoff, now);
  } catch (error) {
    if (signal?.aborted) throw error;
    return unavailable('NWS is unavailable. Retry the forecast.');
  }
}
