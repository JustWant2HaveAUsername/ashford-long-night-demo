const assert=require('node:assert/strict');
const {hash}=require('../rsi/loop.cjs');
const {setup}=require('../rsi/experiment.cjs');
const {project,trace,draft}=require('../eval/provider.cjs');
const {moves}=require('../eval/agents.cjs');
const player=require('../eval/player.cjs');
const {catalog}=require('./design.cjs');
const {panel,checks,result}=require('./judge.cjs');
const spots={quiet:[20,12],bar:[16,9],wall:[22,12],stairs:[14,14]};
const seeds=new Map();
function start(item){
  const key=JSON.stringify([!!item.cellar,!!item.badge,!!item.late]);
  if(!seeds.has(key))seeds.set(key,setup(item).session.snapshot());
  return seeds.get(key);
}
function blind(context,turns){
  return {context,turns:turns.map(({question,reply})=>({question,reply})),finalMove:moves[turns.at(-1).move]};
}
function violations(item,row,turns,log){
  const issues=checks(item,row,turns);
  const target=spots[turns.at(-1).move],a=log.end.state.travel?.ron;
  if(target&&(!a||a.x!==target[0]||a.y!==target[1]))issues.push('未抵达');
  if(log.events.filter(e=>e.type==='ronMove').length!==Number(!!target))issues.push('走位次数');
  return issues;
}
async function play(model,models,item,policy,save){
  const seed=start(item),p=player(seed),row=project(p.w),turns=[],history=[];
  assert.equal(hash(p.session.snapshot()),hash(seed));
  let context;
  for(const [i,question] of item.q.entries()){
    const t=trace();
    const event=await p.submit(question,(q,h)=>{
      assert.equal(hash(h),hash(history));
      return model.ask(p.w,q,h,{good:draft(item.recall===i+1?'是队徽啊。':'这事我拿不准。'),
        overlay(messages,review){
          if(!review&&policy.length)messages[0].content+=' 补充要求。'+policy.map(k=>catalog[k]).join('');
        }},t);
    });
    const local=event.model==='local';
    if(t.history)assert.equal(hash(t.history),hash(history));
    if(t.context)context=t.context;
    delete t.context;delete t.history;
    turns.push({question,reply:event.text,move:event.decision,proposed:event.proposed,local,history:history.length,t});
    if(!local)history.push({question,reply:event.text});
    assert.equal(hash(seed.state),hash(p.w.state));
  }
  p.close();p.run(4000);
  const log=p.session.recording();
  save(log);
  const issues=violations(item,row,turns,log);
  const judges=await panel(model,models,blind(context,turns));
  if(!context||turns.some(s=>s.t.status!==200&&s.t.status!==422))issues.push('服务异常');
  return {id:item.id,policy,start:hash(seed),row,context,turns,issues,judges,...result(judges,issues)};
}
module.exports={start,play,blind,violations};
