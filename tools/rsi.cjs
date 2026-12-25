const {parseArgs}=require('node:util');
const {run}=require('./rsi/loop.cjs');
const verify=require('./rsi/verify.cjs');
async function main(){
  const str={type:'string'};
  const {values:v}=parseArgs({options:{out:str,live:str,rounds:str,verify:str}});
  if(v.verify){
    if(Object.keys(v).length>1)throw Error('--verify 单独使用');
    const state=verify(v.verify);console.log('记录与游戏回放核对一致',state);
    if(state.incomplete)process.exitCode=1;
    return;
  }
  if(!v.out)throw Error('用法 node tools/rsi.cjs --out 仓库外的新目录 [--rounds 2] [--live 60]');
  if(v.live!==undefined&&!/^(?:[1-9]|[1-5][0-9]|60)$/.test(v.live))throw Error('真实请求上限应为正整数，至多 60');
  const result=await run({dir:v.out,rounds:Number(v.rounds??2),live:Number(v.live??0)});
  console.log('记录与游戏回放核对一致',verify(v.out));
  if(result.incomplete)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=2});
