let shot=null, cinematic=false, lineAdvance=null;
// Every animation and dialogue wait belongs to just one run. Cancelling the
// run also stops simultaneous routes, without leaving callbacks in the next shot.
let playingScene=null;
const skipped=Symbol('skipped');
function sceneWait(start){
  const run=playingScene;
  return new Promise((resolve,reject)=>{
    const cancel=()=>reject(skipped);
    run.waits.add(cancel);
    const done=()=>{run.waits.delete(cancel);resolve();};
    const frame=fn=>gameFrame(now=>{
      if(run===playingScene&&run.waits.has(cancel))fn(now);
    });
    start(done,frame);
  });
}
function skipScene(){
  if(!playingScene||pauseStart!==null)return;
  for(const cancel of playingScene.waits)cancel();
  playingScene.waits.clear();
}
const actor=(role,x,y,type='npc')=>({role,x,y,type,face:'down',frame:0});
// The original escape and raid choreography assumes an open passage.
function shotState(){
  const s={...state,phase:shot.phase??state.phase};
  if(shot.openPassage&&gateSealed(s))s.flags={...s.flags,gateClosed:false,barricadesDeployed:false};
  return s;
}
function frameShot(){
  if(shot)drawWorld(shot.area,shotState(),pos,face,0,null,shot);
}
function setShot(area,actors,hide=[],phase,openPassage=false){
  shot={area,actors,hide,phase,openPassage,hideHero:true};
  frameShot();
  $('location').textContent=areaName[area];
  $('phase').textContent=times[phase??state.phase];
}
async function animateActors(moves,duration){
  const starting=moves.map(([a,x,y])=>{
    const dx=x-a.x,dy=y-a.y;
    if(dx||dy)a.face=heading(dx,dy);
    return [a,a.x,a.y,dx,dy];
  });
  if(!motionPreference.matches){
    await sceneWait((resolve,schedule)=>{
      let started;
      function frame(now){
        started??=now;
        const elapsed=(now-started)*movementRate, t=Math.min(elapsed/duration,1);
        for(const [a,x,y,dx,dy] of starting){
          a.x=x+dx*t;a.y=y+dy*t;a.frame=Math.floor(elapsed/48)%8;
        }
        frameShot();
        if(t<1)schedule(frame);
        else resolve();
      }
      schedule(frame);
    });
  }
  for(const [a,x,y] of moves){a.x=x;a.y=y;a.frame=0;}
  frameShot();
}
// Use the same eight-direction grid routes as NPC commands. Door thresholds
// are solid to free exploration; only the final crossing enters that tile.
async function followShotRoute(a,route){
  if(!route.length)return;
  const points=[[a.x,a.y],...route];
  const lengths=[0];
  for(const [i,[x,y]] of route.entries()){
    lengths.push(lengths[i]+Math.hypot(x-points[i][0],y-points[i][1]));
  }
  const total=lengths.at(-1);
  let steps=0;
  if(!motionPreference.matches){
    await sceneWait((resolve,schedule)=>{
      let start;
      function frame(now){
        start??=now;
        const distance=Math.min(total,(now-start)*movementRate/105);
        if(distance>=lengths[steps+1]){
          while(distance>=lengths[steps+1])steps++;
          sound.fx('step',shot.area);
        }
        const i=Math.min(route.length-1,steps);
        const [x,y]=points[i], [nx,ny]=points[i+1], f=(distance-lengths[i])/(lengths[i+1]-lengths[i]);
        a.x=x+(nx-x)*f;a.y=y+(ny-y)*f;
        a.face=heading(nx-x,ny-y);
        a.frame=Math.floor((now-start)*movementRate/48)%8;
        frameShot();
        if(distance===total)resolve();else schedule(frame);
      }
      schedule(frame);
    });
  }
  const [px,py]=points.at(-2);
  [a.x,a.y]=points.at(-1);
  a.face=heading(a.x-px,a.y-py);
  a.frame=0;frameShot();
}
async function walkShot(a,x,y){
  const sceneState=shotState();
  const route=pathTo(shot.area,[a.x,a.y],[[x,y]],sceneState,null,shot.hide);
  if(!route)throw new Error('Unreachable scene position: '+shot.area+' '+[x,y]);
  await followShotRoute(a,route);
}
async function threshold(a,id,leave=true){
  const door=scenes[shot.area].find(o=>o.id===id);
  const sceneState=shotState();
  const path=pathTo(shot.area,[a.x,a.y],sides(door),sceneState,null,shot.hide);
  if(!path)throw new Error('Unreachable doorway: '+id);
  await followShotRoute(a,path);
  sound.fx('door');
  await animateActors([[a,door.x,door.y]],130);
  if(leave){shot.actors=shot.actors.filter(other=>other!==a);frameShot();}
}
async function northExit(a,lane){
  await walkShot(a,lane,1);
  await animateActors([[a,lane,-2]],350);
  shot.actors=shot.actors.filter(other=>other!==a);
}
function closeLine(){
  if(!lineAdvance)return;
  const advance=lineAdvance;
  lineAdvance=null;
  endDialogue();
  advance();
}
function line(role,text,other){
  $('title').textContent=cast[role]?.name??'灰渡镇';
  writeStory(text);
  drawPortrait(role,other);
  $('choices').replaceChildren(button('继续',closeLine));
  $('sceneDialog').hidden=false;
  $('title').focus({preventScroll:true});
  return sceneWait(resolve=>{lineAdvance=resolve;});
}
async function runCutscene(sequence,{preview=false}={}){
  let finish;
  const version=sceneVersion;
  playingScene={waits:new Set(),finished:new Promise(resolve=>{finish=resolve;})};
  $('skipScene').hidden=false;$('quickBook').hidden=true;
  clearNotice();
  stopInput();
  cinematic=true;open=true;
  $('tools').hidden=true;$('controls').hidden=true;endDialogue();
  try{await sequence();}
  catch(error){if(error!==skipped)throw error;}
  finally{
    playingScene=null;
    $('skipScene').hidden=true;$('quickBook').hidden=false;
    shot=null;cinematic=false;open=false;lineAdvance=null;
    endDialogue();$('tools').hidden=false;$('controls').hidden=false;
    finish();
    if(version===sceneVersion){
      if(!preview)render();
      canvas.focus({preventScroll:true});
    }
  }
}
async function opening(){
  const mayor=actor('mayor',18,12), hero=actor('hero',16,22), ron=actor('ron',26,7);
  setShot('town',[mayor,hero,ron],['mayor'],0);
  await animateActors([[hero,16,20]],300);
  await walkShot(hero,17,17);await walkShot(mayor,17,16);
  await line('mayor','欢迎来灰渡镇。这里是王国的边境，再往南走三天就到王都。我是镇长，叫我镇长就好。');
  await line('hero','我是个跑商路的猎魔人，接护送和清剿的活。我得去一趟王都，天亮就走。');
  await line('mayor','今夜先在渡鸦旅店睡一觉。房钱我付了，明早再赶路。来，我领你过去。');
  await walkShot(ron,26,14);
  await walkShot(mayor,24,14);await walkShot(hero,23,14);
  await line('mayor','那是我们猎魔队的队长罗恩。他常在灰炉酒馆歇脚。');
  await line('ron','晚上好，旅人。有事到酒馆找我。');
  await threshold(ron,'tavern');
  await walkShot(mayor,7,12);await walkShot(hero,7,13);
  await threshold(mayor,'inn');await threshold(hero,'inn');
  mayor.x=12;mayor.y=16;hero.x=12;hero.y=16;
  setShot('inn',[mayor],[],0);
  await walkShot(mayor,14,12);
  shot.actors.push(hero);await walkShot(hero,12,15);
  await line('mayor','到旅店了。上二楼，靠街那间就是你的房。睡一觉，天亮了再上路。');
  await line('keeper','把钥匙收好。夜里冷，床上给你多放了一条毯子。');
  await threshold(mayor,'out');
}
const encounterLines={
  scout:[
    ['stranger','刚进镇的那位猎魔人，住的是哪一间？我是替商队捎话的。','keeper'],
    ['keeper','楼上靠街。你把话留给我，我转告。','stranger']
  ],
  mark:[
    ['hero','他在门柱下画了个三角……那是我的房间。']
  ],
  ledger:[
    ['burglar','……你还醒着？见鬼！']
  ]
};
// Ambient encounters only play in the room the player is actually in.
async function visitInn(role,room,entry,goals,lines,exit,hide=[]){
  const here=state.travel?.[role];
  if(here?.room===room){entry=[here.x,here.y];goals=[entry];hide=[role];}
  const visitor=actor(role,...entry),hero=actor('hero',...pos);
  hero.face=heading(goals[0][0]-hero.x,goals[0][1]-hero.y)||'up';
  setShot(room,[visitor,hero],hide,state.phase);
  shot.focus=visitor;
  const route=pathTo(room,entry,goals,state,pos,hide);
  // In a tight corridor, stop on the near side of the player.
  const nearby=sides(hero).filter(([x,y])=>y>10);
  await followShotRoute(visitor,route??pathTo(room,entry,nearby,state,pos,hide)??[]);
  visitor.face='up';frameShot();
  for(const args of lines)await line(...args);
  // When the shot releases control the same traveller walks to the exit.
  if(!here)await threshold(visitor,exit);
}
async function strangerAtInn(){
  await visitInn('stranger','inn',[12,16],[[17,9],[18,9]],encounterLines.scout,'stairs');
}
async function strangerMarks(){
  await visitInn('stranger','innUp',[20,15],[[21,11],[22,11]],encounterLines.mark,'stairs');
}
async function burglarArrives(){
  const thief=activeObjects('innUp',state).find(o=>o.id==='burglar');
  if(!thief)return;
  const entry=state.travel?.burglar?[thief.x,thief.y]:[20,15],visitor=actor('burglar',...entry),hero=actor('hero',...pos);
  setShot('innUp',[visitor,hero],['burglar'],state.phase);
  shot.focus=visitor;
  const route=pathTo('innUp',entry,[[thief.x,thief.y]],state,pos,shot.hide);
  await followShotRoute(visitor,route??pathTo('innUp',entry,[[thief.x,thief.y]],state,null,shot.hide)??[]);
  visitor.face='upLeft';sound.fx('touch');frameShot();
}
async function strangerEscapes(){
  const lock=activeObjects('innUp',state).find(o=>o.id==='burglar')??{x:22,y:11};
  const intruder=actor('burglar',lock.x,lock.y),watcher=actor('hero',...pos);
  setShot('innUp',[intruder,watcher],['burglar'],state.phase);
  for(const args of encounterLines.ledger)await line(...args);
  await threshold(intruder,'stairs');
  const runner=actor('burglar',22,7);
  setShot('inn',[runner],['burglar'],state.phase);
  await threshold(runner,'out');
  const thief=actor('burglar',7,11), hero=actor('hero',7,11);
  setShot('town',[thief],[],state.phase,true);
  await walkShot(thief,8,12);
  shot.actors.push(hero);await walkShot(hero,7,12);
  await walkShot(thief,8,13);
  shot.actors.push({type:'book',x:8,y:13});
  await Promise.all([northExit(thief,16),walkShot(hero,8,14)]);
}
async function attackOnTown(){
  const prowlers=[actor(null,16,-2,'monster'),actor(null,18,-2,'monster')];
  const hunters=[actor('hunter',26,7),actor('guard',26,7)];
  const civilian=actor('refugee',7,11);
  const giant=actor(null,16,-2,'beast'), hero=actor('hero',pos[0],pos[1]);
  setShot('town',[...prowlers,hero],['beast','skirmishA','skirmishB','packA','packB','refugee'],1,true);
  sound.fx('growl');
  await animateActors([[prowlers[0],16,2],[prowlers[1],18,2]],600);
  await line('guard','林子边上全是影子……它们在围着镇子走。快，敲钟！');
  sound.sync(2);sound.fx('bell');
  shot.phase=2;shot.flash='#eae2b34d';frameShot();
  await animateActors([[prowlers[0],16,4],[prowlers[1],18,4]],310);
  shot.flash=null;shot.actors.push(giant,hunters[0],civilian);
  await walkShot(hunters[0],23,8);
  shot.actors.push(hunters[1]);sound.fx('roar');
  await Promise.all([walkShot(hunters[0],15,6),walkShot(hunters[1],19,6),walkShot(civilian,16,8),animateActors([[giant,16,5]],750)]);
  await line('hunter','站住！举矛！堵住缺口，别让它们过去！','guard');
  await animateActors([[hunters[0],15,7],[hunters[1],19,7],[giant,17,6],[prowlers[0],15,6],[prowlers[1],19,6]],460);
  sound.fx('impact');
  hunters.forEach(a=>a.face='up');prowlers[1].face='left';frameShot();
  await line('hunter','队长呢？他不来我们撑不住啊！','guard');
  await line('guard','先把街上的人带进石屋！我还能再挡一下！','hunter');
  await walkShot(hero,17,7);
}
async function rescueOpening(){
  const hero=actor('hero',pos[0],pos[1]), civilian=actor('refugee',16,8);
  const hunters=[actor('hunter',15,7),actor('guard',19,7)];
  const prowlers=[actor(null,15,6,'monster'),actor(null,19,6,'monster')];
  hunters.forEach(a=>a.face='up');prowlers[1].face='left';
  setShot('town',[hero,civilian,...hunters,...prowlers],['skirmishA','skirmishB','packA','packB','refugee'],2,true);
  sound.fx('growl');
  await line('hunter','它们压过来了！剩下的人在石屋前，你去清出一条路！');
  await threshold(civilian,'yard');
  await Promise.all([northExit(prowlers[0],16),northExit(prowlers[1],18)]);
  await threshold(hunters[0],'yard');await threshold(hunters[1],'yard');
}
async function eliteDuel(){
  const h=actor('hero',pos[0],pos[1]), beast=actor(null,17,6,'beast');
  setShot('town',[h,beast],['beast','skirmishA','skirmishB'],2);
  await walkShot(h,17,8);
  sound.fx('roar');
  await animateActors([[beast,17,7.8],[h,18,8.4]],370);
  await animateActors([[h,18,7],[beast,17,8]],260);
  sound.fx('slash');
  shot.slash=[17.4,7.1];
  await animateActors([[h,17.7,7],[beast,16.5,7.7]],210);
  sound.fx('impact');
  shot.slash=null;
  await animateActors([[beast,17.6,7],[h,17.9,8.2]],350);
  sound.fx('slash');
  shot.slash=[17,6.9];
  await animateActors([[h,17.3,7.6],[beast,16.9,6.4]],260);
  sound.fx('impact');
  shot.slash=null;
  await animateActors([[beast,16,4],[h,17,7]],390);
  await animateActors([[beast,16,-2]],720);
  sound.sync(3);
  $('dayCard').hidden=false;
  try{await sceneWait((resolve,schedule)=>{const t=gameNow();function tick(now){if(now-t>=1400)resolve();else schedule(tick);}schedule(tick);});}
  finally{$('dayCard').hidden=true;}
}
function paintRoad(t){
  landscape(t/movementRate);
  const sky=$('dusk');
  // Crop only once, in viewport space. Centre the rider (626,475) on narrow phones.
  const w=innerWidth,h=innerHeight,scale=Math.max(w/sky.width,h/sky.height);
  const x=Math.min(0,Math.max(w-sky.width*scale,w*.5-626*scale));
  const y=(h-sky.height*scale)*.79;
  ink.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ink.imageSmoothingEnabled=false;
  ink.drawImage(sky,x,y,sky.width*scale,sky.height*scale);
  ink.setTransform(1,0,0,1,0,0);
}
async function roadCredits(story){
  sound.sync(4);
  let hoof=-1;
  fitCredits();$('credits').hidden=false;$('creditText').textContent=story;
  $('location').textContent='通往王都的旧路';$('phase').textContent='尾声';
  const text=$('creditText'), viewport=$('creditWindow');
  const duration=Math.max(13000,story.length*160);
  try{
    await sceneWait((resolve,schedule)=>{
      let start;
      function frame(now){
        start??=now;const t=now-start;
        const progress=Math.min(1,t/duration);
        const beat=Math.floor(t*movementRate/230);
        if(!motionPreference.matches&&beat!==hoof){hoof=beat;sound.fx('hoof');}
        paintRoad(motionPreference.matches?0:t*movementRate);
        text.style.transform='translateY('+Math.round(viewport.clientHeight*.72-progress*(viewport.clientHeight*.72+text.offsetHeight+4))+'px)';
        if(progress===1)resolve();else schedule(frame);
      }
      schedule(frame);
    });
  }finally{$('credits').hidden=true;}
}
