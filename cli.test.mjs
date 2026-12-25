import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const bin=fileURLToPath(new URL('./ops-reconcile.mjs',import.meta.url));
const run=(args)=>spawnSync(process.execPath,[bin,...args],{encoding:'utf8'});
test('CLI: real file paths, JSON and CSV, exit semantics, no echo of file contents in errors',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ops-reconcile-'));
  try{
    const e=join(dir,'expected.csv'),a=join(dir,'actual.csv');
    const header='reference,currency,amount\n';
    writeFileSync(e,header+'ORDER-001,USD,10\n');
    writeFileSync(a,header+'ORDER-001,USD,10.00\n');
    let p=run([e,a]); assert.equal(p.status,0,p.stderr); assert.equal(JSON.parse(p.stdout).summary.matched,1);
    writeFileSync(a,header+'ORDER-001,USD,9.99\n');
    p=run(['--format','csv',e,a]); assert.equal(p.status,1,p.stderr); assert.match(p.stdout,/mismatch/u); assert.match(p.stdout,/-0.01/u);
    writeFileSync(a,header+'PRIVATE_ROW_VALUE,USD,PRIVATE_AMOUNT\n');
    p=run([e,a]); assert.equal(p.status,2);assert.equal(p.stdout,'');assert.doesNotMatch(p.stderr,/PRIVATE_/u);
    writeFileSync(a,Buffer.from([0xff,0xfe,0xfd]));
    p=run([e,a]);assert.equal(p.status,2);assert.match(p.stderr,/UTF-8/u);
    p=run([e,join(dir,'missing.csv')]);assert.equal(p.status,2);
    p=run(['--format','bad',e,a]);assert.equal(p.status,2);
    p=run(['--help']);assert.equal(p.status,0);assert.match(p.stdout,/Usage:/u);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
