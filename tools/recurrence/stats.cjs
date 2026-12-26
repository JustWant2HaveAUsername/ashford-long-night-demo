const {classes,usable}=require('./library.cjs');
const {metrics}=require('../dialogue/analysis.cjs');
const {mean}=require('../dialogue/judge.cjs');
const arms=['control','learn'];
// Include the shared, policy-free baseline in the history only. Do not count
// multiple turns with the same finding as multiple events.
function opportunities(base,rounds,run){
  const history=new Map(base.rows.map(r=>[r.id,new Set(classes(r))]));
  const events=[],fixed=[];
  for(const r of rounds)for(const x of r.rows){
    const prior=history.get(x.id);
    const now=classes(x),key=[run,r.round,x.id].join('/');
    fixed.push({key,tag:x.tag,usable:usable(x),now,seen:[...prior]});
    if(!usable(x))continue;
    for(const type of prior)events.push({key:key+'/'+type,run,round:r.round,type,hit:now.includes(type)});
    for(const type of now)prior.add(type);
  }
  return {events,fixed};
}
const tally=a=>({hits:a.filter(x=>x.hit).length,n:a.length});
function analyze(tracks,tests){
  const data={};
  for(const arm of arms){
    const train=tracks.map(t=>opportunities(t.base,t.arms[arm].rounds,t.run));
    const events=train.flatMap(t=>t.events),fixed=train.flatMap(t=>t.fixed);
    const rows=tracks.flatMap(t=>t.arms[arm].rounds.flatMap(r=>r.rows));
    const final=tests.map(t=>t[arm]);
    data[arm]={events,fixed,repeat:tally(events),perRun:train.map(x=>tally(x.events)),
      perRound:[1,2,3,4].map(i=>tally(events.filter(e=>e.round===i))),
      perType:Object.fromEntries([...new Set(events.map(e=>e.type))].sort().map(k=>[k,tally(events.filter(e=>e.type===k))])),
      errors:tally(fixed.filter(x=>x.usable).map(x=>({hit:x.now.length}))),
      training:metrics(rows),holdout:metrics(final),holdoutErrors:tally(final.filter(usable).map(x=>({hit:classes(x).length})))};
  }
  for(const arm of arms){
    const other=data[arm==='control'?'learn':'control'];
    const keys=new Set(other.events.map(e=>e.key));
    data[arm].matched=tally(data[arm].events.filter(e=>keys.has(e.key)));
    const comparable=new Set(other.fixed.filter(x=>x.usable).map(x=>x.key));
    data[arm].commonErrors=tally(data[arm].fixed.filter(x=>x.usable&&comparable.has(x.key)).map(x=>({hit:x.now.length})));
  }
  const valid=tests.filter(x=>x.control.scores&&x.learn.scores);
  data.testDelta=mean(valid.map(x=>mean(x.learn.scores)-mean(x.control.scores)));
  data.testPairs=valid.length;
  return data;
}
module.exports={arms,tally,opportunities,analyze};
