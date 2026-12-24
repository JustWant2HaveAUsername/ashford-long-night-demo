// Run the real patrol clock alongside player input in an isolated browser.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
    const run=code=>page.evaluate(code);
    await run('Promise.all([portraitSheet.decode(),courtSheet.decode()])');
    await run("state=fresh();state.begun=true;area='north';pos=[17,16];showGame();render()");
    await page.waitForFunction("state.npcs?.[0]?.north?.tracker && state.npcs[0].north.sentry");
    assert(await run("clockRunning()&&state.npcs[0].north.tracker.y>=9&&ashfordNPC.status('sentry').room==='north'"));
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction('!moving&&pos[1]===17');
    await run('pauseGame()');
    const paused=await run('JSON.stringify(state.npcs)');
    await page.waitForTimeout(800);
    assert.equal(await run('JSON.stringify(state.npcs)'),paused);
    await run('resumeGame();saveJourney();restoreJourney(readGuest());render()');
    assert.equal(await run('JSON.stringify(state.npcs)'),paused);
    await page.emulateMedia({reducedMotion:'reduce'});
    await run(`(async()=>{
      for(const [id,[room]] of Object.entries(courtMembers)){
        state=fresh();area=room;
        const npc=activeObjects(room,state).find(o=>o.id===id);
        pos=sides(npc).find(t=>!tileBlocked(area,...t,state));
        face=heading(npc.x-pos[0],npc.y-pos[1]);
        render();
        if(adjacent()?.id!==id)throw Error('target '+id);
        await interact();
        if(!open||$('portraits').hidden||$('portraitRight').hidden||
            !$('story').textContent.includes(npc.say))throw Error('dialogue '+id);
        closeScene();
      }
    })()`);
    assert.deepEqual(errors,[]);
    console.log('PASS simultaneous patrol, player movement, pause, save and seven portraits');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
