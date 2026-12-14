'use strict';
function inspect(raw){
  if(typeof raw!=="string"||raw.length>1000000)throw Error("E_INPUT: expected text <= 1M UTF-16 units");
  if(/[\uD800-\uDFFF]/u.test(raw))throw Error("E_UNICODE: unpaired surrogate");
  const offsets=offsetsFor(raw);
  const span=(a,b)=>{let p=offsets[a],q=offsets[b];if(p===undefined||q===undefined||p===0xffffffff||q===0xffffffff)throw Error("E_OFFSET");return {start:p,end:q,text:raw.slice(a,b)}};
  const tokens=[];for(const m of raw.matchAll(/[\p{L}\p{M}]+|\p{N}+|[^\s]/gu))tokens.push(span(m.index,m.index+m[0].length));
  return {schema:"viide.text/1",raw,nfc:raw.normalize("NFC"),offsetUnit:"unicode-code-point",codePoints:offsets[raw.length],utf16Units:raw.length,tokens,tokenPolicy:"orthographic units; not lexical word segmentation"};
}

function execute(task,raw,options={}){
  if(!task||!/^VI-\d{3,}$/.test(task.id))throw Error("E_TASK");
  const doc=inspect(raw);
  const result=(output,limitations=[])=>({schema:"viide.result/1",taskId:task.id,status:"ok",engine:"viide-baseline/0.1.1",method:task.method,input:doc,options,output,limitations});
  if(task.status!=="baseline")return {schema:"viide.result/1",taskId:task.id,status:"unsupported",engine:null,input:doc,output:null,limitations:["No registered implementation"]};
  const offsets=offsetsFor(raw);const spans=(segments)=>segments.map(s=>({start:offsets[s.index],end:offsets[s.index+s.segment.length],text:s.segment}));
  switch(task.method){
    case "asr-wer":case "asr-cer":return result(errorRate(options.reference,raw,task.method==="asr-wer"?"wer":"cer"),["Transcript evaluation only; no ASR inference"]);
    case "unicode-nfc":return result({text:doc.nfc});
    case "punctuation-spacing":return result({text:raw.replace(/[ \t]+([,;:!?])/gu,"$1")},["Only horizontal whitespace preceding , ; : ! ?; no semantic punctuation inference"]);
    case "case-normalization":{const mode=options.mode??"lower";if(!["lower","upper"].includes(mode))throw Error("E_MODE");return result({text:mode==="lower"?raw.toLocaleLowerCase("vi"):raw.toLocaleUpperCase("vi")},["Case transformation, not restoration of proper names"]);}
    case "sentence-segmentation-intl":return result({spans:spans([...new Intl.Segmenter("vi",{granularity:"sentence"}).segment(raw)])},["ICU sentence boundary baseline; no domain-specific model"]);
    case "paragraph-segmentation":{const seg=[];for(const m of raw.matchAll(/(?:[^\r\n]|\r?\n(?![ \t]*\r?\n))+/g)){if(m[0].trim())seg.push({index:m.index,segment:m[0]});}return result({spans:spans(seg)},["Blank-line heuristic"]);}
    case "keyword-frequency":{const n=options.top??10;if(!Number.isInteger(n)||n<1||n>100)throw Error("E_TOP");const freq=new Map;for(const t of doc.tokens){if(!/^\p{L}[\p{L}\p{M}]*$/u.test(t.text))continue;const k=t.text.normalize("NFC").toLocaleLowerCase("vi");freq.set(k,(freq.get(k)||0)+1);}return result({items:[...freq].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).slice(0,n).map(([text,count])=>({text,count}))},["Frequency of orthographic units; not semantic keyword extraction"]); }
    default:throw Error("E_ENGINE");
  }
}

function spanF1(gold,predicted){
  const key=s=>{if(!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<0||s.end<=s.start)throw Error("E_SPAN");return JSON.stringify([s.start,s.end,s.label??null]);};
  const g=new Set(gold.map(key)),p=new Set(predicted.map(key));let tp=0;for(const k of p)if(g.has(k))tp++;const precision=p.size?tp/p.size:0,recall=g.size?tp/g.size:0;
  return {tp,fp:p.size-tp,fn:g.size-tp,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0};
}
function offsetsFor(raw){const map=new Uint32Array(raw.length+1);map.fill(0xffffffff);let u=0,p=0;map[0]=0;for(const c of raw){u+=c.length;map[u]=++p;}return map;}
function pipeline(tasks,steps,raw){
  if(!Array.isArray(steps)||steps.length<1||steps.length>16)throw Error("E_PIPELINE_LENGTH");
  const input=inspect(raw);const stages=[];let current=raw;
  for(let i=0;i<steps.length;i++){
    const step=steps[i];if(!step||typeof step.id!=="string")throw Error("E_PIPELINE_STEP");
    const task=tasks.find(t=>t.id===step.id);
    const stage=execute(task,current,step.options??{});
    stages.push(stage);
    if(stage.status!=="ok")return {schema:"viide.pipeline/1",status:"unsupported",input,stages,failedAt:i,output:null};
    if(i<steps.length-1){
      if(typeof stage.output.text!=="string")return {schema:"viide.pipeline/1",status:"incompatible",input,stages,failedAt:i,output:null};
      current=stage.output.text;
    }
  }
  return {schema:"viide.pipeline/1",status:"ok",input,stages,output:stages[stages.length-1].output,offsetPolicy:"Each stage offsets its own input; no implicit cross-stage alignment"};
}
function errorRate(reference,hypothesis,mode){
 if(typeof reference!=="string")throw Error("E_REFERENCE: provide options.reference");inspect(reference);
 const tokenize=s=>mode==="wer"?s.normalize("NFC").trim().split(/\s+/u).filter(Boolean):[...s.normalize("NFC")];
 const a=tokenize(reference),b=tokenize(hypothesis);if(!a.length)throw Error("E_EMPTY_REFERENCE");if((a.length+1)*(b.length+1)>2000000)throw Error("E_METRIC_LIMIT");
 let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(prev[j]+1,next[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=next;}
 return {metric:mode.toUpperCase(),edits:prev[b.length],referenceUnits:a.length,hypothesisUnits:b.length,rate:prev[b.length]/a.length,normalization:"NFC; case and punctuation retained",unit:mode==="wer"?"whitespace-delimited units, not lexical Vietnamese words":"Unicode code points including whitespace"};
}
const api={inspect,execute,spanF1,pipeline,errorRate};
if(typeof module==="object"&&module.exports)module.exports=api;else globalThis.ViIDECore=Object.freeze(api);
