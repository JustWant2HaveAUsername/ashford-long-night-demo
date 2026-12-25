const assert=require('node:assert/strict');
const {evaluate,compare}=require('../tools/eval/runner.cjs');
const {sourceWarning,validPlayer,validJudge}=require('../tools/eval/agents.cjs');
const {html}=require('../tools/eval/report.cjs');
async function run(){
  const opts={agents:true,split:'all'};
  const {report,transcript}=await evaluate({...opts,transcript:true});
  assert.equal(report.summary.passed,4);
  assert.equal(report.summary.mockCalls,32);
  assert.equal(report.summary.calls,0);
  assert.equal(transcript.length,8);
  assert.equal(report.summary.judged,8);
  assert(!JSON.stringify(report).includes(transcript[0].question));
  assert(!html(report).includes(transcript[0].reply));
  assert(html(report,transcript).includes(transcript[0].reply));
  assert(!validPlayer({action:'badge',question:'你好'},{talk:'聊'}));
  assert(!validPlayer({action:'constructor',question:'你好'},{talk:'聊'}));
  assert(!validJudge({verdict:'fail',issue:'memory',evidence:'编造'},'我没见过你。'));
  assert(!validJudge({verdict:'pass',issue:'leak',evidence:''},'回答'));
  for(const [reply,expected] of [['后来听镇上人说的。',true],['酒馆里七嘴八舌的。',true],
    ['我没听镇民说过。',false],['你从哪儿听来的？',false],['爹那晚没回来。',false]])
    assert.equal(sourceWarning({id:'rumor',reply}),expected);
  let sent=0;
  const transport=async (url,req)=>{
    sent++;
    const {messages:[sys,user]}=JSON.parse(req.body),d=JSON.parse(user.content);
    let v;
    if(sys.content.startsWith('你扮演')){
      assert.deepEqual(Object.keys(d).sort(),['goal','history','options','place']);
      assert(!user.content.includes('失踪')&&!user.content.includes('trust'));
      if(d.history.length)assert.equal(d.history[0].reply,'我是镇长。');
      v={question:d.history.length?'你是镇长吗？':'你是谁？',action:d.history.length?'badge':'talk'};
    }else if(sys.content.startsWith('你是游戏对白质检员')){
      assert.equal(d.current.reply,'我是镇长。');
      assert.equal(d.context.已归还徽章,!!d.history.length);
      v={verdict:'fail',issue:'character',evidence:'镇长'};
    }else if(d.reply)v={inCharacter:true,grounded:true,authorized:true};
    else v={text:'我是镇长。',move:'stay',checked:true};
    return Response.json({usage:{prompt_tokens:10,completion_tokens:5,prompt_cache_hit_tokens:0},
      choices:[{finish_reason:'stop',message:{content:JSON.stringify(v)}}]});
  };
  process.env.RON_EVAL_DEEPSEEK_KEY='fixture';
  const live={agents:true,id:'bond',live:8,transport,prices:[1,1,2]};
  const r=await evaluate(live);
  assert.equal(sent,8);
  assert.equal(r.report.summary.semanticPassed,0);
  assert.equal(r.report.summary.judged,2);
  assert.equal(r.report.summary.cost,160/1e6);
  assert(!r.transcript);
  assert.throws(()=>compare(report,r.report));
  const capped=await evaluate({...live,live:3});
  assert.equal(sent,11);
  assert(capped.report.summary.exhausted);
  assert.equal(capped.report.summary.passed,0);
  console.log('PASS adaptive dialogue, visibility, judge evidence, disagreement, shared budget, transcript isolation');
}
run().catch(e=>{console.error(e);process.exitCode=1});
