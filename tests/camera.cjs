// Rotate a real WebGL scene in an isolated browser, never a player's profile.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const p=await browser.newPage({viewport:{width:1010,height:620},reducedMotion:'reduce',hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(/canvas map|3D unavailable/.test(m.text()))errors.push(m.text());});
    await p.route('https://**/*',r=>r.abort());
    await require('../tools/scenery/browser.cjs')(p,process.argv[2]);
    p.setDefaultTimeout(12000);
    const run=s=>p.evaluate(s),key=k=>p.keyboard.press(k),idle=()=>p.waitForFunction(()=>!moving&&orbit.settled);
    const capture=async name=>{
      if(process.env.UI_SHOTS)await p.screenshot({path:path.join(process.env.UI_SHOTS,name+'.png')});
    };
    await p.waitForFunction('relief.ready');
    await run("state=fresh();state.begun=true;showGame();open=false;cinematic=false;area='town';pos=[14,14];face='down';render()");
    assert(await run('stage.visible&&solidTerrain'),errors.join(' '));
    await key('0');
    for(let i=0;i<8;i++){
      assert.equal(await run('orbit.angle'),i);
      await run(`(()=>{
        area='town';pos=[14,14];face='down';render();
        const f=lastCamera.project,p=f(14.5*64,15*56-25);
        for(const outdoors of [true,false]){
          const cam=stageCamera(outdoors?'town':'inn',pos,null,outdoors);
          for(const x of [10,14,18]){
            const u=(x+.5)*64,v=15*56-25,foot=cam.project(u,v);
            const q=cam.project(...cam.billboard(u,v,32,96));
            if(Math.abs(q.x-foot.x-32*foot.scale)>1e-6||Math.abs(q.y-foot.y+96*foot.scale)>1e-6||
               Math.abs(q.depth-foot.depth)>1e-6)throw Error('sprite skew or aspect ratio');
          }
        }
        for(const dir of compass){
          const world=orbit.world(dir),[dx,dy]=directions[world];
          if(orbit.screen(world)!==dir)throw Error('heading '+dir);
          const q=f((14.5+dx)*64,(15+dy)*56-25);
          const sign=n=>Math.abs(n)<.0001?0:Math.sign(n);
          if(String([sign(q.x-p.x),sign(q.y-p.y)])!==String(directions[dir]))throw Error('axes '+[orbit.angle,dir,world,q.x-p.x,q.y-p.y]);
        }
      })()`);
      const expected=await run("directions[orbit.world('up')].map(v=>14+v)");
      await key('ArrowUp');await idle();
      assert.deepEqual(await run('[orbit.screen(face),...pos]'),['up',...expected]);
      const diagonal=await run("pos=[14,14];render();directions[orbit.world('upRight')].map(v=>14+v)");
      await run("pushDirection('w');pushDirection('d');releaseDirection('w');releaseDirection('d')");
      await idle();
      assert.deepEqual(await run('[orbit.screen(face),...pos]'),['upRight',...diagonal]);
      const original=await run('face');
      await key('r');await idle();
      assert.equal(await run('face'),original,'view must not turn the actor in the simulation');
    }
    console.log('PASS eight rotations × eight controller directions, keyboard steps and world headings');
    await run("pos=[7,6];render()");
    assert(await run("[...lastCamera.hiddenMeshes].some(k=>k.startsWith('house0@'))"),'inn must clear');
    await capture('behind');
    await run(`(()=>{
      const hero={x:7,y:6,type:'npc',role:'hero',face:'down'};
      const npc={...hero,role:'guard'};
      const shot=actors=>drawWorld(area,state,pos,face,0,null,{hideHero:true,actors});
      shot([npc]);
      if(lastCamera.hiddenMeshes.size)throw Error('NPC-only cutaway');
      render();
      if(['stool-1-1','barrel-1-1','post-1-1','well-1-1','bush','sprig'].some(canCoverHero))throw Error('prop cutaway');
      const camera=stageCamera(area,pos,null,true);
      const test=(n,prior)=>{
        const sight=heroSight(camera,hero,prior);
        const cleared=sight.cover('house0',1,2,.5,{hit:()=>n-->0});
        return cleared?sight.hidden:null;
      };
      const cleared=test(8);
      if(test(7)||!cleared||!test(6,cleared)||test(5,cleared))throw Error('majority or hysteresis');
      const clue={id:'cameraProbe',x:8,y:6,type:'tracks',name:'test'};
      scenes.town.push(clue);glintKey='';render();
      const el=document.querySelector('#glints [data-id="cameraProbe"]');
      if(!el||getComputedStyle(el).visibility==='hidden')throw Error('clue behind cleared building');
      scenes.town.pop();glintKey='';render();
    })()`);
    await key('q');await key('q');await key('q');await key('q');
    assert(await run("![...lastCamera.hiddenMeshes].some(k=>k.startsWith('house0@'))"),'restore on turn');
    await capture('opposite');
    await key('0');await run("pos=[19,14];render()");
    assert(await run("[...lastCamera.hiddenMeshes].some(k=>k.startsWith('pine'))"),'tree must clear');
    await capture('pine');
    await run("pos=[19,16];render()");
    assert(await run("![...lastCamera.hiddenMeshes].some(k=>k.startsWith('pine'))"),'restore tree');
    console.log('PASS whole inn and tree, clue, small props and NPC-only occlusion');
    await p.setViewportSize({width:390,height:844});
    await run('pos=[14,14];render()');
    await p.locator('#rotateRight').tap();
    assert.equal(await run('orbit.angle'),1);
    await p.locator('[data-move=right]').tap();await idle();
    assert.deepEqual(await run('[orbit.screen(face),...pos]'),['right',15,13]);
    await capture('portrait');
    await p.locator('#cameraDial').tap();
    assert.equal(await run('orbit.angle'),0);
    await p.mouse.move(100,310);await p.mouse.down();await p.mouse.move(166,310);await p.mouse.up();
    assert.equal(await run('orbit.angle'),1);
    await key('Escape');await key('q');
    assert.equal(await run('orbit.angle'),1);
    await key('Escape');await p.emulateMedia({reducedMotion:'no-preference'});
    await run('pos=[14,14];render()');
    await key('r');await idle();
    assert.equal(await run('orbit.angle'),2);
    await p.setViewportSize({width:568,height:320});
    await run("area='inn';pos=[15,9];render()");
    await capture('landscape');
    await p.locator('#rotateLeft').tap();await idle();
    assert.equal(await run('orbit.angle'),1);
    await run("area='town';pos=[14,14];render()");
    await p.evaluate(async()=>{
      orbit.reset();
      await new Promise(resolve=>{
        const check=()=>orbit.settled?resolve():requestAnimationFrame(check);check();
      });
      pushDirection('w');
      const landing=currentStep.to.slice();
      orbit.turn(1);
      if(String(landing)!==String(currentStep.to)||heldDirection()!=='upLeft')throw Error('step changed midway');
      if(pending?.dir!=='upLeft')throw Error('held direction not remapped');
      releaseDirection('w');
    });
    await idle();
    assert.deepEqual(await run('pos'),[14,13]);
    await run("area='north';pos=[17,19];render()");
    for(let i=0;i<8;i++){
      await key('r');await idle();
      assert(await run("stage.visible&&!$('stage').getContext('webgl2').getError()"));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS touch, drag, pause lock, animated rotation, interiors and northern map');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
