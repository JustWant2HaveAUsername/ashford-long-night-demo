// Commands use the same tile coordinates as a click on the map. Only present NPCs
// can act. A command issued during a player step, dialogue or cutscene is deferred
// to the caller (false); no command queue survives a scene change.
function availableNpc(id){
  if(pauseStart!==null||reaching||onTitle||cinematic||open||moving||npcWalking||$('journal').open||state.phase===4)return null;
  return activeObjects(area,state).find(o=>o.type==='npc'&&o.id===id);
}
async function walkNpc(npc,goals){
  const route=pathTo(area,[npc.x,npc.y],goals,state,pos,[npc.id]);
  if(!route)return false;
  const room=area, snapshot=state, version=sceneVersion;
  const valid=()=>room===area&&state===snapshot&&sceneVersion===version&&!onTitle&&!open&&!$('journal').open;
  npcWalking=true;stopInput();
  let walker={...npc};
  try{
    for(const [x,y] of route){
      if(!valid()||tileBlocked(room,x,y,state)||x===pos[0]&&y===pos[1])return false;
      const dx=x-walker.x,dy=y-walker.y;
      walker.face=heading(dx,dy);
      const duration=stepTime*Math.hypot(dx,dy);
      if(!motionPreference.matches){
        await new Promise(resolve=>{
          let start;
          function frame(now){
            if(!valid()){resolve();return;}
            start??=now;
            const t=Math.min(1,(now-start)/duration);
            const sprite={...walker,x:walker.x+dx*t,y:walker.y+dy*t,frame:Math.min(7,Math.floor(t*8))};
            drawWorld(room,state,pos,face,0,null,{hide:[npc.id],actors:[sprite]});
            if(t===1)resolve();else gameFrame(frame);
          }
          gameFrame(frame);
        });
      }
      if(!valid())return false;
      sound.fx('step',room);
      walker={...walker,x,y,frame:0};
      const byPhase=(state.npcs??={})[state.phase]??={};
      (byPhase[room]??={})[npc.id]={x,y,face:walker.face};
      render();
    }
    return valid();
  }finally{npcWalking=false;}
}
window.ashfordNPC=Object.freeze({
  list(){return activeObjects(area,state).filter(o=>o.type==='npc').map(({id,name,x,y})=>({id,name,x,y}));},
  async moveTo(id,x,y){
    const npc=availableNpc(id);
    if(!npc||![x,y].every(Number.isInteger)||x<0||x>=(area==='north'?northCols:COLS)||y<0||y>=(area==='north'?northRows:ROWS))return false;
    const target=activeObjects(area,state).find(o=>covers(o,x,y)&&o.id!==id);
    return walkNpc(npc,target||x===pos[0]&&y===pos[1]?sides(target??{x,y}):[[x,y]]);
  },
  async talk(id){
    const npc=availableNpc(id);
    if(!npc||!await walkNpc(npc,sides({x:pos[0],y:pos[1]})))return false;
    const here=availableNpc(id);
    if(!here||Math.abs(here.x-pos[0])+Math.abs(here.y-pos[1])!==1)return false;
    await interact(here);return true;
  }
});

// Local patrols use the existing per-phase pose store. Keep fractional steps
// out of saves, and don't acquire the scripted walk lock or stop player input.
let patrolTimer;
function inPatrolArea(){
  return !onTitle&&area==='north'&&state.phase<2&&!state.flags.raid&&pos[1]<=23&&pos[0]<28;
}
function schedulePatrol(){
  if(!inPatrolArea()){
    clearTimeout(patrolTimer);patrolTimer=null;
    forestSteps.clear();
    return;
  }
  if(!patrolTimer)patrolTimer=setTimeout(tickPatrol,300);
}
function tickPatrol(){
  patrolTimer=null;
  if(!inPatrolArea()){
    forestSteps.clear();
    return;
  }
  if(!open&&!cinematic&&!reaching&&!npcWalking&&pauseStart===null&&!document.hidden&&!$('journal').open){
    const now=gameNow();
    let dirty=false;
    for(const npc of activeObjects(area,state)){
      const route=forestRoutes[npc.id];
      if(!route)continue;
      const {id,x,y}=npc;
      let walk=forestSteps.get(id);
      if(walk&&(walk.owner!==state||walk.x!==x||walk.y!==y)){
        forestSteps.delete(id);walk=null;
      }
      if(!walk){
        const index=route.findIndex(([a,b])=>x===a&&y===b);
        if(index<0)continue; // A scripted command took this NPC off patrol.
        const [u,v]=route[(index+1)%route.length];
        const near=([a,b])=>Math.min(Math.hypot(a-x,b-y),Math.hypot(a-u,b-v))<2.4;
        if(near(pos)||currentStep&&near(currentStep.to)||tileBlocked(area,u,v,state))continue;
        walk={x,y,u,v,owner:state,last:now,t:0,face:heading(u-x,v-y)};
        forestSteps.set(id,walk);
      }
      walk.t=Math.min(1,walk.t+Math.min(85,now-walk.last)/510);
      walk.last=now;
      if(walk.t===1){
        const phase=(state.npcs??={})[state.phase]??={};
        (phase.north??={})[id]={x:walk.u,y:walk.v,face:walk.face};
        forestSteps.delete(id);
      }
      if(!motionPreference.matches||walk.t===1)dirty=true;
    }
    if(dirty){
      previousField=null;
      if(!currentStep)drawField();
    }
  }
  patrolTimer=setTimeout(tickPatrol,forestSteps.size?55:1100);
}

// A routine commits once at its scheduled minute. Animate only the visible
// leg, without locking the keyboard or persisting half a step in the save.
const routineDoors={
  town:{villager:'home_well',gardener:'home_dyer',mayor:'manor'},
  north:{refugee:'townGate'},inn:{witness:'stairs'},innUp:{witness:'stairs',burglar:'stairs'},
  tavern:{ron:'out',patron:'out'},cellar:{ron:'stairs'},manor:{mayor:'out'},
  home_well:{villager:'out',refugee:'out'},home_patron:{patron:'out'},home_dyer:{gardener:'out'},
  camp:{stranger:'campBack',burglar:'campBack'}
};
let routineRun=null;
function localWalks(room,s){
  return routineRun?.room===room&&routineRun.owner===s?routineRun.walks:null;
}
function animateRoutineChanges(before){
  routineRun=null;
  if(motionPreference.matches||!routineDoors[area])return;
  const old=activeObjects(area,before),now=activeObjects(area,state),walks=[];
  for(const [id,doorId] of Object.entries(routineDoors[area])){
    const from=old.find(o=>o.id===id),to=now.find(o=>o.id===id);
    if(!!from===!!to)continue;
    const door=now.find(o=>o.id===doorId||o.door===doorId);
    if(!door)continue;
    const origin=from||door;
    const route=pathTo(area,[origin.x,origin.y],to?[[to.x,to.y]]:sides(door),state,pos,[id]);
    if(!route||to&&!route.length)continue;
    if(!to)route.push([door.x,door.y]);
    walks.push({sprite:{...(from||to),x:origin.x,y:origin.y},route,delay:walks.length*390});
  }
  if(!walks.length)return;
  const run=routineRun={room:area,owner:state,walks};
  let last=gameNow();
  function tick(){
    if(run!==routineRun)return;
    if(!localWalks(area,state)||onTitle||cinematic||npcWalking){routineRun=null;return;}
    const now=gameNow(),dt=Math.min(95,now-last);
    last=now;
    if(!open&&!reaching&&!document.hidden){
      for(const w of walks){
        if((w.delay-=dt)>0||!w.route.length)continue;
        const a=w.sprite,[u,v]=w.route[0],dx=u-a.x,dy=v-a.y;
        const proportion=Math.min(1,dt/(stepTime*Math.hypot(dx,dy)));
        a.face=heading(dx,dy);a.frame=Math.floor(now/55)%8;
        a.x+=dx*proportion;a.y+=dy*proportion;
        if(proportion===1)w.route.shift();
      }
      if(walks.every(w=>!w.route.length))routineRun=null;
      previousField=null;
      if(!currentStep)drawField();
    }
    if(routineRun===run)setTimeout(tick,45);
  }
  setTimeout(tick,45);
}
