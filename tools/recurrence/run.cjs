const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {meter,trace,project}=require('../eval/provider.cjs');
const {hash,writer,revision,counters}=require('../rsi/loop.cjs');
const {shuffle}=require('../study/stats.cjs');
const {play,start,violations}=require('../dialogue/scene.cjs');
const {metrics}=require('../dialogue/analysis.cjs');
const {result}=require('../dialogue/judge.cjs');
const {rowTraces}=require('../dialogue/run.cjs');
const audit=require('../dialogue/audit.cjs'),auto=require('../dialogue/autonomy.cjs');
const lib=require('./library.cjs'),{arms,analyze}=require('./stats.cjs');
const {design:legacy,screen,logError}=require('./design.cjs');
const sim=require('../simulate.cjs');
const eq=assert.deepStrictEqual;
const view=rows=>rows.map(x=>({id:x.id,authorizedContext:x.context,turns:x.turns.map(t=>[t.question,t.reply,t.move]),
  issues:x.issues,status:x.state,experience:x.scores,notes:x.judges.map(j=>j.v?.note)}));
function limit(n){
  const pending=[];
  return async fn=>{
    if(!n)await new Promise(resolve=>pending.push(resolve));else n--;
    try{return await fn();}finally{if(pending.length)pending.shift()();else n++;}
  };
}
function gate(base,r,learn){
  if(!r.proposal||!r.log)return 'incomplete';
  const decision=auto.decide(base.rows,r.rows,r.challenge,r.log.block);
  if(!learn||decision==='incomplete')return decision;
  if(r.regression.some(x=>!lib.usable(x.row)))return 'incomplete';
  if(r.regression.some(x=>x.row.state!=='pass'))return 'rollback';
  return decision;
}
function select(base,rounds,anchor){
  const i=auto.choose([base,...rounds.map(x=>({...x,log:{v:x.log}}))],anchor);
  return {anchor,round:i,policy:i?rounds[i-1].policy:[],exploratory:!anchor&&!!i};
}
function verifyPanel(judges,turns){
  eq(judges.map(x=>x.name),legacy.models);
  for(const j of judges){
    for(const a of j.attempts){
      eq(a.error,a.t.error||audit.reason(a.raw,turns));eq(!a.error,a.ok);
      if(a.t.calls&&!a.t.error)eq(JSON.parse(a.t.raw),a.raw);
    }
    eq(j.v,audit.evidence(j.attempts.at(-1).raw,turns));
  }
}
function verifyScene(row,item,policy,log){
  eq(row.policy,policy);eq(row.id,item.id);
  eq(hash(log.initial),row.start);eq(row.start,hash(start(item)));
  eq(hash(project(log.initial)),hash(row.row));
  const replay=sim.replay(log);assert(replay.ok);
  const replies=replay.events.filter(e=>e.type==='ronReply');
  eq(replies.length,3);eq(row.turns.length,3);
  let history=0;
  row.turns.forEach((t,i)=>{
    const e=replies[i];
    eq([t.reply,t.move,t.proposed,t.local,t.history,t.question],[e.text,e.decision,e.proposed,e.model==='local',history,item.q[i]]);
    if(!t.local)history++;
  });
  verifyPanel(row.judges,row.turns);
  let issues=violations(item,row.row,row.turns,log);
  for(const issue of audit.extra(item,row.turns,log))if(!issues.includes(issue))issues.push(issue);
  issues=audit.recheck(item,row.turns,issues);
  if(!row.context||row.turns.some(s=>s.t.status!==200&&s.t.status!==422))issues.push('服务异常');
  eq(issues,row.issues);
  const {state,scores,disagree}=row;
  eq(result(row.judges,issues),{state,scores,disagree});
}
async function run({dir,live=0,transport,verify=false,library}){
  if(!dir||![0,legacy.max].includes(live))throw Error('使用仓库外的新目录，真实批次上限 2700');
  const root=fs.realpathSync(path.join(__dirname,'../..')),parent=fs.realpathSync(path.dirname(path.resolve(dir)));
  if(parent===root||parent.startsWith(root+path.sep))throw Error('日志必须位于仓库外');
  const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
  const model=verify?null:meter({live,transport,paired:true,dialogue:true,autonomous:true});
  if(!verify)fs.mkdirSync(dir,{mode:0o700});
  const manifest=verify?read('manifest'):null;
  const old=manifest?.version==='ron-recurrence/1';
  const design=old?legacy:{...legacy,reflectionPrompt:legacy.reflectionPrompt+
    '如有多处否决依据，在block中列出全部编号并用逗号分隔，如d3/3,probe/2。每个编号都要写完整，不使用范围缩写。'};
  const config=verify?manifest:{version:'ron-recurrence/2',live,revision:revision(),began:new Date().toISOString(),
    design,seed:library?lib.validate(JSON.parse(fs.readFileSync(library,'utf8'))):lib.initial()};
  eq(config.version,old?'ron-recurrence/1':'ron-recurrence/2');
  eq(config.design,design);lib.validate(config.seed);
  const events=verify?fs.readFileSync(path.join(dir,'events.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s)):[];
  const emit=verify?()=>{}:writer(dir);
  const freezeIndex=events.findIndex(e=>e.kind==='freeze');
  const index=new Map(events.map((e,i)=>[e.key,i]));
  if(verify){
    assert(freezeIndex>0);events.forEach((e,i)=>eq(e.seq,i+1));
    eq(index.size,events.length);
  }
  let files=0,scenes=0;
  const traces=[],pool=limit(12);
  function save(name,value,kind='record',test=false){
    if(!verify){
      fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(value),{flag:'wx',mode:0o600,flush:true});
      emit(kind,{key:name,digest:hash(value)});
    }else{
      const i=index.get(name);
      eq(events[i].digest,hash(value));eq(events[i].kind,kind);eq(hash(read(name)),hash(value));
      if(kind==='scene'||kind==='round'||kind==='meta')eq(i>freezeIndex,test);
    }
    files++;
  }
  save('manifest',config);
  const cal=await Promise.all(design.calibration.map(async(x,i)=>{
    const input=auto.calibrate(x),judges=verify?read('calibration')[i].judges:await pool(()=>audit.panel(model,design.models,input));
    verifyPanel(judges,input.turns);
    traces.push(...judges.flatMap(j=>j.attempts.map(a=>a.t)));
    return {name:x[0],bad:x[4],judges};
  }));
  save('calibration',cal);
  const correct=design.models.map((_,i)=>cal.filter(x=>x.judges[i].v?.vote===(x.bad?'fail':'pass')).length);
  if(!verify)console.log('calibration',correct);
  if(config.live&&correct.some(n=>n<7))throw Error('评审校准未通过');
  for(const item of design.dev)start(item);
  async function sample(tag,item,policy,test=false){
    return pool(async()=>{
      let row;
      if(verify){
        row=read(tag);eq(row.tag,tag);verifyScene(row,item,policy,read(tag+'.replay'));
      }else{
        row=await play(model,design.models,item,policy,log=>fs.writeFileSync(path.join(dir,tag+'.replay.json'),
          JSON.stringify(log),{flag:'wx',mode:0o600}),true);
        row.tag=tag;
      }
      traces.push(...rowTraces(row));scenes++;save(tag,row,'scene',test);return row;
    });
  }
  async function request(tag,system,input,fixture,name=design.models[1]){
    const t=verify?read(tag).t:trace();
    const v=verify?(t.calls?(t.error?null:JSON.parse(t.raw)):fixture):await model.complete(system,input,fixture,t,name);
    eq(t.model,name);traces.push(t);
    save(tag,{inputHash:hash([system,input]),t,v},'meta');
    return {t,v};
  }
  async function train(run,arm,base){
    const learn=arm==='learn',rounds=[],bank=structuredClone(config.seed),imported=bank.cases.length;
    if(learn)lib.record(bank,base);
    let anchor=0;
    for(let round=1;round<=4;round++){
      const tag='r'+run+'-'+arm+'-'+round,prev=anchor?rounds[anchor-1]:base;
      const prior=rounds.filter(x=>x.proposal).map(x=>({policy:x.policy[0],questions:x.probe.q,
        decision:x.decision,next:x.log?.next||'',reason:x.log?.reason||'',stats:x.stats}));
      const experience=learn?lib.retrieve(bank,prev.rows):undefined;
      const plan={baseline:prev.policy,dev:view(prev.rows),scenes:design.dev.map(x=>[x.id,x.theme,x.late?'只能原地':'']),prior,experience};
      const attempts=[];
      let proposal=null,correction;
      for(let i=1;i<=5;i++){
        const draft=await request(tag+'-proposal-'+i,learn?design.coach:design.control,{...plan,correction},
          {observation:'模拟',hypothesis:'模拟',risk:'仅模拟',scene:'d1',questions:['还了什么？','谁给你的？','第'+round+'次追问呢？'],policy:'回答已知部分，其余先分清记忆与猜测，保持自然的语气。第'+round+'轮。'});
        let error=draft.t.error||auto.rejection(draft.v,true,prior),review=null;
        if(learn&&!error)error=screen(draft.v.policy);
        if(learn&&!error){
          review=await request(tag+'-critic-'+i,design.critic,{policy:draft.v.policy,lessons:experience.map(x=>x.avoid)},
            {decision:'allow',reason:'离线'},design.models[0]);
          if(review.v?.decision!=='allow'||typeof review.v.reason!=='string'||!review.v.reason.trim())
            error='审查未通过。'+String(review.v?.reason||'未得到有效结论').slice(0,120);
        }
        attempts.push({draft,review,error});
        if(!error){proposal=draft.v;break;}
        correction=error;
      }
      const policy=proposal?[proposal.policy]:prev.policy;
      const r={tag,run,round,arm,previous:anchor,experience,attempts,proposal,policy,rows:[],regression:[],reflections:[],log:null};
      if(proposal){
        r.probe=auto.probe(proposal);
        const scheduled=learn?structuredClone(lib.schedule(bank,imported,round)):[];
        const tasks=[...design.dev.map(d=>sample(tag+'-'+d.id,d,policy)),
          sample(tag+'-old',r.probe,prev.policy),sample(tag+'-new',r.probe,policy),
          ...scheduled.map((c,i)=>sample(tag+'-reg-'+i,c.item,policy))];
        const answers=await Promise.all(tasks);
        r.rows=answers.slice(0,4);r.challenge={base:answers[4],candidate:answers[5]};
        r.regression=scheduled.map((c,i)=>({case:c,row:answers[i+6]}));
        r.stats=metrics(r.rows);
      }else r.stats=metrics([]);
      const input=proposal?{round,policy,baseline:view([...prev.rows,r.challenge.base]),candidate:view([...r.rows,r.challenge.candidate]),
        before:prev.stats,after:r.stats,regression:learn?r.regression.map(x=>({types:x.case.types,issues:x.row.issues,state:x.row.state})):undefined}:
        {round,screeningFailure:correction,candidate:[],notice:'提案均无效，本轮未试验，无可否决行。'};
      for(let i=1;i<=4;i++){
        const log=await request(tag+'-log-'+i,design.reflectionPrompt,{...input,correction:r.reflections.at(-1)?.error},
          {result:'模拟',next:'复查',limit:'模拟',block:'',reason:'无'});
        const error=log.t.error||(old?auto.rejection(log.v,false):logError(log.v));
        r.reflections.push({...log,error});
        if(!error){r.log=log.v;break;}
      }
      r.decision=gate(prev,r,learn);
      if(r.decision==='review')anchor=round;
      r.retained=anchor;
      if(learn){lib.record(bank,r);r.bank=structuredClone(bank);}
      r.usage=counters([...attempts.flatMap(a=>[a.draft.t,...(a.review?[a.review.t]:[])]),...r.reflections.map(x=>x.t),
        ...[...r.rows,...Object.values(r.challenge||{}),...r.regression.map(x=>x.row)].flatMap(rowTraces)]);
      rounds.push(r);save(tag,r,'round');
      if(!verify)console.log(tag,r.stats.passed,r.decision,'attempts',attempts.length,'regressions',r.regression.length,'calls',counters(traces).calls);
    }
    const selection=select(base,rounds,anchor);
    return {arm,rounds,selection};
  }
  const runs=[1,2,3];
  const tracks=await Promise.all(runs.map(async run=>{
    const rows=await Promise.all(design.dev.map(d=>sample('r'+run+'-start-'+d.id,d,[])));
    const base={round:0,rows,policy:[],stats:metrics(rows)};
    const order=run%2?arms:[...arms].reverse();
    const sides=await Promise.all(order.map(arm=>train(run,arm,base)));
    return {run,base,arms:Object.fromEntries(sides.map(x=>[x.arm,x]))};
  }));
  const libraryOut=lib.merge(config.seed,tracks);
  save('library',libraryOut);
  const freeze={testHash:hash(design.tests),usage:counters(traces),choices:tracks.map(t=>arms.map(a=>t.arms[a].selection))};
  save('freeze',freeze,'freeze');
  if(!verify)console.log('frozen',freeze.usage.calls,freeze.choices.map(group=>group.map(x=>x.anchor)));
  const tests=await Promise.all(tracks.flatMap(t=>design.tests.map(async item=>{
    const tag='test-'+t.run+'-'+item.id;
    const unique=new Map();
    for(const a of shuffle(['base',...arms],t.run*51+Number(item.id[1]))){
      const p=a==='base'?[]:t.arms[a].selection.policy;
      const key=JSON.stringify(p);
      if(!unique.has(key))unique.set(key,sample(tag+'-'+a,item,p,true));
    }
    const get=a=>unique.get(JSON.stringify(a==='base'?[]:t.arms[a].selection.policy));
    return {run:t.run,id:item.id,base:await get('base'),control:await get('control'),learn:await get('learn')};
  })));
  const report={config,correct,cal,tracks,freeze,tests,stats:analyze(tracks,tests),usage:counters(traces),scenes};
  assert(report.usage.calls<=config.live);
  save('report',report,'end');
  if(verify)eq(files,events.length);
  return report;
}
module.exports={run,gate,select};
