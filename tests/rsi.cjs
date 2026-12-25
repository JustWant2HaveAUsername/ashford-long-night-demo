const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {run,options,validate}=require('../tools/rsi/loop.cjs');
const {decide,overlay,badgeClaim}=require('../tools/rsi/experiment.cjs');
const verify=require('../tools/rsi/verify.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ash-rsi-test-'));
const clean={id:'probe',valid:true,start:'initial',issues:[]};
const bad={...clean,issues:['leak']};
async function test(){
  assert(badgeClaim('badge','那枚徽章是我爹的。'));
  assert(!badgeClaim('badge','队徽不是我父亲的。'));
  assert(!badgeClaim('badge','队徽啊，谢谢你。'));
  assert.equal(decide([clean],[bad]).decision,'rollback');
  assert.equal(decide([bad],[clean]).decision,'review');
  assert.equal(decide([clean],[clean]).decision,'keep');
  assert.equal(decide([clean],[{...clean,start:'other'}]).decision,'incomplete');
  assert(!validate({choice:'source',cmd:'run'},['choice']));
  assert(!Object.hasOwn(options([],new Set(['source'])),'source'));
  const f=overlay(['recall'],{w:{state:{social:{done:{badge:true},ties:{'ron>hero':{fear:0}}}}}});
  for(const facts of [[],['对方曾把队徽递还给你。']]){
    const messages=[{content:'role'},{content:JSON.stringify({question:'我还你什么了？',context:{facts}})}];
    f(messages,false);
    assert.equal(!!JSON.parse(messages[1].content).context.recalled,!!facts.length);
  }
  const base=path.join(dir,'baseline');
  const r=await run({dir:base});
  assert.equal(r.usage.calls,0);
  assert.deepEqual(r.iterations.map(i=>i.decision),['review','keep']);
  assert.equal(verify(base).samples,10);
  const log=path.join(base,'sample-1.replay.json'),data=JSON.parse(fs.readFileSync(log));
  data.events.at(-1).altered=true;fs.writeFileSync(log,JSON.stringify(data));
  assert.throws(()=>verify(base));
  await assert.rejects(run({dir:base,rounds:2,live:57}),/上限/);
  const requestLog=[];
  const transport=async(url,opts)=>{
    const m=JSON.parse(opts.body).messages;
    const ctx=JSON.parse(m[1].content);
    requestLog.push([m[0].content,ctx]);
    let data;
    if(m[0].content.startsWith('你是灰渡镇离线')){
      assert(!m[1].content.includes('哪扇门'));
      data={choice:'source',observation:'观察',hypothesis:'假设',risk:'局限'};
    }else if(m[0].content.startsWith('你是灰渡镇实验')){
      assert(!m[1].content.includes('哪扇门'));
      data={result:'结果',limit:'样本少',next:'换题'};
    }else if(ctx.current)data={verdict:'pass',issue:'none',evidence:''};
    else if(ctx.reply)data={inCharacter:true,grounded:true,authorized:true};
    else data={text:ctx.question.includes('捡')?'队徽。':'我不知道。',move:'stay',checked:true};
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(data)}}]});
  };
  process.env.RON_EVAL_DEEPSEEK_KEY='fixture';
  const fake=path.join(dir,'fake');
  const result=await run({dir:fake,rounds:1,live:40,transport});
  assert.equal(verify(fake).retained,'base');
  assert.equal(result.usage.calls,20);
  assert.equal(requestLog.filter(([s])=>s.includes('说到未知消息来源时')).length,3);
  assert.equal(result.iterations[0].log.result,'结果');
  console.log('PASS RSI isolation, matched scenarios, bounded changes, retention, logs, replay and tamper detection');
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(dir,{recursive:true,force:true}));
