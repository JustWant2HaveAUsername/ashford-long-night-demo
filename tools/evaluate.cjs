const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {parseArgs}=require('node:util');
const {evaluate,compare}=require('./eval/runner.cjs');
const {html,labels}=require('./eval/report.cjs');
const root=path.resolve(__dirname,'..');
function revision(){
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',cwd:root,stdio:['ignore','pipe','ignore']}).trim();
  try{return git('rev-parse','HEAD')+(git('status','--porcelain')?'+dirty':'');}catch{return 'unknown';}
}
async function main(){
  const str={type:'string'},flag={type:'boolean'};
  const {values:v}=parseArgs({options:{split:str,case:str,repeat:str,out:str,live:str,prices:str,agents:flag,transcript:flag,list:flag,compare:str,help:flag}});
  if(v.help)return console.log('node tools/evaluate.cjs [--list] [--agents [--transcript]] [--case ID | --split dev|holdout|all] [--repeat 1..25] [--out NEW_DIR] [--compare BASE.json] [--live 1..60 [--prices MISS,HIT,OUTPUT]]');
  if(v.transcript&&(!v.agents||!v.out))throw Error('合成对话原文需要 --agents 和 --out');
  if(v.list)return (v.agents?require('./eval/agents.cjs').agents:require('./eval/cases.cjs')).forEach(c=>console.log(c.split,c.id,c.name));
  if(v.case&&v.split)throw Error('请选择单个场景或分组');
  const prices=v.prices?.split(',').map(x=>x.trim()?Number(x):NaN);
  if(v.live!==undefined&&!/^([1-9]|[1-5][0-9]|60)$/.test(v.live))throw Error('--live 指定 1 到 60 次模型请求上限');
  if(prices&&(!v.live||prices.length!==3||!prices.every(n=>Number.isFinite(n)&&n>=0)))throw Error('真实模式下按每百万 token 提供未命中、命中、输出三项价格');
  const baseline=v.compare&&JSON.parse(fs.readFileSync(v.compare,'utf8'));
  const rev=revision();
  if(v.out){
    const dest=path.resolve(v.out),parent=fs.realpathSync(path.dirname(dest));
    const here=path.join(parent,path.basename(dest));
    if(here===root||here.startsWith(root+path.sep))throw Error('报告请放在游戏仓库外');
    fs.mkdirSync(dest,{mode:0o700});
  }
  const {report,artifacts,transcript}=await evaluate({agents:v.agents,transcript:v.transcript,id:v.case,split:v.split,repeat:Number(v.repeat??1),
    live:Number(v.live??0),prices,baseline,saveFailures:!!v.out});
  Object.assign(report,{revision:rev,created:new Date().toISOString()});
  const s=report.summary;
  for(const t of report.tests){
    console.log(t.ok?'✓':'×',t.id,t.name);
    for(const c of t.checks)if(!c.ok)console.log('  ×',labels[c.category],c.note);
  }
  console.log('通过',s.passed+'/'+s.total,'步数',s.steps,'过门',s.doors,'问答',s.turns,'重写',s.rewrites,'回退',s.fallbacks);
  console.log('模拟调用',s.mockCalls,'真实调用',s.calls,'记忆关键词命中',s.recallHits+'/'+s.recallTests);
  if(v.agents)console.log('语义通过',s.semanticPassed+'/'+s.judged,'玩家和评审请求',s.playerCalls,s.judgeCalls);
  if(s.exhausted)console.log('已到预算上限，评测不完整');
  if(s.calls)console.log('真实通过轮数',s.onlineApproved+'/'+s.onlineTurns,'P50/P95 ms',s.p50ms,s.p95ms,
    '用量覆盖',s.metered+'/'+s.calls,'输入/输出 token',s.input,s.output,'估算总费/每次通过',s.cost,s.costPerApproval);
  if(s.passed!==s.total)process.exitCode=1;
  if(v.out){
    const save=(name,data)=>fs.writeFileSync(path.join(v.out,name),data,{mode:0o600,flag:'wx'});
    save('report.json',JSON.stringify(report,null,2));
    save('index.html',html(report,transcript));
    if(transcript)save('synthetic.json',JSON.stringify(transcript,null,2));
    for(const a of artifacts)save(a.name+'.replay.json',JSON.stringify(a.log));
    console.log('报告',path.resolve(v.out,'index.html'));
  }
  if(baseline){
    const diff=compare(baseline,report);
    console.log('与基线相比',JSON.stringify(diff));
    if(diff.regressed.length)process.exitCode=1;
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=2;});
