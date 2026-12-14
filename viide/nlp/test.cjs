'use strict';
const {tasks}=require('./catalog.json');
const {inspect,execute,spanF1,pipeline}=require('./core.cjs');
function runTests(tasks,inspect,execute,spanF1){
  let count=0;function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw Error("Test failed "+JSON.stringify([a,b]));count++;}
  const by=n=>tasks[n-1];eq(tasks.length,1500);eq(tasks.map(t=>t.number),Array.from({length:1500},(_,i)=>i+1));eq(tasks.filter(t=>t.status==="baseline").length,8);
  eq(inspect("a\u0301😀").nfc,"á😀");eq(inspect("a\u0301😀").tokens[1].start,2);eq(inspect("😀 Việt").tokens[1].start,2);eq(execute(by(7),"a\u0301").output.text,"á");eq(execute(by(8),"Xin chào !").output.text,"Xin chào!");eq(execute(by(9),"VIỆT").output.text,"việt");eq(execute(by(9),"việt",{mode:"upper"}).output.text,"VIỆT");eq(execute(by(32),"Tôi học. Bạn đọc.").output.spans.length,2);eq(execute(by(36),"Đoạn 1\n\nĐoạn 2").output.spans.length,2);eq(execute(by(221),"Việt Nam Việt").output.items[0],{text:"việt",count:2});eq(execute(by(61),"Tôi học").status,"unsupported");eq(spanF1([{start:0,end:2}],[{start:0,end:2},{start:3,end:4}]).f1,2/3);
  for(const [input,task,opt] of [[null,7,{}],["\ud800",7,{}],["abc",9,{mode:"bad"}],["abc",221,{top:0}]]){let fail=false;try{execute(by(task),input,opt)}catch{fail=true}eq(fail,true);}
  for(const task of tasks){const out=execute(task,"Tiếng Việt",{reference:"Tiếng Việt"});eq(out.status,task.status==="baseline"?"ok":"unsupported");}
  return count;
}
console.log('PASS '+runTests(tasks,inspect,execute,spanF1)+' assertions');

const assert=require('node:assert/strict');
assert.equal(pipeline(tasks,[{id:'VI-007'},{id:'VI-009',options:{mode:'upper'}}],'a\u0301').output.text,'Á');
assert.equal(pipeline(tasks,[{id:'VI-061'}],'abc').status,'unsupported');
assert.equal(pipeline(tasks,[{id:'VI-032'},{id:'VI-009'}],'abc').status,'incompatible');
assert.equal(inspect('😀 tiếng').tokens[1].start,2);
assert.equal(inspect('😀 tiếng').codePoints,7);
assert.throws(()=>pipeline(tasks,[],'abc'));
console.log('PASS 6 pipeline/offset assertions');

assert.equal(new Set(tasks.map(t=>t.id)).size,1500);
assert.equal(tasks[500].sourceNumber,1);
assert.equal(tasks[1499].sourceNumber,1000);
assert.equal(execute(tasks[754],'tôi học',{reference:'tôi đọc'}).output.rate,0.5);
assert.equal(execute(tasks[755],'a',{reference:'á'}).output.rate,1);
assert.throws(()=>execute(tasks[754],'abc'));
assert.equal(execute(tasks[1499],'abc').status,'unsupported');
console.log('PASS 7 catalog/metric assertions');
