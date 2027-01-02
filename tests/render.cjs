// Offline rendering checks. Set UI_SHOTS to an existing directory for visual inspection.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:1366,height:800},hasTouch:true,isMobile:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',r=>r.abort());
    await require('../tools/scenery/browser.cjs')(page,process.argv[2]);
    const run=s=>page.evaluate(s);
    async function capture(name){
      if(process.env.UI_SHOTS)await page.screenshot({path:path.join(process.env.UI_SHOTS,name+'.png')});
    }
    await capture('title');
    await run('state=fresh();state.begun=true;showGame();open=false;cinematic=false');
    await page.waitForFunction('relief.ready');
    const report=await run(`(()=>{
      let checks=0;const times=[],markers=new Set();
      if(Object.keys(blenderFrames).length<159)throw Error('incomplete atlas');
      if(tileRise!==56||groundScale!==.875)throw Error('camera projection');
      for(const [i,b] of buildings.entries()){
        const [,,w,h,dx,dy]=blenderFrames['house'+i];
        const entry=(b.door-b.x+.5)*64;
        if(dx>0||dx+w<b.w*64||dy>-b.h*tileRise||dy+h<0||entry<32||entry>b.w*64-32)
          throw Error('house projection '+i);
      }
      for(const [name,[x,y,w,h]] of Object.entries(blenderFrames)){
        if(!w||!h||x<0||y<0)throw Error('empty '+name);
      }
      for(const room of Object.keys(scenes)){
        for(const o of [...(fixtures[room]||[]),...scenes[room]]){
          if(['npc','beast','monster','tracks','facade','branch'].includes(o.type))continue;
          if(!blenderFrames[relief.prop(o,room)])throw Error('missing model '+room+' '+o.type);
        }
      }
      for(const gateClosed of [true,false])for(const barricadesDeployed of [true,false]){
        const parts=relief.defenses({flags:{gateClosed,barricadesDeployed}},false);
        if(parts[0].key!==(gateClosed?'sealed':'gate'))throw Error('gate state');
        for(const part of parts.slice(1))if(!gateSolid(part.x,part.y,{flags:{gateClosed,barricadesDeployed}}))throw Error('stake position');
      }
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
    // The compatibility renderer also hides the entire obstructing instance.
    await run(`(()=>{
      state=fresh();
      // Read the fallback canvas explicitly, even on hardware with WebGL.
      const present=stage.present,prepare=stage.prepare;stage.prepare=()=>false;
      stage.hide();stage.present=()=>false;
      for(const [room,x,y,behind] of [
        ['town',7,6,true],['town',7,12,false],['town',19,14,true],['town',19,16,false],
        ['north',30,29,true],['north',30,33,false],['camp',5,9,true],['camp',5,12,false]
      ]){
        if(tileBlocked(room,x,y,state))throw Error('invalid depth test '+[room,x,y]);
        const draw=(px,shot)=>drawWorld(room,state,[px,y],'down',null,null,shot);
        const read=()=>{
          const view=viewFor(room);
          return ink.getImageData(view.x+x*64+22,view.y+(y+1)*56-96,20,90).data;
        };
        const hidden={hideHero:true,actors:[]};
        draw(x,hidden);
        const blank=read();
        draw(x);
        const normal=read();
        const changed=(start,end)=>normal.some((v,i)=>i>=start*80&&i<end*80&&v!==blank[i]);
        if(!changed(80,90)||!changed(0,18))throw Error('visibility '+[room,x,y]);
        const real=canvasCover;
        canvasCover=()=>false;
        draw(x,{actors:[]});
        const opaque=read();
        canvasCover=real;
        const cut=normal.some((v,i)=>Math.abs(v-opaque[i])>4);
        if(cut!==behind)throw Error('depth '+[room,x,y,cut]);
        draw(x);
        draw(x+.25);draw(x);
        if(read().some((v,i)=>v!==normal[i]))throw Error('partial repaint '+[room,x,y]);
        draw(x,{hideHero:true,actors:[{x,y,type:'npc',role:'hero',face:'down',frame:0}]});
        if(read().some((v,i)=>v!==normal[i]))throw Error('cutscene depth '+[room,x,y]);
      }
      stage.present=present;stage.prepare=prepare;previousField=null;glintKey='';
    })()`);
    console.log('PASS foreground occlusion, partial repaints and cutscene actors');
    await run("state=fresh();area='innUp';pos=[21,9];face='right';render()");
    assert.equal(await run('adjacent()?.id'),'bed');
    await run("pos=[21,10];render();pos=[21,11];render();pos=[21,12];render()");
    await capture('hall');
    for(const [width,height] of [[1366,800],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      for(const [room,x,y] of [['town',8,12],['town',25,14],['town',45,8],['north',17,20],['north',38,10],['north',34,6],['warehouse',16,15],['vault',21,13],['trail',12,16],['camp',11,15],['chiefTentRoom',6,7],['chiefTentRoom',1,4],['chiefTentRoom',11,4],['bunkTent',5,5],['storesTent',5,5],['medicTent',5,5],['armsTent',5,5],['north',17,36],['manor',16,12],['manorUp',18,13],['home_well',16,13],['barracks',16,14],['inn',15,9],['tavern',17,12],['innUp',21,9],['yard',16,12],['town',17,7]]){
        await run("area='"+room+"';pos=["+x+","+y+"];state.phase="+(y===7?2:0)+";face='down';previousField=null;render()");
        assert(await run(`(()=>{
          if(tileBlocked(area,...pos,state))throw new Error('invalid test placement '+area+' '+pos);
          const a=canvas.getBoundingClientRect(),b=$('glints').getBoundingClientRect();
          if(a.x!==b.x||a.y!==b.y||a.width!==b.width||a.height!==b.height)throw Error('marker bounds '+area+' '+innerWidth+' '+[a.width,a.height,b.width,b.height]);
          const view=viewFor(area);
          if(Math.abs(lastCamera.rise/lastCamera.tile-.875)>.0001)throw Error('camera pitch '+area);
          if(stage.visible){
            const project=lastCamera.project;
            const feet=project((pos[0]+.5)*64,(pos[1]+1)*56-25);
            if(feet.y<0||feet.y>innerHeight||feet.x<0||feet.x>innerWidth)throw Error('stage projection '+area+' '+[innerWidth,pos,feet.x,feet.y]);
            return [...$('glints').children].every(el=>{
              const o=activeObjects(area,state).find(obj=>obj.id===el.dataset.id);
              const p=project((o.x+(o.w||1)/2)*64,(o.y+(o.h||1))*56-(['facade','branch'].includes(o.type)?0:o.type==='window'?47:19),['exit','passage','tracks','hatch'].includes(o.type)?13:(o.h||1)*56-(glintY[o.type]??1));
              const r=el.getBoundingClientRect();
              if(Math.abs(p.x-r.x-r.width/2)>1||Math.abs(p.y-r.y-r.height/2)>1)throw Error('projected marker '+area+' '+o.id);
              return true;
            });
          }
          const heroY=a.y+(view.y+(pos[1]+.5)*view.scale*TILE*groundScale)*a.height/canvas.height;
          if(heroY<0||heroY>innerHeight)throw Error('player off screen '+area);
          if(area==='town'&&pos[0]===45&&a.y+2*view.scale*TILE*groundScale*a.height/canvas.height<0)throw Error('manor roof clipped');
          return [...$('glints').children].every(el=>{
            const o=activeObjects(area,state).find(obj=>obj.id===el.dataset.id);
            const rect=el.getBoundingClientRect();
            const col=(rect.x+rect.width/2-a.x)/a.width*canvas.width;
            const row=(rect.y+rect.height/2-a.y)/a.height*canvas.height;
            if(Math.abs((col-view.x)/(view.scale*TILE)-o.x-(o.w??1)/2)>=.2||
               Math.abs((row-view.y)/(view.scale*TILE*groundScale)-o.y)>=.85)throw Error('marker '+area+' '+o.id+' '+[col,row]);
            return true;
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
      follow([21,13]);follow([4,4]);follow([7,7]);follow([21,7]);follow([26,15]);follow([38,23]);
      face='up';await interact();
      if(String(pos)!=='38,10')throw Error('ferry north');
      const use=async(goal,dir,id)=>{
        follow(goal);face=dir;render();
        if(adjacent()?.id!==id)throw Error('target '+id+' '+area+' '+pos);
        await interact();
      };
      follow([34,6]);face='up';render();
      if(adjacent()||$('glints').querySelector('[data-id="crookedTree"]'))throw Error('tree leaked');
      await interact(scenes.north.find(o=>o.id==='crookedTree'));
      if(area!=='north'||open)throw Error('tree bypass');
      await use([39,6],'up','warehouse');
      await use([22,7],'right','looseCrate');closeScene();
      if(!tileBlocked('warehouse',23,6,state))throw Error('crate not moved to wall');
      await use([22,7],'right','down');
      await use([19,12],'up','waybill');closeScene();
      await use([21,13],'down','up');
      await use([16,15],'down','out');
      restoreJourney(readGuest());render();
      if(!$('glints').querySelector('[data-id="crookedTree"]'))throw Error('missing tree after restore');
      await use([34,6],'up','crookedTree');
      if(!open||area!=='trail'||!$('story').textContent.includes('你顺着树枝发现了密林中暗藏的道路'))throw Error('discovery');
      closeScene();
      await use([5,3],'up','encampment');restoreJourney(readGuest());
      if(area!=='camp'||String(pos)!=='11,18'||!state.flags.treeClue)throw Error('resume camp');
      const tents=scenes.camp.filter(o=>o.flap);
      if(tents.length!==5)throw Error('tent count');
      let examined=0;
      for(const door of tents){
        const outside=[door.x,door.y+1];
        await use(outside,'up',door.id);
        restoreJourney(readGuest());render();
        if(area!==door.door||String(pos)!==String(start[area]))throw Error('tent save '+door.id);
        for(const o of scenes[area].filter(o=>!o.door)){
          const stands=sides(o).filter(p=>pathTo(area,pos,[p],state));
          if(!stands.length)throw Error('unreachable '+o.id);
          for(const [a,b] of stands){
            const dx=Math.sign(Math.max(o.x,Math.min(a,o.x+(o.w||1)-1))-a);
            const dy=Math.sign(Math.max(o.y,Math.min(b,o.y+(o.h||1)-1))-b);
            await use([a,b],heading(dx,dy),o.id);
            if(!open||!$('story').textContent.includes(o.say)||face!==heading(dx,dy))throw Error('inspection '+o.id);
            closeScene();
          }
          examined++;
        }
        await use(start[area],'down','tentOut');
        if(area!=='camp'||String(pos)!==String(outside)||face!=='down')throw Error('tent exit '+door.id);
      }
      if(examined!==13)throw Error('tent objects');
      await use([11,19],'down','campBack');
      await use([18,19],'down','trailBack');
      await use([38,10],'down','crossSouth');
      if(String(pos)!=='38,23')throw Error('ferry south');
      follow([17,37]);await takeStep('down');
      if(area!=='town'||String(pos)!=='17,2'||peak>16||northChunks.size||state.notes.length!==3||!lore.knows(state,'hero','seal')||!lore.knows(state,'hero','relic')||Object.keys(state.flags).length!==2)throw Error('return gate or cache');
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
