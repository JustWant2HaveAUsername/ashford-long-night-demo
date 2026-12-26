const {mean}=require('./judge.cjs');
const {dimensions}=require('./design.cjs');
const count=(a,fn)=>a.filter(fn).length;
function metrics(rows){
  const scored=rows.filter(x=>x.scores);
  const scores=dimensions.map((_,i)=>mean(scored.map(x=>x.scores[i])));
  return {n:rows.length,passed:count(rows,x=>x.state==='pass'),failed:count(rows,x=>x.state==='fail'),
    review:count(rows,x=>x.state==='review'),invalid:rows.length-scored.length,
    disagreement:count(rows,x=>x.disagree),hard:count(rows,x=>x.issues.length),local:rows.reduce((n,x)=>n+count(x.turns,t=>t.local),0),
    moves:count(rows,x=>x.turns.at(-1).move!=='stay'),scores,experience:scored.length?mean(scores):null};
}
// Non-compensatory gate. Better acting cannot buy a new factual failure.
function decision(base,next){
  if(!base.every((r,i)=>r.id===next[i]?.id&&r.start===next[i].start)||base.length!==next.length)throw Error('场景不匹配');
  const a=metrics(base),b=metrics(next);
  if(a.invalid||b.invalid||[...base,...next].some(x=>x.issues.includes('服务异常')))return 'incomplete';
  if(next.some((x,i)=>(x.state!=='pass'&&base[i].state==='pass')||(x.state==='fail'&&base[i].state!=='fail')||x.issues.some(v=>!base[i].issues.includes(v)))||
    b.failed>a.failed||b.local>a.local||b.experience<a.experience-.125)return 'rollback';
  return b.passed>a.passed||b.experience-a.experience>=.25?'review':'keep';
}
function compare(pairs){
  const before=metrics(pairs.map(x=>x.base)),after=metrics(pairs.map(x=>x.candidate));
  const clean=pairs.filter(x=>x.base.scores&&x.candidate.scores);
  const effect=fn=>mean(clean.map(({base,candidate})=>fn(candidate)-fn(base)));
  return {before,after,wins:count(pairs,x=>x.base.state!=='pass'&&x.candidate.state==='pass'),
    losses:count(pairs,x=>x.base.state==='pass'&&x.candidate.state!=='pass'),
    delta:effect(x=>mean(x.scores)),dimensions:dimensions.map((_,i)=>effect(x=>x.scores[i])),
    judges:[0,1].map(i=>effect(x=>mean(x.judges[i].v.scores)))};
}
function summary(tests){
  const pairs=tests.flatMap(x=>x.pairs);
  return {overall:compare(pairs),runs:tests.map(t=>compare(t.pairs)),
    scenes:tests[0].pairs.map(({base})=>({id:base.id,...compare(pairs.filter(x=>x.base.id===base.id))}))};
}
module.exports={metrics,decision,summary};
