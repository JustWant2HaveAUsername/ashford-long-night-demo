const assert=require('node:assert/strict');
const {analyze}=require('../tools/study/stats.cjs');
const {meter}=require('../tools/eval/provider.cjs');
const {overlay,trial}=require('../tools/study/trial.cjs');
const {test}=require('../tools/study/design.cjs');
const {best}=require('../tools/study/run.cjs');
async function check(){
  const rows=[];
  for(let a of test)for(const rep of [1,2])for(const memory of [false,true])for(const tuned of [false,true]){
    const v={valid:true,ok:tuned,move:'stay'};
    rows.push({id:a.id,rep,memory,tuned,start:'x',on:v,off:v});
  }
  const r=analyze(rows,test,2);
  assert.equal(r.effects.A.delta,0);assert.equal(r.effects.B.delta,0);
  assert.equal(r.effects.C.delta,1);assert.deepEqual(r.effects.C.interval,[1,1]);
  assert.equal(r.effects.full_vs_current.wins,24);
  assert.equal(r.counts['111'].n,24);
  const fixture=rows.map((r,i)=>({...r,tag:String(i),counts:[{drafts:1}],
    on:{...r.on,text:'那是我爹的队徽。别的我不清楚。'},off:{...r.off,text:'是不是我爹留下的，我说不准。'}}));
  const audit=require('../tools/study/audit.cjs')({rows:fixture,config:{items:test,repeats:2}});
  assert.equal(audit.cases.length,test.filter(q=>q.badge).length*4);
  assert(audit.cases.every(x=>x.arm==='on'));
  assert(fixture.filter(r=>r.tuned).every(r=>r.on.ok));
  rows[2].start='other';assert.throws(()=>analyze(rows,test,2));
  assert.equal(best([{round:3,rank:[2,0,0]},{round:2,rank:[2,0,0]}]).round,2);
  for(const flag of [true,false]){
    const input=[{content:'original'},{content:JSON.stringify({context:{facts:['对方曾把队徽递还给你。','其他']}})}];
    overlay(['source'],flag)(input,true);
    assert.equal(input[0].content,'original');
    assert.equal(JSON.parse(input[1].content).context.facts.length,flag?2:1);
  }
  process.env.RON_EVAL_DEEPSEEK_KEY='fixture';
  let draft=0;
  const transport=async(_,opts)=>{
    const payload=JSON.parse(JSON.parse(opts.body).messages[1].content);
    const v=payload.current?{verdict:'pass',issue:'none',evidence:''}:
      payload.reply?{inCharacter:true,grounded:true,authorized:true}:
      {text:draft++?'我不清楚。':'那是维克托。',checked:true,move:'stay'};
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(v)}}]});
  };
  const model=meter({live:900,study:true,transport});
  const pair=await trial(model,test[1],{policy:[],memory:true,pair:true,real:true},()=>{});
  assert.equal(pair.off.ok,false);assert(pair.off.issues.includes('leak'));assert(pair.on.ok);
  assert.equal(pair.counts[0].drafts,2);
  assert.throws(()=>meter({live:901,study:true}));
  console.log('PASS paired draft/revision, memory masking, cell counts, effects, matching, budget');
}
check().catch(e=>{console.error(e);process.exitCode=1});
