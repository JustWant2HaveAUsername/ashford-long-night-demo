// Real GPU output through an isolated same-origin route, without network or accounts.
const {chromium}=require('playwright-core');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:655},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.text().includes('Switching to the canvas'))errors.push(m.text())});
    await page.route('https://**/*',r=>r.abort());
    await require('../tools/scenery/browser.cjs')(page,process.argv[2]);
    await page.waitForFunction('relief.ready');
    await page.evaluate("state=fresh();state.begun=true;showGame();open=false;cinematic=false;area='town';pos=[8,12];face='down';render()");
    assert.equal(await page.evaluate('stage.visible'),true,errors.join('\n'));
    const colors=[];
    for(const minute of [1080,1200,1420,1800]){
      colors.push(await page.evaluate(minute=>{
        state.phase=minute>=1800?3:minute>=1410?1:0;
        state.clock.minute=minute;render();
        if(!stage.visible||!$('drift').hidden)throw Error('unavailable or motion preference ignored');
        const gl=$('stage').getContext('webgl2');
        const pixels=new Uint8Array(1080*655*4);
        gl.readPixels(0,0,1080,655,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(gl.getError())throw Error('GL frame '+minute);
        const rgb=[0,0,0];
        for(let i=0;i<pixels.length;i+=4)for(let c=0;c<3;c++)rgb[c]+=pixels[i+c];
        return rgb.map(v=>Math.round(v/(1080*655)));
      },minute));
      if(process.env.UI_SHOTS)await page.screenshot({path:path.join(process.env.UI_SHOTS,'inn-'+minute+'.png')});
    }
    assert(colors[0][0]>colors[0][2]+15&&colors[2][2]>colors[2][0]&&colors[3][1]>colors[2][1]+20,JSON.stringify(colors));
    assert.equal(new Set(colors.map(String)).size,4);
    await page.evaluate(()=>{
      state=fresh();pos=[7,6];render();
      const p=lastCamera.project(7.5*64,7*56-25,52);
      const read=()=>{
        const gl=$('stage').getContext('webgl2');
        const px=new Uint8Array(20*50*4);
        gl.readPixels(p.x-10,655-p.y-25,20,50,gl.RGBA,gl.UNSIGNED_BYTE,px);
        return px;
      };
      const withHero=read();
      // Hold the lens fixed so a camera change cannot pass as a visible actor.
      const frame=stageCamera(area,pos,null,true),makeCamera=stageCamera;
      stageCamera=()=>frame;
      drawWorld(area,state,pos,face,0,null,{actors:[],hideHero:true});
      stageCamera=makeCamera;
      const empty=read();
      if(!withHero.some((c,i)=>Math.abs(c-empty[i])>70))throw Error('actor hidden by roof');
      for(const room of Object.keys(scenes)){
        area=room;pos=[...start[room]];render();
        if(!stage.visible||!solidTerrain||$('stage').getContext('webgl2').getError())throw Error('GL '+room);
        if(backdrop.layers.some(l=>!solids[l.solid||l.key]))throw Error('flat prop '+room);
        const {project}=lastCamera,x=pos[0]*64,y=pos[1]*56;
        const foot=project(x,y),east=project(x+64,y),south=project(x,y+56);
        if(!(east.y>foot.y&&south.x<foot.x&&south.scale>foot.scale&&east.depth<foot.depth))
          throw Error('lens lacks yaw or perspective '+room);
      }
    });
    await page.evaluate(()=>$('stage').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction("!stage.visible&&canvas.style.opacity===''");
    await page.evaluate("render();if(!previousField)throw Error('canvas recovery')");
    assert.deepEqual(errors,[]);
    console.log('PASS perspective, colors at dusk/blue hour/night/sunrise',colors,'roof, 31 scenes and GPU loss');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
