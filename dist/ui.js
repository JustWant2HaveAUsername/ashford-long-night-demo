const $=id=>document.getElementById(id);
const key='ashford-long-night-v1', endingKey='ashford-endings-v1';
let onTitle=true, npcWalking=false;
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const keyMoves={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
let state=fresh(), area='inn', pos=[...start.inn], face='up', open=false, final=false, stride=0;
let moving=false, pending=null, sceneVersion=0;
let heldKey=null;
let reaching=false;
const opposite={left:'right',right:'left',up:'down',down:'up'};
const movementRate=.8;
const stepTime=118/movementRate;
const pressedDirections=new Map();
let currentStep=null;
let accountSave=null;
function readGuest(){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
function restoreJourney(saved){
  state=fresh();area='inn';pos=[...start.inn];face='up';
  try{
    if(saved && places[saved.place] && times[saved.phase] && saved.flags && Array.isArray(saved.notes) && Array.isArray(saved.loot)){
      state=saved;
      area=scenes[saved.area]?saved.area:scenes[saved.place]?saved.place:'town';
      const candidate=saved.pos;
      pos=Array.isArray(candidate)&&candidate.length===2&&candidate.every(Number.isInteger)&&!tileBlocked(area,...candidate,state)?candidate:
        [...start[area]];
    }
  }catch{state=fresh();area='inn';pos=[...start.inn];}
}
restoreJourney(readGuest());
function button(label,onClick){
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.onclick=onClick;
  return b;
}
let saveTimer;
function saveJourney(){
  clearTimeout(saveTimer);
  const journey={...state,area,pos};
  if(accountSave){accountSave(journey,unlocked);return;}
  try{localStorage.setItem(key,JSON.stringify(journey));}catch{}
}
window.addEventListener('pagehide',()=>{if(!onTitle&&!cinematic)saveJourney();});
function render(){
  clearTimeout(saveTimer);
  if(moving)saveTimer=setTimeout(saveJourney,180);else saveJourney();
  $('location').textContent=areaName[area];
  $('phase').textContent=times[state.phase];
  $('count').textContent=state.notes.length||'';
  const quest=mainQuest(state,area);
  $('mainQuest').hidden=!quest||onTitle||cinematic||open;
  if(quest){
    const [name,objective]=quest;
    if($('questName').textContent!==name)$('questName').textContent=name;
    if($('objective').textContent!==objective)$('objective').textContent=objective;
  }
  const target=adjacent();
  $('hint').hidden=!target;
  $('hint').textContent=target?.name??'';
  $('interact').disabled=!target||open;
  drawWorld(area,state,pos,face,0,open?null:target);
}
function adjacent(){
  const [dx,dy]=directions[face], [x,y]=pos, objects=activeObjects(area,state);
  const covers=(o,u,v)=>o.x===u&&v>=o.y&&v<o.y+(o.h||1);
  return objects.find(o=>covers(o,x+dx,y+dy))??objects.find(o=>covers(o,x,y))??
    objects.find(o=>Object.values(directions).some(([a,b])=>covers(o,x+a,y+b)));
}
// Keep the full line laid out while the pen moves, including on small screens.
let writing=null;
function finishWriting(){
  if(!writing)return false;
  $('written').textContent=writing.text;
  $('unwritten').textContent='';
  $('reveal').hidden=true;
  $('choices').hidden=false;
  writing=null;
  return true;
}
function endDialogue(){
  finishWriting();
  $('sceneDialog').hidden=true;
  sound.duck(pauseStart!==null);
}
function writeStory(text){
  const job=writing={text,speaking:false};
  $('written').textContent='';
  $('unwritten').textContent=text;
  $('transcript').textContent=text;
  $('choices').hidden=true;
  $('reveal').hidden=false;
  sound.duck(true);
  typeLine(job,()=>job===writing,offset=>{
    $('written').textContent=text.slice(0,offset);
    $('unwritten').textContent=text.slice(offset);
  },finishWriting,gameFrame,gameNow());
}
// Recollections use the same cadence, but their clock runs while the world is paused.
function typeLine(job,active,reveal,finish,schedule,next){
  const chars=Array.from(job.text);
  let index=0,offset=0;
  if(motionPreference.matches||!chars.length){finish();return;}
  function tick(now){
    if(!active())return;
    if(now>=next){
      let ink=false;
      do{
        const char=chars[index++];
        offset+=char.length;
        job.speaking=!/[\s，、。！？…：；“”‘’—·]/u.test(char);
        ink||=job.speaking;
        next+=/[。！？…\n]/u.test(char)?195:/[，、；：]/u.test(char)?115:48;
      }while(index<chars.length&&now>=next);
      if(ink)sound.fx('pen');
      if(index===chars.length){finish();return;}
      reveal(offset);
    }
    schedule(tick);
  }
  schedule(tick);
}
$('reveal').onclick=$('story').onclick=finishWriting;
function showScene(title,story,options=[],isFinal=false,role){
  stopInput();open=true;final=isFinal;
  $('title').textContent=title;writeStory(story);drawPortrait(role);
  const buttons=options.map(([label,fn])=>button(label,fn));
  if(!isFinal)buttons.push(button(options.length?'先离开':'继续',closeScene));
  $('choices').replaceChildren(...buttons);
  $('sceneDialog').hidden=false;render();$('title').focus({preventScroll:true});
}
function closeScene(){
  if(final)return;
  open=false;endDialogue();render();canvas.focus({preventScroll:true});
}
function hasJourney(){
  return state.phase!==4&&(state.begun||state.phase>0||Object.keys(state.flags).length>0);
}
function showTitle(){
  stopInput();
  onTitle=true;open=false;final=false;
  $('tools').hidden=true;$('controls').hidden=true;endDialogue();sound.sync(0);
  $('titleScreen').hidden=false;$('continueGame').disabled=!hasJourney();
  clearNotice();$('quickBook').hidden=true;$('pauseButton').hidden=true;animateCover();
  $('location').textContent=areaName.town;$('phase').textContent='';

  $('newGame').focus({preventScroll:true});
  window.dispatchEvent?.(new Event('ashford:title'));
}
function showGame(){
  $('quickBook').hidden=false;onTitle=false;sound.sync(state.phase);cancelAnimationFrame(coverFrame);$('pauseButton').hidden=false;
  $('titleScreen').hidden=true;$('tools').hidden=false;$('controls').hidden=false;
}
async function begin(){
  clearNotice();stopInput();clearTimeout(saveTimer);
  const version=++sceneVersion;
  if(playingScene){
    const finished=playingScene.finished;
    skipScene();
    await finished;
  }
  open=false;endDialogue();
  state=fresh();area='inn';pos=[...start.inn];face='up';final=false;
  showGame();
  await runCutscene(opening);
  if(sceneVersion!==version)return;
  state.begun=true;
  render();
}
function readEndings(){
  try{
    const value=JSON.parse(localStorage.getItem(endingKey));
    return Array.isArray(value)?value:[];
  }catch{return [];}
}
const unlocked=readEndings();
function endingEntry({flags:f,story,loot}){
  const night=f.returned==='early'?'钟未响起':f.returned==='late'?'林间止战':'守住北门';
  const town=f.deposed?(f.guard||f.mentor?(f.raid?'商路重开':'夜巡归来'):(f.raid?'渡口重开':'盗贼占镇')):(f.raid?'渡口平息':'镇长仍在');
  const ron=f.mentor?'王都重逢':f.fled?'罗恩远走':'';
  const title=[night,town,ron].filter(Boolean).join(' · ');
  return {title,story,loot:[...new Set(loot.filter(item=>item!=='分账单'))]};
}
function rememberEnding(journey=state){
  const entry=endingEntry(journey);
  if(unlocked.some(item=>item.title===entry.title&&item.story===entry.story))return;
  unlocked.unshift(entry);
  if(accountSave){saveJourney();return;}
  try{localStorage.setItem(endingKey,JSON.stringify(unlocked));}catch{}
}
function enter(o){
  sound.fx(o.type==='stairs'?'step':'door',area);
  area=o.door;
  pos=[...o.spawn];
  face='up';
  render();canvas.focus({preventScroll:true});
}
async function interact(o=adjacent()){
  if(!o||open||onTitle||cinematic||state.phase===4)return;
  stopInput();
  facePoint(o.x,o.y);
  if(!o.door)sound.fx(o.id==='cage'?'cub':o.id==='beast'?'growl':'touch');
  const version=sceneVersion;
  if(!motionPreference.matches){
    reaching=true;
    try{
      await new Promise(resolve=>{
        let began;
        function frame(now){
          if(onTitle||version!==sceneVersion||$('journal').open){resolve();return;}
          began??=now;
          const t=Math.min(1,(now-began)/185);
          const amount=Math.sin(t*Math.PI);
          gesture={role:'hero',amount,reply:o.type==='npc'?(o.role??o.id):null,response:Math.sin(Math.max(0,(t-.2)/.8)*Math.PI)*.8};
          const other=o.type==='npc'?{...o,face:opposite[face]}:null;
          drawWorld(area,state,pos,face,0,o,other?{hide:[o.id],actors:[other]}:null);
          if(t===1)resolve();else gameFrame(frame);
        }
        gameFrame(frame);
      });
    }finally{gesture=null;reaching=false;}
  }
  if(onTitle||version!==sceneVersion||$('journal').open)return;
  if(o.door){enter(o);return;}
  const first=objectLine(o,area,state.phase);
  if(o.note&&!state.notes.includes(o.note)){
    state={...state,notes:[...state.notes,o.note]};
    recordMemory(o.note,objectTitle(o),[first]);
  }
  const options=objectActions(state,o).map(a=>[a.label,()=>perform(o,a.id,first)]);
  showScene(first.name,first.text,options,false,first.role);
}
function objectLine(o,room,phase){
  const role=o.role??o.id;
  const inBattle=o.id.startsWith('skirmish');
  const ron=role==='ron'&&room==='cellar'?'别站在门口……外面的声音你也听见了吧？':null;
  const intro=o.type==='npc'?(inBattle?o.say:ron??prompts[role]??o.say):
    o.id==='bell'&&phase===1?'钟绳猛地抖起来。门缝间掠过一片火光。':o.say;
  return {name:o.name,text:intro,role:o.type==='npc'?role:null};
}
async function perform(o,id,first=objectLine(o,area,state.phase)){
  if(cinematic)return;
  const previous=state.phase,version=sceneVersion;
  sound.fx(id==='return'?'cub':id==='night'?'door':'touch');
  if(id==='scout')await runCutscene(strangerAtInn);
  if(id==='ledger')await runCutscene(strangerEscapes);
  if(id==='alarm')await runCutscene(attackOnTown);
  if(id==='evacuate')await runCutscene(rescueOpening);
  if(id==='fight')await runCutscene(eliteDuel);
  if(version!==sceneVersion)return;
  const before=state;
  state=act({...state,place:o.place},id);
  const result=actionLine(o,id,state);
  if(state.notes.length>before.notes.length){
    const note=state.notes[state.notes.length-1];
    recordMemory(note,actionTitles[id],memoryLines(id,first,result));
  }
  sound.sync(state.phase);
  if(state.phase===4){
    rememberEnding();
    await runCutscene(()=>roadCredits(state.story));
    if(version===sceneVersion)showTitle();
    return;
  }
  if(previous!==state.phase&&state.phase>=2){
    area='town';pos=state.phase===2?[17,7]:[17,14];face='up';
  }
  if(id==='fight'){closeScene();return;}
  showScene(result.name,result.text,[],false,result.role);
}
function facePoint(x,y){
  const dx=x-pos[0],dy=y-pos[1];
  if(dx||dy)face=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
}
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
async function takeStep(next){
  facePoint(...next);
  if(tileBlocked(area,...next,state)){render();return false;}

  const version=sceneVersion;
  const from=pos, dx=next[0]-from[0], dy=next[1]-from[1];
  if(!motionPreference.matches){
    await new Promise(resolve=>{
      const began=gameNow();
      currentStep={turnAt:null};
      function frame(now){
        if(version!==sceneVersion){resolve();return;}
        let fraction=Math.max(0,Math.min(1,(now-began)/stepTime));
        if(currentStep.turnAt!==null){
          const atTurn=(currentStep.turnAt-began)/stepTime;
          const finish=Math.min(1,Math.max(0,(now-currentStep.turnAt)/45));
          fraction=Math.max(fraction,atTurn+(1-atTurn)*finish);
        }
        const frameIndex=(stride+Math.min(3,Math.floor(fraction*4)))%8;
        drawWorld(area,state,[from[0]+dx*fraction,from[1]+dy*fraction],face,frameIndex,null);
        if(fraction===1)resolve();
        else gameFrame(frame);
      }
      gameFrame(frame);
    });
  }
  currentStep=null;
  if(version!==sceneVersion)return false;

  pos=next;sound.fx('step',area);stride=(stride+4)%8;render();
  return true;
}
function pushDirection(key){
  if(reaching||npcWalking||pressedDirections.has(key))return;
  const dir=keyMoves[key];
  pressedDirections.set(key,dir);
  heldKey=key;
  if(currentStep&&face!==dir){
    face=dir;
    currentStep.turnAt??=gameNow();
  }
  submitInput({dir});
}
function releaseDirection(key){
  pressedDirections.delete(key);
  if(heldKey!==key)return;
  heldKey=Array.from(pressedDirections.keys()).pop()??null;
  if(pending?.repeat)pending=null;
  if(heldKey&&!pending){
    const dir=keyMoves[heldKey];
    if(currentStep&&face!==dir){
      face=dir;
      currentStep.turnAt??=gameNow();
    }
    submitInput({dir,repeat:true});
  }
}
function stopHold(){
  for(const b of document.querySelectorAll('.pad .pressed'))b.classList.remove('pressed');
  pressedDirections.clear();
  heldKey=null;
  if(pending?.repeat)pending=null;
}
function stopInput(){
  stopHold();
  pending=null;
}
async function processInput(){
  if(moving)return;
  moving=true;
  try{
    while(pending&&!open&&!$('journal').open&&state.phase!==4){
      const request=pending;
      if(request.dir){
        pending=null;
        const [dx,dy]=directions[request.dir];
        const advanced=await takeStep([pos[0]+dx,pos[1]+dy]);
        if(advanced&&heldKey&&motionPreference.matches){
          await new Promise(resolve=>setTimeout(resolve,stepTime));
        }
        if(heldKey&&!pending&&(advanced||keyMoves[heldKey]!==request.dir)){
          pending={dir:keyMoves[heldKey],repeat:true};
        }
      }else if(request.interact){
        pending=null;
        await interact();

      }
    }
  }finally{
    moving=false;
  }
}
function submitInput(request){
  if(npcWalking||reaching)return;
  pending=request;
  void processInput();
}
for(const b of document.querySelectorAll('[data-move]')){
  const dir=b.dataset.move;
  const key=Object.keys(keyMoves).find(k=>keyMoves[k]===dir);
  b.onpointerdown=e=>{
    if(open||onTitle||cinematic||reaching||pauseStart!==null)return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    b.classList.add('pressed');
    pushDirection(key);
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{
    b.classList.remove('pressed');
    releaseDirection(key);
  };
}
function requestInteraction(){
  stopHold();
  submitInput({interact:true});
}
$('interact').onclick=requestInteraction;
const readKey=e=>e.key.length===1?e.key.toLowerCase():e.key;
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=readKey(e), dir=keyMoves[k];
  if($('confirmBox').open){
    if(dir||['e','Enter',' ','Escape'].includes(k)){
      e.preventDefault();
      if(e.repeat)return;
      if(dir)$(dir==='left'||dir==='up'?'confirmCancel':'confirmAccept').focus();
      else if(k==='Escape')$('confirmBox').close('cancel');
      else (document.activeElement===$('confirmAccept')?$('confirmAccept'):$('confirmCancel')).click();
    }
    return;
  }
  if($('accountDialog')?.open)return;
  if($('journal').open){bookKey(e,k);return;}
  if(k==='j'&&!onTitle&&(!cinematic||$('pause').open)){
    e.preventDefault();if(!e.repeat)openBook(false);return;
  }
  if(k==='k'&&cinematic&&!$('pause').open){
    e.preventDefault();if(!e.repeat)skipScene();return;
  }
  if(k==='Escape'&&!onTitle){
    e.preventDefault();if(!e.repeat)pauseStart===null?pauseGame():resumeGame();return;
  }
  if($('pause').open&&e.target?.type==='range')return;
  if(dir&&writing&&!$('pause').open){e.preventDefault();return;}
  if(dir&&(onTitle||$('pause').open||open)){
    const root=onTitle?$('titleScreen'):$('pause').open?$('pause'):$('choices');
    const items=[...root.querySelectorAll('button:not(:disabled)')];
    if(items.length){
      e.preventDefault();
      const i=items.indexOf(document.activeElement);
      items[i<0?0:(i+(['up','left'].includes(dir)?-1:1)+items.length)%items.length].focus();
    }
    return;
  }
  if(onTitle||$('pause').open)return;
  if(cinematic||open){
    if($('shortcuts').contains(e.target)&&(k==='Enter'||k===' '))return;
    if(['Enter','e',' ','E'].includes(e.key)){
      e.preventDefault();
      if(e.repeat||finishWriting())return;
      if(lineAdvance)closeLine();
      else if(open&&!cinematic){
        const choice=$('choices').contains(document.activeElement)?document.activeElement:$('choices').firstElementChild;
        choice?.click();
      }
    }
    return;
  }
  if(dir){
    e.preventDefault();
    if(!e.repeat)pushDirection(k);
  }
  if(k==='e'&&!e.repeat){e.preventDefault();requestInteraction();}
});
document.addEventListener('keyup',e=>{
  if(keyMoves[readKey(e)])releaseDirection(readKey(e));
});
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopInput();
});
for(const channel of ['music','effects']){
  const input=$(channel);
  input.value=sound.levels[channel];
  input.oninput=()=>sound.set(channel,input.value);
  if(channel==='effects')input.onchange=()=>sound.fx('page');
}
$('pauseButton').onclick=pauseGame;
$('pause').oncancel=e=>{e.preventDefault();resumeGame();};
$('resume').onclick=resumeGame;
$('quickBook').onclick=$('journalButton').onclick=()=>openBook(false);
$('skipScene').onclick=skipScene;
$('closeBook').onclick=backInBook;
$('journal').oncancel=e=>{e.preventDefault();backInBook();};
$('memoryNext').onclick=$('memoryWords').onclick=advanceMemory;
$('prev').onclick=()=>turnPage(-1);
$('next').onclick=()=>turnPage(1);
$('endingButton').onclick=()=>openBook(true);
$('titleButton').onclick=()=>{
  if(!cinematic)saveJourney();
  if(cinematic||moving||reaching){location.reload();return;}
  resumeGame();showTitle();
};
function askInGame(title,detail,accept){
  const box=$('confirmBox');
  if(box.open)return Promise.resolve(false);
  stopInput();
  $('confirmTitle').textContent=title;
  $('confirmDetail').textContent=detail;
  $('confirmAccept').textContent=accept;
  box.returnValue='cancel';
  sound.fx('page');
  return new Promise(resolve=>{
    box.onclose=()=>{
      box.onclose=null;
      sound.fx('touch');
      resolve(box.returnValue==='accept');
    };
    box.showModal();
    $('confirmCancel').focus({preventScroll:true});
  });
}
async function restartNight(){
  const journey=state;
  if(!await askInGame('重新开始这一晚？','你将回到初入灰渡镇的傍晚。\n当前进度将重置，已解锁结局保留。','重新开始'))return;
  // A different cloud save may have been loaded while the prompt was open.
  if(state!==journey||$('accountDialog')?.open)return;
  if($('pause').open)resumeGame();
  await begin();
}
$('newGame').onclick=()=>hasJourney()?restartNight():begin();
$('continueGame').onclick=()=>{showGame();render();canvas.focus({preventScroll:true});};
$('reset').onclick=restartNight;
if(state.phase===4)rememberEnding();
showTitle();
