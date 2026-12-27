const assert=require('node:assert/strict');
const sim=require('../tools/simulate.cjs'),core=require('../dist/director-core.js');
const copy=x=>JSON.parse(JSON.stringify(x));
function story(session,mode,params={}){
  const {w}=session;
  return session.send({type:'story',mode,speaker:w.dialog?.first.role,minute:w.state.clock.minute,area:w.area,...params});
}
function fixture(seed,area,pos,face='up'){
  const session=sim.create({...seed,area,pos,face,dialog:null});
  return session;
}
function visit(session,id){session.action({type:'interact',id});}
function checkpoint(session){
  const log=session.recording();assert(sim.replay(log).ok);return log.end;
}
function openCase(){
  const p=fixture(sim.directed(),'inn',[10,9]);
  visit(p,'fire');assert(p.w.state.arc.bags.hero.includes('water'));
  p.action({type:'close'});
  const x=fixture(checkpoint(p),'inn',[13,11]);
  visit(x,'witness');
  assert(!core.opportunity(x.w.state,'witness','我能帮忙吗'));
  assert(!story(x,'give',{key:'badge'}));
  assert(story(x,'give',{key:'water'}).includes('石桥'));
  assert(!story(x,'give',{key:'water'}));
  assert.deepEqual(copy(x.w.state.arc.bags.hero),[]);
  return x;
}
async function service(scene,direct,draft,review={grounded:true,authorized:true},quota=true){
  const {handle}=await import('../supabase/functions/ron/handler.mjs');
  const env={SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'public',SUPABASE_SERVICE_ROLE_KEY:'fake',RON_DEEPSEEK_KEY:'test'};
  const body={provider:'deepseek',revision:5,history:[],question:'我能帮忙吗',direct,...(direct==='offer'?{speaker:'witness',intent:'stay'}:{})};
  const request=new Request(env.SUPABASE_URL+'/ron',{method:'POST',headers:{authorization:'Bearer test','Content-Type':'application/json'},body:JSON.stringify(body)});
  let count=0;
  const result=await handle(request,k=>env[k],async(url,opts)=>{
    if(url.endsWith('/auth/v1/user'))return Response.json({id:'fake',email_confirmed_at:'yes'});
    if(url.endsWith('/ashford_npc_context'))return Response.json({room:'inn',phase:0,pos:[13,11],minute:1080});
    if(url.includes('/ashford_saves?revision=eq.5&select=')){
      assert.equal(opts.headers.Authorization,'Bearer test');
      return Response.json([{...scene,notes:['forbidden'],unrelated:'forbidden'}]);
    }
    if(url.endsWith('/ashford_ron_turn'))return Response.json(quota);
    assert.equal(url,'https://api.deepseek.com/chat/completions');
    assert(!opts.body.includes('forbidden')&&!opts.body.includes('我能帮忙吗'));
    const value=++count===1?draft:review;
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(value)}}]});
  });
  return {status:result.status,count,response:await result.json()};
}
(async()=>{
  const tester=require('../tools/eval/player.cjs')(sim.directed());
  tester.visit('fire');tester.close();tester.visit('witness');
  assert(tester.give('water'));
  let calls=0;
  const provider=async()=>{calls++;return {error:'limit'};};
  assert.equal((await tester.submit('能帮忙吗？',provider)).mode,'offer');
  assert.equal((await tester.submit('好，我去',provider)).mode,'accept');
  assert.equal((await tester.submit('已经查清了',provider)).mode,'report');
  assert.equal(calls,1);tester.close();checkpoint(tester.session);
  const x=openCase(),s=x.w.state,ctx=core.opportunity(s,'witness','我能帮忙吗');
  assert(ctx.familiar);
  const plan={title:'桥后的路',opening:'我走不动，能劳你跑一趟么？',steps:['entry','lamp','maps'],reward:'wrap'};
  const proposal=await service(s,'offer',plan);
  assert.equal(proposal.count,2);assert.equal(proposal.status,200);
  for(const invalid of [{steps:['maps','maps','lamp']},{reward:'money'},{steps:['depose','maps','lamp']},{title:'幕后凶手'}]){
    const d={...plan,...invalid};
    assert(!story(x,'offer',{plan:d}));
    assert.equal((await service(s,'offer',d)).status,422);
  }
  assert.equal((await service(s,'offer',plan,{authorized:false,grounded:true})).status,422);
  assert.equal((await service(s,'offer',plan,undefined,false)).count,0);
  assert(story(x,'offer',{plan:proposal.response.plan,online:true}));
  assert(story(x,'accept'));assert(!story(x,'accept'));
  assert(story(x,'report').includes('客账'));
  assert.equal(x.w.state.loot.length,0);
  const declined=sim.create(checkpoint(x));assert(story(declined,'decline'));
  assert(!story(declined,'report'));assert(!core.opportunity(declined.w.state,'witness','我能帮忙吗'));
  x.action({type:'close'});
  let seed=checkpoint(x);
  for(const [room,id,y,next] of [['inn','detail-15-8',9,'lamp'],['home_potter','potter',11,'maps'],['home_scribe','scribe',11,'return']]){
    const p=fixture(seed,room,[15,y]);visit(p,id);
    p.action({type:'close'});seed=checkpoint(p);assert.equal(seed.state.arc.jobs.witness.next,next);
  }
  const p=fixture(seed,'inn',[13,11]);visit(p,'witness');
  assert(story(p,'report'));assert(!story(p,'report'));assert(!story(p,'offer',{plan}));
  assert.deepEqual(copy(p.w.state.loot),['干净的绷带']);
  assert(!p.w.state.arc.bags.witness.includes('wrap'));
  assert(p.w.state.arc.bags.hero.includes('wrap'));
  p.action({type:'close'});
  const night=fixture(checkpoint(p),'innUp',[21,9],'right');visit(night,'bed');
  night.action({type:'choose',action:'night'});
  const alarm=checkpoint(night);assert.equal(alarm.state.phase,2);assert.match(alarm.state.story,/惊醒/);
  assert.equal(alarm.area,'innUp');
  const saved=fixture(alarm,'town',[16,9]);visit(saved,'refugee');
  saved.action({type:'choose',action:'evacuate'});
  const fight=fixture(checkpoint(saved),'town',[17,7]);visit(fight,'beast');fight.action({type:'choose',action:'fight'});
  const dawn=fixture(checkpoint(fight),'town',[15,13]);visit(dawn,'villager');dawn.action({type:'choose',action:'thanks'});
  const road=fixture(checkpoint(dawn),'town',[19,18],'down');visit(road,'road');
  const scene={...road.w.state,area:road.w.area,pos:road.w.pos};
  const finale={title:'桥边的灯',story:'你在北门击退了白狼王。晨光里，你带着旅人给的绷带，策马走向王都。'};
  const res=await service(scene,'end',finale);
  assert.equal(res.count,2);assert.equal(res.status,200);
  assert.equal((await service({...scene,pos:[1,2]},'end',finale)).count,0);
  assert.equal((await service(scene,'end',{...finale,story:'维克托被斩杀。'})).status,422);
  road.send({type:'choose',id:'road',action:'leave',finale:res.response.finale});
  const end=checkpoint(road).state;assert.equal(end.story,finale.story);assert.equal(end.phase,4);
  assert.equal(end.arc.finale,'model');assert.equal(end.arc.jobs.witness.closed,'paid');
  const fresh=sim.directed();fresh.state.flags.returned='early';
  const quiet=sim.simulate(fresh,[{type:'wait',until:1440}]);
  assert.equal(quiet.end.state.phase,3);assert(!quiet.end.state.social.done.alarm);assert(sim.replay(quiet).ok);
  const sleeping=fixture(fresh,'innUp',[21,9],'right');visit(sleeping,'bed');sleeping.action({type:'choose',action:'night'});
  assert.match(checkpoint(sleeping).state.story,/路费/);
  const awake=fixture(fresh,'innUp',[21,9],'right');awake.action({type:'wait',until:1440});
  assert.equal(checkpoint(awake).state.clock.events.at(-1).result,'scared');
  const wait=sim.simulate(sim.directed(),[{type:'wait',until:1440}]);
  assert.equal(wait.end.state.phase,2);assert.match(wait.end.state.story,/等候/);assert(sim.replay(wait).ok);
  const before=sim.directed();before.state.clock.minute=1439;
  const tick=sim.simulate(before,[{type:'run',ms:2500}]);
  assert.equal(tick.end.state.phase,2);assert.equal(tick.events.filter(e=>e.type==='midnight').length,1);
  assert(sim.replay(tick).ok);
  console.log('PASS NPC offer, consent, proof, payout, replay, three midnight sources, quiet night, guarded generation and credits');
})().catch(e=>{console.error(e);process.exitCode=1});
