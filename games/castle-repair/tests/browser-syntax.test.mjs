import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('explicit browser fixtures parse before the slower browser workflow',()=>{
 for(const name of ['browser-blessings.mjs','browser-specials.mjs','browser-workshop.mjs','browser-journal.mjs']){
  const path=fileURLToPath(new URL('./'+name,import.meta.url));
  const result=spawnSync(process.execPath,['--check',path],{encoding:'utf8'});
  assert.equal(result.status,0,name+': '+result.stderr);
 }
});
