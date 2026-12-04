import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

test('pinned historical report matches the current model and archive',()=>{
  const saved=JSON.parse(readFileSync(new URL('../verification/backtest.json',import.meta.url)));
  const current=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/backtest.mjs',import.meta.url))],{encoding:'utf8'}));
  assert.deepEqual(current,saved);
  const archive=readFileSync(new URL('../data/backtest-finals.json',import.meta.url),'utf8').replace(/\r\n/g,'\n');
  assert.equal(saved.archiveHash,createHash('sha256').update(archive).digest('hex'));
  assert.equal(saved.evaluation.eligible,335);
  assert.deepEqual(saved.evaluation.gates,{sampleAtLeast500:false,homeWinECELessThan005:false,pointInTimeInputs:false});
});
