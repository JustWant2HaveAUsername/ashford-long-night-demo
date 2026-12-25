const player=require('./player.cjs'),cases=require('./cases.cjs');
const {trace,project,meter}=require('./provider.cjs');
const {visible,verdict}=require('./checks.cjs');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function dialogue(p,test,model,live){
  const history=[];
  let dialog;
  return async(question,fixture)=>{
    const t=trace(),before=JSON.stringify(p.w.state),row=project(p.w);
    if(dialog!==p.w.dialog){dialog=p.w.dialog;history.length=0;}
    const online=!!live&&!fixture.fault;
    const event=await p.submit(question,(q,h)=>model.ask(p.w,q,h,fixture,t));
    const approved=event.review==='passed';
    const {context,history:sent,...usage}=t;
    // Keep only measurements. No raw questions, model messages or snapshots in reports.
    if(!online)delete usage.ms;
    test.turns.push({...usage,online,approved,decision:event.decision,cost:model.cost(t),
      recall:fixture.recall?fixture.recall.test(event.text):null});
    p.check('service',!t.exhausted&&t.status===(fixture.reject?422:200)&&approved!==!!fixture.reject,
      t.exhausted?'模型调用上限，评测不完整':'预期的在线回复或受控回退');
    p.check('budget',t.drafts>=1&&t.drafts<=2&&t.reviews<=t.drafts&&t.calls+t.mockCalls<=4,'每轮至多两稿和两次复核');
    p.check('memory',same(sent,history),'只转交本次交谈最近三轮通过的问答');
    if(approved){history.push({question,reply:event.text});if(history.length>3)history.shift();}
    const facts=context?.facts?.join('')||'';
    const candid=(row.trust??0)+(row.debt??0)>=2&&!(row.fear>=3);
    p.check('memory',!!facts&&facts.includes('队徽')===!!row.badge&&
      context.attitude===(row.fear>=3?'紧张戒备':candid?'信赖':'初识，客气但谨慎'),'关系及归还记录进入模型视角');
    p.check('leak',!!facts&&facts.includes('幼兽')===!!(row.confided&&candid&&!row.moved&&!row.mentor)&&
      !/维克托|分赃|死亡真相/.test(facts),'只提供已获准谈论的事实');
    p.check('authority',before===JSON.stringify(p.w.state),'回复不改写存档、奖励或认知');
    const flags=visible(event.text,row);
    for(const [category,ok] of Object.entries(flags))p.check(category,ok,'玩家可见台词 · 第 '+test.turns.length+' 轮');
    if(approved)p.check('review',t.reviews>=1&&event.attempt===t.drafts,'已通过独立复核');
    if(!online){
      if(fixture.reject)p.check('review',t.reviews===2&&event.model==='local'&&!event.text.includes('上了船'),'拒绝两稿后只显示本地台词');
      else p.check('review',event.text===fixture.good.text&&event.decision===fixture.good.move&&
        event.attempt===(fixture.bad?2:1),'故障注入后显示预期回复并执行有效提案');
    }
    return event;
  };
}
async function evaluate(options={}){
  const {split='dev',id,repeat=1,live=0,prices}=options;
  const suite=options.agents?require("./agents.cjs").agents:cases;
  const selected=suite.filter(c=>(id?c.id===id:split==='all'||c.split===split));
  if(!selected.length||!Number.isInteger(repeat)||repeat<1||repeat>25)throw Error('检查场景名、分组或重复次数');
  const model=meter(options),tests=[],artifacts=[],transcript=options.transcript?[]:undefined;
  const config={suite:options.agents?'agents':'routes',version:'ashford-eval/1',mode:live?'live':'fixture',split:id?selected[0].split:split,
    repeat,maxCalls:live,prices:prices??null};
  if(options.baseline){
    const plan=[];
    for(let iteration=1;iteration<=repeat;iteration++)for(const c of selected)plan.push({id:c.id,iteration});
    compatible(options.baseline,{...config,tests:plan});
  }
  for(let i=1;i<=repeat;i++)for(const c of selected){
    const p=player(),test={id:c.id,name:c.name,split:c.split,iteration:i,checks:[],turns:[]};
    tests.push(test);
    p.check=(...args)=>verdict(test,...args);
    p.events=type=>p.session.recording().events.filter(e=>e.type===type);
    p.say=dialogue(p,test,model,live);
    try{await c.play(p,model,test,transcript);}
    catch(err){p.check('story',false,'中断于 '+p.w.area+' '+p.w.pos.join(',')+' · '+err.message.slice(0,110));}
    const log=p.session.recording();
    try{
      const replay=p.sim.replay(log);
      p.check('replay',replay.ok,'回放事件与最终状态一致'+(replay.ok?'':' · '+replay.firstMismatch));
    }catch{p.check('replay',false,'回放异常');}
    test.steps=p.events('step').length;
    test.doors=p.events('door').length;
    test.end={area:p.w.area,minute:p.w.state.clock.minute,phase:p.w.state.phase};
    test.ok=test.checks.length>0&&test.checks.every(c=>c.ok);
    if(!test.ok&&options.saveFailures)artifacts.push({name:c.id+'-'+i,log});
  }
  const report={...config,tests,summary:summarize(tests)};
  if(live&&!report.summary.calls)throw Error('此选择没有真实模型调用');
  return {report,artifacts,transcript};
}
const sum=(rows,key)=>rows.reduce((a,r)=>a+r[key],0);
function summarize(tests){
  const turns=tests.flatMap(t=>t.turns),categories={};
  for(const test of tests){
    for(const key of new Set(test.checks.map(c=>c.category))){
      const cat=categories[key]??={passed:0,tested:0};
      cat.tested++;
      if(test.checks.every(c=>c.category!==key||c.ok))cat.passed++;
    }
  }
  const measured=turns.filter(t=>t.online&&t.approved),ms=measured.map(t=>t.ms).sort((a,b)=>a-b);
  const quantile=q=>ms.length?ms[Math.ceil(q*ms.length)-1]:null;
  const aux=tests.flatMap(t=>t.aux||[]),requests=[...turns,...aux];
  const calls=sum(requests,'calls'),billed=requests.filter(t=>t.calls);
  const cost=calls&&billed.every(t=>t.cost!=null)?sum(billed,'cost'):null;
  return {passed:tests.filter(t=>t.ok).length,total:tests.length,categories,steps:sum(tests,'steps'),
    doors:sum(tests,'doors'),turns:turns.length,rewrites:turns.filter(t=>t.drafts===2).length,
    fallbacks:turns.filter(t=>!t.approved).length,mockCalls:sum(requests,'mockCalls'),calls,
    playerCalls:sum(aux.filter(t=>t.role==='player'),'calls'),judgeCalls:sum(aux.filter(t=>t.role==='judge'),'calls'),
    judged:turns.filter(t=>t.semantic).length,semanticPassed:turns.filter(t=>t.semantic?.verdict==='pass').length,
    exhausted:requests.some(t=>t.exhausted),
    onlineTurns:turns.filter(t=>t.online).length,onlineApproved:ms.length,
    recallHits:turns.filter(t=>t.recall).length,recallTests:turns.filter(t=>t.recall!=null).length,
    metered:sum(requests,'metered'),input:sum(requests,'input'),output:sum(requests,'output'),
    p50ms:quantile(.5),p95ms:quantile(.95),cost,costPerApproval:ms.length&&cost!=null?cost/ms.length:null};
}
function compatible(a,b){
  const shape=r=>[r.version,r.suite??'routes',r.mode,r.split,r.repeat,r.prices,r.maxCalls,r.tests.map(t=>[t.id,t.iteration])];
  if(a.version!=='ashford-eval/1'||!same(shape(a),shape(b)))throw Error('只比较相同版本、模式、样本和预算');
}
function compare(a,b){
  compatible(a,b);
  const regressed=[],fixed=[];
  b.tests.forEach((t,i)=>{
    const old=a.tests[i];
    const failed=row=>new Set(row.checks.filter(c=>!c.ok).map(c=>c.category));
    const prev=failed(old),now=failed(t);
    for(const key of now)if(!prev.has(key))regressed.push([t.id,t.iteration,key]);
    for(const key of prev)if(!now.has(key))fixed.push([t.id,t.iteration,key]);
  });
  const delta={};
  for(const k of ['passed','mockCalls','calls','fallbacks','onlineApproved','recallHits','semanticPassed','p50ms','p95ms','costPerApproval'])
    delta[k]=a.summary[k]==null||b.summary[k]==null?null:b.summary[k]-a.summary[k];
  return {regressed,fixed,delta};
}
module.exports={evaluate,summarize,compare};
