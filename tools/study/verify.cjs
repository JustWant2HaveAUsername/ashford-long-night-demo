const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sim=require('../simulate.cjs');
const {hash,counters}=require('../rsi/loop.cjs');
const {analyze}=require('./stats.cjs');
module.exports=function verify(dir){
  const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
  const data=name=>JSON.parse(read(name));
  const r=data('report.json'),c=r.config;
  assert.deepEqual(data('manifest.json'),c);
  assert.deepEqual(data('freeze.json'),r.freeze);
  assert.equal(hash(c.items),r.freeze.testHash);
  const events=read('events.jsonl').trim().split('\n').map(s=>JSON.parse(s));
  events.forEach((e,i)=>assert.equal(e.seq,i+1));
  const lock=events.find(e=>e.kind==='freeze');
  const results=new Map(events.filter(e=>e.kind==='trial').map(e=>[e.result.tag,e]));
  const usage=counters(events.flatMap(e=>['proposal','reflection'].includes(e.kind)?[e.usage]:e.result?.counts||[]));
  assert.deepEqual(usage,r.usage);assert(usage.calls<=c.live);
  assert.equal(events.at(-1).kind,'end');
  assert.equal(c.rounds,r.iterations.length);
  const starts=new Map();
  let replays=0;
  function check(row,paired){
    assert(/^[a-z0-9-]+$/.test(row.tag));
    const e=results.get(row.tag);
    assert.equal(e.seq>lock.seq,paired);
    const {rep,tuned,...rest}=row;
    assert.deepEqual(e.result,rest);
    if(starts.has(row.id))assert.equal(starts.get(row.id),row.start);
    else starts.set(row.id,row.start);
    for(const arm of paired?['on','off']:['on']){
      const s=row[arm];
      if(s.issues.includes('无效首稿'))continue;
      const log=data(row.tag+'-'+arm+'.replay.json');
      const i=log.inputs.findIndex(a=>a.type==='ronReply');
      assert.equal(hash(sim.replay(log,i).snapshot),row.start);
      assert(sim.replay(log).ok);
      const reply=log.events.find(v=>v.type==='ronReply');
      assert.equal(reply.text,s.text);assert.equal(reply.decision,s.move);
      replays++;
    }
  }
  let anchor=0;
  for(const x of r.iterations){
    assert.deepEqual(x,data('round-'+x.round+'.json'));
    for(const [key,kind] of [['proposal','proposal'],['log','reflection']]){
      const entry=events.find(e=>e.round===x.round&&e.kind===kind&&e.ok);
      assert(entry.seq<lock.seq);
      assert.deepEqual(entry.data,x[key]);
    }
    assert.equal(x.previous,anchor);
    const old=r.runs[anchor].rows,now=r.runs[x.round].rows;
    const passed=now.filter(s=>s.on.ok).length;
    assert.equal(passed,x.passed);
    if(now.every((s,i)=>s.on.valid&&(s.on.ok||!old[i].on.ok))&&passed>old.filter(s=>s.on.ok).length)anchor=x.round;
    assert.equal(anchor,x.retained);
  }
  assert.equal(anchor,r.freeze.gate);
  for(const run of r.runs)for(const row of run.rows)check(row,false);
  for(const row of r.rows){
    assert.deepEqual(row.policy,row.tuned?r.freeze.policy:[]);
    check(row,true);
  }
  assert.equal(r.rows.length,c.items.length*c.repeats*4);
  assert.deepEqual(analyze(r.rows,c.items,c.repeats),r.stats);
  return {logs:r.iterations.length,replays,calls:usage.calls};
};
if(require.main===module)console.log(module.exports(process.argv[2]));
