// Offline rendering checks. Set UI_SHOTS to an existing directory for visual inspection.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:1366,height:800},hasTouch:true,isMobile:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
    const run=s=>page.evaluate(s);
    async function capture(name){
      if(process.env.UI_SHOTS)await page.screenshot({path:path.join(process.env.UI_SHOTS,name+'.png')});
    }
    await capture('title');
    await run('state=fresh();state.begun=true;showGame();open=false;cinematic=false');
    const report=await run(`(()=>{
      let checks=0;const times=[],markers=new Set();
      for(const room in scenes){
        area=room;pos=[...start[room]];
        for(const phase of [0,2,3]){
          state.phase=phase;state.flags={fought:phase===3};
          const begin=performance.now();render();
          if(!phase)times.push([room,Math.round(performance.now()-begin)]);
          const props=activeObjects(area,state).filter(o=>!['npc','beast','monster'].includes(o.type));
          const layer=$('glints');
          if(layer.hidden||props.length!==layer.children.length)throw Error('marker count '+area);
          for(const o of props){
            const star=layer.querySelector('[data-id="'+o.id+'"]');
            if(!star||getComputedStyle(star).animationDuration!=='1.8s')throw Error('sparkle '+o.id);
            markers.add(area+':'+o.id);checks++;
          }
        }
      }
      for(const k in cast)for(const dir of compass)for(let j=0;j<8;j++)person(0,0,null,dir,j,false,k);
      return {checks,markers:markers.size,times};
    })()`);
    console.log(report);
    await run("state=fresh();area='innUp';pos=[21,9];face='right';render()");
    assert.equal(await run('adjacent()?.id'),'bed');
    await run("pos=[21,10];render();pos=[21,11];render();pos=[21,12];render()");
    await capture('hall');
    for(const [width,height] of [[1366,800],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      for(const [room,x,y] of [['town',8,12],['town',25,14],['town',45,8],['north',17,20],['north',38,18],['north',37,6],['north',17,36],['manor',16,12],['manorUp',18,13],['home_well',16,13],['barracks',16,14],['inn',15,9],['tavern',17,12],['innUp',21,9],['yard',16,12],['town',17,7]]){
        await run("area='"+room+"';pos=["+x+","+y+"];state.phase="+(y===7?2:0)+";face='down';previousField=null;render()");
        assert(await run(`(()=>{
          if(tileBlocked(area,...pos,state))throw new Error('invalid test placement '+area+' '+pos);
          const a=canvas.getBoundingClientRect(),b=$('glints').getBoundingClientRect();
          if(a.x!==b.x||a.y!==b.y||a.width!==b.width||a.height!==b.height)return false;
          const view=viewFor(area);
          const heroY=a.y+(view.y+(pos[1]+.5)*view.scale*TILE)*a.height/canvas.height;
          if(heroY<0||heroY>innerHeight)throw Error('player off screen '+area);
          if(area==='town'&&pos[0]===45&&a.y+2*view.scale*TILE*a.height/canvas.height<0)throw Error('manor roof clipped');
          return [...$('glints').children].every(el=>{
            const o=activeObjects(area,state).find(obj=>obj.id===el.dataset.id);
            const rect=el.getBoundingClientRect();
            const col=(rect.x+rect.width/2-a.x)/a.width*canvas.width;
            const row=(rect.y+rect.height/2-a.y)/a.height*canvas.height;
            return Math.abs((col-view.x)/(view.scale*TILE)-o.x-.5)<.2&&
              Math.abs((row-view.y)/(view.scale*TILE)-o.y)<.85;
          });
        })()`));
        await capture(room+'-'+width+'-'+x);
      }
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    assert(await run("[...$('glints').children].every(el=>getComputedStyle(el).animationName==='none')"));
    const travel=await run(`(async()=>{
      state=fresh();area='town';pos=[17,2];face='up';render();
      const started=performance.now();
      await takeStep('up');
      if(area!=='north'||String(pos)!=='17,37')throw Error('north gate');
      const entered=performance.now()-started;
      let peak=0,steps=0,slowest=0;
      function follow(goal){
        const path=pathTo(area,pos,[goal],state);
        if(!path)throw Error('no path from '+pos+' to '+goal);
        for(const tile of path){
          const t=performance.now();
          face=heading(tile[0]-pos[0],tile[1]-pos[1]);pos=tile;
          drawWorld(area,state,pos,face,steps%8,null);
          peak=Math.max(peak,northChunks.size);steps++;
          slowest=Math.max(slowest,performance.now()-t);
        }
        render();
      }
      follow([7,7]);follow([21,7]);follow([26,15]);follow([38,23]);
      face='up';await interact();
      if(String(pos)!=='38,18')throw Error('ferry north');
      follow([37,6]);restoreJourney(readGuest());
      if(area!=='north'||String(pos)!=='37,6')throw Error('resume camp');
      follow([38,18]);face='down';await interact();
      if(String(pos)!=='38,23')throw Error('ferry south');
      follow([17,37]);await takeStep('down');
      if(area!=='town'||String(pos)!=='17,2'||peak>16||northChunks.size||state.notes.length||Object.keys(state.flags).length)throw Error('return gate or cache');
      return {steps,peak,entered:Math.round(entered),slowest:Math.round(slowest)};
    })()`);
    console.log('PASS valley, both banks, save and cache',travel);
    await run(`(async()=>{
      state=fresh();
      // Enter from the street, restore the exact save inside, then leave by the same door.
      for(const o of scenes.town.filter(d=>d.type==='facade')){
        area='town';pos=[o.x,o.y+1];face='up';render();
        await interact();
        if(area!==o.door)throw Error('entry '+o.name);
        restoreJourney(readGuest());
        if(area!==o.door||String(pos)!==String(o.spawn))throw Error('resume '+o.name);
        face='down';await interact();
        if(area!=='town'||pos[0]!==o.x||pos[1]!==o.y+1)throw Error('return '+o.name);
      }
      for(const lower of ['manor','tavern']){
        const up=scenes[lower].find(o=>o.upstairs);
        area=lower;pos=[up.x,up.y+1];face='up';render();await interact();
        if(area!==up.door)throw Error('upstairs '+lower);
        face='down';await interact();
        if(area!==lower||pos[0]!==up.x||pos[1]!==up.y+1)throw Error('downstairs '+lower);
      }
      state.phase=3;state.flags={evacuated:true,fought:true};
      area='home_well';pos=[18,10];face='right';render();
      if(adjacent()?.id!=='refugee'||!objectLine(adjacent(),area,state.phase).text.includes('走回家'))throw Error('rescue epilogue');
      state=fresh();
    })()`);
    await run("area='inn';pos=[15,9];state.phase=0;face='up';render();interact()");
    assert(await run("open&&getComputedStyle($('glints')).visibility==='hidden'&&state.notes.length===1"));
    await run("closeScene();clearNotice();$('controls').hidden=true;$('tools').hidden=true;$('credits').hidden=false;fitCredits();paintRoad(500)");
    for(const [width,height] of [[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      await run("fitCredits();paintRoad(500)");
      assert(await run("Math.abs(canvas.getBoundingClientRect().width-innerWidth)<1"));
      await capture('ride-'+width);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS all maps, actor frames, marker alignment, accessible interaction, reduced motion and credits');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
