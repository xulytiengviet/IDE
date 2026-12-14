#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),{tasks}=require('./catalog.json'),{inspect,execute,pipeline}=require('./core.cjs'),{convert,vCommand}=require('./adapters.cjs');
try{
  const [cmd,...args]=process.argv.slice(2);
  const read=f=>fs.readFileSync(f&&f!=='-'?f:0,'utf8');
  let out;
  switch(cmd){
    case 'list':out=tasks.filter(t=>!args[0]||t.group===args[0]);break;
    case 'inspect':out=inspect(read(args[0]));break;
    case 'run':{const task=tasks.find(t=>t.id===args[0]);out=execute(task,read(args[1]),args[2]?JSON.parse(args[2]):{});break;}
    case 'pipeline':out=pipeline(tasks,JSON.parse(fs.readFileSync(args[0],'utf8')),read(args[1]));break;
    case 'convert':out=convert(args[0],read(args[2]),args[1]);break;
    case 'v':out=vCommand(args[0],args[1],args[2]);break;
    default:throw Error('Usage: list [A-I] | pipeline steps.json [file|-] | inspect [file|-] | run VI-007 [file|-] [options JSON] | convert converter.js cqn|cvn|cvss [file|-] | v trusted-V-root doctor|check|ast|convert|translate|run|fmt [file]');
  }
  console.log(JSON.stringify(out,null,2));
  if(out.status==='unsupported'||out.status==='incompatible')process.exitCode=3;
  if(out.status==='error')process.exitCode=1;
}catch(e){console.error(JSON.stringify({status:'error',error:String(e.message)}));process.exitCode=1;}
