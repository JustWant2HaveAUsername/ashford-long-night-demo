const $=id=>document.getElementById(id);
const key='ashford-long-night-v1', endingKey='ashford-endings-v1';
let onTitle=true, npcWalking=false;
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const keyMoves={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
let state=fresh(), area='inn', pos=[...start.inn], face='up', open=false, final=false, stride=0;
let moving=false, pending=null, sceneVersion=0;
let heldKey=null, repeatTimer=null;
let reaching=false;
const opposite={left:'right',right:'left',up:'down',down:'up'};
const stepTime=135, holdDelay=260, repeatDelay=140;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved && places[saved.place] && times[saved.phase] && saved.flags && Array.isArray(saved.notes) && Array.isArray(saved.loot)){
    state=saved;
    area=scenes[saved.area]?saved.area:scenes[saved.place]?saved.place:'town';
    const candidate=saved.pos;
    pos=Array.isArray(candidate)&&candidate.length===2&&candidate.every(Number.isInteger)&&!tileBlocked(area,...candidate,state)?candidate:
      [...start[area]];
  }
} catch {}
function button(label,onClick){
  const b=document.createElement('button');
  b.type='button';b.textContent=label;b.onclick=onClick;
  return b;
}
function list(id,items,empty){
  $(id).replaceChildren(...(items.length?items:[empty]).map(text=>{
    const li=document.createElement('li');li.textContent=text;return li;
  }));
}
function render(){
  try {localStorage.setItem(key,JSON.stringify({...state,area,pos}));} catch {}
  $('location').textContent=areaName[area];
  $('phase').textContent=times[state.phase];
  $('count').textContent=state.notes.length||'';
  const target=adjacent();
  $('hint').textContent=target?.name??(
    state.phase===0?'天色渐暗。你的床铺在旅店二楼。':
    state.phase===1?'镇北传来一声低吼。':
    state.phase===2?'北门外的兽群已经冲进镇子。':
    '从南边的旧路可以继续前往王都。'
  );
  $('interact').disabled=!target||open;
  drawWorld(area,state,pos,face,0,open?null:target);
}
function adjacent(){
  const [dx,dy]=directions[face], [x,y]=pos, objects=activeObjects(area,state);
  return objects.find(o=>o.x===x+dx&&o.y===y+dy)??objects.find(o=>Math.abs(o.x-x)+Math.abs(o.y-y)===1);
}
function showScene(title,story,options=[],isFinal=false,role){
  stopInput();open=true;final=isFinal;
  $('title').textContent=title;$('story').textContent=story;drawPortrait(role);
  const buttons=options.map(([label,fn])=>button(label,fn));
  if(!isFinal)buttons.push(button(options.length?'先离开':'继续',closeScene));
  $('choices').replaceChildren(...buttons);
  $('sceneDialog').hidden=false;render();$('title').focus({preventScroll:true});
}
function closeScene(){
  if(final)return;
  open=false;$('sceneDialog').hidden=true;render();canvas.focus({preventScroll:true});
}
function hasJourney(){
  return state.phase!==4&&(state.begun||state.phase>0||Object.keys(state.flags).length>0);
}
function showTitle(){
  stopInput();
  onTitle=true;open=false;final=false;
  $('tools').hidden=true;$('controls').hidden=true;$('sceneDialog').hidden=true;
  $('titleScreen').hidden=false;$('continueGame').hidden=!hasJourney();
  $('location').textContent=areaName.town;$('phase').textContent='';
  $('endingCount').textContent=unlocked.length||'';
  drawWorld('town',{...state,phase:0},[17,15],'up',0,null);
}
function showGame(){
  onTitle=false;
  $('titleScreen').hidden=true;$('tools').hidden=false;$('controls').hidden=false;
}
async function begin(){
  stopInput();sceneVersion++;
  state=fresh();area='inn';pos=[...start.inn];face='up';final=false;
  showGame();
  await runCutscene(opening);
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
function rememberEnding(){
  const f=state.flags;
  const night=f.returned==='early'?'钟未响起':f.returned==='late'?'林间止战':'守住北门';
  const town=f.deposed?(f.guard||f.mentor?(f.raid?'商路重开':'夜巡归来'):(f.raid?'渡口重开':'盗贼占镇')):(f.raid?'渡口平息':'镇长仍在');
  const ron=f.mentor?'王都重逢':f.fled?'罗恩远走':'';
  const title=[night,town,ron].filter(Boolean).join(' · ');
  if(unlocked.some(entry=>entry.title===title&&entry.story===state.story))return;
  unlocked.unshift({title,story:state.story,loot:[...new Set(state.loot.filter(item=>item!=='分账单'))]});
  try{localStorage.setItem(endingKey,JSON.stringify(unlocked));}catch{}
}
function openGallery(){
  const cards=unlocked.map(entry=>{
    const details=document.createElement('details');
    const summary=document.createElement('summary');summary.textContent=entry.title;
    const tale=document.createElement('p');tale.textContent=entry.story;
    details.append(summary,tale,button('播放片尾',async()=>{
      $('endingGallery').close();showGame();
      await runCutscene(()=>roadCredits(entry.story));showTitle();openGallery();
    }));
    if(entry.loot?.length){
      const rewards=document.createElement('p');rewards.textContent='获得：'+entry.loot.join('、');details.append(rewards);
    }
    return details;
  });
  if(!cards.length){
    const blank=document.createElement('p');blank.textContent='还没有解锁结局。离开灰渡镇后，可以在这里回看这一夜的后续。';cards.push(blank);
  }
  $('endingList').replaceChildren(...cards);
  $('endingGallery').showModal();
}
function enter(o){
  area=o.door;
  pos=[...o.spawn];
  face='up';
  render();canvas.focus({preventScroll:true});
}
async function interact(o=adjacent()){
  if(!o||open||onTitle||cinematic||state.phase===4)return;
  stopInput();
  facePoint(o.x,o.y);
  const version=sceneVersion;
  if(!motionPreference.matches){
    reaching=true;
    try{
      await new Promise(resolve=>{
        let began;
        function frame(now){
          if(onTitle||version!==sceneVersion||$('journal').open){resolve();return;}
          began??=now;
          const t=Math.min(1,(now-began)/290);
          const amount=Math.sin(t*Math.PI);
          gesture={role:'hero',amount,reply:o.type==='npc'?(o.role??o.id):null,response:Math.sin(Math.max(0,(t-.2)/.8)*Math.PI)*.8};
          const other=o.type==='npc'?{...o,face:opposite[face]}:null;
          drawWorld(area,state,pos,face,0,o,other?{hide:[o.id],actors:[other]}:null);
          if(t===1)resolve();else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
    }finally{gesture=null;reaching=false;}
  }
  if(onTitle||version!==sceneVersion||$('journal').open)return;
  if(o.door){enter(o);return;}
  if(o.note&&!state.notes.includes(o.note))state={...state,notes:[...state.notes,o.note]};
  const options=objectActions(state,o).map(a=>[a.label,()=>perform(o,a.id)]);
  const role=o.role??o.id;
  const inBattle=o.id.startsWith('skirmish');
  const ron=role==='ron'&&area==='cellar'?'别站在门口……外面的声音你也听见了吧？':null;
  const intro=o.type==='npc'?(inBattle?o.say:ron??prompts[role]??o.say):
    o.id==='bell'&&state.phase===1?'钟绳猛地抖起来。门缝间掠过一片火光。':o.say;
  showScene(o.name,intro,options,false,o.type==='npc'?role:null);
}
async function perform(o,id){
  if(cinematic)return;
  const previous=state.phase;
  if(id==='scout')await runCutscene(strangerAtInn);
  if(id==='ledger')await runCutscene(strangerEscapes);
  if(id==='alarm')await runCutscene(attackOnTown);
  if(id==='evacuate')await runCutscene(rescueOpening);
  if(id==='fight')await runCutscene(eliteDuel);
  state=act({...state,place:o.place},id);
  if(state.phase===4){
    rememberEnding();
    await runCutscene(()=>roadCredits(state.story));
    showTitle();
    return;
  }
  if(previous!==state.phase&&state.phase>=2){
    area='town';pos=state.phase===2?[17,7]:[17,14];face='up';
  }
  if(id==='fight'){closeScene();return;}
  const voice=voicedAction(id,state);
  if(voice)showScene(cast[voice[0]].name,voice[1],[],false,voice[0]);
  else showScene(o.name,state.story);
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
      let began;
      function frame(now){
        if(version!==sceneVersion){resolve();return;}
        began??=now;
        const fraction=Math.min(1,(now-began)/stepTime);
        const frameIndex=(stride+Math.min(3,Math.floor(fraction*4)))%8;
        drawWorld(area,state,[from[0]+dx*fraction,from[1]+dy*fraction],face,frameIndex,null);
        if(fraction===1)resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  if(version!==sceneVersion)return false;

  pos=next;stride=(stride+4)%8;render();
  return true;
}
function stopHold(){
  heldKey=null;
  clearTimeout(repeatTimer);
  repeatTimer=null;
  if(pending?.repeat)pending=null;
}
function stopInput(){
  stopHold();
  pending=null;
}
async function followPath(request){
  const {x,y}=request;
  const target=activeObjects(area,state).find(o=>o.x===x&&o.y===y);
  const path=pathTo(area,pos,target?sides(target):[[x,y]],state);
  if(path===null)return;
  for(const next of path){
    // New input replaces the remaining route after the current tile is committed.
    if(pending!==request||!await takeStep(next))return;
  }
  if(pending===request&&target){
    facePoint(x,y);
    await interact(target);
  }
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
        await takeStep([pos[0]+dx,pos[1]+dy]);
      }else if(request.interact){
        pending=null;
        await interact();
      }else{
        await followPath(request);
        if(pending===request)pending=null;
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
function repeatDirection(key,dir){
  if(heldKey!==key)return;
  if(!pending)submitInput({dir,repeat:true});
  repeatTimer=setTimeout(()=>repeatDirection(key,dir),repeatDelay);
}
canvas.addEventListener('click',e=>{
  if(open||onTitle||cinematic||state.phase===4)return;
  const rect=canvas.getBoundingClientRect(), view=viewFor(area);
  const x=Math.floor(((e.clientX-rect.left)*canvas.width/rect.width-view.x)/view.scale/TILE);
  const y=Math.floor(((e.clientY-rect.top)*canvas.height/rect.height-view.y)/view.scale/TILE);
  stopHold();
  submitInput({x,y});
});
for(const b of document.querySelectorAll('[data-move]'))b.onclick=()=>{
  if(open||onTitle||cinematic||state.phase===4)return;
  stopHold();
  submitInput({dir:b.dataset.move});
};
function requestInteraction(){
  stopHold();
  submitInput({interact:true});
}
$('interact').onclick=requestInteraction;
const readKey=e=>e.key.length===1?e.key.toLowerCase():e.key;
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||$('journal').open||$('endingGallery').open||onTitle)return;
  if(cinematic){
    if(lineAdvance&&!e.repeat&&['Escape','Enter','e','E',' '].includes(e.key)){
      e.preventDefault();closeLine();
    }
    return;
  }
  const k=readKey(e), dir=keyMoves[k];
  if(open){
    if(k==='Escape'){e.preventDefault();closeScene();}
    return;
  }
  if(dir){
    e.preventDefault();
    if(reaching||e.repeat||heldKey===k)return;
    stopHold();
    heldKey=k;
    submitInput({dir});
    repeatTimer=setTimeout(()=>repeatDirection(k,dir),holdDelay);
  }
  if(k==='e'&&!e.repeat){e.preventDefault();requestInteraction();}
});
document.addEventListener('keyup',e=>{
  if(readKey(e)===heldKey)stopHold();
});
window.addEventListener('blur',stopInput);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopInput();
});
$('journalButton').onclick=()=>{
  stopInput();
  list('notes',state.notes,'尚未记下见闻。');
  list('loot',state.loot,'随身行囊里没有新的物品。');
  $('journal').showModal();
};
$('titleButton').onclick=showTitle;
$('endingButton').onclick=openGallery;
$('newGame').onclick=()=>{if(!hasJourney()||confirm('从头开始这一晚？'))void begin();};
$('continueGame').onclick=()=>{showGame();render();canvas.focus({preventScroll:true});};
$('reset').onclick=()=>{if(state.phase===4||confirm('重新开始这一晚？'))void begin();};
if(state.phase===4)rememberEnding();
showTitle();
