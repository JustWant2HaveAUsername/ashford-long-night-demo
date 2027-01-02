// Check the delivered sheets, both render paths and the real controller.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const p=await browser.newPage({viewport:{width:1140,height:684}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(/canvas map|3D unavailable|Invalid map sprite/.test(m.text()))errors.push(m.text());});
    await p.route('https://**/*',r=>r.abort());
    await require('../tools/scenery/browser.cjs')(p,process.argv[2]);
    const run=s=>p.evaluate(s);
    const capture=async name=>{
      if(process.env.UI_SHOTS)await p.screenshot({path:path.join(process.env.UI_SHOTS,name+'.png')});
    };
    await p.waitForFunction("actorArt.ready('hero')&&relief.ready");
    const metrics=await run(`(()=>{
      const stats={},canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      canvas.width=128;canvas.height=160;
      for(const [action,count] of Object.entries({idle:4,walk:8,run:8,reach:5})){
        let seen=new Set();
        for(const [i,face] of compass.entries())for(let j=0;j<count;j++){
          if(action==='idle')actorArt.breathe(Math.ceil(j*1000/3));
          const {image,rect}=actorArt.frame({role:'hero',action,face,frame:j});
          if(String(rect)!==String([128*j,160*i,128,160,-32,-144]))throw Error([action,face,j,rect]);
          ctx.clearRect(0,0,128,160);
          ctx.drawImage(image,rect[0],rect[1],128,160,0,0,128,160);
          const bytes=ctx.getImageData(0,0,128,160).data;
          let hash=1,n=0,foot=0;
          for(let k=0;k<bytes.length;k+=4){
            if(!bytes[k+3])continue;
            const x=k/4%128,y=Math.floor(k/512);
            if(!x||x===127||!y||y===159)throw Error('edge contact '+[action,face,j]);
            n++;foot=y;hash=(Math.imul(hash,31)+bytes[k]+k)|0;
          }
          const airborne=action==='run'&&j%4===3;
          if(n<800||foot!==(airborne?142:144))throw Error('invalid foot '+[action,face,j,n,foot]);
          seen.add(hash);
        }
        stats[action]=seen.size;
      }
      return stats;
    })()`);
    assert.deepEqual(metrics,{idle:32,walk:64,run:64,reach:40});
    console.log('PASS 200 distinct tiles, orientation, margins and planted baseline',metrics);
    await run(`state=fresh();state.begun=true;showGame();open=false;cinematic=false;area='town';pos=[16,14];face='downRight';render();
      window.seen=[];window.realFrame=actorArt.frame;
      actorArt.frame=o=>{
        const f=realFrame(o);
        if(f&&(o.role??o.id)==='hero')seen.push([gesture?.role==='hero'?'reach':o.action||'idle',f.rect[0]/128,f.rect[1]/160]);
        return f;
      }`);
    assert(await run('stage.visible&&solidTerrain'));
    await capture('hero-town');
    await p.keyboard.press('0');
    await p.waitForFunction('orbit.settled');
    await run('seen=[];pos=[13,14];render()');
    await p.keyboard.down('d');
    await p.waitForFunction("seen.some(([a,i,r])=>a==='walk'&&i===0&&r===0)&&pos[0]>=15");
    await p.keyboard.up('d');await p.waitForFunction('!moving');
    assert.equal(await run('seen.at(-1)[0]'),'idle');
    await run(`area='inn';pos=[15,11];face='downRight';render()`);
    await capture('hero-inn');
    await run(`seen=[];area='town';pos=[14,14];state.phase=2;face='right';render()`);
    await p.keyboard.press('d');await p.waitForFunction('!moving');
    assert(await run("seen.some(([a])=>a==='run')"));
    await run(`(()=>{
      const h=actor('hero',14,14);
      setShot('town',[h],[],0);
      sceneStride(h,2);frameShot();
      if(seen.at(-1)[0]!=='walk'||seen.at(-1)[1]!==0)throw Error('walking pose 0');
      shot.phase=2;sceneStride(h,.75);frameShot();
      if(seen.at(-1)[0]!=='run'||seen.at(-1)[1]!==3)throw Error('run');
      sceneRest(h,.75);frameShot();shot=null;
      state=fresh();state.begun=true;area='inn';pos=[15,9];face='right';render();
      if(!adjacent())throw Error('no counter');
      seen=[];
    })()`);
    await p.keyboard.press('e');await p.waitForFunction('!reaching&&!moving');
    assert(await run("seen.some(([a,i])=>a==='reach'&&i===2)"),JSON.stringify(await run('seen')));
    await p.emulateMedia({reducedMotion:'reduce'});
    assert(await run("realFrame({role:'hero',face:'left',action:'run',frame:4}).image.naturalWidth===512"));
    await run("open=false;stage.prepare=()=>false;stage.hide();drawField()");
    assert(await run("!stage.visible&&seen.at(-1)[0]==='idle'"));
    assert.deepEqual(errors,[]);
    console.log('PASS held movement across gait boundary, cutscenes, raid, interaction, reduced motion and Canvas');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
