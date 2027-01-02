// Real keyboard events, multi-touch, and long presses in an isolated Chromium context.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    page.on('pageerror',e=>errors.push(e.stack??e.message));
    await page.route('https://**/*',r=>r.abort());
    page.setDefaultTimeout(6000);
    // Baseline controller tests use north-up. See camera.cjs for rotated views.
    await page.addInitScript(()=>localStorage.setItem('ashford-view-v1','0'));
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
    const run=s=>page.evaluate(s),idle=()=>page.waitForFunction(()=>!moving);
    const start=async(x=14,y=14)=>{await idle();await run('stopInput();pos=['+x+','+y+'];render()');};
    const keys=page.keyboard,shots=process.env.UI_SHOTS;
    await run("state=fresh();state.begun=true;area='town';showGame();open=false;cinematic=false;pos=[14,14];render()");
    const roster=await run(`(()=>{
      const actors=Object.keys(wardrobe),dirs=['upLeft','up','upRight','left','right','downLeft','down','downRight'];
      const sheet=surface(8*84,actors.length*126,()=>{
        actors.forEach((role,i)=>dirs.forEach((d,j)=>{
          box(84*j,126*i,84,126,(i+j)%2?'#37374b':'#2c2c3d');
          person((84*j+10)/4,(126*i+57)/4,null,d,0,false,role);
        }));
      });
      const ctx=sheet.getContext('2d');
      for(let i=0;i<actors.length;i++){
        const seen=new Set();
        for(let j=0;j<8;j++){
          const bytes=ctx.getImageData(j*84,i*126,84,126).data;
          let hash=1;
          for(let k=0;k<bytes.length;k+=4)if(bytes[k]!==55&&bytes[k]!==44)hash=(Math.imul(hash,31)+bytes[k])|0;
          seen.add(hash);
        }
        if(seen.size!==8)throw Error('duplicate facing '+actors[i]);
      }
      return sheet.toDataURL();
    })()`);
    if(shots)fs.writeFileSync(path.join(shots,'eight.png'),Buffer.from(roster.split(',')[1],'base64'));
    for(const [a,b,dir,x,y] of [['w','d','upRight',15,13],['ArrowLeft','ArrowUp','upLeft',13,13],
      ['s','a','downLeft',13,15],['ArrowRight','ArrowDown','downRight',15,15]]){
      await start();
      await keys.down(a);await keys.down(b);await keys.up(a);await keys.up(b);
      await idle();assert.deepEqual(await run('[face,...pos,pressedDirections.size]'),[dir,x,y,0]);
      await start();await page.locator('[data-move='+dir+']').tap();
      await idle();assert.deepEqual(await run('[face,...pos]'),[dir,x,y]);
    }
    await start();
    const duration=await run("pushDirection('w');pushDirection('d');currentStep.duration/stepTime");
    assert(Math.abs(duration-Math.SQRT2)<.0001);
    await run("releaseDirection('d')");
    await page.waitForFunction(()=>pos[1]<14&&face==='up');
    await run("releaseDirection('w')");await idle();
    assert.equal(await run('pos[0]'),15);
    // Release a chord across two rendered frames, recording every intermediate pose.
    await start();
    const poses=await run(`(async()=>{
      const original=drawWorld,points=[];
      drawWorld=(...args)=>{points.push(args[2]);original(...args);};
      const frame=()=>new Promise(requestAnimationFrame);
      try{
        pushDirection('d');pushDirection('w');await frame();
        releaseDirection('d');await frame();releaseDirection('w');
        while(moving)await frame();
        return points;
      }finally{drawWorld=original;}
    })()`);
    assert.deepEqual(poses.at(-1),[15,13]);
    for(let i=1;i<poses.length;i++)assert(poses[i][0]>=poses[i-1][0]&&poses[i][1]<=poses[i-1][1]);
    await start(11,11);
    await page.locator('[data-move=downLeft]').tap();await idle();
    assert.deepEqual(await run('[face,...pos]'),['downLeft',11,11]);
    await start(13,12);
    assert(await run("ashfordNPC.moveTo('villager',14,13)"));
    assert.equal(await run("availableNpc('villager').face"),'downLeft');
    await run("face='downRight';render()");
    assert.equal(await run('adjacent()?.id'),'villager');
    await run('state=fresh();state.begun=true');
    const client=await page.context().newCDPSession(page);
    const touches=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
    const point=async(selector,id)=>{
      const {x,y,width,height}=await page.locator(selector).boundingBox();
      return {x:x+width/2,y:y+height/2,id};
    };
    await start();
    const up=await point('[data-move=up]',1),right=await point('[data-move=right]',2);
    await touches('touchStart',up,right);
    assert.equal(await run('heldDirection()'),'upRight');
    await touches('touchEnd');await idle();
    assert.deepEqual(await run('[...pos,pressedDirections.size,activePointers.size]'),[15,13,0,0]);
    await start();
    await touches('touchStart',up);
    await touches('touchMove',await point('[data-move=upRight]',1));
    await page.waitForFunction(()=>heldDirection()==='upRight');
    await touches('touchCancel');await idle();
    assert(await run("!heldDirection()&&!activePointers.size&&!document.querySelector('.pad .pressed')"));
    await start(8,12);
    await touches('touchStart',up);
    await page.waitForTimeout(850);
    assert(await run("heldDirection()==='up'&&window.getSelection().isCollapsed"));
    await touches('touchEnd');await idle();
    await run("face='upRight';render()");
    await touches('touchStart',await point('#objective',3));await page.waitForTimeout(850);
    await touches('touchEnd');
    assert(await run(`['objective','page','world','choices','interact','story'].every(id=>{
      const el=$(id);
      return getComputedStyle(el).userSelect==='none'&&['contextmenu','selectstart','dragstart'].every(type=>
        !el.dispatchEvent(new Event(type,{bubbles:true,cancelable:true})));
    })`));
    await run("window.getSelection().selectAllChildren(document.body)");
    await page.waitForFunction(()=>window.getSelection().isCollapsed);
    if(await run("!!$('authEmail')")){
      assert(await run(`['authEmail','authPassword'].every(id=>getComputedStyle($(id)).userSelect==='text'&&
        $(id).dispatchEvent(new Event('contextmenu',{bubbles:true,cancelable:true})))`));
    }
    if(shots)await page.screenshot({path:path.join(shots,'mobile-eight.png')});
    await page.emulateMedia({reducedMotion:'reduce'});await start();
    await keys.down('s');await keys.down('d');await keys.up('d');await keys.up('s');await idle();
    assert.deepEqual(await run('pos'),[15,15]);
    assert.deepEqual(errors,[]);
    console.log('PASS',process.argv[2]||'dist','8 distinct poses per role, keys, multi-touch, drag, cancellation, selection, NPC, corners and reduced motion');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
