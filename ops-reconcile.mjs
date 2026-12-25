#!/usr/bin/env node
import { open, stat } from 'node:fs/promises';
import { TextDecoder } from 'node:util';
import { LIMITS, reconcile, reportCSV } from './reconcile.mjs';
const usage = 'Usage: ops-reconcile [--format json|csv] EXPECTED.csv ACTUAL.csv\n\nExit 0 = all matched; 1 = differences/ambiguous groups; 2 = input or usage error.\n';
async function readInput(path,label) {
  try {
    const info = await stat(path);
    if (!info.isFile()) throw new Error('not regular file');
    if (info.size > LIMITS.bytes) throw new Error('file too large');
    const file = await open(path,'r');
    try {
      const openedInfo = await file.stat();
      if (!openedInfo.isFile() || openedInfo.size > LIMITS.bytes) throw new Error('invalid file');
      // Bound the read even if a file grows after stat.
      const chunks = [];
      let total = 0;
      while (true) {
        const chunk = Buffer.allocUnsafe(Math.min(64 * 1024,LIMITS.bytes + 1 - total));
        const {bytesRead} = await file.read(chunk,0,chunk.length,null);
        if (!bytesRead) break;
        total += bytesRead;
        if(total > LIMITS.bytes) throw new Error('file too large');
        chunks.push(chunk.subarray(0,bytesRead));
      }
      return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,total));
    } finally { await file.close(); }
  } catch { throw new Error(label + ': expected a readable UTF-8 regular file within the size limit'); }
}
async function main(argv) {
  if (argv.length === 1 && ['--help','-h'].includes(argv[0])) { process.stdout.write(usage); return 0; }
  let format = 'json';
  const paths = [];
  for (let i=0;i<argv.length;i++) {
    if(argv[i] === '--') { paths.push(...argv.slice(i+1)); break; }
    if(argv[i] === '--format') {
      format = argv[++i];
      if(!['json','csv'].includes(format)) throw new Error('invalid --format');
    } else if(argv[i].startsWith('-')) throw new Error('unknown option');
    else paths.push(argv[i]);
  }
  if(paths.length !== 2) throw new Error('provide exactly two input files');
  const [expected,actual] = await Promise.all([readInput(paths[0],'expected'),readInput(paths[1],'actual')]);
  const result = reconcile(expected,actual);
  process.stdout.write(format === 'json' ? JSON.stringify(result,null,2)+'\n' : reportCSV(result));
  return result.summary.matched === result.summary.total ? 0 : 1;
}
try { process.exitCode = await main(process.argv.slice(2)); }
catch(error) { process.stderr.write('ops-reconcile: '+error.message+'\n'+usage); process.exitCode=2; }
