import test from 'node:test';
import assert from 'node:assert/strict';
import {searchVenues,gamesAtVenue} from '../src/venue-search.js';

test('search finds current/former venue names, city and shared-team tenants',()=>{
  assert.equal(searchVenues('SoFi')[0].id,'inglewood');
  assert.equal(searchVenues('Rams')[0].id,'inglewood');
  assert.equal(searchVenues('Jets')[0].id,'meadowlands');
  assert.equal(searchVenues('Inglewood')[0].id,'inglewood');
  assert.equal(searchVenues('Reliant')[0].id,'hou');
});
test('selected venue preserves an empty date and lists matching games',()=>{
  const rows=[{id:'a',date:'2026-12-13',home:'LA',away:'KC'},
    {id:'b',date:'2026-12-13',home:'LAC',away:'SEA'},
    {id:'c',date:'2026-12-13',home:'NYG',away:'DAL'}];
  assert.deepEqual(gamesAtVenue(rows,'inglewood','2026-12-13').map(g=>g.id),['a','b']);
  assert.deepEqual(gamesAtVenue(rows,'inglewood','2026-12-14'),[]);
});
