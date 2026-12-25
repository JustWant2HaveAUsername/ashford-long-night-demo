const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sim=require('../simulate.cjs');
const {hash,counters}=require('./loop.cjs');
const {decide}=require('./experiment.cjs');
module.exports=function verify(dir){
  const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
  const report=JSON.parse(read('report.json'));
  const entries=read('events.jsonl').trim().split('\n').map(s=>JSON.parse(s));
  entries.forEach((e,i)=>assert.equal(e.seq,i+1));
  assert.equal(entries.at(-1).kind,'end');
  assert.deepEqual(entries[0].config,report.config);
  assert.deepEqual(report.config,JSON.parse(read('manifest.json')));
  assert.deepEqual(entries.filter(e=>e.kind==='sample').map(e=>e.sample),report.measures);
  const rows=entries.flatMap(e=>e.kind==='sample'?[e.sample.ron,e.sample.judgeUsage]:
    ['proposal','reflection'].includes(e.kind)?[e.usage]:[]);
  assert.deepEqual(counters(rows),report.usage);
  assert(report.usage.calls<=report.config.live);
  const byName=new Map();
  for(const s of report.measures){
    assert(/^sample-[1-9][0-9]*$/.test(s.name)&&!byName.has(s.name));
    byName.set(s.name,s);
    const log=JSON.parse(read(s.name+'.replay.json'));
    assert(sim.replay(log).ok);
    const at=log.inputs.findIndex(v=>v.type==='ronReply');
    assert.equal(hash(sim.replay(log,at).snapshot),s.start);
    const event=log.events.find(v=>v.type==='ronReply');
    assert.equal(event.text,s.reply);assert.equal(event.decision,s.move);
  }
  let current='base';
  for(const r of report.iterations){
    assert(Number.isInteger(r.round)&&r.round>=1);
    assert.deepEqual(JSON.parse(read('round-'+r.round+'.json')),r);
    const logs=entries.filter(e=>e.round===r.round);
    for(const [key,kind] of [['proposal','proposal'],['log','reflection']])
      assert.deepEqual(logs.find(e=>e.kind===kind&&e.ok)?.answer??null,r[key]);
    assert.equal(r.previous,current);
    assert.equal(r.rollbackTo,current);
    const base=r.baseline.map(k=>byName.get(k)),trial=r.trial.map(k=>byName.get(k));
    assert(base.every(s=>s.policy===current)&&trial.every(s=>s.policy===r.candidate));
    const v=decide(base,trial);
    assert.equal(r.decision,v.decision);
    assert.deepEqual(r.fixed,v.fixed);assert.deepEqual(r.regressed,v.regressed);
    if(r.complete&&v.decision==='review')current=r.candidate;
    assert.equal(r.retained,current);
  }
  assert.equal(report.retained,current);
  assert(report.incomplete||report.iterations.length===report.config.rounds);
  return {rounds:report.iterations.length,samples:byName.size,retained:current,incomplete:report.incomplete};
};
