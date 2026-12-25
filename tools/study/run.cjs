const fs=require('node:fs'),path=require('node:path');
const {meter,trace}=require('../eval/provider.cjs');
const {writer,revision,proposalPrompt,logPrompt,validate,counters,hash}=require('../rsi/loop.cjs');
const {train,test,modules,sizes}=require('./design.cjs');
const {trial}=require('./trial.cjs');
const {analyze,shuffle}=require('./stats.cjs');

function menu(current,tried){
  const all={};
  function add(t){
    const p=[...new Set(t)].sort(),id=p.join('+');
    if(!tried.has(id)&&p.length<=3)all[id]=p;
  }
  for(const k of Object.keys(modules)){add([k]);add([...current,k]);}
  for(const pair of [['precision','custody'],['reply','source'],['action','boundary'],['candor','precision']])add(pair);
  return all;
}
const devView=rows=>rows.map(r=>({id:r.id,reply:r.on.text,move:r.on.move,issues:r.on.issues}));
const score=rows=>rows.filter(r=>r.on.ok).length;
function rank(rows){
  return [score(rows),-rows.filter(r=>!r.on.valid).length,-rows.reduce((n,r)=>n+r.on.issues.length,0)];
}
function best(list){
  return [...list].sort((a,b)=>{
    for(let i=0;i<3;i++)if(a.rank[i]!==b.rank[i])return b.rank[i]-a.rank[i];
    return a.round-b.round;
  })[0];
}
async function parallel(tasks,n,fn){
  let next=0;
  const out=[];
  await Promise.all(Array.from({length:Math.min(n,tasks.length)},async()=>{
    while(next<tasks.length){const i=next++;out[i]=await fn(tasks[i]);}
  }));
  return out;
}
async function run({dir,size='full',live=0,transport,resume=false}){
  if(!Object.hasOwn(sizes,size))throw Error('未知实验规模');
  const {rounds,questions,repeats,cap}=sizes[size];
  if(live&&live!==cap)throw Error('该规模的上限为 '+cap);

  const parent=fs.realpathSync(path.dirname(path.resolve(dir)));
  const root=fs.realpathSync(path.join(__dirname,'../..'));
  if(parent===root||parent.startsWith(root+path.sep))throw Error('请选择仓库外的目录');
  if(!resume)fs.mkdirSync(dir,{mode:0o700});
  if(fs.lstatSync(dir).isSymbolicLink())throw Error('请选择实际的实验目录');
  const prior=resume?fs.readFileSync(path.join(dir,'events.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line)):[];
  const restored=prior[0]?.config;
  if(resume&&(!restored||prior.at(-1).kind!=='proposal'||prior.at(-1).ok||prior.some(e=>e.kind==='freeze')))throw Error('仅支持在提案校验失败处接续');
  const save=(name,obj)=>fs.writeFileSync(path.join(dir,name),typeof obj==='string'?obj:JSON.stringify(obj,null,2),
    {flag:'wx',mode:0o600,flush:true});
  const emit=writer(dir,prior.length),traces=prior.flatMap(e=>e.usage?[e.usage]:e.result?.counts||[]),
    iterations=prior.filter(e=>e.kind==='round-end').map(e=>e.entry),runs=[];
  const consumed=counters(traces).calls;
  if(live&&consumed>=live)throw Error('没有剩余预算');
  const model=meter({live:live-consumed,transport,study:true});
  const items=test.slice(0,questions);
  const config={version:'ashford-abc/1',size,revision:restored?.revision??revision(),started:restored?.started??new Date().toISOString(),model:'deepseek-flash',
    live,train,modules,items,rounds,repeats,orderingSeed:751};
  if(resume){
    if(hash(config)!==hash(restored)||prior.at(-1).round!==iterations.length+1)throw Error('实验参数不匹配');
    for(let i=0;i<=iterations.length;i++){
      const rows=train.map(q=>prior.find(e=>e.result?.tag==='dev-'+i+'-'+q.id)?.result);
      if(!rows.every(Boolean))throw Error('开发题记录不完整');
      runs.push({round:i,policy:rows[0].policy,rows,rank:rank(rows)});
    }
    emit('resume',{round:iterations.length+1,consumed,revision:revision()});
  }else{
    save('manifest.json',config);
    emit('start',{config});
  }
  async function meta(prompt,input,sample,keys,kind,round,choices){
    for(let attempt=1;attempt<=2;attempt++){
      const t=trace();
      const ids=choices?Object.keys(choices):[];
      const simplified=choices&&(resume||attempt>1);
      const alias=Object.fromEntries(ids.map((k,i)=>['P'+(i+1),k]));
      const data=await model.complete(simplified?prompt+' 必须从给出的 options 中直接选择一个短编号，如 P1，不能自己组合。':prompt,
        simplified?{...input,options:alias}:input,sample,t);traces.push(t);
      if(simplified&&typeof data?.choice==='string'&&Object.hasOwn(alias,data.choice))data.choice=alias[data.choice];
      const ok=validate(data,keys)&&(!choices||Object.hasOwn(choices,data.choice));
      emit(kind,{round,attempt,ok,data:ok?data:null,usage:t});
      if(ok)return data;
    }
    throw Error('模型日志无效，停止实验并保留已有记录');
  }
  async function sample(item,policy,tag,memory=true,pair=false){
    const result=await trial(model,item,{policy,memory,pair,real:!!live},
      (arm,log)=>save(tag+'-'+arm+'.replay.json',log));
    result.tag=tag;
    traces.push(...result.counts);
    emit('trial',{result});
    return result;
  }
  async function develop(round,policy){
    const rows=await parallel(train,5,q=>sample(q,policy,'dev-'+round+'-'+q.id));
    if(round&&rows.some((s,i)=>s.start!==runs[0].rows[i].start))throw Error('开发场景起点不一致');
    const record={round,policy,rows,rank:rank(rows)};
    runs.push(record);
    return record;
  }
  const tried=new Set(iterations.map(r=>r.proposal.choice)),base=runs[0]??await develop(0,[]);
  let anchor=runs[iterations.at(-1)?.retained]??base;
  const first=iterations.length+1;
  for(let i=first;i<=rounds;i++){
    const start=traces.length-(i===first?prior.filter(e=>e.kind==='proposal'&&e.round===first).length:0),choices=menu(anchor.policy,tried);
    const input={baseline:anchor.policy,questions:train.map(t=>t.q),dev:devView(anchor.rows),
      catalog:modules,options:Object.keys(choices),
      feedback:iterations.map(x=>({choice:x.proposal.choice,passed:x.passed,issues:x.issues,next:x.log.next}))};
    const proposal=await meta(proposalPrompt,input,{choice:Object.keys(choices)[0],observation:'离线回归',hypothesis:'验证流程',risk:'不能代表实测'},
      ['choice','observation','hypothesis','risk'],'proposal',i,choices);
    tried.add(proposal.choice);
    const next=await develop(i,choices[proposal.choice]);
    const lost=next.rows.filter((r,k)=>!r.on.ok&&anchor.rows[k].on.ok).map(r=>r.id);
    const decision=next.rows.some(r=>!r.on.valid)?'incomplete':lost.length?'rollback':
      next.rank[0]>anchor.rank[0]?'review':'keep';
    const log=await meta(logPrompt,{round:i,proposal,decision,questions:input.questions,
      baseline:devView(anchor.rows),trial:devView(next.rows)},
      {result:'离线对比',limit:'仅模拟',next:'观察其他题目'},['result','limit','next'],'reflection',i);
    const entry={round:i,proposal,log,previous:anchor.round,passed:next.rank[0],lost,
      issues:next.rows.flatMap(r=>r.on.issues),decision,retained:decision==='review'?i:anchor.round,
      usage:counters(traces.slice(start)),ended:new Date().toISOString(),baseline:devView(anchor.rows),candidate:devView(next.rows)};
    if(decision==='review')anchor=next;
    iterations.push(entry);
    emit('round-end',{entry});save('round-'+i+'.json',entry);
    console.log('round',i,proposal.choice,next.rank[0],decision,'calls',counters(traces).calls);
  }
  // An exploratory challenger is still measured when the strict gate kept base.
  // Choose solely on development results, with earliest round as final tie-break.
  const chosen=anchor.round?anchor:best(runs.slice(1));
  const freeze={gate:anchor.round,challenger:chosen.round,policy:chosen.policy,testHash:hash(items),training:counters(traces)};
  save('freeze.json',freeze);emit('freeze',freeze);
  console.log('frozen',freeze.gate,freeze.challenger,freeze.policy);
  const tasks=[];
  for(const item of items)for(let rep=1;rep<=repeats;rep++)
    for(const memory of [false,true])for(const tuned of [false,true])tasks.push({item,rep,memory,tuned});
  let finished=0;
  const rows=await parallel(shuffle(tasks,config.orderingSeed),8,async({item,rep,memory,tuned})=>{
    const tag=[item.id,rep,+memory,+tuned].join('-');
    const row=await sample(item,tuned?chosen.policy:[],tag,memory,true);
    if(++finished%8===0)console.log('test',finished,'/',tasks.length,'calls',counters(traces).calls);
    return {...row,rep,tuned};
  });
  const stats=analyze(rows,items,repeats);
  const report={config,runs,iterations,freeze,rows,stats,usage:counters(traces),finished:new Date().toISOString()};
  save('report.json',report);emit('end',{usage:report.usage,stats});
  return report;
}
module.exports={run,best,menu};
