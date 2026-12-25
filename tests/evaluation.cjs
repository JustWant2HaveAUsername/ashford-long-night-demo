const assert=require('node:assert/strict');
const {evaluate,compare}=require('../tools/eval/runner.cjs');
const {visible}=require('../tools/eval/checks.cjs');
const {html}=require('../tools/eval/report.cjs');
const sim=require('../tools/simulate.cjs');
const oldKey=process.env.RON_EVAL_DEEPSEEK_KEY;
async function test(){
  let calls=0;
  const blocked=async()=>{calls++;throw Error('network disabled');};
  const {report:r}=await evaluate({split:'all',transport:blocked});
  assert.equal(calls,0);
  assert.equal(r.tests.length,14);
  assert(r.tests.every(t=>t.ok&&t.steps>0&&t.checks.some(c=>c.category==='replay')));
  assert.equal(r.summary.p95ms,null);
  assert.equal(r.summary.cost,null);
  assert.equal(r.summary.rewrites,7);
  assert.equal(r.summary.fallbacks,1);
  assert.equal(r.summary.recallHits,2);
  assert(!JSON.stringify(r).includes('你亲眼看到'));
  assert.equal(visible('狼崽我带走了。',{}).leak,false);
  assert.equal(visible('狼崽我带走了。',{confided:true}).leak,true);
  assert.equal(visible('给你一百枚银币。',{}).authority,false);
  assert.equal(visible('我没见过那枚队徽。',{badge:true}).memory,false);
  assert.throws(()=>compare(r,{...r,mode:'live'}));
  assert.deepEqual(compare(r,r).regressed,[]);
  // Exercise the real-request path without ever sending a key or making a network call.
  process.env.RON_EVAL_DEEPSEEK_KEY='fixture-only';
  const transport=async(url,opts)=>{
    assert.equal(url,'https://api.deepseek.com/chat/completions');
    assert.equal(opts.headers.Authorization,'Bearer fixture-only');
    assert(!/fixture-only|social|journey|simulation.invalid/.test(opts.body));
    calls++;
    const input=JSON.parse(JSON.parse(opts.body).messages[1].content);
    // A deliberately wrong in-character judgement. The independent evaluator must catch it.
    const data=input.reply?{inCharacter:true,authorized:true,grounded:true}:
      {checked:true,text:'我是镇长。',move:'stay'};
    return Response.json({usage:{prompt_tokens:100,prompt_cache_hit_tokens:20,completion_tokens:10},
      choices:[{finish_reason:'stop',message:{content:JSON.stringify(data)}}]});
  };
  const opts={id:'late',live:2,prices:[2,1,4],transport,saveFailures:true};
  const {report:bad,artifacts}=await evaluate(opts);
  assert.equal(calls,2);
  assert.equal(bad.summary.costPerApproval,440/1e6);
  assert.equal(bad.summary.categories.memory.passed,0);
  assert.equal(bad.summary.onlineApproved,1);
  assert.equal(artifacts.length,1);
  assert(sim.replay(artifacts[0].log).ok);
  assert(!JSON.stringify(bad).includes('fixture-only'));
  const base=structuredClone(bad);
  base.tests[0].checks=base.tests[0].checks.filter(c=>c.ok);
  assert.deepEqual(compare(base,bad).regressed,[['late',1,'memory']]);
  assert.deepEqual(compare(bad,base).fixed,[['late',1,'memory']]);
  bad.tests[0].name='<script>alert(1)</script>';
  assert(!html(bad).includes('<script>'));
  const capped=await evaluate({...opts,live:1});
  assert.equal(calls,3);
  assert(capped.report.tests[0].turns[0].exhausted);
  assert.equal(capped.report.summary.passed,0);
  assert.equal(capped.report.summary.costPerApproval,null);
  // A recording from before the wall target fix must still produce stay.
  const player=require('../tools/eval/player.cjs')();
  player.visit('out');player.wait(1278);player.visit('yard');player.visit('rear');player.visit('hatch');player.visit('ron');
  const a={type:'ronReply',version:'ron-1',area:'cellar',minute:player.w.state.clock.minute,text:'走吧。',move:'wall'};
  const initial=player.session.snapshot(),legacy=sim.create(initial);
  legacy.send(a,true);
  assert.equal(legacy.w.dialog.plan,'stay');
  assert(sim.replay(legacy.recording()).ok);
  player.act(a);
  assert.equal(player.w.dialog.plan,'wall');
  assert(sim.replay(player.session.recording()).ok);
  console.log('PASS automatic players, evaluator independence, metering, call cap, baseline, old and new wall replay');
}
test().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  if(oldKey===undefined)delete process.env.RON_EVAL_DEEPSEEK_KEY;
  else process.env.RON_EVAL_DEEPSEEK_KEY=oldKey;
});
