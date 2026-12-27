const assert=require('node:assert/strict'),vm=require('node:vm');
const rules=require('../tools/rules.cjs')();
const {sim,cast,travel,sides,tileBlocked,ai,lore}=vm.runInContext('({sim:simulation,cast,travel,sides,tileBlocked,ai:residentsAI,lore})',rules);
const player=require('../tools/eval/player.cjs');
const review={authorized:true,inCharacter:true,grounded:true};
const base={room:'town',phase:0,minute:1081,pos:[18,13],shared:[]};
const json=x=>JSON.parse(JSON.stringify(x));
async function test(){
  const {handle}=await import('../supabase/functions/ron/handler.mjs');
  const {default:data}=await import('../supabase/functions/ron/speakers.mjs');
  const {townContext}=await import('../supabase/functions/ron/town.mjs');
  assert.equal(Object.keys(data.profiles).length,25);
  assert.deepEqual(Object.keys(data.profiles).sort(),Object.keys(cast).filter(k=>k!=='hero').sort());
  async function call(id,row,option,answer,quota=true,ok=review){
    const calls=[],env={SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'fixture',
      SUPABASE_SERVICE_ROLE_KEY:'fixture',RON_DEEPSEEK_KEY:'fixture'};
    const request=new Request(env.SUPABASE_URL+'/ron',{method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer test'},
      body:JSON.stringify({provider:'deepseek',speaker:id,revision:7,intent:option,question:'你还好吗？',history:[],facts:['forged']})});
    const result=await handle(request,k=>env[k],async(u,opts)=>{
      if(u.endsWith('/auth/v1/user'))return Response.json({id:'fake',email_confirmed_at:'ok'});
      if(u.endsWith('/ashford_npc_context')){
        assert.equal(opts.headers.Authorization,'Bearer test');
        assert.deepEqual(JSON.parse(opts.body),{expected:7,person:id});
        return Response.json(row);
      }
      if(u.endsWith('/ashford_ron_turn'))return Response.json(quota);
      assert.equal(u,'https://api.deepseek.com/chat/completions');
      const body=JSON.parse(opts.body);assert(!opts.body.includes('forged'));
      assert.equal(body.model,'deepseek-flash');
      calls.push(JSON.parse(body.messages[1].content));
      const v=calls.length===1?answer:ok;
      return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(v)}}]});
    });
    return {status:result.status,calls,answer:await result.json()};
  }
  const sample={move:'stay',checked:true,text:'嗯，先让我想想。'};
  for(const id of ['hero','former','__proto__','toString'])assert.equal((await call(id,base,'stay',sample)).status,400);
  assert.equal((await call('guard',base,'stay',sample)).status,409);
  assert.equal((await call('mayor',base,'stay',sample,false)).calls.length,0);
  assert.equal((await call('mayor',base,'stay',{...sample,text:'我跟维克托分赃。'})).status,422);
  assert.equal((await call('mayor',base,'stay',sample,true,{...review,grounded:false})).status,422);
  assert.equal((await call('mayor',base,'pause',{...sample,move:'pause'})).status,422);
  const leaked={...base,past:{count:3,items:[{at:1080,topic:'watch'},{at:1080,topic:'forged'}]},shared:['bypass','confront']};
  const view=townContext('mayor',leaked,'stay');
  assert(view.facts.some(x=>x.includes('维克托'))&&!view.facts.some(x=>x.includes('树下')));
  assert.equal(view.memory.length,1);
  for(const id of Object.keys(data.profiles)){
    const seed=sim.populated(),s=seed.state;
    const a=travel.locate(s,id);
    seed.area=a.room;
    seed.pos=sides(a).find(([x,y])=>!tileBlocked(a.room,x,y,s));
    const p=player(json(seed));
    p.visit(id);
    let seen=0;
    const e=await p.submit('北门的巡夜最近怎么样？',async(q,h,signal,intent,speaker)=>{
      assert.equal(id,speaker);assert.equal(h.length,0);
      const actor=p.w.state.travel?.[id];
      const row={...base,room:p.w.area,pos:p.w.pos,minute:p.w.state.clock.minute,actor:actor&&{...actor,busy:!!actor.job}};
      const r=await call(id,row,intent,sample);
      assert.equal(r.status,200,id);assert.equal(r.calls.length,2);
      const context=r.calls[0].context;
      if(id!=='ron')assert.equal(context.name,lore.name(id));
      assert(!JSON.stringify(context).match(/分赃|暗窖|密道|谋杀|杀死|幼兽|赃物/),id);
      seen++;return r.answer;
    });
    assert.equal(seen,1);assert.equal(e.model,'deepseek-flash',id);
    p.close();assert.equal(p.w.state.life.book[id].items[0].topic,'watch');
    assert(!JSON.stringify(p.w.state).includes('最近怎么样'));
    const log=p.session.recording();assert(sim.replay(log).ok,id);
    const again=player(json(log.end));again.visit(id);
    const recall=await again.submit('你还记得我吗？',()=>{throw Error('no service for memory')});
    assert.equal(recall.review,'recall');assert.match(recall.text,/巡夜/);again.close();
    assert(!sim.populated().state.life.book[id]);
  }
  const seed=sim.populated();seed.area='town';seed.pos=[14,12];
  seed.state.travel.villager={x:15,y:12,room:'town',origin:'town',stack:[],job:{kind:'schedule',room:'town',priority:10,token:'home',goals:[[15,15]]}};
  const lane=json(seed);lane.pos=[13,12];lane.state.travel.villager.face='left';
  const crossing=sim.simulate(lane,[{type:'move',dir:'right'},{type:'run',ms:4500}]);
  assert(crossing.events.some(e=>e.type==='yield'&&e.previous==='home'));
  assert(crossing.events.some(e=>e.type==='speech'&&e.text.includes('梨子')));
  assert.equal(crossing.end.state.travel.villager.last.token,'home');
  assert.equal(crossing.end.state.travel.villager.last.result,'arrived');
  assert(sim.replay(crossing).ok);
  delete lane.state.travel.villager;
  lane.state.clock.minute=1091;
  lane.state.life.book.villager={count:1,items:[{topic:'pressure',at:1082}]};
  const wary=sim.simulate(lane,[{type:'move',dir:'right'},{type:'run',ms:1000}]);
  assert(wary.events.some(e=>e.type==='recognition'&&e.move==='aside'));
  assert(wary.events.some(e=>e.type==='speech'&&e.text.includes('别再逼我')));
  assert(sim.replay(wary).ok);
  assert.equal(ai.preference('我不喝酒，二楼客房准备好了吗？'),'water');
  for(const q of ['我不喝酒吗？','听说我不喝酒','他讲我不喝酒'])assert.equal(ai.preference(q),undefined);
  const p=player(json(seed));p.visit('villager');
  const e=await p.submit('稍等一下行吗？',async(q,h,signal,intent,speaker)=>{
    assert.equal(intent,'pause');
    return {speaker,move:intent,version:'npc-1',text:'好，我歇一会儿。',attempt:1,model:'fixture'};
  });
  assert.equal(e.decision,'pause');p.close();
  assert.equal(p.w.state.travel.villager.stack[0].token,'home');
  p.run(1600);
  const saved=p.session.snapshot();assert.equal(saved.state.travel.villager.job.remaining,1600);
  const log=sim.simulate(saved,[{type:'run',ms:4000}]);
  assert.equal(log.end.state.travel.villager.last.token,'home');assert.equal(log.end.state.travel.villager.last.result,'arrived');
  assert(sim.replay(log).ok);
  const all=sim.populated();all.area='tavern';all.pos=[15,15];
  const night=sim.simulate(all,[{type:'wait',until:1440}]);
  assert.equal(new Set(night.events.filter(e=>e.type==='routine').map(e=>e.id)).size,22);
  assert.deepEqual(json(night.end.state.clock.events.filter(x=>x.result!=='done').map(x=>x.result)),['answered','chalk','picking','atGate','fled']);
  assert(sim.replay(night).ok);
  console.log('PASS 25 speakers, scope, quota, disclosures, per-actor recall, interrupted schedule, whole night and replay');
}
test().catch(e=>{console.error(e);process.exitCode=1});
