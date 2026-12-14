'use strict';
const vscode=require('vscode'),{tasks}=require('./catalog.json'),{inspect,execute}=require('./core.cjs');
function activate(context){
 const out=vscode.window.createOutputChannel('ViIDE NLP');
 const input=()=>{const e=vscode.window.activeTextEditor;if(!e)throw Error('Hãy mở văn bản tiếng Việt');return e.selection.isEmpty?e.document.getText():e.document.getText(e.selection);};
 const show=x=>{out.clear();out.appendLine(JSON.stringify(x,null,2));out.show(true);};
 const safe=fn=>async()=>{try{await fn()}catch(e){vscode.window.showErrorMessage(String(e.message))}};
 context.subscriptions.push(out,
 vscode.commands.registerCommand('viide.inspect',safe(()=>show(inspect(input())))),
 vscode.commands.registerCommand('viide.task',safe(async()=>{
   const group=await vscode.window.showQuickPick(['A','B','C','D','E','F','G','H','I'],{placeHolder:'Chọn miền NLP'});if(!group)return;
   const picked=await vscode.window.showQuickPick(tasks.filter(t=>t.group===group).map(t=>({label:t.id+' '+t.title,description:t.status==='baseline'?'Baseline':'Chưa triển khai',task:t})),{placeHolder:'Chọn tác vụ NLP'});if(!picked)return;
   if(picked.task.status!=='baseline'){vscode.window.showInformationMessage('Chưa có thuật toán: '+picked.task.id);return;}
   show(execute(picked.task,input()));
 })));
}
module.exports={activate};
