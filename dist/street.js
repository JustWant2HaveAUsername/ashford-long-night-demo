// Sight is directional. Speech and recent footsteps also travel behind the
// listener, but never through a map transition. Low furniture isn't a wall.
function fieldSense(s,a,room,[x,y],noise=false){
  if(!a||a.room!==room)return null;
  const dx=x-a.x,dy=y-a.y,distance=Math.hypot(dx,dy);
  const [u,v]=directions[a.face]??directions.down;
  let wall=false;
  if(distance<=10){
    const n=Math.ceil(distance*3);
    for(let i=1;i<n;i++){
      const tx=Math.round(a.x+dx*i/n),ty=Math.round(a.y+dy*i/n);
      if((tx===x&&ty===y)||(tx===a.x&&ty===a.y))continue;
      if((fixtures[room]??[]).some(o=>['partition','shelf','keys','bottles'].includes(o.type)&&covers(o,tx,ty))||
        room==='town'&&(buildings.some(o=>covers(o,tx,ty))||gateSolid(tx,ty,s))||
        room==='north'&&['pine','rock','warehouse','barn'].includes(northGrid[ty]?.[tx])){
        wall=true;break;
      }
    }
  }
  const seen=!wall&&distance<=5.5&&(distance<=1.05||dx*u+dy*v>=.54*distance*Math.hypot(u,v));
  const range=distance+(wall?4:0);
  return {distance,seen,heard:noise&&range<=3.1,wall,clarity:range<=4.25?2:range<=7.5?1:0};
}
const street=(()=>{
  const caption=$('speech');
  let footsteps=0,chat=null,bark=null,visible=false;
  const title=id=>id==='burglar'?'金发青年':cast[id].name;
  const point=()=>currentStep?.point??pos;
  function perceive(id){
    const actor=travel.locate(state,id);
    return fieldSense(state,actor,area,point(),footsteps>0);
  }
  function nearby(event,s){
    const id=event.id==='attempt'?'burglar':'stranger';
    const a=s.travel?.[id];
    if(a?.room===area&&Math.hypot(a.x-pos[0],a.y-pos[1])<=8)return event.id;
  }
  const hues={stranger:270,keeper:42,burglar:12,ron:205,witness:159};
  function display(id,line){
    const a=travel.locate(state,id),sense=fieldSense(state,a,area,point());
    if(!sense?.clarity||!lastCamera||lastCamera.room!==area)return 0;
    const text=sense.clarity===2?line:line.length<7?'……':'……'+line.slice(2,6)+'……'+line.slice(-4);
    const {left,top,tile}=lastCamera;
    const o=motionPreference.matches?a:travel.pose({...a,id,type:'npc'},state);
    const x=left+(o.x+.5)*tile,y=top+(o.y-.5)*tile;
    visible=true;caption.hidden=false;
    if(caption.textContent!==text)caption.textContent=text;
    const hue=hues[id]??(Object.keys(cast).indexOf(id)*137)%360;
    caption.style.setProperty('--voice',hue);
    // Choose the side away from the player when both have enough room.
    // Narrow screens wrap into the wider gap, keeping the speaker clear.
    const gap=Math.round(tile*.48+6),margin=12;
    const roomLeft=x-gap-margin,roomRight=innerWidth-x-gap-margin;
    const right=Math.min(roomLeft,roomRight)>245?o.x>=point()[0]:roomRight>roomLeft;
    const width=Math.max(100,Math.min(innerWidth-margin*2,right?roomRight:roomLeft));
    caption.style.textAlign=right?'left':'right';
    caption.style.maxWidth='min(16em,'+Math.floor(width)+'px)';
    const w=caption.offsetWidth,h=caption.offsetHeight;
    const bx=Math.max(margin,Math.min(innerWidth-w-margin,right?x+gap:x-gap-w));
    const by=Math.max(innerWidth<530?82:66,Math.min(innerHeight-h-margin,y+tile*.47-h/2));
    caption.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px)';
    const quest=$('mainQuest').getBoundingClientRect();
    caption.classList.toggle('crowded',bx<quest.right+6&&by<quest.bottom+6);
    return sense.clarity;
  }
  // External authors can submit speech only. No flags, rewards or executable
  // callbacks are read from its text, and a turn ends if the speakers split.
  function converse(lines){
    if(!npcReady()||state.street||chat||!Array.isArray(lines)||!lines.length||lines.length>12)return false;
    const turns=[];
    for(const line of lines){
      if(!line||typeof line.text!=='string'||!line.text.trim()||line.text.length>80||
         typeof line.id!=='string'||travel.locate(state,line.id)?.room!==area)return false;
      // Do not turn a long generated sentence into a wall of text on phones.
      const words=Array.from(line.text.trim());
      while(words.length)turns.push({id:line.id,text:words.splice(0,26).join('')});
    }
    chat={turns,room:area,version:sceneVersion,elapsed:0};
    return true;
  }
  function tickChat(dt){
    if(!chat)return;
    if(chat.version!==sceneVersion||chat.room!==area||chat.turns.some(l=>travel.locate(state,l.id)?.room!==area)){
      chat=null;return;
    }
    const line=chat.turns[0];
    display(line.id,line.text);
    if((chat.elapsed+=dt)>=Math.max(2200,line.text.length*145)){
      chat.turns.shift();chat.elapsed=0;
      if(!chat.turns.length)chat=null;
    }
  }
  function speak(id,text){
    bark={id,text,remaining:1450,version:sceneVersion};
  }
  function begin(kind){
    chat=bark=null;footsteps=0;
    const a=state.travel[kind==='attempt'?'burglar':'stranger'];
    a.face=kind==='attempt'?'upLeft':'up';
    if(kind!=='attempt')state.street={kind,elapsed:0,heard:[]};
    else speak('burglar','……咔。');
  }
  function remember(flag,lines){
    if(state.flags[flag])return;
    const note=flag==='scout'?'自己的房门下有个粉笔三角':'灰兜帽在柜台打听我的住处';
    state=lore.commit({...state,flags:{...state.flags,[flag]:true}},flag);
    if(!state.notes.includes(note))state.notes.push(note);
    recordMemory(note,actionTitles[flag],lines);
    $('count').textContent=state.notes.length;
  }
  function send(id,stop){
    const [,room,goals]=watchPosts[stop];
    travel.task(state,id,{kind:'schedule',token:stop,priority:10,room,goals});
  }
  function settle(success,observed=false){
    const live=state.street;
    if(!live)return;
    const inquiry=live.kind==='inquiry';
    const event=state.clock.events.find(e=>e.id===live.kind);
    event.result=success?(inquiry?'answered':'chalk'):(inquiry?'absent':'cancelled');
    delete state.street;
    if(!success&&state.travel?.stranger){
      state.flags.scoutGone=true;
      send('stranger','mark');
    }
    if(success){
      if(inquiry&&live.heard[0]){
        const lines=live.heard.filter(Boolean).map((text,i)=>{
          const [role,,other]=encounterLines.scout[i];
          return {role,name:title(role),other,text};
        });
        remember('inquiry',lines);
      }
      if(!inquiry&&observed)remember('scout',[{name:cast.hero.name,role:'hero',text:encounterLines.mark[0][1]}]);
      send('stranger',inquiry?'inquiry':'mark');
    }
    previousField=null;
    saveJourney();
  }
  function tickScene(dt){
    const live=state.street,a=state.travel.stranger;
    const inquiry=live.kind==='inquiry',keeper=travel.locate(state,'keeper');
    if(!a||a.room!==(inquiry?'inn':'innUp')||a.paused||a.job&&a.job.kind!=='schedule'||
       inquiry&&(keeper?.room!=='inn'||Math.hypot(keeper.x-a.x,keeper.y-a.y)>4)){
      settle(false);return;
    }
    if(inquiry){
      const i=live.elapsed<3550?0:1;
      const [id,text]=encounterLines.scout[i];
      if(display(id,text)===2)live.heard[i]=text;
      if((live.elapsed+=dt)>=6700)settle(true);
    }else{
      const sense=perceive('stranger');
      if((live.elapsed+=dt)>=1800){
        settle(true,sense&&!sense.wall&&sense.distance<=5);
      }
    }
  }
  function calm(){
    if(bark?.id===state.suspicion?.id)bark=null;
    const a=state.travel?.[state.suspicion?.id];
    if(a){
      if(a.listening&&state.suspicion.face)a.face=state.suspicion.face;
      delete a.listening;
    }
    delete state.suspicion;
  }
  function flee(id){
    calm();
    const thief=id==='burglar';
    const pending=!!state.street;
    if(pending)settle(false);
    if(thief){
      if(atLock(state))state.chase={steps:0};
      state.flags.burglarFled=true;
      speak(id,'见鬼……让开！');
    }else{
      state.flags.scoutGone=true;
      speak(id,'改天再来。');
    }
    if(!pending)send(id,thief?'withdraw':'mark');
    previousField=null;saveJourney();
  }
  function watch(){
    if(state.phase>=2)return;
    const scout=state.travel?.stranger,thief=state.travel?.burglar;
    if(thief&&!state.flags.burglarFled&&!state.flags.ledger&&
        (atLock(state)||thief.job?.token==='toLock'))return 'burglar';
    if(scout&&!state.flags.scoutGone&&!occurred(state,'scoutBack')&&
        (state.street||['toCounter','toMark'].includes(scout.job?.token)||
        occurred(state,'inquiry')==='answered'&&!occurred(state,'mark')||
        !occurred(state,'inquiry')&&scout.room==='inn'))return 'stranger';
  }
  function react(dt){
    const id=watch();
    if(state.suspicion&&state.suspicion.id!==id)calm();
    if(!id)return false;
    const a=state.travel[id],sense=perceive(id);
    // A busy lobby is less suspicious than footsteps in a private hallway.
    const exposed=sense&&(sense.heard||sense.seen||!sense.wall&&sense.distance<1.5);
    if(!state.suspicion&&!exposed)return false;
    const alert=state.suspicion??={id,ms:0,quiet:0};
    if(exposed){alert.ms+=dt;alert.quiet=0;}
    else alert.quiet+=dt;
    if(alert.quiet>800){calm();return false;}
    const thief=id==='burglar';
    if(alert.ms>=(thief?180:380)){
      if(!a.listening){alert.face=a.face;a.listening=true;speak(id,thief?'谁？':'……有人跟着我？');}
      if(!a.step)a.face=heading(pos[0]-a.x,pos[1]-a.y)??a.face;
      if(alert.ms>(thief?780:2300))flee(id);
      return true;
    }
    return false;
  }
  function chase(){
    const c=state.chase,a=state.travel?.burglar;
    if(!c||!a||c.drop||state.flags.ledger)return false;
    if(!['inn','innUp','town'].includes(a.room)){delete state.chase;return true;}
    const sense=perceive('burglar');
    if(a.room==='town'&&sense&&!sense.wall&&sense.distance<=5&&a.x>=9&&a.y<=12&&a.y>=3){
      c.drop=[a.x,a.y];speak('burglar','糟了，我的包！');
      previousField=null;saveJourney();return true;
    }
    return false;
  }
  function collect(){
    const next=act({...state,place:'inn',recovered:true},'ledger');
    delete next.recovered;
    if(!next.flags.ledger)return;
    state=next;delete state.chase;
    recordMemory(state.notes.at(-1),actionTitles.ledger,[{name:'掉落的布包',text:state.story}]);
    previousField=null;render();
  }
  function interact(o){
    if(o.id==='lostLedger'){collect();return true;}
    if(o.id==='burglar'&&state.chase){
      if(!state.chase.drop&&(state.chase.steps>=2||state.travel.burglar.blocked))collect();
      return true;
    }
    if(o.id===watch()){
      flee(o.id);render();return true;
    }
    return state.street?.kind==='inquiry'&&o.id==='keeper';
  }
  function footstep(){
    footsteps=550;
    if(state.chase)state.chase.steps++;
  }
  function finishWait(){
    if(state.suspicion)flee(state.suspicion.id);
    else if(state.street)settle(true);
    calm();footsteps=0;bark=chat=null;caption.hidden=true;
  }
  function tick(dt){
    visible=false;
    footsteps=Math.max(0,footsteps-dt);
    const alert=react(dt);
    const live=state.street;
    if(live&&!alert)tickScene(dt);
    else if(!live&&!alert)tickChat(dt);
    if(bark){
      if(bark.version!==sceneVersion||(bark.remaining-=dt)<=0)bark=null;
      else display(bark.id,bark.text);
    }
    caption.hidden=!visible;
    const picking=area==='innUp'&&atLock(state)&&!motionPreference.matches;
    // Text moves independently of the canvas. Repaint only gestures, changes
    // of pose and scene completion, avoiding a full inn redraw for each word.
    return chase()||live!==state.street||alert||picking||
      (live?.kind==='mark'&&area==='innUp'&&!motionPreference.matches);
  }
  return {tick,interact,finishWait,footstep,begin,nearby,converse,perceive};
})();
