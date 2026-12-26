const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {run}=require('./dialogue/run.cjs');
const verify=require('./dialogue/verify.cjs');
async function main(){
  const s={type:'string'};
  const {values:v}=parseArgs({options:{out:s,verify:s,live:s,auto:{type:'boolean'},flash:{type:'boolean'}}});
  if(v.verify&&!v.live&&!v.out)return console.log(verify(v.verify));
  if(!v.out||v.verify||v.live!==undefined&&v.live!==(v.auto?'1400':'1100'))throw Error('使用 --out 仓库外新目录 [--auto --live 1400 | --live 1100] [--flash] 或 --verify 目录');
  const r=await run({dir:v.out,live:Number(v.live||0),dual:!v.flash,autonomous:!!v.auto});
  console.log(verify(v.out));
  fs.writeFileSync(path.join(v.out,'index.html'),require('./dialogue/report.cjs')(r),{mode:0o600,flag:'wx'});
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
