import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalInput,sha256,summarize,validateLine,validateScenario} from '../src/run-core.js';

test('canonical input and SHA-256 preserve field order and ignore object insertion order',async()=>{
  const a={home:'KC',away:'LA',venueId:'inglewood',kickoff:'2026-12-05T20:00:00Z',cutoff:'2026-12-04T00:00:00Z',neutral:false};
  const b={neutral:false,cutoff:a.cutoff,kickoff:a.kickoff,venueId:a.venueId,away:a.away,home:a.home};
  assert.equal(canonicalInput(a,[[20,24,.5]]),canonicalInput(b,[[20,24,.5]]));
  assert.equal((await sha256(canonicalInput(a,[]))).length,64);
});
test('scenario and half-point inputs reject invalid roles, cutoff and lines',()=>{
  const good={home:'KC',away:'LA',venueId:'inglewood',kickoff:'2026-12-05T20:00:00Z',cutoff:'2026-12-04T00:00:00Z',neutral:false};
  assert.deepEqual(validateScenario(good,Date.parse('2026-12-04T00:00:00Z')),[]);
  assert.match(validateScenario({...good,away:'KC'},Date.parse(good.cutoff)).join(),/different/);
  assert.match(validateScenario({...good,home:'BOS'},Date.parse(good.cutoff)).join(),/NFL/);
  assert.match(validateScenario({...good,kickoff:'2026-12-03T20:00:00Z'},Date.parse(good.cutoff)).join(),/after cutoff/);
  assert.match(validateScenario({...good,hypothetical:true,kickoff:'2027-02-01T20:00:00Z'},Date.parse(good.cutoff)).join(),/supported 2026/);
  assert.equal(validateLine(-3.5,'spread'),-7);
  assert.equal(validateLine(44,'total'),88);
  assert.throws(()=>validateLine(-3.25,'spread'));
  assert.throws(()=>validateLine(-1,'total'));
});
test('histogram summary uses exact counts, weighted intervals and independent settlement',()=>{
  const h=[[20,24,2],[20,23,1],[20,22,1],[24,24,1]];
  const s=summarize(h,-3,44);
  assert.equal(s.n,5);
  assert.deepEqual(s.counts.win,[4,1,0]);
  assert.deepEqual(s.counts.ats,[2,1,2]);
  assert.deepEqual(s.counts.total,[1,2,2]);
  assert.equal(s.expectedHome,23.4);
  assert.deepEqual(s.margin80,[0,4]);
  assert.equal(s.homeWin95.length,2);
  assert.equal(s.scoreRows.length,4);
  assert.notDeepEqual(s.counts.ats,summarize(h,0,44).counts.ats);
});
