const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {counters,hash}=require('../rsi/loop.cjs');
const {rowTraces,menu,choose}=require('./run.cjs');
const {result,valid}=require('./judge.cjs');
const {metrics,decision,summary}=require('./analysis.cjs');
const {violations}=require('./scene.cjs');
const {project}=require('../eval/provider.cjs');
const auto=require('./autonomy.cjs'),audit=require('./audit.cjs');
const sim=require('../simulate.cjs');
function verify(dir){
  const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n+'.json'),'utf8'));
  const events=fs.readFileSync(path.join(dir,'events.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x));
  const report=read('report'),config=read('manifest'),freeze=read('freeze'),logs=[],starts=new Map();
  const eq=assert.deepStrictEqual;
  const v2=config.version==='ron-dialogue/2';
  if(v2){
    for(const key of ['dev','test','instructions','reflectionPrompt','calibration'])eq(config[key],auto[key]);
    eq(config.proposalPrompt,config.policyGuard===1?auto.genericPrompt:auto.proposalPrompt);
    assert([0,1400].includes(config.live));
  }
  eq(config,report.config);eq(report.freeze,freeze);eq(freeze.testHash,hash(config.test));
  eq([config.runs,config.rounds,config.dev.length,config.test.length],[3,4,4,6]);
  events.forEach((e,i)=>eq(e.seq,i+1));
  eq(events[0].manifest,hash(config));eq(events.at(-1).digest,hash(report));
  const lock=events.find(e=>e.kind==='freeze');
  eq(lock.selections,freeze.selections);
  const answer=(judges,turns)=>{
    eq(judges.map(j=>j.name),config.models);
    for(const j of judges){
      eq(!!j.v,j.attempts.at(-1).ok);
      if(j.v)assert(valid(j.v,turns));
      if(v2){
        for(const a of j.attempts){
          eq(a.error,a.t.error||audit.reason(a.raw,turns));eq(a.ok,!a.error);
          if(config.live&&!a.t.error)eq(JSON.parse(a.t.raw),a.raw);
        }
        eq(j.v,audit.evidence(j.attempts.at(-1).raw,turns));
      }
      j.attempts.forEach(a=>eq(a.t.model,j.name));
    }
  };
  eq(report.cal,read('calibration'));eq(report.cal.length,config.calibration.length);
  report.cal.forEach((x,i)=>{
    const [name,,reply,,bad]=config.calibration[i];
    eq([name,bad],[x.name,x.bad]);answer(x.judges,v2?auto.calibrate(config.calibration[i]).turns:[{reply}]);
    logs.push(...x.judges.flatMap(j=>j.attempts.map(a=>a.t)));
  });
  let scenes=0,rounds=0;
  function check(row,item,tag,test,policy){
    eq(policy,row.policy);
    eq(row.tag,tag);eq(row.id,item.id);eq(read(tag),row);
    const entry=events.find(e=>e.kind==='scene'&&e.tag===tag);
    eq(entry.digest,hash(row));eq(entry.seq>lock.seq,test);
    const log=read(tag+'.replay');
    eq(hash(log.initial),row.start);eq(hash(project(log.initial)),hash(row.row));
    const startKey=item.id==='probe'?tag.slice(0,-4):row.id;
    if(starts.has(startKey))eq(starts.get(startKey),row.start);
    else starts.set(startKey,row.start);
    const replay=sim.replay(log);assert(replay.ok);
    const replies=replay.events.filter(e=>e.type==='ronReply');
    eq(replies.length,3);eq(row.turns.length,3);
    let history=0;
    row.turns.forEach((t,i)=>{
      const e=replies[i];eq([t.reply,t.move,t.proposed,t.local,t.history,t.question],
        [e.text,e.decision,e.proposed,e.model==='local',history,item.q[i]]);
      if(!t.local)history++;
    });
    answer(row.judges,row.turns);
    let issues=violations(item,row.row,row.turns,log);
    if(v2)for(const x of audit.extra(item,row.turns,log))if(!issues.includes(x))issues.push(x);
    if(v2&&config.policyGuard===1)issues=audit.recheck(item,row.turns,issues);
    if(!row.context||row.turns.some(s=>s.t.status!==200&&s.t.status!==422))issues.push('服务异常');
    eq(issues,row.issues);const {state,scores,disagree}=row;
    eq(result(row.judges,issues),{state,scores,disagree});
    scenes++;return rowTraces(row);
  }
  eq(report.training.length,3);
  report.training.forEach(({run,rounds:rs,anchor,challenger,policy},index)=>{
    eq(run,index+1);eq(rs.length,5);
    let retained=0;const tried=new Set();
    rs.forEach((r,i)=>{
      const tag='run-'+run+'-round-'+i;
      const ev=events.find(e=>e.kind==='round'&&e.tag===tag);
      eq(ev.digest,hash(r));assert(ev.seq<lock.seq);eq(r,read(tag));
      eq([r.round,r.run,r.previous,r.rows.length],[i,run,retained,4]);
      const traces=r.rows.flatMap((row,k)=>check(row,config.dev[k],tag+'-'+row.id,false,r.policy));
      eq(metrics(r.rows),r.stats);
      if(i){
        const base=rs[retained];
        if(v2){
          eq(auto.rejection(r.proposal.v,true,rs.slice(1,i).map(x=>x.proposal.v),config.policyGuard===1),'');
          eq(auto.rejection(r.log.v,false),'');
          eq(r.policy,[r.proposal.v.policy]);eq(r.probe,auto.probe(r.proposal.v));
          traces.push(...check(r.challenge.base,r.probe,tag+'-old',false,base.policy),
            ...check(r.challenge.candidate,r.probe,tag+'-new',false,r.policy));
        }else{
          const opts=menu(base.policy,tried,config.seed+100*run+i);
          eq(r.options,opts);eq(r.policy,opts[r.proposal.v.choice]);tried.add(r.policy.join('+'));
        }
        for(const [kind,key] of [['proposal','proposal'],['reflection','log']]){
          const eventsFor=events.filter(e=>e.kind===kind&&e.run===run&&e.round===i);
          eq(r[key].attempts,eventsFor.map(({t,ok,error})=>v2?{t,ok,error}:{t,ok}));eq(eventsFor.at(-1).value,r[key].v);
          traces.push(...r[key].attempts.map(a=>a.t));
        }
        eq(v2?auto.decide(base.rows,r.rows,r.challenge,r.log.v.block):decision(base.rows,r.rows),r.decision);
        if(r.decision==='review')retained=i;
        rounds++;
      }else eq(r.policy,[]);
      eq(r.retained,retained);eq(r.usage,counters(traces));logs.push(...traces);
    });
    eq(retained,anchor);eq(challenger,(v2?auto.choose:choose)(rs,anchor));eq(policy,rs[challenger].policy);
    eq(freeze.selections[index],{run,anchor,challenger,policy});
  });
  eq(counters(logs),freeze.training);
  eq(report.tests.length,3);
  report.tests.forEach(({run,pairs},idx)=>{
    eq(run,idx+1);eq(pairs.length,6);
    pairs.forEach((pair,i)=>{
      const item=config.test[i];
      for(const arm of ['base','candidate'])logs.push(...check(pair[arm],item,'test-'+run+'-'+item.id+'-'+arm,true,arm==='base'?[]:report.training[idx].policy));
    });
  });
  eq(report.stats,summary(report.tests));
  eq(counters(logs),report.usage);assert(report.usage.calls<=config.live);
  return {rounds,scenes,turns:scenes*3,usage:report.usage};
}
module.exports=verify;
if(require.main===module)console.log(verify(process.argv[2]));
