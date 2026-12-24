function issueOrder({state,area,pos},id,request,mode){
  if(!request)return false;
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
  return token;
}
function assignPatrol({state,area,pos},p){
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
