// Commands are proposals. Movement never owns the keyboard or the world clock.
// Tokens identify a particular errand, including while a higher priority one runs.
function npcReady(){
  return !onTitle&&!open&&!cinematic&&!reaching&&!document.hidden&&pauseStart===null&&
    !$('journal').open&&!$('confirmBox').open&&!$('accountDialog')?.open&&state.phase<4;
}
function availableNpc(id){
  return npcReady()&&activeObjects(area,state).find(o=>o.type==='npc'&&o.id===id);
}
const npcPlayer=()=>({room:area,tiles:currentStep?[pos,currentStep.to]:[pos]});
function issueNpc(id,request,mode='dispatch'){
  if(!npcReady()||!request)return false;
  const {room=area,x,y,priority=50}=request;
  if(!Object.hasOwn(scenes,room)||![x,y,priority].every(Number.isInteger)||priority<1||priority>100||
    x<1||y<1||x>=(room==='north'?northCols:COLS)-1||y>=(room==='north'?northRows:ROWS)-1)return false;
  const a=travel.locate(state,id);
  if(!a||a.paused||travel.firstDoor(state,id,a,room,[x,y])===false)return false;
  const target=activeObjects(room,state).find(o=>o.id!==id&&covers(o,x,y));
  const approach=request.near||target&&target.type!=='tracks'||area===room&&pos[0]===x&&pos[1]===y;
  const goals=(approach?sides(target??{x,y}):[[x,y]]).filter(([u,v])=>!tileBlocked(room,u,v,state,[id]));
  if(!goals.length)return false;
  const token='move-'+((state.commandId??0)+1);
  if(!travel.task(state,id,{token,kind:'move',room,goals,priority},mode))return false;
  state.commandId=(state.commandId??0)+1;
  saveJourney();
  return token;
}
function controlNpc(id,op,token){
  if(!travel.control(state,id,op,token))return false;
  saveJourney();return true;
}
async function npcErrand(id,request){
  const version=sceneVersion,token=issueNpc(id,request,'interrupt');
  if(!token)return false;
  const a=state.travel[id];
  for(;;){
    await new Promise(resolve=>setTimeout(resolve,40));
    if(version!==sceneVersion||onTitle||state.travel?.[id]!==a)return false;
    if(a.last?.token===token)return a.last.result==='arrived';
    if(a.job?.token!==token&&!a.stack.some(j=>j.token===token))return false;
    if(a.job?.token===token&&a.blocked){
      controlNpc(id,'cancel',token);return false;
    }
  }
}
window.ashfordNPC=Object.freeze({
  converse:street.converse,
  perceive:street.perceive,
  list(room=area){
    if(!Object.hasOwn(scenes,room))return [];
    return activeObjects(room,state).filter(o=>o.type==='npc').map(({id,name,x,y})=>({id,name,x,y}));
  },
  status(id){
    const a=travel.locate(state,id);
    if(!a)return null;
    const {room,x,y,face,job,stack,blocked,last}=a;
    const status=a.paused?'paused':blocked?'blocked':a.step?'walking':job?'pending':'idle';
    return structuredClone({room,x,y,face,status,job,stack,blocked,last});
  },
  dispatch:(id,request)=>issueNpc(id,request),
  interrupt:(id,request)=>request?issueNpc(id,request,'interrupt'):controlNpc(id,'interrupt'),
  resume:id=>controlNpc(id,'resume'),
  cancel:(id,token)=>controlNpc(id,'cancel',token),
  moveTo:(id,x,y,room=area)=>npcErrand(id,{room,x,y}),
  async talk(id){
    const room=area,[x,y]=pos;
    if(!await npcErrand(id,{room,x,y,near:true,priority:80}))return false;
    const npc=availableNpc(id);
    if(!npc||room!==area||moving||Math.abs(npc.x-pos[0])+Math.abs(npc.y-pos[1])!==1)return false;
    await interact(npc);return true;
  }
});

function assignPatrol(p){
  if(area!=='north'||state.phase>=2||state.flags.raid||pos[1]>23||pos[0]>=28)return;
  for(const [id,route] of Object.entries(forestRoutes)){
    const a=travel.locate(state,id);
    if(!a||a.room!=='north'||a.job||a.paused||a.step)continue;
    const index=route.findIndex(([x,y])=>x===a.x&&y===a.y);
    if(index<0)continue;
    const goal=route[(index+1)%route.length];
    if(p.tiles.some(([x,y])=>Math.min(Math.hypot(x-a.x,y-a.y),Math.hypot(x-goal[0],y-goal[1]))<2.4))continue;
    travel.task(state,id,{kind:'patrol',token:'patrol',priority:1,room:'north',goals:[goal]});
  }
}
let lastNpcTick=0,nextPatrol=0;
function tickNPCs(){
  const now=gameNow(),dt=Math.min(125,now-lastNpcTick);
  lastNpcTick=now;
  if(dt<=0||!npcReady())return;
  const p=npcPlayer();
  if(now>=nextPatrol){assignPatrol(p);nextPatrol=now+350;}
  const changed=street.tick(dt);
  if((state.travel&&travel.tick(state,dt,p))||changed){
    previousField=null;
    if(!currentStep)drawField();
  }
}
setInterval(tickNPCs,40);
