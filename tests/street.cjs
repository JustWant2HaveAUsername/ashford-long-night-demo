const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const sim=require('../tools/simulate.cjs');
 async function verify(type){
   const log=await run('ashfordReplay.recording()');
   const replay=sim.replay(log);
   assert(log.events.some(e=>e.type===type),type);
   assert.deepEqual(JSON.parse(JSON.stringify(replay.events)),log.events);
   assert.deepEqual(JSON.parse(JSON.stringify(replay.snapshot)),log.end);
   assert(replay.ok);
 }
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const run=code=>page.evaluate(code),wait=code=>page.waitForFunction(code),errors=[];
 try{
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('https://**/*',r=>r.abort());page.setDefaultTimeout(13000);
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
  await run("state={...fresh(),begun:true};area='inn';pos=[15,10];startRecording();showGame();render();passTime(1140,true)");
  await wait("!$('speech').hidden&&$('speech').textContent.includes('猎魔人')");
  assert(await run(`(()=>{
    const el=$('speech'),css=getComputedStyle(el);
    return el.textContent===encounterLines.scout[0][1]&&el.childElementCount===0&&
      css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.textShadow!=='none'&&el.style.getPropertyValue('--voice')==='270';
  })()`));
  await run('freezeGame()');
  await verify('speech');
  assert(await run(`(()=>{
    const a={room:'innUp',x:18,y:11,face:'up'};
    const blocked=fieldSense(state,a,'innUp',[18,9],true);
    const behind=fieldSense(state,a,'innUp',[18,13],true);
    const facing=fieldSense(state,{...a,face:'down'},'innUp',[18,13]);
    return blocked.wall&&!blocked.seen&&!blocked.heard&&behind.heard&&!behind.seen&&facing.seen&&
      !fieldSense(state,a,'inn',[18,13],true);
  })()`));
  // One noise from behind interrupts speech. Break sight and stop moving.
  await run("pos=[17,11];street.footstep();for(let i=0;i<5;i++)street.tick(90)");
  assert(await run("state.travel.stranger.listening&&state.street.kind==='inquiry'"));
  await run("pos=[11,15];for(let i=0;i<12;i++)street.tick(100);pos=[15,10];street.tick(0)");
  assert(await run("!state.suspicion&&!state.travel.stranger.listening&&!state.flags.scoutGone"));
  for(const [width,height] of [[1280,800],[390,844],[844,390],[320,568]]){
    await page.setViewportSize({width,height});
    await run("drawField();street.tick(0)");
    if(process.env.UI_SHOTS)await page.screenshot({path:path.join(process.env.UI_SHOTS,'speech'+width+'.png')});
    assert(await run("(()=>{let r=$('speech').getBoundingClientRect();return r.width&&r.left>=0&&r.right<=innerWidth&&r.bottom<innerHeight})()"));
  }
  await page.setViewportSize({width:1280,height:800});
  await run("saveJourney();restoreJourney(readGuest());resumeGame();render()");
  assert(await run("!open&&!cinematic&&occurred(state,'inquiry')==='pending'"));
  await wait("$('speech').style.getPropertyValue('--voice')==='42'");
  await wait("state.flags.inquiry");
  assert(await run('state.memories[state.notes[0]].lines.length===2'));
  await verify('memory');
  await run("area='innUp';pos=[20,11];startRecording();render();passTime(1155,true)");
  await wait('state.suspicion?.ms>=425');
  assert(await run("!markedDoor(state)&&!open&&!cinematic"));
  await wait('state.flags.scoutGone');
  assert(await run("occurred(state,'mark')==='cancelled'&&!state.flags.scout"));
  await verify('flee');
  await run("passTime(breakIn,true)");
  assert(await run("!atLock(state)&&occurred(state,'attempt')==='cancelled'"));
  await run("state=advanceJourney({...fresh(),begun:true},1200,{room:'town',tiles:[[17,15]]},true).next;area='innUp';pos=[21,12];startRecording();render();passTime(breakIn,true)");
  await wait('state.chase');
  assert(await run("!open&&!cinematic&&area==='innUp'&&!state.flags.ledger"));
  // Use normal player steps and door interactions throughout the chase.
  await run(`window.walkToTarget=async id=>{
    for(let n=0;n<85;n++){
      const target=activeObjects(area,state).find(o=>o.id===id);
      const route=pathTo(area,pos,sides(target),state,(x,y)=>travelReserved(state,area,x,y));
      if(route&&!route.length){
        face=heading(target.x-pos[0],target.y-pos[1]);render();return;
      }
      if(!route){await new Promise(r=>setTimeout(r,80));continue;}
      const [x,y]=route[0];
      await takeStep(heading(x-pos[0],y-pos[1]));
    }
    throw Error('unreachable '+id);
  }`);
  for(const [room,door,y] of [['inn','stairs',13],['town','out',9]]){
    await wait("state.travel.burglar.room==='"+room+"'||state.travel.burglar.y>="+y);
    await run("walkToTarget('"+door+"')");
    await wait("state.travel.burglar.room==='"+room+"'");
    await page.keyboard.press('e');await wait("area==='"+room+"'&&!moving");
  }
  await wait('state.chase?.drop&&!tileBlocked(area,...state.chase.drop,state)');
  assert(await run("!state.flags.ledger&&lore.custody(state).ledger==='town'&&!tileBlocked(area,...state.chase.drop,state)"));
  await verify('drop');
  await run("saveJourney();restoreJourney(readGuest());render();walkToTarget('lostLedger')");
  await page.keyboard.press('e');await wait('state.flags.ledger');
  assert(await run("!open&&!cinematic&&state.loot.length===1&&!state.chase&&lore.custody(state).ledger==='hero'"));
  await run("void passTime(midnight,true)");
  await wait('cinematic');await page.keyboard.press('k');
  await wait('!cinematic&&open');await run('closeScene()');
  assert(await run("occurred(state,'withdraw')==='caught'"));
  await verify('memory');
  await run("state={...fresh(),begun:true};area='inn';pos=[15,10];startRecording();render()");
  assert(await run("ashfordNPC.converse([{id:'keeper',text:'<em>欢迎。</em>'},{id:'witness',text:'谢谢。'}])"));
  await wait("$('speech').textContent.includes('<em>')");
  assert(await run("!$('speech').querySelector('em')&&!open&&!cinematic"));
  await wait("$('speech').textContent.includes('谢谢')");
  assert(await run("!state.notes.length&&!state.flags.inquiry"));
  await verify('converse');
  assert.deepEqual(errors,[]);
  console.log('PASS live speech, responsive layout, restore, suspicion, interrupted marking, pursuit, evidence and external dialogue');
 }catch(e){
  console.log(await run("JSON.stringify({area,pos,open,cinematic,clock:state.clock,event:state.street,b:state.travel?.burglar,s:state.travel?.stranger,alert:state.suspicion,chase:state.chase,flags:state.flags})"));throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
