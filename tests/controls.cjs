// Run in an isolated browser profile. No Supabase or other network requests.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,isMobile:true});
    const errors=[];
    page.on('dialog',d=>{errors.push(d.message());void d.dismiss()});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    page.setDefaultTimeout(8000);
    const tap=s=>page.locator(s).tap(), key=k=>page.keyboard.press(k);
    const run=s=>page.evaluate(s);
    const shot=async(s,n)=>{
      if(process.env.UI_SHOTS)await page.locator(s).screenshot({path:path.join(process.env.UI_SHOTS,n+'.png')});
    };
    // Baseline controller tests use north-up. See camera.cjs for rotated views.
    await page.addInitScript(()=>localStorage.setItem('ashford-view-v1','0'));
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
    await tap('#newGame');await page.waitForSelector('#skipScene');await key('k');
    await page.waitForFunction(()=>state.begun&&!cinematic);
    await run("window.testMarker=true;state.notes=['旧线索'];unlocked.push({title:'原结局',story:'旧事',loot:[]});saveJourney();showTitle()");
    const original=await run('JSON.stringify(state)');
    await tap('#newGame');
    assert.equal(await run('document.activeElement.id'),'confirmCancel');
    await shot('#confirmBox','prompt');
    await key('ArrowRight');assert.equal(await run('document.activeElement.id'),'confirmAccept');
    await key('Escape');assert(await run("onTitle&&!$('confirmBox').open"));
    assert.equal(await run('JSON.stringify(state)'),original);
    await tap('#continueGame');
    for(const [width,height] of [[390,844],[844,390],[568,320],[320,568]]){
      await page.setViewportSize({width,height});
      const result=await page.locator('.pad button').evaluateAll(bs=>bs.map(b=>{
        const {x,y,width,height}=b.getBoundingClientRect();
        return [b.textContent,width,height,x,y,getComputedStyle(b,'::before').clipPath];
      }));
      assert.equal(result.length,8);
      for(const [label,w,h,x,y,clip] of result){
        assert.equal(label,'');assert(w>=44&&h>=44&&x>=0&&y>=0&&x+w<=width&&y+h<=height+1);
        assert(clip.startsWith('polygon('));
      }
      await shot('.pad','pad'+width);
      await tap('#pauseButton');
      // The mayor is walking while the menu is closed. Compare the full
      // state at the actual pause boundary, including any unfinished edge.
      const paused=await run('JSON.stringify(state)');
      await tap('#reset');
      assert(await run("$('confirmBox').open&&$('pause').open&&pauseStart!==null"));
      assert(await run("$('confirmBox').scrollHeight<=$('confirmBox').clientHeight+1"));
      assert(await page.locator('#confirmDetail').evaluate(el=>el.clientHeight<=parseFloat(getComputedStyle(el).lineHeight)*2+1));
      if(width===320)await shot('#confirmBox','small');
      await key('j');assert(await run("!$('journal').open"));
      await tap('#confirmCancel');assert(await run("$('pause').open&&!$('confirmBox').open"));
      assert.equal(await run('JSON.stringify(state)'),paused);
      assert.deepEqual(await run('state.notes'),['旧线索']);
      await tap('#resume');
    }
    await run("area='town';pos=[12,14];render()");
    for(const dir of ['up','right','down','left']){
      await tap('[data-move='+dir+']');await page.waitForFunction(()=>!moving);
      assert.equal(await run('face'),dir);
      assert.equal(await run('pressedDirections.size'),0);
    }
    assert.deepEqual(await run('pos'),[12,14]);
    const box=await page.locator('[data-move=right]').boundingBox();
    await page.mouse.move(box.x+12,box.y+12);await page.mouse.down();
    await page.waitForFunction(()=>pos[0]>=14);
    assert(await run("document.querySelector('[data-move=right]').classList.contains('pressed')"));
    await page.mouse.up();await page.waitForFunction(()=>!moving);
    assert(await run("heldDirection()===null&&!document.querySelector('.pad .pressed')"));
    await tap('#pauseButton');await tap('#reset');await key('ArrowRight');await key('Enter');
    await page.waitForFunction(()=>cinematic&&area==='inn');
    await key('k');await page.waitForFunction(()=>!cinematic&&state.begun);
    assert(await run("state.notes.length===0&&unlocked.length===1"));
    await run("area='town';pos=[17,4];void passTime(midnight,true)");
    await page.waitForFunction(()=>!!lineAdvance);
    await tap('#pauseButton');await tap('#reset');await key('Escape');
    assert(await run("$('pause').open&&!!lineAdvance"));
    await tap('#reset');await tap('#confirmAccept');
    await page.waitForFunction(()=>window.testMarker&&cinematic&&area==='inn'&&state.phase===0);
    await key('k');await page.waitForFunction(()=>!cinematic&&state.begun);
    assert(await run("state.phase===0&&area==='inn'&&!open&&unlocked.length===1"));
    await run('showTitle()');await tap('#newGame');await tap('#confirmAccept');
    await page.waitForFunction(()=>cinematic);await key('k');await page.waitForFunction(()=>!cinematic&&state.begun);
    assert.deepEqual(errors,[]);
    console.log('PASS',process.argv[2]||'dist','title, pause, mid-cutscene, 4 viewports, direction taps and hold');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
