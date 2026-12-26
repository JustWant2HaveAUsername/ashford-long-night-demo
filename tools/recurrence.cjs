const fs=require('node:fs'),path=require('node:path');
const {parseArgs}=require('node:util');
const {run}=require('./recurrence/run.cjs');
async function main(){
  const str={type:'string'};
  const {values:v}=parseArgs({options:{out:str,verify:str,live:str,library:str}});
  if((!v.out===!v.verify)||v.verify&&(v.library||v.live)||v.live!==undefined&&v.live!=='2700')
    throw Error('使用 --out 仓库外新目录 [--library 上批经验库] [--live 2700] 或 --verify 批次目录');
  const dir=v.out||v.verify;
  if(v.out)await run({dir,live:Number(v.live||0),library:v.library});
  const r=await run({dir,verify:true});
  console.log('verified',r.scenes,r.usage,r.stats.control.repeat,r.stats.learn.repeat);
  if(v.out)fs.writeFileSync(path.join(dir,'index.html'),require('./recurrence/report.cjs')(r),{flag:'wx',mode:0o600});
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
