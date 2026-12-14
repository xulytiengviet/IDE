'use strict';
function inspect(raw){
  if(typeof raw!=="string"||raw.length>1000000)throw Error("E_INPUT: expected text <= 1M UTF-16 units");
  if(/[\uD800-\uDFFF]/u.test(raw))throw Error("E_UNICODE: unpaired surrogate");
  const cp=[...raw], offsets=[0];for(const c of cp)offsets.push(offsets[offsets.length-1]+c.length);
  const span=(a,b)=>{let p=offsets.indexOf(a),q=offsets.indexOf(b);if(p<0||q<0)throw Error("E_OFFSET");return {start:p,end:q,text:raw.slice(a,b)}};
  const tokens=[];for(const m of raw.matchAll(/[\p{L}\p{M}]+|\p{N}+|[^\s]/gu))tokens.push(span(m.index,m.index+m[0].length));
  return {schema:"viide.text/1",raw,nfc:raw.normalize("NFC"),offsetUnit:"unicode-code-point",codePoints:cp.length,utf16Units:raw.length,tokens,tokenPolicy:"orthographic units; not lexical word segmentation"};
}

function execute(task,raw,options={}){
  if(!task||!/^VI-\d{3}$/.test(task.id))throw Error("E_TASK");
  const doc=inspect(raw);
  const result=(output,limitations=[])=>({schema:"viide.result/1",taskId:task.id,status:"ok",engine:"viide-baseline/0.1.0",method:task.method,input:doc,options,output,limitations});
  if(task.status!=="baseline")return {schema:"viide.result/1",taskId:task.id,status:"unsupported",engine:null,input:doc,output:null,limitations:["No registered implementation"]};
  const spans=(segments)=>segments.map(s=>({start:[...raw.slice(0,s.index)].length,end:[...raw.slice(0,s.index+s.segment.length)].length,text:s.segment}));
  switch(task.method){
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
module.exports={inspect,execute,spanF1};
