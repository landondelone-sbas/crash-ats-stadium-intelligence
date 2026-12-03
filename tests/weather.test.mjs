import test from 'node:test';
import assert from 'node:assert/strict';
import {matchingPeriod,kickoffWeather} from '../src/weather.js';
const now=Date.parse('2026-12-03T19:00:00Z');
const kickoff='2026-12-04T01:15:00Z';
const brief={game:{kickoff},venue:{lat:33.9535,lon:-118.3392,us:true}};
const p={startTime:'2026-12-04T01:00Z',endTime:'2026-12-04T02:00Z',temperature:56,temperatureUnit:'F'};
const properties={updateTime:'2026-12-03T18:00Z',periods:[p]};
test('NWS hourly flow uses the actual venue coordinates and matching hour',async()=>{
  const urls=[];
  const fetcher=async url=>{
    urls.push(String(url));
    return {ok:true,json:async()=>({properties:urls.length===1 ? {forecastHourly:'https://api.weather.gov/gridpoints/LOX/151,41/forecast/hourly'} : properties})};
  };
  const forecast=await kickoffWeather(brief,{now,fetcher});
  assert.equal(forecast.period,p);
  assert.equal(forecast.issued,properties.updateTime);
  assert.equal(urls.length,2);
  assert.match(urls[0],/33.9535,-118.3392$/);
});
test('end boundary, future issuance, stale issuance, null temperature and missing hours are unavailable',()=>{
  assert.equal(matchingPeriod(properties,Date.parse(p.endTime),now).available,false);
  for (const patch of [{periods:[]},{updateTime:'2026-12-01T10:00Z'},{updateTime:'2026-12-04T10:00Z'},{periods:[{...p,temperature:null}]}]) {
    assert.equal(matchingPeriod({...properties,...patch},Date.parse(kickoff),now).available,false);
  }
});
test('no forecasts fabricated for past, pending, overseas or distant games',async()=>{
  for (const [instant,us,expected] of [[null,true,/pending/],['2026-11-01T00:00Z',true,/passed/],
    [kickoff,false,/outside U.S./],['2026-12-18T00:00Z',true,/seven-day/]]) {
    let calls=0;
    const result=await kickoffWeather({game:{kickoff:instant},venue:{us}},{now,fetcher:()=>{calls++;}});
    assert.equal(calls,0);
    assert.match(result.reason,expected);
  }
});
test('failure is visible, unexpected hourly host is rejected, cancellation propagates',async()=>{
  const offline=await kickoffWeather(brief,{now,fetcher:async()=>({ok:false,status:503})});
  assert.match(offline.reason,/Retry/);
  const invalid=await kickoffWeather(brief,{now,fetcher:async()=>({ok:true,json:async()=>({properties:{forecastHourly:'https://example.org'}})})});
  assert.match(invalid.reason,/coverage/);
  const c=new AbortController();
  c.abort();
  await assert.rejects(kickoffWeather(brief,{now,signal:c.signal,fetcher:async()=>{throw c.signal.reason;}}));
});
