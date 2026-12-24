// Commands are proposals. Movement never owns the keyboard or the world clock.
// Tokens identify a particular errand, including while a higher priority one runs.
function npcReady(){
  return !onTitle&&!open&&!cinematic&&!reaching&&!document.hidden&&pauseStart===null&&
    !$('journal').open&&!$('confirmBox').open&&!$('accountDialog')?.open&&state.phase<4;
}
function availableNpc(id){
  return npcReady()&&activeObjects(area,state).find(o=>o.type==='npc'&&o.id===id);
}
function issueNpc(id,request,mode='dispatch'){
  if(!npcReady()||!request)return false;
  const {room,x,y,priority,near}=request;
  return liveInput({type:'order',id,mode,request:{room,x,y,priority,near:!!near}});
}
function controlNpc(id,op,token){
  return liveInput({type:'control',id,op,token});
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
  converse:lines=>npcReady()&&Array.isArray(lines)&&lines.length<=12&&
    liveInput({type:'converse',lines:lines.map(l=>({id:l?.id,text:l?.text}))}),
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

let lastNpcTick=0;
function tickNPCs(){
  const now=gameNow(),dt=Math.min(125,now-lastNpcTick);
  lastNpcTick=now;
  if(dt<=0||!npcReady())return;
  if(liveInput({type:'tick',dt})){
    previousField=null;
    if(!currentStep)drawField();
  }
}
setInterval(tickNPCs,40);
