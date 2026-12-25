import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, reconcile, reportCSV, LIMITS } from './reconcile.mjs';
const header = 'reference,currency,amount\n';
const ledger = (rows='') => header+rows;
test('CSV: quoted commas, escaped quotes, embedded newline, trailing empty field, CRLF and BOM', () => {
  assert.deepEqual(parseCSV('\uFEFFa,b,c\r\n"x,y","g""h","z\nq"\r\na,b,\r\n'),[['a','b','c'],['x,y','g"h','z\nq'],['a','b','']]);
  assert.deepEqual(parseCSV(''),[]);
  assert.deepEqual(parseCSV('""'),[['']]);
  assert.deepEqual(parseCSV('a,'),[['a','']]);
});
test('strict parsing rejects malformed CSV without including values', () => {
  for (const csv of ['a"b','"x"y','"xy','x\ry','a\0b']) assert.throws(()=>parseCSV(csv),/CSV:/u);
  assert.throws(()=>parseCSV('x'.repeat(LIMITS.field+1)),/field too long/u);
  assert.throws(()=>parseCSV('a,'.repeat(LIMITS.columns)+'z'),/too many columns/u);
  assert.throws(()=>parseCSV('a\n'.repeat(LIMITS.rows+1)),/too many records/u);
  assert.throws(()=>parseCSV('x'.repeat(LIMITS.bytes+1)),/byte limit/u);
});
test('matches exactly at fixed two decimal scale, including credits', () => {
  const result = reconcile(ledger('A,USD,0.1\nB,USD,-12.3\nC,CAD,-0'),ledger('A,USD,0.10\nB,USD,-12.30\nC,CAD,0.0'));
  assert.deepEqual(result.summary,{matched:3,mismatch:0,missingActual:0,missingExpected:0,ambiguous:0,total:3});
  assert.deepEqual(result.rows.map(x=>x.difference),['0.00','0.00','0.00']);
  assert.deepEqual(result.totals,[{currency:'CAD',expected:'0.00',actual:'0.00',difference:'0.00',unresolvedGroups:0},{currency:'USD',expected:'-12.20',actual:'-12.20',difference:'0.00',unresolvedGroups:0}]);
});
test('BigInt exact beyond JS safe integer',()=> {
  const r=reconcile(ledger('A,USD,999999999999999999.99'),ledger('A,USD,999999999999999999.98'));
  assert.equal(r.rows[0].difference,'-0.01');
  assert.equal(r.rows[0].expected,'999999999999999999.99');
});
test('reference+currency groups, missing sides, mismatch, sorted currency totals', () => {
  const r=reconcile(ledger('A,USD,10.00\nB,EUR,1.00\nC,USD,2.00'),ledger('A,USD,9.95\nB,USD,1.00\nD,USD,-2.00'));
  assert.deepEqual(r.rows.map(x=>[x.reference,x.currency,x.status,x.expected,x.actual,x.difference]),
    [['A','USD','mismatch','10.00','9.95','-0.05'],['B','EUR','missing_actual','1.00',null,'-1.00'],['C','USD','missing_actual','2.00',null,'-2.00'],['B','USD','missing_expected',null,'1.00','1.00'],['D','USD','missing_expected',null,'-2.00','-2.00']]);
  assert.deepEqual(r.summary,{matched:0,mismatch:1,missingActual:2,missingExpected:2,ambiguous:0,total:5});
  assert.deepEqual(r.totals,[{currency:'EUR',expected:'1.00',actual:'0.00',difference:'-1.00',unresolvedGroups:0},{currency:'USD',expected:'12.00',actual:'8.95',difference:'-3.05',unresolvedGroups:0}]);
});
test('duplicates always ambiguous, excluded from totals even identical amounts and missing counterpart',()=>{
  const r=reconcile(ledger('A,USD,3\nA,USD,3\nB,EUR,1\nB,EUR,2\nC,USD,4'),ledger('A,USD,6\nC,USD,3\nC,USD,1\nD,USD,3'));
  assert.deepEqual(r.summary,{matched:0,mismatch:0,missingActual:0,missingExpected:1,ambiguous:3,total:4});
  assert.deepEqual(r.rows.slice(0,3).map(x=>[x.status,x.expected,x.actual,x.difference,x.expectedCount,x.actualCount]),[['ambiguous',null,null,null,2,1],['ambiguous',null,null,null,2,0],['ambiguous',null,null,null,1,2]]);
  assert.deepEqual(r.totals,[{currency:'EUR',expected:'0.00',actual:'0.00',difference:'0.00',unresolvedGroups:1},{currency:'USD',expected:'0.00',actual:'3.00',difference:'3.00',unresolvedGroups:2}]);
});
test('ledger accepts reordered exact header; validates strict values and hides contents in errors',()=>{
  assert.equal(reconcile('currency,amount,reference\nUSD,3,x',ledger('x,USD,3')).summary.matched,1);
  for(const invalid of ['', 'reference,amount,amount\nx,3,3','reference,currency,amount,extra\nx,USD,3,d','Reference,currency,amount\nx,USD,3',ledger('x,usd,3'),ledger('x,US,3'),ledger('x,USD,1.001'),ledger('x,USD,1e2'),ledger('x,USD,+2'),ledger('x,USD,1000000000000000000'),ledger(' x,USD,3'),ledger('x,USD,\n'),ledger('x,USD,3,4'),ledger('x,USD,3\n\n'),ledger('SECRET_REF,USD,SECRET_AMOUNT')]){
    assert.throws(()=>reconcile(invalid,header),e=>e.message.startsWith('expected:')&&!/SECRET/u.test(e.message));
  }
});
test('empty ledgers with headers are valid',()=>assert.deepEqual(reconcile(header,header),{rows:[],summary:{matched:0,mismatch:0,missingActual:0,missingExpected:0,ambiguous:0,total:0},totals:[]}));
test('CSV neutralizes formulas in reference and preserves known numeric negative amounts',()=>{
  const r=reconcile(ledger('=A1,USD,-2\n+test,USD,0\n@id,USD,0\n-ref,USD,0\n"abc,def",EUR,2'),header);
  const parsed=parseCSV(reportCSV(r));
  assert.deepEqual(parsed.slice(1).map(x=>x[0]),["'=A1","'+test","'@id","'-ref",'abc,def']);
  assert.equal(parsed[1][3],'-2.00');
  assert.equal(parsed[1][4],'');
  assert.equal(parsed[1][5],'2.00');
});
