// Rule-level recording. The world owns no DOM, real time, audio or persistent storage.
// External time samples and controller poses are inputs. NPC outcomes are recomputed.
const simulation=(()=>{
  const version='ashford-night/1',minuteMs=2000,movementRate=.8,stepMs=190;
  // Ordinary travel and raid/pursuit pacing must agree in live and headless play.
  const stepDuration=s=>s.chase||s.phase===2?118/movementRate:stepMs;
  const copy=value=>JSON.parse(JSON.stringify(value));
  function openingState(){
    let s={...fresh(),begun:true};
    leaveShot(s,'mayor','town','town',7,12,7,11,'town',[[18,12]]);
    for(const [id,room] of [['ron','town'],['mayor','inn'],['keeper','inn']])s=lore.meet(s,id,room);
    return s;
  }
  function startPoint(){
    return {version,state:openingState(),area:'inn',pos:[...start.inn],face:'up',
      currentStep:null,carry:0,patrol:0,elapsed:0,field:{},routes:{},dialog:null};
  }
  function adjacentTo(w){
    const {state,area,pos:[x,y],face}=w,[dx,dy]=directions[face];
    const blocked=(u,v)=>travelReserved(state,area,u,v)||tileBlocked(area,u,v,state);
    const objects=activeObjects(area,state).filter(o=>!state.travel?.[o.id]?.step?.sail);
    const front=clearCorner(x,y,dx,dy,blocked)&&objects.find(o=>covers(o,x+dx,y+dy));
    return front||objects.find(o=>covers(o,x,y))||
      objects.find(o=>sides({x,y}).some(([a,b])=>covers(o,a,b)));
  }
  function create(seed=startPoint(),live=null,fx={}){
    if(seed.version!==version)throw Error('快照版本不兼容');
    const w=live??copy(seed);
    if(!live)travel.loadRoutes(w.state,w.routes);
    let inputs=[],events=[],initial,offset=0;
    function event(type,data={}){
      events.push({at:offset+inputs.length,minute:w.state.clock.minute,ms:w.elapsed,type,...data});
    }
    function memory(note,title,lines){
      (w.state.memories??={})[note]={title,lines};
      event('memory',{note,title});
      fx.notify?.(title);
    }
    const street=createStreet(w,{...fx,memory,event},w.field);
    function snapshot(){
      const {state,area,pos,face,currentStep,carry,patrol,elapsed,dialog}=w;
      return copy({version,state,area,pos,face,currentStep,carry,patrol,elapsed,dialog,
        field:street.snapshot(),routes:travel.routes(state)});
    }
    initial=snapshot();
    function recording(){
      return {version,offset,initial:copy(initial),inputs:copy(inputs),events:copy(events),end:snapshot()};
    }
    let reported=0;
    function travelEvent(kind,data){
      if(kind==='schedule')reported++;
      event(kind,data);
    }
    function socialChanges(before){
      const after=w.state.social;
      if(before===after)return;
      for(const key of ['met','ties','knowledge']){
        if(before[key]===after[key])continue;
        for(const [id,value] of Object.entries(after[key])){
          if(value===before[key][id])continue;
          if(key==='knowledge'){
            for(const [claim,record] of Object.entries(value)){
              if(record!==before[key][id]?.[claim])event('knowledge',{id,claim,record});
            }
          }else event(key,{id,value});
        }
      }
    }
    function tick(dt){
      if(!(dt>0&&dt<=125))throw RangeError('无效的时间步');
      w.elapsed+=dt;
      const p={room:w.area,tiles:w.currentStep?[w.pos,w.currentStep.to]:[w.pos]};
      w.patrol-=dt;
      if(w.patrol<=0){assignPatrol(w,p);w.patrol=350;}
      const changed=street.tick(dt);
      return travel.tick(w.state,dt,p,travelEvent)||changed;
    }
    function midnightEvent(source){
      const s=w.state;
      if(!s.arc||s.phase>=2||s.clock.minute!==midnight)return false;
      const quiet=s.flags.returned==='early';
      w.state=quiet?finishNight(s):lore.commit({...s,phase:2,place:'gate'},'alarm');
      const origin=source==='sleep'?'你被北门的钟声惊醒。':source==='wait'?'一声长吼打断了等候。':'北门的警钟突然响了。';
      w.state.story=quiet?'窗外的鸟鸣把你唤醒。这一夜，没有警钟。':origin+'狼嚎越过屋脊，猎魔队正在北门迎战！';
      if(quiet&&source!=='sleep')w.state.story='镇外渐渐安静下来。天边透出晨光，北门的钟始终没响。';
      if(quiet&&occurred(w.state,'withdraw')==='stolen')w.state.story+=' 你摸了摸行囊，路费不见了。';
      w.state.arc.wake=w.state.story;
      reconcileTravel(s,w.state,quiet?'dawn':'alarm');
      w.state=keepPlayerTile(w.state,w.area,w.pos);
      event('midnight',{source,quiet});return true;
    }
    function time(until,wait){
      if(w.state.arc&&w.state.phase<2&&w.state.clock.minute===midnight)return midnightEvent('clock');
      if(wait){w.carry=0;street.finishWait();}
      const before=w.state;
      const {next,seen}=advanceJourney(before,until,{room:w.area,tiles:[w.pos]},wait,wait&&before.arc&&until===midnight?undefined:street.nearby,travelEvent);
      if(next===before)return false;
      if(!wait&&next.travel===before.travel&&next.clock.events.length===before.clock.events.length){
        before.clock=next.clock;
        return false;
      }
      w.state=keepPlayerTile(next,w.area,w.pos);
      midnightEvent(wait?'wait':'clock');
      if(seen)street.begin(seen);
      if(wait)event('wait',{until,seen});
      return true;
    }
    function land(dir){
      w.pos=w.currentStep.to;w.currentStep=null;
      street.footstep();
      const crossing=gateCrossing(w.area,w.pos,dir,w.state);
      if(crossing){
        const [room,[x,y]]=crossing;
        const lane=[x,16,17,18].find(u=>!tileBlocked(room,u,y,w.state)&&!travelReserved(w.state,room,u,y));
        if(lane){w.area=room;w.pos=[lane,y];}
      }
      event('step',{room:w.area,pos:w.pos,dir});
      if(!crossing)residentsAI.approach(w,street,event);
    }
    function inspect(o){
      if(o.id==='crookedTree'&&!w.state.flags.treeClue)return;
      if(o.id==='looseCrate')w.state.flags.warehouseHatch=true;
      if(o.id==='waybill')w.state.flags.treeClue=true;
      if(o.door){
        const [x,y]=o.spawn;
        const tile=[o.spawn,...sides({x,y})].find(([u,v])=>
          !tileBlocked(o.door,u,v,w.state)&&!travelReserved(w.state,o.door,u,v));
        event('door',{id:o.id,room:o.door,entered:!!tile});
        if(!tile)return false;
        if(o.type==='winch')delete w.state.ferry;
        w.area=o.door;w.pos=[...tile];
        w.face=['tentOut','townGate','crossSouth','trailBack','campBack'].includes(o.id)?'down':'up';
        return true;
      }
      w.state=lore.inspect(w.state,o,w.area);
      const first=objectLine(o,w.area,w.state.phase,w.state);
      if(o.note&&!w.state.notes.includes(o.note)){
        w.state.notes.push(o.note);
        memory(o.note,objectTitle(o),[first]);
      }
      if(w.state.arc)director.collect(w.state,o,w.area,first);
      w.dialog={id:o.id,first};
      event('inspect',{id:o.id,room:w.area,options:objectActions(w.state,o).map(a=>a.id)});
      return first;
    }
    function choose(o,id,finale){
      if(!o||id==='ledger'||!objectActions(w.state,o).some(a=>a.id===id))return false;
      const first=w.dialog?.id===o.id?w.dialog.first:objectLine(o,w.area,w.state.phase,w.state);
      residentsAI.commit(w,event);
      w.dialog=null;
      if(id==='night')street.finishWait();
      const before=w.state;
      const slept=id==='night'?advanceJourney(before,before.arc?midnight:breakIn,{room:w.area,tiles:[w.pos]},true,undefined,travelEvent,!!before.arc).next:null;
      w.state=act({...before,place:o.place},id,slept);
      if(slept)w.state=keepPlayerTile(w.state,w.area,w.pos);
      if(id==='leave'&&before.arc&&storyCore.validEnd(before,finale)){
        w.state.title=finale.title;w.state.story=finale.story;w.state.arc.finale='model';
      }
      if(!(slept&&midnightEvent('sleep')))reconcileTravel(before,w.state,id);
      const result=actionLine(o,id,w.state);
      if(w.state.notes.length>before.notes.length)memory(w.state.notes.at(-1),actionTitles[id],memoryLines(id,first,result));
      if(!(slept&&before.arc)&&before.phase!==w.state.phase&&w.state.phase>=2&&w.state.phase<4){
        w.area='town';w.pos=w.state.phase===2?[17,7]:[17,14];w.face='up';
      }
      event('choice',{id,source:o.id,phase:w.state.phase,loot:w.state.loot.slice(before.loot.length)});
      if(w.state.phase===4)event('ending',{story:w.state.story});
      return result;
    }
    const find=id=>activeObjects(w.area,w.state).find(o=>o.id===id);
    function apply(c){
      switch(c.type){
        case 'sample':
          w.carry=c.carry;w.face=c.face;w.currentStep=c.motion;
          return;
        case 'tick':return tick(c.dt);
        case 'minute':return time(c.until,false);
        case 'wait':return time(c.until,true);
        case 'land':return land(c.dir);
        case 'blocked':w.currentStep=null;event('blocked',{dir:c.dir,room:w.area,pos:w.pos});return;
        case 'contact':{
          const o=find(c.id);
          if(!o)return false;
          const handled=street.interact(o);
          event('contact',{id:c.id,handled:!!handled});
          return handled;
        }
        case 'inspect':{
          const o=find(c.id);
          return o&&inspect(o);
        }
        case 'npcReply':return residentsAI.accept(w,c,event);
        case 'ronReply':
          if(!ronDecision.accept(w,c,event))return false;
          residentsAI.remember(w,c);return true;
        case 'close':
          residentsAI.commit(w,event);
          if(w.dialog?.plan)ronDecision.leave(w,event);
          else residentsAI.leave(w,event);
          w.dialog=null;return;
        case 'wake':if(w.state.arc)delete w.state.arc.wake;return;
        case 'track':if(director.requests(w.state).some(j=>j.id===c.id))w.state.arc.track=c.id;return;
        case 'story':return director.resolve(w,c,find(w.dialog?.id),choose,event);
        case 'choose':return choose(find(c.id),c.action,c.finale);
        case 'order':case 'control':case 'converse':{
          const result=c.type==='order'?issueOrder(w,c.id,c.request,c.mode):
            c.type==='control'?travel.control(w.state,c.id,c.op,c.token):street.converse(c.lines);
          event(c.type,{id:c.id,op:c.op??c.mode,result});
          if(result&&c.type!=='converse')fx.save?.();
          return result;
        }
        default:throw Error('未知回放指令 '+c.type);
      }
    }
    function send(input,replaying=false){
      // Checkpoint and rotate in the browser. Offline runs keep every input.
      if(live&&(inputs.length>=60000||events.length>=16000)){
        initial=snapshot();offset+=inputs.length;inputs=[];events=[];
      }
      const c=input.type==='tick'?{type:'tick',dt:input.dt}:copy(input);
      if(!replaying&&c.type==='ronReply'&&c.move==='wall')c.spots=2;
      inputs.push(c);
      const count=w.state.clock.events.length,before=w.state.social;
      reported=0;
      const result=apply(c);
      if(w.state.arc&&['inspect','choose','story','minute','wait','contact','close'].includes(c.type))
        director.update(w.state,event);
      for(const item of w.state.clock.events.slice(count+reported))event('schedule',{id:item.id,minute:item.at,result:item.result});
      socialChanges(before);
      return result;
    }
    function sample(face,carry,motion){
      send({type:'sample',face,carry,motion});
    }
    // Scripted test players use a fixed cadence. A recorded browser run instead
    // replays its original sample times, including partial turns and stalls.
    function drain(){
      if(w.carry>=minuteMs&&!w.currentStep&&w.state.phase<2&&w.state.clock.minute<midnight){
        sample(w.face,w.carry-minuteMs,null);
        send({type:'minute',until:w.state.clock.minute+1});
      }
    }
    function run(ms){
      if(!Number.isFinite(ms)||ms<0||ms>720000)throw RangeError('模拟时长应在 0 至 720000 毫秒之间');
      while(ms>0&&w.state.phase<4){
        const step=w.currentStep;
        const dt=Math.min(40,ms,step?Math.max(.000001,step.remaining):Infinity);
        const carry=w.carry+(w.state.phase<2&&w.state.clock.minute<midnight?dt:0);
        if(step){
          const remaining=Math.max(0,step.remaining-dt);
          const point=step.to.map((v,i)=>v+(step.point[i]-v)*remaining/(step.remaining||1));
          sample(w.face,carry,{...step,remaining,point});
        }else if(carry!==w.carry)sample(w.face,carry,null);
        send({type:'tick',dt});
        if(step&&w.currentStep.remaining===0)send({type:'land',dir:step.dir});
        drain();ms-=dt;
      }
    }
    function action(c){
      if(w.state.phase===4)throw Error('旅程已结束');
      if(c.type==='run'){
        if(w.dialog)throw Error('请先选择对话选项或关闭对话');
        return run(c.ms);
      }
      if(c.type==='story')return send(c);
      if(c.type==='npcReply'){if(!send(c))throw Error('回应不匹配');return;}
      if(c.type==='ronReply'){
        if(!send(c))throw Error('罗恩的回应已经过期或无效');
        return;
      }
      if(c.type==='close'||['order','control','converse'].includes(c.type))return send(c);
      if(w.currentStep)run(w.currentStep.remaining||.000001);
      if(c.type==='choose'){
        if(!w.dialog||!send({type:'choose',id:w.dialog.id,action:c.action}))throw Error('当前没有该选项');
        return;
      }
      if(w.dialog)send({type:'close'});
      if(c.type==='wait'){
        if(!Number.isInteger(c.until)||c.until<=w.state.clock.minute||c.until>midnight)throw Error('无效的等候时间');
        return send(c);
      }
      if(c.type==='move'){
        if(!Object.hasOwn(directions,c.dir))throw Error('无效的行走方向');
        const [dx,dy]=directions[c.dir];
        const blocked=(x,y)=>travelReserved(w.state,w.area,x,y)||tileBlocked(w.area,x,y,w.state);
        if(!canStep(...w.pos,dx,dy,blocked)){
          sample(c.dir,w.carry,null);send({type:'blocked',dir:c.dir});return false;
        }
        const remaining=stepDuration(w.state)*Math.hypot(dx,dy);
        sample(c.dir,w.carry,{point:w.pos,to:[w.pos[0]+dx,w.pos[1]+dy],remaining,dir:c.dir});
        run(remaining);return true;
      }
      if(c.type==='interact'){
        const o=adjacentTo(w);
        if(!o||c.id&&c.id!==o.id)throw Error('身边没有该交互目标');
        if(send({type:'contact',id:o.id}))return;
        sample(toward(w.pos,o)??w.face,w.carry,null);
        return send({type:'inspect',id:o.id});
      }
      throw Error('未知模拟动作 '+c.type);
    }
    return {w,street,snapshot,recording,send,sample,action};
  }
  function toward([x,y],o){
    return heading(Math.min(o.x+(o.w||1)-1,Math.max(o.x,x))-x,Math.min(o.y+(o.h||1)-1,Math.max(o.y,y))-y);
  }
  function simulate(seed,actions){
    const session=create(seed);
    for(const c of actions)session.action(c);
    return session.recording();
  }
  // Key insertion order can change after a cloud JSONB or browser round trip.
  // Only object keys are unordered. Array order, events and values stay exact.
  function equivalent(a,b){
    if(JSON.stringify(a)===JSON.stringify(b))return true;
    const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    return canonical(a)===canonical(b);
  }
  function replay(log,until=log.offset+log.inputs.length){
    if(log.version!==version||!Number.isInteger(until)||until<log.offset||until>log.offset+log.inputs.length)
      throw Error('回放版本或指令位置无效');
    const session=create(log.initial);
    for(let i=0;i<until-log.offset;i++)session.send(log.inputs[i],true);
    const result=session.recording();
    for(const e of result.events)e.at+=log.offset;
    const expected=log.events.filter(e=>e.at<=until);
    const mismatch=result.events.findIndex((e,i)=>!equivalent(e,expected[i]));
    const same=mismatch===-1&&expected.length===result.events.length;
    const complete=until===log.offset+log.inputs.length;
    const matches=complete?equivalent(result.end,log.end):null;
    return {ok:same&&matches!==false,complete,until,eventsMatch:same,stateMatch:matches,
      firstMismatch:same?null:result.events[mismatch]?.at??expected[result.events.length]?.at??until,
      snapshot:result.end,events:result.events};
  }
  function populated(seed=startPoint()){
    const next=copy(seed);residentsAI.enable(next.state);return next;
  }
  function directed(seed=startPoint()){
    const next=populated(seed);director.enable(next.state);return next;
  }
  return {directed,populated,version,minuteMs,movementRate,stepMs,stepDuration,startPoint,openingState,create,simulate,replay,adjacentTo,toward};
})();
