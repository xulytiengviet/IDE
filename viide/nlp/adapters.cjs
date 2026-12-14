'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
const {inspect}=require('./core.cjs');
const converterSha='8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708';
function convert(file,raw,mode='cqn'){
  const input=inspect(raw);
  if(!['cqn','cvn','cvss'].includes(mode))throw Error('E_MODE');
  file=path.resolve(file);
  const bytes=fs.readFileSync(file);
  if(crypto.createHash('sha256').update(bytes).digest('hex')!==converterSha)throw Error('E_CONVERTER_HASH');
  const Module=require('node:module'),m=new Module(file,module);m.filename=file;m.paths=[];m._compile(bytes.toString('utf8'),file);
  const api=m.exports;
  const self=api.selfTest();if(!self.ok||self.tests!==23)throw Error('E_CONVERTER_SELFTEST');
  const converted=api.convert(raw,mode);
  const code=mode==='cvn'?'cvn':'cvss';
  const candidateSource=mode==='cqn'?converted.cvss:raw;
  const candidates=[...candidateSource.matchAll(/\p{L}+/gu)].map(x=>api.inspectWord(x[0],code));
  return {schema:'viide.convert/1',input,mode,converted,candidates,converterSha,canonicalLossless:false};
}
function vCommand(root,verb,file){
  if(!['doctor','check','ast','convert','translate','run','fmt'].includes(verb))throw Error('E_V_COMMAND');
  root=path.resolve(root);
  const cli=path.join(root,'bin','v.mjs');
  const args=[cli,verb];if(verb!=='doctor'){if(!file)throw Error('E_FILE');args.push(path.resolve(file));}
  const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024,windowsHide:true,shell:false});
  if(r.error)throw r.error;
  return {schema:'viide.v/1',verb,status:r.status===0?'ok':'error',exitCode:r.status,stdout:r.stdout,stderr:r.stderr};
}
module.exports={convert,vCommand};
