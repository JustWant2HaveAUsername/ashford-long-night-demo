const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
    await page.route('https://**/*',r=>r.abort());
    page.setDefaultTimeout(8500);
    const run=x=>page.evaluate(x),wait=x=>page.waitForFunction(x),tap=x=>page.locator(x).tap();
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
    await run("state=simulation.openingState();area='inn';pos=[10,9];face='up';startRecording();showGame();render()");
    await run("interact()");await run("closeScene();pos=[13,11];startRecording();render();void interact()");
    await tap('#giveItem');await tap('[data-item=water]');
    await wait('state.flags.witness&&pauseStart===null');
    const chat=async q=>{await page.fill('#ronInput',q);await tap('#ronSend')};
    await chat('需要我帮忙吗？');
    assert(await run("!!state.arc.jobs.witness&&!state.arc.jobs.witness.accepted"));
    await chat('好，我去查');
    assert(await run("state.arc.jobs.witness.accepted"));
    await chat('我都查清了');
    assert(await run("state.loot.length===0&&$('written').textContent.includes('还差')"));
    await run("closeScene()");
    assert(await run("!$('sideQuest').hidden&&$('mainQuest').contains($('sideQuest'))"));
    assert(require('../tools/simulate.cjs').replay(await run('ashfordReplay.recording()')).ok);
    const job=await run('state.arc.jobs.witness');
    await page.reload();await tap('#continueGame');
    assert.deepEqual(await run('state.arc.jobs.witness'),job);
    for(const [width,height] of [[320,568],[844,390],[1280,800]]){
      await page.setViewportSize({width,height});
      await tap('#sideQuest');
      assert(await run("$('satchel').open&&$('satchel').scrollWidth<=$('satchel').clientWidth+1&&$('packJobs').textContent.includes('旅人')"));
      await tap('#packClose');await wait('pauseStart===null');
    }
    await run("area='innUp';pos=[21,9];face='right';startRecording();render();void interact()");
    await tap('#choices button:first-child');await wait('cinematic');await page.keyboard.press('k');
    await wait("!cinematic&&open&&state.phase===2");
    assert(await run("area==='innUp'&&$('written').textContent.includes('惊醒')"));
    const go=async (x,y,dir='up')=>run("closeScene();area='town';pos=["+x+","+y+"];face='"+dir+"';startRecording();render();void interact()");
    await go(16,9);await wait('cinematic');await page.keyboard.press('k');await wait('state.flags.evacuated&&open');
    await go(17,7);await tap('#choices button:first-child');await wait('cinematic');await page.keyboard.press('k');
    await wait('state.phase===3');await go(15,13);await wait('state.flags.thanked');
    await go(19,18,'down');await tap('#choices button:first-child');await wait('state.phase===4&&cinematic');
    assert(await run("state.arc.finale==='local'&&unlocked.length===1&&state.story.includes('没来得及')"));
    await page.keyboard.press('k');await wait('onTitle');
    await run("unlocked.push({title:'旧篇',story:'旧稿',loot:[]});openBook(true)");
    assert(await run("entries.length===1&&$('pageText').textContent===state.story"));
    assert.deepEqual(errors,[]);
    console.log('PASS guest offer, refusal of false report, persisted HUD, touch inventory, sleep, rescue, fight, farewell, new archive');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
