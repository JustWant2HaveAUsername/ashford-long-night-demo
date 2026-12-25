const {parseArgs}=require('node:util');
const {run}=require('./study/run.cjs');
async function main(){
  const str={type:'string'};
  const {values:v}=parseArgs({options:{out:str,size:str,live:str}});
  if(!v.out)throw Error('node tools/study.cjs --out 仓库外的新目录 [--size pilot|full] [--live 400|900]');
  if(v.live!==undefined&&!['400','900'].includes(v.live))throw Error('请求上限与实验规模不匹配');
  const r=await run({dir:v.out,size:v.size,live:Number(v.live??0)});
  console.log(r.stats,r.usage);
}
main().catch(err=>{console.error(err.message);process.exitCode=1});
