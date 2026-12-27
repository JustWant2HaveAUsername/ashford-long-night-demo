// Browser regression for the production bundle. The network boundary is fake:
// no real user is created, no email is sent, and no token reaches Supabase.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const server=http.createServer((req,res)=>{
  const f=path.basename(req.url)==='/'?'index.html':path.basename(req.url)||'index.html';
  if(!fs.existsSync('dist/'+f)||!fs.statSync('dist/'+f).isFile()){res.writeHead(404);res.end();return;}
  const type={js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',webp:'image/webp',webmanifest:'application/manifest+json'};
  res.writeHead(200,{'Content-Type':type[f.split('.').pop()]||'application/octet-stream'});
  res.end(fs.readFileSync('dist/'+f));
});
const db=new Map(),errors=[];
const uid='00000000-0000-4000-8000-000000000001';
const email='test@example.invalid';
const user={id:uid,email,role:'authenticated',aud:'authenticated',user_metadata:{},app_metadata:{provider:'email'},created_at:new Date().toISOString()};
const token=['{"alg":"HS256","typ":"JWT"}',JSON.stringify({sub:uid,exp:Math.floor(Date.now()/1000)+3600,role:user.role}),"local-test"].map(s=>Buffer.from(s).toString('base64url')).join('.');
const mock=async route=>{
  const r=route.request(),url=new URL(r.url()),method=r.method();
  const reply=(status,body)=>route.fulfill({status,json:body,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'}});
  if(method==='OPTIONS')return reply(200,{});
  if(url.pathname.endsWith('/token'))return reply(200,{access_token:token,token_type:'bearer',expires_in:3600,refresh_token:'fake',user});
  if(url.pathname.endsWith('/logout'))return reply(200,{});
  if(url.pathname.endsWith('/user')||url.pathname.endsWith('/signup'))return reply(200,user);
  if(url.pathname.endsWith('/recover'))return reply(200,{});
  assert.equal(url.pathname,'/rest/v1/ashford_saves');
  assert.equal(r.headers().authorization,'Bearer '+token);
  const row=db.get(uid);
  if(method==='GET')return reply(200,row?[row]:[]);
  const body=r.postDataJSON();
  if(method==='POST'){
    assert.equal(body.user_id,uid);
    if(row)return reply(409,{code:'23505'});
  }else{
    assert.equal(method,'PATCH');
    if('eq.'+row?.revision!==url.searchParams.get('revision'))return reply(200,[]);
  }
  const revision=(row?.revision||0)+1;
  db.set(uid,{revision,payload:body.payload,updated_at:new Date().toISOString()});
  return reply(200,[{revision}]);
};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
 async function device(size){
   const p=await b.newPage({viewport:size,reducedMotion:'reduce'});
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   await p.route('https://**/*',mock);
   p.setDefaultTimeout(9000);
   await p.goto(base);
   await p.waitForSelector('#accountButton');
   return p;
 }
 async function login(p){
   await p.click('#accountButton');await p.fill('#authEmail',email);
   await p.fill('#authPassword','local-only-fixture');await p.click('#authSubmit');
   await p.waitForSelector('#signOut');
 }
 const synced=p=>p.waitForFunction(()=>document.getElementById('accountButton').textContent==='云端已同步');
 const a=await device({width:1240,height:800});
 await a.click('#accountButton');await a.click('#changeAuth');
 await a.fill('#authEmail',email);await a.fill('#authPassword','register-fixture');
 await a.click('#authSubmit');await a.getByText(/请在邮箱中确认/).waitFor();
 await a.click('#forgot');await a.click('#authSubmit');await a.getByText(/重置链接/).waitFor();
 await a.click('#closeAccount');
 assert.equal(db.size,0);
 await a.evaluate(()=>{state={...fresh(),begun:true,notes:['guest']};saveJourney();showTitle()});
 await login(a);
 await a.waitForSelector('#chooseLocal');
 assert.equal(db.size,0);
 await a.click('#chooseLocal');await synced(a);await a.click('#closeAccount');
 assert.deepEqual(db.get(uid).payload.journey.notes,['guest']);
 const second=await device({width:390,height:844});
 await login(second);await synced(second);await second.click('#closeAccount');
 assert.equal(await second.evaluate('state.notes[0]'),'guest');
 // Keep the first device paused after its edit. If left running, elapsed
 // minutes are a second local edit and correctly trigger another conflict.
 await a.click('#continueGame');await a.keyboard.press('Escape');
 await a.evaluate("state=lore.commit(advanceJourney(state,1155,{room:area,tiles:[pos]},true).next,'badge');travel.tick(state,80,{room:area,tiles:[pos]});travel.control(state,'stranger','interrupt');state=lore.meet(state,'ron','tavern');state.notes.push('A');saveJourney()");
 await synced(a);
 await second.click('#continueGame');
 await second.evaluate("state.notes.push('B');saveJourney()");
 await second.waitForFunction(()=>document.getElementById('accountButton').textContent.includes('冲突'));
 assert.deepEqual(db.get(uid).payload.journey.notes,['guest','A']);
 await second.keyboard.press('Escape');await second.click('#titleButton');
 await second.waitForSelector('#chooseServer');await second.click('#chooseServer');
 assert.deepEqual(await second.evaluate('state.notes'),['guest','A']);
 await second.click('#closeAccount');await second.reload();await synced(second);
 assert.deepEqual(await second.evaluate('state.notes'),['guest','A']);
 assert(await second.evaluate('state.clock.minute===1155&&markedDoor(state)&&!state.flags.scout&&lore.candid(state)&&state.social.met.ron.room==="tavern"'));
 assert(await second.evaluate("ashfordNPC.status('stranger').status==='paused'&&state.travel.stranger.step.t>0"));
 assert.deepEqual(await second.evaluate("state.travel.stranger"),await a.evaluate("state.travel.stranger"));
 await second.click('#continueGame');
 await second.context().setOffline(true);
 await second.evaluate("state.notes.push('offline');saveJourney()");
 await second.context().setOffline(false);await synced(second);
 assert.equal(db.get(uid).payload.journey.notes.at(-1),'offline');
 await a.click('#titleButton');
 await a.click('#accountButton');await a.click('#signOut');await a.waitForSelector('#authForm');
 assert.deepEqual(await a.evaluate('state.notes'),['guest']);
 await second.evaluate("state.phase=4;state.story='demo ending';rememberEnding();saveJourney()");
 await synced(second);
 assert.equal(db.get(uid).payload.endings.length,1);
 assert.equal(db.get(uid).payload.journey.phase,4);
 for(const [width,height] of [[390,844],[844,390],[320,568]]){
   await a.setViewportSize({width,height});
   assert(await a.evaluate("document.getElementById('accountDialog').scrollWidth<=document.getElementById('accountDialog').clientWidth+1"));
 }
 // Exercise the real client, cloud write barrier and function request in one tab.
 const talks=[];
 let mode='ok',release;
 await second.route('**/functions/v1/ron',async route=>{
   const r=route.request(),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
   if(r.method()==='OPTIONS')return route.fulfill({status:200,json:{},headers});
   assert.equal(r.headers().authorization,'Bearer '+token);
   const data=r.postDataJSON();
   const fields=['history','provider','question','revision','speaker'];
   if(mode==='director'){
     assert.equal(data.revision,db.get(uid).revision);
     const saved=db.get(uid).payload.journey;
     assert(!('arc' in data||'flags' in data||'social' in data));
     talks.push(data);
     if(data.direct==='end'){
       assert.equal(saved.phase,3);
       return route.fulfill({status:200,json:{finale:{title:'清晨的信',story:'你在北门逼退了白狼王，带着镇民的信向王都出发。'}},headers});
     }
     assert.equal(data.direct,'offer');assert.equal(data.speaker,'witness');assert(saved.flags.witness);
     return route.fulfill({status:200,json:{speaker:'witness',plan:{title:'桥上的风',opening:'那条路我不敢走了。',steps:['maps','lamp','entry'],reward:'wax'}},headers});
   }
   if(mode==='keeper'){
     assert.equal(data.speaker,'keeper');assert.equal(data.history.length,0);
     const save=db.get(uid).payload.journey;
     assert.equal(save.social.met.keeper.room,'inn');
     assert.equal(save.social.met.keeper.at,save.clock.minute);
     assert.equal(data.revision,db.get(uid).revision);talks.push(data);
     return route.fulfill({status:200,json:{version:'npc-1',speaker:'keeper',model:'fixture',attempt:1,move:'stay',text:'房间给你留好了。'},headers});
   }
   assert.equal(data.speaker,'ron');
   if(mode==='contradiction'){assert.equal(data.intent,'quiet');fields.push('intent');}
   assert.deepEqual(Object.keys(data).sort(),fields.sort());
   assert.equal(data.provider,'deepseek');
   assert.equal(data.revision,db.get(uid).revision);talks.push(data);
   if(mode==='delay')await new Promise(res=>{release=res;});
   if(mode==='limit')return route.fulfill({status:429,headers,json:{error:'limit'}});
   await route.fulfill({status:200,headers,json:{version:'ron-1',model:'fixture',attempt:1,move:'bar',text:'我去吧台坐会儿。'}}).catch(()=>{});
 });
 const ron=async()=>second.evaluate(async()=>{
   state=simulation.openingState();area='tavern';pos=[16,13];face='up';open=false;
   resetClockSample();startRecording();showGame();render();await interact();finishWriting();
 });
 await ron();
 for(const [width,height] of [[390,844],[844,390],[320,568],[1280,800]]){
   await second.setViewportSize({width,height});
   assert(await second.evaluate(`(()=>{const r=$('ronForm').getBoundingClientRect();
     return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.top>=0&&r.width>100;})()`));
 }
 await second.focus('#ronInput');await second.keyboard.type('ewasdj');
 assert.equal(await second.inputValue('#ronInput'),'ewasdj');
 await second.fill('#ronInput','只在这一轮出现的测试提问');await second.keyboard.press('Enter');
 await second.waitForFunction("$('ronStatus').textContent.includes('已复核')");
 await second.evaluate('finishWriting()');
 assert.equal(await second.textContent('#written'),'我去吧台坐会儿。');
 assert(!JSON.stringify(db.get(uid)).includes('只在这一轮'));
 assert(!JSON.stringify(await second.evaluate('ashfordReplay.recording()')).includes('只在这一轮'));
 await second.fill('#ronInput','好的');await second.click('#ronSend');
 await second.waitForFunction("$('ronStatus').textContent.includes('已复核')");
 assert.equal(talks[1].history.length,1);
 await second.evaluate('finishWriting();closeScene()');
 await second.waitForFunction('state.travel.ron.x===16&&state.travel.ron.y===9');
 assert(require('../tools/simulate.cjs').replay(await second.evaluate('ashfordReplay.recording()')).ok);
 mode='contradiction';await ron();
 await second.fill('#ronInput','能一起换到靠窗那桌吗？');await second.click('#ronSend');
 await second.waitForFunction("$('ronStatus').textContent.includes('留在原处')");
 assert(await second.evaluate("finishWriting();$('written').textContent.includes('不挪')"));
 await second.evaluate("closeScene()");
 assert(await second.evaluate("!state.travel.ron"));
 mode='limit';await ron();await second.fill('#ronInput','你好');await second.click('#ronSend');
 await second.waitForFunction("$('ronStatus').textContent.includes('额度')");
 await second.evaluate("finishWriting();closeScene()");
 mode='delay';await ron();await second.fill('#ronInput','你好');await second.click('#ronSend');
 for(let i=0;i<70&&!release;i++)await second.waitForTimeout(60);
 assert(release);await second.evaluate("closeScene()");release();await second.waitForTimeout(250);
 assert(await second.evaluate("!open&&!state.travel.ron&&$('ronForm').hidden"));
 mode='keeper';
 const keeper=()=>second.evaluate(async()=>{
   area='inn';pos=[17,8];face='up';startRecording();render();await interact();finishWriting();
 });
 await keeper();const old=talks.length;
 assert.equal(await second.getAttribute('#ronInput','aria-label'),'对旅店掌柜说');
 for(let i=0;i<2;i++){
   await second.fill('#ronInput','我不喝酒，二楼客房准备好了吗？');await second.click('#ronSend');
   await second.waitForFunction("$('ronStatus').textContent.includes('已复核')");
 }
 assert.equal(talks.length,old+1);
 await second.evaluate('finishWriting();closeScene()');
 assert.equal(await second.evaluate('state.life.book.keeper.preference'),'water');
 assert(!JSON.stringify(await second.evaluate('ashfordReplay.recording()')).includes('准备好了吗'));
 await synced(second);
 assert.equal(db.get(uid).payload.journey.life.book.keeper.preference,'water');
 await second.reload();await synced(second);await second.click('#continueGame');
 assert.equal(await second.evaluate('state.life.book.keeper.preference'),'water');
 await keeper();await second.fill('#ronInput','你还记得我吗？');await second.click('#ronSend');
 await second.waitForFunction("$('ronStatus').textContent.includes('回想')");
 assert(await second.evaluate("finishWriting();$('written').textContent.includes('不喝酒')"));
 assert.equal(talks.length,old+1);
 console.log('PASS keeper speaker isolation, recall, duplicate question and no extra requests');
 console.log('PASS online Ron form, IME hotkeys, privacy, route, replay, limits and cancellation');
 mode='director';
 await second.evaluate(async()=>{
   closeScene();state=lore.commit({...simulation.openingState(),flags:{witness:true}},'witness');
   area='inn';pos=[13,11];face='up';startRecording();render();await interact();
 });
 await second.fill('#ronInput','有什么需要帮忙吗？');await second.click('#ronSend');
 await second.waitForFunction("state.arc.jobs.witness?.source==='model'");
 await second.fill('#ronInput','好，我帮你');await second.click('#ronSend');
 assert(await second.evaluate("state.arc.jobs.witness.accepted"));
 await second.evaluate(async()=>{
   closeScene();state={...state,phase:3,flags:{thanked:true,fought:true},clock:{minute:1800,events:[]}};
   area='town';pos=[19,18];face='down';startRecording();render();await interact();
 });
 await second.locator('#choices button').first().click();
 await second.waitForFunction("state.phase===4&&cinematic");
 assert(await second.evaluate("state.arc.finale==='model'&&unlocked[0].title==='清晨的信'"));
 assert.equal(talks.length,old+3);
 assert(require('../tools/simulate.cjs').replay(await second.evaluate('ashfordReplay.recording()')).ok);
 await second.keyboard.press('k');await second.waitForFunction('onTitle');
 console.log('PASS client director offer, no charge on acceptance, revision gate, cloud finale and replay');
 assert.deepEqual(errors,[]);
 console.log('PASS guest import, two-device restore, write conflicts, retry, reload, guest isolation');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
