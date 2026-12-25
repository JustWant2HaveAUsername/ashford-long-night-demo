const {parseArgs}=require('node:util');
const {run}=require('./study/run.cjs');
async function main(){
  const str={type:'string'};
  const {values:v}=parseArgs({options:{resume:{type:'boolean'},out:str,size:str,live:str}});
  if(!v.out)throw Error('node tools/study.cjs --out 仓库外的新目录 [--size pilot|full] [--live 400|900]');
  if(v.live!==undefined&&!['400','900'].includes(v.live))throw Error('请求上限与实验规模不匹配');
  const r=await run({dir:v.out,resume:v.resume,size:v.size,live:Number(v.live??0)});
  const fs=require('node:fs'),path=require('node:path');
  fs.writeFileSync(path.join(v.out,'index.html'),require('./study/report.cjs')(r),{flag:'wx',mode:0o600});
  fs.writeFileSync(path.join(v.out,'audit.json'),JSON.stringify(require('./study/audit.cjs')(r),null,2),{flag:'wx',mode:0o600});
  console.log(require('./study/verify.cjs')(v.out),r.stats,r.usage);
}
main().catch(err=>{console.error(err.message);process.exitCode=1});
