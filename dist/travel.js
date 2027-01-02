// One persisted, tile-based actor per id. Only the unfinished edge is saved.
// Room routes and A* paths are disposable, never authoritative.
const travel=(()=>{
  const plans=new WeakMap();
  // Presentation only. One tile is a step, two steps make an eight-frame cycle.
  const strides=new WeakMap();
  const stepLength=(a,s)=>s.sail?2:Math.hypot(s.x-(s.u??a.x),s.y-(s.v??a.y));
  const movingPose=(a,d)=>({action:'walk',frame:Math.floor(4*((strides.get(a)??0)+d)+1e-7)%8});
  function locate(s,id){
    if(!Object.hasOwn(cast,id)||id==='hero')return null;
    if(s.travel?.[id])return s.travel[id];
    for(const room in scenes){
      const o=postedObjects(room,s).find(o=>o.type==='npc'&&o.id===id);
      if(o)return {room,origin:room,x:o.x,y:o.y,face:o.face,stack:[]};
    }
    return null;
  }
  function task(s,id,job,mode='dispatch'){
    const a=locate(s,id);
    if(!a)return false;
    if(job.kind==='schedule'){
      // Supersede a stale shift even when a higher-priority errand is running.
      a.stack=a.stack.filter(j=>!['schedule','duty','aside'].includes(j.kind));
      if(a.job&&a.job.priority>job.priority){
        const at=a.stack.findIndex(other=>other.priority>job.priority);
        a.stack.splice(at<0?a.stack.length:at,0,job);
      }
      else a.job=job;
    }else{
      if(a.job){
        if(mode!=='interrupt'||job.priority<=a.job.priority||a.stack.length>=6)return false;
        a.stack.push(a.job);
      }
      a.job=job;
    }
    (s.travel??={})[id]=a;
    clearPlan(a);
    return true;
  }
  function clearPlan(a){
    plans.delete(a);delete a.blocked;delete a.retry;
  }
  function finish(a,result){
    if(a.job)a.last={token:a.job.token,result};
    a.job=a.stack.pop();
    clearPlan(a);
  }
  function control(s,id,op,token){
    const a=locate(s,id);
    if(!a||a.job?.kind==='departure')return false;
    if(op==='interrupt'&&!token)(s.travel??={})[id]=a;
    if(op==='cancel'&&token&&a.job?.token!==token){
      const index=a.stack.findIndex(j=>j.token===token);
      if(index<0)return false;
      a.stack.splice(index,1);return true;
    }
    if(token&&token!==a.job?.token)return false;
    if(op==='cancel'&&a.job)finish(a,'cancelled');
    else if(op==='interrupt'&&!a.paused)a.paused=true;
    else if(op==='resume'&&a.paused)delete a.paused;
    else return false;
    return true;
  }

  // The isolated quay is a separate component of the north map. The two
  // winches are reciprocal portals, just like two sides of a staircase.
  const zone=(room,x,y)=>room==='north'&&x>=33&&y<=11?'quay':room;
  const mouth=o=>o.id==='northGate'?[17,1]:o.id==='townGate'?[17,38]:[o.x,o.y];
  function usable(s,id,o){
    if(o.id==='crookedTree')return lore.knows(s,id,'route');
    return (!o.show||o.show(s))&&(!o.hide||!o.hide(s));
  }
  function firstDoor(s,id,a,room,goal){
    const dest=zone(room,...goal),source=zone(a.room,a.x,a.y);
    if(source===dest)return null;
    const queue=[{room:a.room,key:source}],visited=new Set([source]);
    for(const node of queue){
      for(const door of scenes[node.room]){
        if(!door.door||zone(node.room,...mouth(door))!==node.key||!usable(s,id,door))continue;
        const key=zone(door.door,...door.spawn);
        if(visited.has(key))continue;
        const first=node.first??door;
        if(key===dest)return first;
        visited.add(key);queue.push({room:door.door,key,first});
      }
    }
    return false;
  }
  function busy(s,id,p,room,x,y){
    return p.room===room&&p.tiles.some(([u,v])=>u===x&&v===y)||travelReserved(s,room,x,y,id);
  }
  function plan(s,id,a,p){
    const job=a.job,room=a.room;
    // A chore picks a clear orthogonal lane of one or two tiles.
    // startStep still rechecks terrain and reservations on every step.
    if(job.kind==='duty'&&room===job.room){
      const [x,y]=job.goals[0],dx=x-a.x,dy=y-a.y;
      if((!dx||!dy)&&Math.abs(dx+dy)<=2)
        return {path:Array.from({length:Math.abs(dx+dy)},(_,i)=>[a.x+Math.sign(dx)*(i+1),a.y+Math.sign(dy)*(i+1)]),door:null};
    }
    const door=firstDoor(s,id,a,job.room,job.goals[0]);
    if(door===false)return null;
    const avoid=(x,y)=>busy(s,id,p,room,x,y);
    const [u,v]=door?mouth(door):[];
    const goals=door?sides({x:u,y:v}):job.goals;
    // Approach a facade from the street, never from the roof.
    const path=pathTo(room,[a.x,a.y],goals,s,avoid,[id]);
    if(!path)return null;
    if(door)path.push(mouth(door));
    return {path,door};
  }
  function passage(s,id,a,door,p){
    const room=door.door;
    const back=scenes[room].find(o=>o.door===a.room&&o!==door&&
      zone(room,...mouth(o))===zone(room,...door.spawn));
    if(!back||!usable(s,id,door))return null;
    const [u,v]=mouth(back);
    if(busy(s,id,p,room,u,v))return null;
    // Some trail entrances have a two-tile apron. Start at the lip, not
    // the player's spawn, and let the next path cover the remaining tile.
    const choices=sides({x:u,y:v}).sort(([x,y],[i,j])=>
      Math.hypot(x-door.spawn[0],y-door.spawn[1])-Math.hypot(i-door.spawn[0],j-door.spawn[1]));
    const tile=choices.find(([x,y])=>{
      if(busy(s,id,p,room,x,y)||tileBlocked(room,x,y,s,[id]))return false;
      // A free side square can be a dead end behind the door frame. Test
      // the onward path before stepping sideways around a blocked landing.
      if(x===door.spawn[0]&&y===door.spawn[1])return true;
      return !!plan(s,id,{room,x,y,job:a.job},p);
    });
    if(!tile)return null;
    const [x,y]=tile;
    return {room,x,y,u,v,door:door.id};
  }
  function wait(a,reason){
    if(['duty','aside'].includes(a.job?.kind)&&(a.job.failures=(a.job.failures||0)+1)>=4){
      finish(a,'blocked');return;
    }
    plans.delete(a);a.blocked=reason;a.retry=450;
  }
  function startStep(s,id,a,p){
    const route=plans.get(a)??plan(s,id,a,p);
    if(!route){wait(a,'no-path');return;}
    const pair=route.path.shift();
    if(!pair){finish(a,'arrived');return;}
    const [x,y]=pair,dx=x-a.x,dy=y-a.y;
    const blocked=(u,v)=>busy(s,id,p,a.room,u,v)||tileBlocked(a.room,u,v,s,[id]);
    const door=!route.path.length&&route.door;
    const exit=door&&passage(s,id,a,door,p);
    const obstructed=door?!exit||busy(s,id,p,a.room,x,y):!canStep(a.x,a.y,dx,dy,blocked);
    if(obstructed){
      wait(a,door?'door':'occupied');return;
    }
    delete a.blocked;
    plans.set(a,route);
    a.face=heading(dx,dy);
    const pace=a.job.kind==='patrol'?510:id==='burglar'&&s.chase?205:158;
    a.step={x,y,t:0,duration:pace*Math.hypot(dx,dy)};
    if(exit){
      a.step.exit=exit;
      // Both piers are visible on one map. Stay aboard until the other
      // winch is reached instead of treating the river as a scene cut.
      if(exit.room===a.room&&a.room==='north'){
        a.step.sail=true;a.step.duration=2520;
        a.face=exit.v<y?'up':'down';
      }
    }
  }
  function update(s,id,a,dt,p){
    if(a.leaving){
      a.leaving.t+=dt/315;
      if(a.leaving.t>=1)delete s.travel[id];
      return;
    }
    if(!a.step){
      if(!a.job||a.paused||a.listening)return;
      if(a.job.kind==='pause'){
        a.job.remaining-=dt;
        if(a.job.remaining<=0)finish(a,'resumed');
        return;
      }
      if(a.retry>0&&(a.retry-=dt)>0)return;
      startStep(s,id,a,p);
    }
    const step=a.step;
    if(!step)return;
    step.t=Math.min(1,step.t+dt/step.duration);
    if(step.t<1)return;
    strides.set(a,((strides.get(a)??0)+stepLength(a,step))%2);
    delete a.step;
    const exit=step.exit;
    // A retired character leaves through the specified doorway or map edge.
    if(a.job?.kind==='departure'&&exit?.room===a.job.room){
      delete s.travel[id];return;
    }
    if(exit){
      const door=scenes[a.room].find(o=>o.id===exit.door);
      if(!usable(s,id,door)||tileBlocked(exit.room,exit.x,exit.y,s,[id])||busy(s,id,p,exit.room,exit.x,exit.y)){
        wait(a,'door');return;
      }
      const {room,x,y,u,v}=exit;
      if(step.sail)s.ferry=berth(v);
      Object.assign(a,{room,x,y,face:heading(x-u,y-v),step:{x,y,u,v,t:0,duration:158}});
      clearPlan(a);
    }else{
      a.x=step.x;a.y=step.y;
      if(forestRoutes[id]&&a.room==='north'){
        const poses=(s.npcs??={})[s.phase]??={};
        (poses.north??={})[id]={x:a.x,y:a.y,face:a.face};
      }
      if(a.job?.room===a.room&&a.job.goals.some(([x,y])=>a.x===x&&a.y===y)){
        if(a.job.kind==='departure'){a.face='down';a.leaving={t:0};}
        else finish(a,'arrived');
      }
    }
  }
  function tick(s,dt,p,report){
    let repaint=false;
    const actors=Object.entries(s.travel??{}).filter(([,a])=>a.step||a.job&&!a.paused);
    actors.sort(([,a],[,b])=>(b.job?.priority??0)-(a.job?.priority??0));
    for(const [id,a] of actors){
      const before=a.room,was=a.step,blocked=a.blocked,last=a.last;
      update(s,id,a,dt,p);
      if(report){
        if(blocked!==a.blocked)report('traffic',{id,room:a.room,reason:a.blocked??'clear',token:a.job?.token});
        if(before!==a.room)report('crossing',{id,from:before,room:a.room,door:was.exit.door});
        if(last!==a.last)report('task',{id,...a.last,room:a.room});
        if(!s.travel[id])report('exit',{id,room:before});
      }
      if((was||a.step||a.leaving)&&(p.room===before||p.room===a.room))repaint=true;
    }
    return repaint;
  }
  const berth=y=>y<=11?12+89/64:22-90/64;
  function boatHeight(step){
    const t=Math.max(0,Math.min(1,(step.t-.16)/.68));
    return berth(step.y)+(berth(step.exit.v)-berth(step.y))*t;
  }
  function ferry(s){
    const trip=Object.values(s.travel??{}).find(a=>a.step?.sail);
    return trip?boatHeight(trip.step):s.ferry;
  }
  function pose(o,s){
    const a=o.type==='npc'&&s.travel?.[o.id],step=a?.step;
    if(a?.leaving)return {...o,y:a.y+2*a.leaving.t,...movingPose(a,a.leaving.t*2)};
    if(!step){
      if(a?.job?.goals&&!a.paused&&!a.blocked&&!a.listening&&strides.has(a))return {...o,...movingPose(a,0)};
      return o;
    }
    const {x,y,t,u=a.x,v=a.y}=step;
    if(step.sail){
      const aboard=boatHeight(step)-.8;
      const from=t<.16,landing=t>.84;
      const f=from?t/.16:landing?(1-t)/.16:1;
      const bank=from?v:step.exit.v;
      return {...o,x:from?u+(x-u)*f:x,y:bank+(aboard-bank)*f,...(from||landing?movingPose(a,from?f:2-f):{action:'idle',frame:0})};
    }
    return {...o,x:u+(x-u)*t,y:v+(y-v)*t,...movingPose(a,t*stepLength(a,step)),face:a.face};
  }
  // Save the unconsumed route only in simulation checkpoints. Replanning
  // after a fork can choose a different lane around a moving obstacle.
  function routes(s){
    const result={};
    for(const [id,a] of Object.entries(s.travel??{})){
      const plan=plans.get(a);
      if(plan)result[id]={path:plan.path,door:plan.door?.id};
    }
    return result;
  }
  function loadRoutes(s,routes){
    for(const [id,{path,door}] of Object.entries(routes)){
      const a=s.travel[id];
      plans.set(a,{path,door:door&&scenes[a.room].find(o=>o.id===door)});
    }
  }
  return {locate,task,control,firstDoor,tick,pose,ferry,routes,loadRoutes};
})();

// These stops are shared by the real-time scheduler and fast-forward. A
// witness can follow either visitor all the way from the camp to the inn.
const watchPosts={
  scoutLeaves:['stranger','town',[[8,13]]],
  toCounter:['stranger','inn',[[17,9],[18,9],[17,10]]],
  inquiry:['stranger','inn',[[21,9]]],
  toMark:['stranger','innUp',[[21,11],[22,11],[20,11]]],
  mark:['stranger','camp',[[10,14]]],
  ronLeaves:['ron','backyard',[[18,11]]],
  toCellar:['ron','cellar',[[17,11]]],
  burglarLeaves:['burglar','inn',[[21,9]]],
  toLock:['burglar','innUp',[[22,11],[21,11],[22,12]]],
  withdraw:['burglar','camp',[[14,10]]]
};
function advanceJourney(s,until,p,waiting,observe=()=>null,report,asleep=false){
  const context={guarding:!asleep&&p.room==='innUp'&&p.tiles[0][0]>=20&&p.tiles[0][1]<=12};
  if(s.phase>=2||!Number.isInteger(until)||until<=s.clock.minute)return {next:s};
  until=Math.min(until,midnight);
  const events=advanceTime(s,until,context).clock.events.slice(s.clock.events.length);
  let next=s,seen;
  function elapse(end){
    if(!waiting||!next.travel)return;
    let ms=(end-next.clock.minute)*2000;
    const track=report&&((type,data)=>report(type,{...data,minute:Math.floor(end-(ms-100)/2000)}));
    // Bound retries for a stationary obstruction, but continue a newly
    // unblocked route during the same wait, not on the next player input.
    let stalled=0;
    while(ms>0&&Object.values(next.travel).some(a=>a.step||a.job&&!a.paused)){
      const blocked=Object.values(next.travel).every(a=>!a.step&&(!a.job||a.paused||a.blocked));
      stalled=blocked?stalled+1:0;
      if(stalled>8)break;
      travel.tick(next,Math.min(100,ms),p,track);ms-=100;
    }
  }
  if(s.life){
    events.push(...residentsAI.slots(s.clock.minute,until));
    events.sort((a,b)=>a.at-b.at);
  }
  for(const slot of events){
    const {at,id}=slot;
    elapse(at);
    if(slot.who){
      if(next.clock.minute<at)next={...next,clock:{...next.clock,minute:at}};
      residentsAI.duty(next,slot,p,report);
      continue;
    }
    const before=next;
    const previous={inquiry:'toCounter',mark:'toMark',attempt:'toLock'}[id];
    let absent=false;
    if(previous){
      const [who,room,goals]=watchPosts[previous],a=next.travel?.[who];
      absent=!!a&&(a.paused||a.room!==room||!goals.some(([x,y])=>a.x===x&&a.y===y));
      if(id==='inquiry'){
        const keeper=travel.locate(next,'keeper');
        if(keeper?.room!=='inn'||Math.hypot(keeper.x-17,keeper.y-7)>3)absent=true;
      }
    }
    next=advanceTime(next,at,{...context,absent});
    const event=next.clock.events.find(e=>e.id===id);
    if(['answered','chalk','picking'].includes(event.result))seen=observe(event,next);
    function schedule(who,room,goals){
      const a=travel.locate(before,who);
      if(!a)return;
      (next.travel??={})[who]=a;
      const available=goals.filter(([x,y])=>!tileBlocked(room,x,y,next,[who])&&!(room===p.room&&p.tiles.some(([u,v])=>x===u&&y===v)));
      if(!available.length){
        const [x,y]=goals[0];
        available.push(...sides({x,y}).filter(([u,v])=>!tileBlocked(room,u,v,next,[who])));
      }
      travel.task(next,who,{kind:'schedule',token:id,priority:10,room,goals:available.length?[available[0]]:goals});
    }
    for(const stop of shifts[id]??[])schedule(stop.id,stop.room,[[stop.x,stop.y]]);
    // A live exchange commits only after the speakers finish. Until then
    // no one can question the keeper or inspect a mark that doesn't exist.
    const pending=seen&&(id==='inquiry'||id==='mark');
    if(pending)event.result='pending';
    report?.('schedule',{id,minute:at,result:event.result});
    if(pending)break;
    if(next.flags.scoutGone&&['toCounter','inquiry','toMark','mark'].includes(id))continue;
    if(next.flags.burglarFled&&['toLock','attempt','withdraw'].includes(id))continue;
    if(id==='toMark'&&occurred(next,'inquiry')!=='answered')continue;
    if(id==='toLock'&&!markedDoor(next))schedule(...watchPosts.withdraw);
    else if(id==='inquiry'&&event.result!=='answered')schedule(...watchPosts.mark);
    else if(id==='attempt'&&event.result!=='picking')schedule(...watchPosts.withdraw);
    else if(watchPosts[id]&&!(id==='withdraw'&&next.flags.ledger))schedule(...watchPosts[id]);
    if(seen)break;
  }
  if(!seen){elapse(until);next=advanceTime(next,until,context);}
  return {next,seen};
}

// Continue from a scripted exit on the far side. The destination is never
// painted at the same time as the cutscene double.
function leaveShot(s,id,origin,room,x,y,u,v,to,goals){
  (s.travel??={})[id]={origin,room,x,y,face:heading(x-u,y-v),stack:[],
    step:{x,y,u,v,t:0,duration:158},
    job:{kind:'schedule',token:'afterScene',priority:10,room:to,goals}};
}
function reconcileTravel(before,s,id){
  if(before.phase!==s.phase&&s.phase>=2)delete s.travel;
  if(before.phase!==s.phase&&s.phase>=2){delete s.street;delete s.chase;delete s.suspicion;}
  if(id==='raid'&&s.travel)for(const who of Object.keys(courtMembers))delete s.travel[who];
  if(id==='flee'||id==='depose'){
    const who=id==='flee'?'ron':'mayor',a=travel.locate(before,who);
    if(!a)return;
    const [room,goal]=who==='ron'?['town',[16,20]]:['manor',start.manor];
    (s.travel??={})[who]={...a,stack:[],paused:false,job:{kind:'departure',priority:101,token:id,room,goals:[goal]}};
  }
}

// Earlier versions hid these three people between authored stops. Recreate
// only missing travellers, never replay story rewards, actions or encounters.
function restoreTravellers(s,room,pos){
  if(s.phase>=2||!Array.isArray(pos))return;
  if(atLock(s)&&!s.travel?.burglar){
    const actor=travel.locate(s,'burglar');
    if(actor)(s.travel??={}).burglar=actor;
  }
  const missing=['ron','stranger','burglar'].filter(id=>!travel.locate(s,id)&&
    (id==='ron'?!s.flags.fled:!s.flags.raid&&!(id==='burglar'&&s.flags.ledger)));
  if(!missing.length)return;
  const base={...fresh(),flags:{...s.flags}};
  const {next}=advanceJourney(base,s.clock.minute,{room,tiles:[pos]},true);
  for(const id of missing)if(next.travel?.[id])(s.travel??={})[id]=next.travel[id];
}
