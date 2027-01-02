const key='ashford-long-night-v1', endingKey='ashford-endings-v1';
let onTitle=true;
const keyMoves={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
let state=fresh(), area='inn', pos=[...start.inn], face='up', open=false, final=false, stride=0;
let moving=false, pending=null, sceneVersion=0;
let reaching=false;
const opposite=Object.fromEntries(compass.map((d,i)=>[d,compass[(i+4)%8]]));
const movementRate=simulation.movementRate;
const stepTime=simulation.stepMs;
const pressedDirections=new Map();
let currentStep=null;
let accountSave=null;
let clockSample=null,clockElapsed=0;
function readGuest(){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
function restoreJourney(saved){
  resetClockSample();
  state=fresh();area='inn';pos=[...start.inn];face='up';
  try{
    if(saved && places[saved.place] && times[saved.phase] && saved.flags && Array.isArray(saved.notes) && Array.isArray(saved.loot)){
      state=lore.restore(restoreClock(saved));
      area=scenes[saved.area]?saved.area:scenes[saved.place]?saved.place:'town';
      const candidate=saved.pos;
      restoreTravellers(state,area,candidate);
      if(Array.isArray(candidate))state=keepPlayerTile(state,area,candidate);
      // Old saves on the former trail or dock resume at the new north quay.
      const valid=Array.isArray(candidate)&&candidate.length===2&&candidate.every(Number.isInteger);
      if(valid&&!tileBlocked(area,...candidate,state))pos=candidate;
      else if(valid&&area==='north'&&candidate[0]>=32&&candidate[1]<=19)pos=[38,10];
      else pos=[...start[area]];
    }
  }catch{state=fresh();area='inn';pos=[...start.inn];}
  if(window.ashfordReplay)startRecording();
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
  $('location').textContent=area==='north'?northLocation(pos):area==='town'&&pos[0]>=33?'灰渡镇 · 东街':areaName[area];
  displayHour();
  $('count').textContent=state.notes.length||'';
  const quest=mainQuest(state,area);
  $('mainQuest').hidden=!quest||onTitle||cinematic||open;
  if(quest){
    const [name,objective]=quest;
    if($('questName').textContent!==name)$('questName').textContent=name;
    if($('objective').textContent!==objective)$('objective').textContent=objective;
    const jobs=director.requests(state),j=jobs.find(t=>t.id===state.arc.track)??jobs[0];
    $('sideQuest').hidden=!j;
    if(j){
      $('sideName').textContent='支线 · '+j.title+(jobs.length>1?'　+'+(jobs.length-1):'');
      $('sideStep').textContent=director.hint(state,j);
    }
  }
  drawField();
}
function drawField(){
  const target=adjacent();
  $('hint').hidden=!target;
  $('hint').textContent=target?.name??'';
  $('interact').disabled=!target||open;
  drawWorld(area,state,pos,face,moving&&heldDirection()&&!motionPreference.matches?Math.floor(stride):null,open?null:target);
}
function adjacent(){
  return simulation.adjacentTo({state,area,pos,face});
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
  if(window.ashfordReplay)ronChat.stop();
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
  ronChat.stop();
  stopInput();open=true;final=isFinal;
  $('title').textContent=title;writeStory(story);drawPortrait(role);
  const buttons=options.map(([label,fn])=>button(label,fn));
  if(!isFinal)buttons.push(button(options.length?'先离开':'继续',closeScene));
  $('choices').replaceChildren(...buttons);
  $('sceneDialog').hidden=false;render();$('title').focus({preventScroll:true});
}
function closeScene(){
  if(final)return;
  liveInput({type:'close'});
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
  clearNotice();stopInput();clearTimeout(saveTimer);resetClockSample();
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
  state=simulation.openingState();
  startRecording();
  render();
}
function readEndings(){
  try{
    const value=JSON.parse(localStorage.getItem(endingKey));
    return Array.isArray(value)?value:[];
  }catch{return [];}
}
const unlocked=readEndings();
function endingEntry(s){
  const {title,story}=s.arc?.finale?s:storyCore.epilogue(s);
  return {dynamic:1,title,story,loot:[...new Set(s.loot.filter(item=>item!=='分账单'))]};
}
function rememberEnding(journey=state){
  const entry=endingEntry(journey);
  if(unlocked.some(item=>item.title===entry.title&&item.story===entry.story))return;
  unlocked.unshift(entry);
  if(accountSave){saveJourney();return;}
  try{localStorage.setItem(endingKey,JSON.stringify(unlocked));}catch{}
}
async function interact(o=adjacent()){
  if(!o||open||onTitle||cinematic||state.phase===4||o.show&&!o.show(state)||o.hide&&o.hide(state))return;
  stopInput();
  if(liveInput({type:'contact',id:o.id}))return;
  face=simulation.toward(pos,o)??face;
  if(!o.door)sound.fx(o.id==='cage'?'cub':o.id==='beast'?'growl':'touch');
  const version=sceneVersion;
  if(!motionPreference.matches){
    reaching=true;
    try{
      await new Promise(resolve=>{
        let began,touched=false;
        function frame(now){
          if(onTitle||version!==sceneVersion||$('journal').open){resolve();return;}
          began??=now;
          // A single slow GPU frame must not skip the extended-hand pose.
          const t=Math.min(touched?1:.5,(now-began)/250);
          if(t>=.4)touched=true;
          const amount=Math.sin(t*Math.PI);
          gesture={role:'hero',column:Math.min(4,Math.floor(t*5)),amount,reply:o.type==='npc'?(o.role??o.id):null,response:Math.sin(Math.max(0,(t-.2)/.8)*Math.PI)*.8};
          const other=o.type==='npc'?{...travel.pose(o,state),face:opposite[face]}:null;
          drawWorld(area,state,pos,face,null,o,other?{hide:[o.id],actors:[other]}:null);
          if(t===1)resolve();else gameFrame(frame);
        }
        gameFrame(frame);
      });
    }finally{gesture=null;reaching=false;}
  }
  if(onTitle||version!==sceneVersion||$('journal').open)return;
  const inspected=liveInput({type:'inspect',id:o.id});
  const first=o.door?inspected:inspected&&{...inspected};
  if(o.door){
    sound.fx(o.flap?'flap':o.type==='stairs'||o.type==='sign'||o.type==='winch'?'step':'door',area);
    if(first){
      render();canvas.focus({preventScroll:true});
      if(o.id==='crookedTree')showScene('歪脖子树','你顺着树枝发现了密林中暗藏的道路');
    }
    return;
  }
  if(!first)return;
  if(o.id==='road'&&state.arc&&state.phase===3&&state.flags.thanked&&ronChat.connected())
    first.text+='\n启程时可由 DeepSeek 根据本次旅程的关键事实撰写尾声。';
  if(o.type==='npc'){
    const action=o.id==='refugee'&&state.phase===2?'evacuate':o.id==='villager'&&state.phase===3?'thanks':null;
    if(action&&objectActions(state,o).some(a=>a.id===action)){
      await perform(o,action);return;
    }
    const j=state.arc?.jobs[first.role];
    let text=first.text;
    if(j&&!j.closed)text=j.accepted?(director.objective(state,j)?'你回来了。还得麻烦你'+director.hint(state,j)+'。':'你回来了。调查有结果了？说给我听听吧。'):j.opening+' 愿意替我'+director.hint(state,j)+'吗？';
    showScene(first.name,text,[],false,first.role);
    ronChat.begin();return;
  }
  const options=objectActions(state,o).map(a=>[a.label,()=>perform(o,a.id)]);
  showScene(first.name,first.text,options,false,first.role);

}
async function perform(o,id){
  if(cinematic)return;
  const version=sceneVersion;
  sound.fx(id==='return'?'cub':id==='night'?'door':'touch');
  if(!objectActions(state,o).some(a=>a.id===id))return;
  if(id==='ledger')return;
  let finale;
  if(id==='leave'&&state.arc){
    const before=state,session=liveSession;
    const local=button('直接启程 · 本地纪行',()=>ronChat.skipFinale());
    $('choices').replaceChildren(local);finishWriting();writeStory('你牵马走过路牌，回望晨光中的灰渡镇……');
    finale=await ronChat.finale();
    if(version!==sceneVersion||session!==liveSession||state!==before||onTitle||!open)return;
    if(pauseStart!==null||document.hidden){
      $('choices').replaceChildren(button('踏上去王都的路',()=>perform(o,id)),button('先离开',closeScene));return;
    }
  }
  if(id==='alarm')await runCutscene(attackOnTown);
  if(id==='evacuate')await runCutscene(rescueOpening);
  if(id==='fight')await runCutscene(eliteDuel);
  if(version!==sceneVersion)return;
  const result=liveInput({type:'choose',id:o.id,action:id,finale});
  if(!result)return;
  sound.sync(state.phase);
  if(state.phase===4){
    rememberEnding();
    await runCutscene(()=>roadCredits(state.story));
    if(version===sceneVersion)showTitle();
    return;
  }
  if(id==='night'&&state.arc){await wakeUp();return;}
  if(id==='fight'){closeScene();return;}
  showScene(result.name,result.text,[],false,result.role);
}
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
const playerBlocked=(x,y)=>{
  return travelReserved(state,area,x,y)||tileBlocked(area,x,y,state);
};
function screenDirection(){
  // Count each sign once even when e.g. W and ArrowUp are both down.
  let left=false,right=false,up=false,down=false;
  for(const name of pressedDirections.values()){
    const [dx,dy]=directions[name];
    left||=dx<0;right||=dx>0;up||=dy<0;down||=dy>0;
  }
  return heading(right-left,down-up);
}
function heldDirection(){
  const dir=screenDirection();
  return typeof orbit==='undefined'?dir:orbit.world(dir);
}
function aimStep(step,dir){
  const [dx,dy]=directions[dir];
  step.dir=face=dir;
  step.blocked=!canStep(...pos,dx,dy,playerBlocked);
  step.to=[pos[0]+dx,pos[1]+dy];
  step.from=step.point;
  step.lastFrame=gameNow();
  step.elapsed=0;
  step.duration=simulation.stepDuration(state)*Math.hypot(step.to[0]-step.from[0],step.to[1]-step.from[1]);
}
async function takeStep(dir){
  const version=sceneVersion;
  const step={point:pos,started:gameNow()};
  aimStep(step,dir);
  if(step.blocked){liveInput({type:'blocked',dir:step.dir});render();return false;}
  currentStep=step;
  await new Promise(resolve=>{
    function frame(now){
      if(version!==sceneVersion||step.blocked){resolve();return;}
      const {to,duration}=step;
      // Steering never changes travel speed. Discard excess time after a
      // stalled frame rather than jumping through the rest of a tile.
      step.elapsed+=Math.min(40,Math.max(0,now-step.lastFrame));
      step.lastFrame=Math.max(now,step.lastFrame);
      const fraction=Math.min(1,step.elapsed/duration);
      const prior=step.point;
      step.point=step.from.map((u,i)=>u+(to[i]-u)*fraction);
      // One gait cycle per two tile lengths, including a mid-step change of course.
      stride=(stride+4*Math.hypot(step.point[0]-prior[0],step.point[1]-prior[1]))%8;
      if(!motionPreference.matches){
        const frameIndex=Math.floor(stride);
        drawWorld(area,state,step.point,face,frameIndex,null);
      }
      if(fraction===1)resolve();
      else gameFrame(frame);
    }
    gameFrame(frame);
  });
  if(version===sceneVersion&&!step.blocked)liveInput({type:'land',dir:step.dir});
  currentStep=null;
  if(version!==sceneVersion)return false;
  if(step.blocked){liveInput({type:'blocked',dir:step.dir});render();return false;}
  sound.fx('step',area);render();
  return true;
}
function updateMovement(before,pressed){
  const dir=heldDirection(),step=currentStep;
  if(dir===before)return;
  if(pending?.repeat)pending=null;
  if(!dir){
    if(step&&!pending)face=step.dir;
    return;
  }
  if(step){
    if(dir===step.dir&&!step.blocked){
      face=dir;pending=null;return;
    }
    const [dx,dy]=directions[dir],[sx,sy]=directions[step.dir];
    // Merge near-simultaneous presses into the current tile traversal. Start
    // at the last drawn position so the first axis never jumps backwards.
    // A two-key chord can be a cardinal step in world space after a turn.
    const [horizontal,vertical]=directions[screenDirection()];
    if(pressed&&before&&horizontal&&vertical&&sx*dx+sy*dy===1&&gameNow()-step.started<70&&
        (step.point===pos||canStep(...pos,dx,dy,playerBlocked))){
      pending=null;aimStep(step,dir);return;
    }
    face=dir;
  }
  submitInput({dir,repeat:!pressed||!!before});
}
function pushDirection(key,dir=keyMoves[key]){
  if(!dir||reaching||pressedDirections.get(key)===dir)return;
  const before=heldDirection();
  pressedDirections.set(key,dir);
  updateMovement(before,true);
}
function releaseDirection(key){
  const before=heldDirection();
  if(!pressedDirections.delete(key))return;
  updateMovement(before,false);
}
function stopHold(){
  for(const b of document.querySelectorAll('.pad .pressed'))b.classList.remove('pressed');
  pressedDirections.clear();
  activePointers.clear();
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
    while(pending&&!open&&!onTitle&&!cinematic&&pauseStart===null&&!$('journal').open&&state.phase!==4){
      const request=pending;
      pending=null;
      if(request.dir){
        const advanced=await takeStep(request.dir);
        const dir=heldDirection();
        if(advanced&&dir&&!pending)pending={dir,repeat:true};
      }else if(request.interact)await interact();
      if(typeof drainClock==='function')drainClock();
    }
  }finally{moving=false;}
}
function submitInput(request){
  if(reaching)return;
  pending=request;
  void processInput();
}
const activePointers=new Set();
const padKeys=[...document.querySelectorAll('[data-move]')];
function steerPointer(e,button){
  const key='pad-'+e.pointerId;
  if(button)pushDirection(key,button.dataset.move);
  else releaseDirection(key);
  const held=new Set(pressedDirections.values());
  for(const b of padKeys)b.classList.toggle('pressed',held.has(b.dataset.move));
}
for(const b of padKeys){
  b.onpointerdown=e=>{
    if(e.button!==0||open||onTitle||cinematic||reaching||pauseStart!==null)return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    activePointers.add(e.pointerId);
    steerPointer(e,b);
  };
  b.onpointermove=e=>{
    if(!activePointers.has(e.pointerId))return;
    steerPointer(e,document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-move]'));
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
    if(activePointers.delete(e.pointerId))steerPointer(e,null);
  };
}
// Suppress mobile selection handles and long-press callouts without cancelling
// normal clicks, scrolling journal entries, or password/email editing.
const touchDevice=matchMedia('(pointer: coarse), (any-pointer: coarse), (hover: none)');
const editable=el=>el?.closest?.('input,textarea,select,[contenteditable="true"]');
for(const name of ['selectstart','contextmenu','dragstart']){
  document.addEventListener(name,e=>{
    if((touchDevice.matches||e.pointerType==='touch')&&!editable(e.target))e.preventDefault();
  },true);
}
document.addEventListener('selectionchange',()=>{
  if(!touchDevice.matches||editable(document.activeElement))return;
  const selection=window.getSelection();
  if(selection&&!selection.isCollapsed&&!editable(selection.anchorNode?.parentElement))selection.removeAllRanges();
});
function requestInteraction(){
  stopHold();
  submitInput({interact:true});
}
$('interact').onclick=requestInteraction;
const readKey=e=>e.key.length===1?e.key.toLowerCase():e.key;
document.addEventListener('keydown',e=>{
  if(e.target===$('ronInput')||e.target===$('ronSend')||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=readKey(e), dir=keyMoves[k];
  if($('satchel').open){
    if(k==='Escape'||k==='b'){e.preventDefault();$('satchel').close();}
    return;
  }
  if(k==='b'&&!onTitle&&!cinematic&&!moving&&!reaching&&!$('journal').open&&!$('waitBox').open&&
     !$('confirmBox').open&&!$('accountDialog')?.open){
    e.preventDefault();if(!e.repeat)openPack(!$('pause').open&&open&&!$('ronForm').hidden);return;
  }
  if($('waitBox').open){
    if(k==='e'||k==='Enter'&&e.target===$('waitRange')){
      e.preventDefault();if(!e.repeat)finishWait(true);
    }else if(k==='Escape'){e.preventDefault();finishWait(false);}
    return;
  }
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
  if(['q','r','0'].includes(k)&&!editable(e.target)&&stage.visible){
    e.preventDefault();
    if(!e.repeat)k==='0'?orbit.reset():orbit.turn(k==='q'?-1:1);
    return;
  }
  if(k==='t'&&!e.repeat){e.preventDefault();offerWait();return;}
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
  clockSample=null;
  if(document.hidden){stopInput();if(!onTitle&&!cinematic)saveJourney();}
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
$('continueGame').onclick=()=>{
  showGame();render();canvas.focus({preventScroll:true});
  if(state.phase<2&&state.clock.minute===midnight)void passTime(midnight);
  else if(state.arc?.wake)void wakeUp();
};
$('reset').onclick=restartNight;
if(state.phase===4&&state.arc?.finale)rememberEnding();
$('phase').onclick=offerWait;
setInterval(sampleClock,100);
showTitle();

// Only free exploration consumes time. No catch-up after losing visibility,
// pausing, a slow frame, or restoring a local/cloud journey.
const msPerMinute=simulation.minuteMs;
function resetClockSample(){clockSample=null;clockElapsed=0;}
function clockRunning(){
  return state.begun&&!onTitle&&!cinematic&&!open&&!reaching&&
    pauseStart===null&&!document.hidden&&!$('journal').open&&!$('confirmBox').open&&
    !$('accountDialog')?.open&&state.phase<2&&state.clock.minute<midnight;
}
function displayHour(){
  const button=$('phase');
  button.disabled=open||state.phase>=2||state.clock.minute>=midnight;
  button.textContent=clockText(state.clock.minute)+(button.disabled?'':' · 等候');
}
function sampleClock(){
  if(!onTitle&&!open&&!cinematic&&!moving&&!reaching&&!document.hidden&&pauseStart===null&&
      state.phase!==4&&orbit.settled&&!document.querySelector('dialog[open]'))actorArt.breathe(gameNow());
  if(!clockRunning()){clockSample=null;return;}
  const now=gameNow();
  if(clockSample!==null)clockElapsed+=Math.max(0,Math.min(250,now-clockSample));
  clockSample=now;
  if(!moving)drainClock();
}
function drainClock(){
  if(clockElapsed<msPerMinute||!clockRunning()||currentStep)return;
  clockElapsed-=msPerMinute;
  void passTime(state.clock.minute+1);
}
// Times are absolute arrival-day minutes. Midnight is 1440, never 0.
const waitHour=$('waitHour'),waitMinute=$('waitMinute'),waitRange=$('waitRange');
function dialOptions(select,min,max,value){
  select.replaceChildren(...Array.from({length:max-min+1},(_,i)=>{
    const n=min+i;
    return new Option(String(n===24&&select===waitHour?0:n).padStart(2,'0'),n);
  }));
  select.value=String(value);
}
function displayTarget(target){
  const minute=Math.min(midnight,Math.max(state.clock.minute+1,target));
  const hour=Math.floor(minute/60);
  waitHour.value=String(hour);
  const min=Math.max(0,state.clock.minute+1-hour*60),max=hour===24?0:59;
  if(waitMinute.options.length!==max-min+1||Number(waitMinute.options[0]?.value)!==min)
    dialOptions(waitMinute,min,max,minute%60);
  waitMinute.value=String(minute%60);
  waitMinute.disabled=max===min;
  waitRange.value=String(minute);
  waitRange.setAttribute('aria-valuetext',clockText(minute));
  const dt=minute-state.clock.minute;
  $('waitDuration').textContent='等候 '+(dt>=60?Math.floor(dt/60)+' 小时 ':'')+(dt%60?dt%60+' 分钟':'');
  $('waitGo').textContent='等到 '+clockText(minute);
}
function offerWait(){
  if(!clockRunning()||moving)return;
  freezeGame();clearNotice();
  const now=state.clock.minute;
  $('waitFrom').textContent='现在 '+clockText(now)+'　·　选择目标时间';
  waitRange.min=now+1;waitRange.max=midnight;
  dialOptions(waitHour,Math.floor((now+1)/60),24,Math.floor(now/60));
  displayTarget(now+15);
  $('waitBox').showModal();waitRange.focus({preventScroll:true});
}
function finishWait(confirm){
  if(!$('waitBox').open)return;
  const target=Number(waitRange.value);
  $('waitBox').close();resumeGame();canvas.focus({preventScroll:true});
  if(confirm&&target>state.clock.minute&&target<=midnight){
    resetClockSample();void passTime(target,true);
  }
}
waitRange.oninput=()=>displayTarget(Number(waitRange.value));
waitMinute.onchange=waitHour.onchange=()=>displayTarget(60*Number(waitHour.value)+Number(waitMinute.value));
$('waitGo').onclick=()=>finishWait(true);
$('waitCancel').onclick=()=>finishWait(false);
$('waitBox').oncancel=e=>{e.preventDefault();finishWait(false);};
const waitSky=$('confirmBox').querySelector('.nightStrip').cloneNode(true);
for(const elem of waitSky.querySelectorAll('[id]'))elem.id='wait-'+elem.id;
for(const tree of waitSky.querySelectorAll('use'))tree.setAttribute('href','#wait-fir');
waitSky.querySelector('[fill="url(#twilight)"]').setAttribute('fill','url(#wait-twilight)');
$('waitBox').querySelector('.waitSky').append(waitSky);
// Waiting stops at a nearby incident. The player keeps control throughout.
async function passTime(until,waiting=false){
  const before=state;
  if(!liveInput({type:waiting?'wait':'minute',until})){
    displayHour();
    if(!moving&&(stage.visible||state.clock.minute%10===0))drawField();
    if(!moving&&state.clock.minute%10===0)saveJourney();
    return;
  }
  if(waiting&&!motionPreference.matches) (stage.visible?$('stage'):canvas).animate([{opacity:.1},{opacity:1}],{duration:330});
  sound.sync(state.phase);
  if(state.arc?.wake){await wakeUp();return;}
  if(occurred(state,'pack')==='atGate'&&!occurred(before,'pack'))sound.fx('growl');
  render();
}

async function wakeUp(){
  const message=state.arc?.wake,version=sceneVersion;
  if(!message)return;
  stopInput();resetClockSample();
  if(state.phase===2)await runCutscene(attackOnTown);
  if(sceneVersion!==version)return;
  liveInput({type:'wake'});
  showScene(state.phase===2?'午夜 · 北门警钟':'翌日 · 晴',message);
}
function openPack(giving=false){
  const box=$('satchel'),session=liveSession;
  if(box.open||!state.arc||onTitle||cinematic||giving&&ronChat.busy())return;
  const id=giving&&session.w.dialog?.first?.role;
  const direct=pauseStart===null;
  if(direct)freezeGame();
  $('packTitle').textContent=id?'给予 · '+lore.name(id):'随身行囊';
  $('packHint').textContent=id?'选一件随身物品。对方收下后才会移出行囊。':'与人交谈时，点「给予」可以递出物品。';
  const list=director.inventory(state);
  const rows=list.map(key=>{
    const row=button(storyCore.items[key],()=>{
      box.close();if(session===liveSession&&id)ronChat.give(key);
    });
    row.dataset.item=key;row.disabled=!id;return row;
  });
  $('packItems').replaceChildren(...rows);
  if(!list.length)$('packItems').textContent='行囊空空';
  const jobs=Object.values(state.arc.jobs).filter(j=>j.accepted||!j.closed);
  $('packJobs').replaceChildren();
  if(!id&&jobs.length){
    const head=document.createElement('h3');head.textContent='沿途委托';$('packJobs').append(head);
    for(const j of jobs){
      const closed={paid:'已回报',declined:'已婉拒',lost:'已错过'}[j.closed];
      const row=button(j.title+'　·　'+lore.name(j.id)+'\n'+(closed??(j.accepted?director.hint(state,j):'尚未答应'))+'　/　'+storyCore.items[j.reward],()=>{
        liveInput({type:'track',id:j.id});render();box.close();
      });
      row.disabled=!!closed||!j.accepted;$('packJobs').append(row);
      const record=document.createElement('p');
      const found=j.steps.filter(k=>storyCore.knows(state,k));
      record.textContent='「'+j.opening+'」'+(j.accepted?'\n已核实 '+found.length+' / '+j.steps.length+'　'+found.map(k=>storyCore.goals[k][1]).join(''):'');
      $('packJobs').append(record);
    }
  }
  box.onclose=()=>{if(direct&&session===liveSession)resumeGame();};
  box.showModal();$('packClose').focus();sound.fx('page');
}
$('packClose').onclick=()=>$('satchel').close();
$('bagButton').onclick=$('sideQuest').onclick=()=>openPack();
