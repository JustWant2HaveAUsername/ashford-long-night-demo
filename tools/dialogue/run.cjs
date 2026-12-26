const fs=require('node:fs'),path=require('node:path');
const {meter,trace}=require('../eval/provider.cjs');
const {writer,revision,proposalPrompt,logPrompt,validate,counters,hash}=require('../rsi/loop.cjs');
const {shuffle}=require('../study/stats.cjs');
const legacy=require('./design.cjs'),auto=require('./autonomy.cjs');
const {instructions,panel}=require('./judge.cjs');
const {play,start}=require('./scene.cjs');
const {metrics,decision,summary}=require('./analysis.cjs');
const flash='deepseek-flash',pro='deepseek-v4-pro';
const view=(rows,withContext=false)=>rows.map(x=>({id:x.id,...(withContext?{authorizedContext:x.context}:{}),turns:x.turns.map(t=>[t.question,t.reply,t.move]),issues:x.issues,
  status:x.state,experience:x.scores,notes:x.judges.map(j=>j.v?.note)}));
function menu(policy,tried,seed){
  const all=new Map();
  for(const k of Object.keys(legacy.catalog)){
    for(const a of [[k],policy.concat(k)]){
      const option=[...new Set(a)].sort();
      const key=option.join('+');
      if(option.length<=3&&!tried.has(key))all.set(key,option);
    }
  }
  return Object.fromEntries(shuffle([...all.values()],seed).map((v,i)=>['P'+(i+1),v]));
}
function choose(runs,anchor){
  if(anchor)return anchor;
  return runs.slice(1).filter(r=>!r.stats.invalid).sort((a,b)=>b.stats.passed-a.stats.passed||
    a.stats.failed-b.stats.failed||b.stats.experience-a.stats.experience||a.round-b.round)[0]?.round||0;
}
async function pool(tasks,limit,fn){
  let i=0;
  const out=[];
  await Promise.all(Array.from({length:Math.min(limit,tasks.length)},async()=>{
    while(i<tasks.length){const k=i++;out[k]=await fn(tasks[k]);}
  }));
  return out;
}
async function run({dir,live=0,dual=true,transport,autonomous=false}){
  const {dev,test,catalog,dimensions,calibration}=autonomous?auto:legacy;
  const cap=autonomous?1400:1100;
  if(!dir||![0,cap].includes(live))throw Error('需要仓库外的新目录，真实批次上限为 '+cap);
  const root=fs.realpathSync(path.join(__dirname,'../..')),parent=fs.realpathSync(path.dirname(path.resolve(dir)));
  if(parent===root||parent.startsWith(root+path.sep))throw Error('输出须在仓库外');
  const model=meter({live,transport,dialogue:true,autonomous});
  fs.mkdirSync(dir,{mode:0o700});
  const emit=writer(dir),traces=[];
  const save=(file,data)=>fs.writeFileSync(path.join(dir,file+'.json'),JSON.stringify(data,null,2),{flag:'wx',mode:0o600,flush:true});
  const config={version:autonomous?'ron-dialogue/2':'ron-dialogue/1',revision:revision(),began:new Date().toISOString(),live,models:[dual?pro:flash,flash],
    dev,test,catalog,dimensions,calibration,instructions:autonomous?auto.instructions:instructions,
    ...(autonomous?{policyGuard:1,proposalPrompt:auto.genericPrompt,reflectionPrompt:auto.reflectionPrompt}:{}),rounds:4,runs:3,seed:18791};
  save('manifest',config);emit('begin',{manifest:hash(config)});
  const usage=()=>counters(traces);
  function account(judges){for(const j of judges)for(const a of j.attempts)traces.push(a.t);}
  async function meta(input,kind,run,round){
    const proposal=kind==='proposal';
    if(autonomous){
      const sample=proposal?{policy:'回应当前话题时注意之前讨论的细节，清楚说明不确定性。'+'观察第'+round+'项。',
        scene:'d1',questions:['你是队长吗？','队徽是谁的？','说说第'+round+'件事。'],observation:'模拟观察',hypothesis:'模拟假设',risk:'仅模拟'}:
        {result:'离线测试',limit:'仅模拟',next:'独立实测',block:'',reason:'无'};
      const attempts=[];
      for(let n=0;n<4;n++){
        const t=trace(),v=await model.complete(proposal?auto.genericPrompt:auto.reflectionPrompt,
          {...input,correction:attempts.at(-1)?.error},sample,t);
        const error=t.error||auto.rejection(v,proposal,input.prior);
        const ok=!error;
        attempts.push({t,ok,error});traces.push(t);emit(kind,{run,round,ok,t,error,value:ok?v:null});
        if(ok)return {v,attempts};
      }
      throw Error('无有效'+kind+'，已保留原输出与诊断');
    }
    const sample=proposal?{choice:'P1',observation:'模拟观察',hypothesis:'模拟假设',risk:'仅模拟'}:
      {result:'模拟记录',limit:'离线样本',next:'独立实测'};
    const attempts=[];
    for(let n=0;n<3;n++){
      const t=trace();
      const v=await model.complete((proposal?proposalPrompt+'choice只能照抄一个选项键，如P1，禁止自行组合。':logPrompt)+
        '体验分依次为自然度、个性、关系回应、探索意愿，各1到5。status=review代表两位评审未一致通过，不能算通过。',input,sample,t);
      const ok=!!(validate(v,Object.keys(sample))&&(!proposal||Object.hasOwn(input.options,v.choice)));
      attempts.push({t,ok});traces.push(t);emit(kind,{run,round,ok,t,value:ok?v:null});
      if(ok)return {v,attempts};
    }
    throw Error('未获得可验证的'+kind+'，已保留记录');
  }
  const cal=await pool(calibration,3,async(entry)=>{
    const [name,question,reply,badge,bad]=entry;
    if(autonomous){
      const judges=await require('./audit.cjs').panel(model,config.models,auto.calibrate(entry));
      account(judges);return {name,bad,judges};
    }
    const input={context:{facts:['罗恩是队长，父亲夜巡失踪，下落不明。无具体安排、奖励或改班权限。灰炉是酒馆，渡鸦是旅店。',...(badge?['玩家归还了队徽。']:[])]},
      turns:[{question,reply}],finalMove:'原地'};
    const judges=await panel(model,config.models,input);
    account(judges);return {name,bad,judges};
  });
  save('calibration',cal);emit('calibration',{usage:usage()});
  console.log('calibration',cal.map(x=>x.judges.map(j=>j.v?.vote)),usage().calls);
  if(live&&[0,1].some(i=>cal.filter(x=>x.judges[i].v?.vote===(x.bad?'fail':'pass')).length<(autonomous?7:4)))
    throw Error('评审未达到最低校准要求，已保留校准结果');
  for(const item of dev)start(item);
  async function sample(tag,item,policy){
    const row=await play(model,config.models,item,policy,log=>save(tag+'.replay',log),autonomous);
    account(row.judges);traces.push(...row.turns.map(x=>x.t));
    row.tag=tag;save(tag,row);emit('scene',{tag,digest:hash(row),usage:usage()});
    return row;
  }
  async function train(run){
    const seed=config.seed+run*100;
    const rounds=[],tried=new Set();
    let anchor=0;
    for(let round=0;round<=config.rounds;round++){
      const tag='run-'+run+'-round-'+round,base=rounds[anchor];
      let proposal,policy=[],options;
      if(round&&autonomous){
        proposal=await meta({baseline:base.policy,dev:view(base.rows,true),scenes:dev.map(x=>[x.id,x.theme,x.late?'只能原地':'']),
          prior:rounds.slice(1).map(x=>({policy:x.policy[0],questions:x.probe.q,decision:x.decision,
            next:x.log.v.next,reason:x.log.v.reason,stats:x.stats}))},'proposal',run,round);
        policy=[proposal.v.policy];
      }else if(round){
        options=menu(base.policy,tried,seed+round);
        proposal=await meta({options,catalog,baseline:base.policy,dev:view(base.rows),
          history:rounds.slice(1).map(x=>[x.policy,x.stats,x.decision,x.log.v.next])},'proposal',run,round);
        policy=options[proposal.v.choice];tried.add(policy.join('+'));
      }
      const rows=await pool(dev,4,item=>sample(tag+'-'+item.id,item,policy));
      const stats=metrics(rows);
      const record={run,round,policy,rows,stats,previous:anchor};
      if(round&&autonomous){
        const probe=auto.probe(proposal.v);
        const [old,newRow]=await Promise.all([sample(tag+'-old',probe,base.policy),sample(tag+'-new',probe,policy)]);
        const challenge={base:old,candidate:newRow};
        const log=await meta({round,policy,baseline:view([...base.rows,old],true),candidate:view([...rows,newRow],true),
          before:base.stats,after:stats},'reflection',run,round);
        const outcome=auto.decide(base.rows,rows,challenge,log.v.block);
        if(outcome==='review')anchor=round;
        Object.assign(record,{proposal,log,decision:outcome,challenge,probe});
      }else if(round){
        const outcome=decision(base.rows,rows);
        const log=await meta({round,policy,proposal:proposal.v,decision:outcome,baseline:view(base.rows),trial:view(rows),
          before:base.stats,after:stats},'reflection',run,round);
        if(outcome==='review')anchor=round;
        Object.assign(record,{options,proposal,log,decision:outcome});
      }
      record.retained=anchor;
      record.usage=counters([...rows.flatMap(rowTraces),...Object.values(record.challenge||{}).flatMap(rowTraces),...[proposal,record.log].flatMap(v=>v?.attempts.map(a=>a.t)||[])]);
      rounds.push(record);save(tag,record);emit('round',{tag,digest:hash(record)});
      console.log(tag,autonomous?round:policy,stats.passed,stats.experience,record.decision,usage().calls);
    }
    const challenger=(autonomous?auto.choose:choose)(rounds,anchor);
    if(!challenger)throw Error('没有有效候选');
    return {run,rounds,anchor,challenger,policy:rounds[challenger].policy};
  }
  const training=await pool([1,2,3],3,train);
  const freeze={testHash:hash(test),training:usage(),selections:training.map(({run,anchor,challenger,policy})=>({run,anchor,challenger,policy}))};
  save('freeze',freeze);emit('freeze',freeze);
  console.log('freeze',freeze.selections);
  const tasks=training.flatMap(r=>test.flatMap(item=>['base','candidate'].map(arm=>({item,arm,run:r.run,policy:arm==='base'?[]:r.policy}))));
  const rows=await pool(shuffle(tasks,config.seed),10,async({item,arm,run,policy})=>
    sample('test-'+run+'-'+item.id+'-'+arm,item,policy));
  const tests=training.map(({run})=>({run,pairs:test.map(item=>Object.fromEntries(['base','candidate'].map(arm=>
    [arm,rows.find(x=>x.tag==='test-'+run+'-'+item.id+'-'+arm)])))}));
  const report={config,cal,training,freeze,tests,stats:summary(tests),usage:usage(),end:new Date().toISOString()};
  save('report',report);emit('end',{digest:hash(report),usage:usage()});
  return report;
}
const rowTraces=r=>[...r.turns.map(t=>t.t),...r.judges.flatMap(j=>j.attempts.map(a=>a.t))];
module.exports={run,rowTraces,menu,choose};
