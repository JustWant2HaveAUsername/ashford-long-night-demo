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
