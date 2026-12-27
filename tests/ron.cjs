// All service boundaries are fixtures. No account or provider key is needed.
const assert=require('node:assert/strict'),sim=require('../tools/simulate.cjs');
const good={text:'换个安静些的地方吧。',move:'quiet',checked:true};
const review={inCharacter:true,grounded:true,authorized:true};
const origin='https://ashford-long-night-demo.pages.dev';
const current={room:'tavern',pos:[16,13],minute:1080,phase:0};
(async()=>{
  const {handle}=await import('../supabase/functions/ron/handler.mjs');
  async function call({intent,provider='deepseek',row=current,answers=[good,review],quota=true,confirmed=true,blank=false,
    question='想去安静一点的地方',history=[],noAuth=false}={}){
    const calls=[],env={SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'pub',
      SUPABASE_SERVICE_ROLE_KEY:'private',RON_OPENAI_KEY:'wrong-key',RON_DEEPSEEK_KEY:blank?'':'fixture'};
    const net=async(url,o)=>{
      if(url.endsWith('/auth/v1/user'))return Response.json({id:'real',email_confirmed_at:confirmed});
      if(url.endsWith('ron_context')){
        assert.equal(o.headers.Authorization,'Bearer test');
        assert.deepEqual(JSON.parse(o.body),{expected:9});return Response.json(row);
      }
      if(url.endsWith('ron_turn')){
        assert.deepEqual(JSON.parse(o.body),{actor:'real'});assert.equal(o.headers.apikey,'private');return Response.json(quota);
      }
      assert.equal(url,'https://api.deepseek.com/chat/completions');
      const request=JSON.parse(o.body);
      assert.equal(o.headers.Authorization,'Bearer fixture');
      assert.equal(request.model,'deepseek-flash');
      assert.equal(request.thinking.type,'disabled');
      assert.equal(request.response_format.type,'json_object');
      assert.match(request.messages[0].content,/JSON/);
      assert(!/private|forged|account@test|treasure|access_token/.test(o.body));
      calls.push(request);
      const next=answers.shift();
      if(typeof next==='number'||!next)return new Response('private',{status:next||429});
      return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(next)}}]});
    };
    const req=new Request('https://test.invalid/ron',{method:'POST',
      headers:{origin,authorization:noAuth?'':'Bearer test','content-type':'application/json'},
      body:JSON.stringify({provider,intent,revision:9,actor:'forged',question,history,flags:{treasure:true}})});
    const reply=await handle(req,k=>env[k],net);
    assert.equal(reply.headers.get('Access-Control-Allow-Origin'),origin);
    return {status:reply.status,answer:await reply.json(),calls};
  }
  for(const [args,status] of [[{provider:null},409],[{noAuth:true},401],[{blank:true},503],[{confirmed:false},403],
    [{question:'一'.repeat(161)},400],[{history:Array(4).fill({})},400],[{row:{error:'stale'}},409],
    [{row:{...current,pos:[20,10]}},409],[{quota:false},429]]){
    const r=await call(args);assert.equal(r.status,status);assert(!r.calls.length);
  }
  const valid=await call();
  assert.equal(valid.status,200);assert.equal(valid.calls.length,2);
  const context=JSON.parse(valid.calls[0].messages[1].content).context;
  assert(!/分赃|幼兽|披风|真实|供词/.test(JSON.stringify(context)));
  const stay={...good,text:'能再说一遍吗？',move:'stay'};
  assert.equal((await call({intent:'treasure'})).status,400);
  for(const intent of ['blocked','cancel','stairs','bar']){
    const {answer,calls}=await call({intent,answers:[good,stay,review]});
    assert.equal(answer.attempt,2);
    assert.deepEqual(Object.keys(JSON.parse(calls[0].messages[1].content).context.moves),
      intent==='bar'?['stay','bar']:['stay']);
  }
  for(const bad of [{...good,loot:'coins'},{...good,move:['quiet']},{...good,move:'steal'},{...good,checked:false},{...good,text:'白狼幼兽在地窖。'},
    {...good,text:'镇长分赃。'},{...good,text:'今夜不带队，夜巡先缓一缓。'},
    {...good,text:'镇北最近不太平。'},{...good,text:'先暂停巡逻。'},
    {...good,text:'灰渡的夜不太安生。'},{...good,text:'外头说法不一。'},{...good,text:'<img>你好'},{...good,text:'好'.repeat(100)}]){
    const r=await call({answers:[bad,stay,review]});
    assert.equal(r.answer.attempt,2);assert.equal(r.answer.text,stay.text);
  }
  const fail={...review,grounded:false};
  assert.equal((await call({answers:[stay,fail,stay,fail]})).status,422);
  for(const [status,error] of [[401,'authentication'],[402,'balance'],[429,'busy'],[503,'unavailable']]){
    const result=await call({answers:[status]});
    assert.equal(result.status,503);assert.deepEqual(result.answer,{error});
  }
  assert.equal((await call({answers:[stay,{...review,extra:1},stay,{...review,authorized:'true'}]})).status,422);
  const trusted=await call({row:{...current,trust:2,confided:true,told:true,cloak:true},
    answers:[{...stay,text:'那只幼兽……我实在不敢再想。'},review]});
  assert.equal(trusted.status,200);
  const seed={...sim.startPoint(),area:'tavern',pos:[16,13]};
  const talk={type:'interact',id:'ron'},end={type:'close'};
  const turn={type:'ronReply',area:'tavern',minute:1080,review:'passed',...valid.answer};
  const l=sim.simulate(seed,[talk,turn,end,{type:'run',ms:2100}]);
  assert(sim.replay(l).ok);assert(l.events.some(e=>e.type==='ronMove'&&e.token));
  assert.equal(l.end.state.travel.ron.x,20);assert.equal(l.end.state.travel.ron.y,12);
  assert(!l.end.state.loot.length&&!l.end.state.notes.length);
  assert.throws(()=>sim.simulate(seed,[talk,{...turn,minute:1081}]));
  assert.throws(()=>sim.simulate(seed,[talk,{...turn,move:'raid'}]));
  const busy=sim.simulate(seed,[talk,turn,{type:'control',id:'ron',op:'interrupt'},end]);
  assert(busy.events.some(e=>e.type==='ronMove'&&e.result==='blocked'));
  assert(sim.replay(busy).ok);
  const late=sim.simulate({...seed,state:{...seed.state,clock:{minute:1259,events:[]}}},[talk,{...turn,minute:1259},end]);
  assert(late.events.some(e=>e.type==='ronReply'&&e.decision==='stay'));
  console.log('PASS Ron auth, budget, fact filtering, review/rewrite, stale proposals, movement, conflict and replay');
})().catch(e=>{console.error(e);process.exitCode=1});
