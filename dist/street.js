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
function createStreet(w,fx,seed={}){
  let {footsteps=0,chat=null,bark=null,voice=null,exposure=null}=seed;
  const snapshot=()=>({footsteps,chat,bark,voice,exposure});
  let visible=false;
  const title=id=>id==='burglar'?'金发青年':cast[id].name;
  const point=()=>w.currentStep?.point??w.pos;
  function perceive(id){
    const actor=travel.locate(w.state,id);
    return fieldSense(w.state,actor,w.area,point(),footsteps>0);
  }
  function nearby(event,s){
    const id=event.id==='attempt'?'burglar':'stranger';
    const a=s.travel?.[id];
    if(a?.room===w.area&&Math.hypot(a.x-w.pos[0],a.y-w.pos[1])<=8)return event.id;
  }
  function display(id,line){
    const a=travel.locate(w.state,id),sense=fieldSense(w.state,a,w.area,point());
    if(!sense?.clarity)return 0;
    const text=sense.clarity===2?line:line.length<7?'……':'……'+line.slice(2,6)+'……'+line.slice(-4);
    const key=id+'|'+text;
    if(key!==voice)fx.event('speech',{id,text,clarity:sense.clarity});
    voice=key;visible=true;fx.speech?.(id,a,text,point());
    return sense.clarity;
  }
  // External authors can submit speech only. No flags, rewards or executable
  // callbacks are read from its text, and a turn ends if the speakers split.
  function converse(lines){
    if(w.state.street||chat||!Array.isArray(lines)||!lines.length||lines.length>12)return false;
    const turns=[];
    for(const line of lines){
      if(!line||typeof line.text!=='string'||!line.text.trim()||line.text.length>80||
         typeof line.id!=='string'||travel.locate(w.state,line.id)?.room!==w.area)return false;
      // Do not turn a long generated sentence into a wall of text on phones.
      const words=Array.from(line.text.trim());
      while(words.length)turns.push({id:line.id,text:words.splice(0,26).join('')});
    }
    chat={turns,room:w.area,elapsed:0};
    return true;
  }
  function tickChat(dt){
    if(!chat)return;
    if(chat.room!==w.area||chat.turns.some(l=>travel.locate(w.state,l.id)?.room!==w.area)){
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
    bark={id,text,remaining:1450};
  }
  function begin(kind){
    chat=bark=null;footsteps=0;
    const a=w.state.travel[kind==='attempt'?'burglar':'stranger'];
    a.face=kind==='attempt'?'upLeft':'up';
    if(kind!=='attempt')w.state.street={kind,elapsed:0,heard:[]};
    else speak('burglar','……咔。');
  }
  function remember(flag,lines){
    if(w.state.flags[flag])return;
    const note=flag==='scout'?'自己的房门下有个粉笔三角':'灰兜帽在柜台打听我的住处';
    w.state=lore.commit({...w.state,flags:{...w.state.flags,[flag]:true}},flag);
    if(!w.state.notes.includes(note))w.state.notes.push(note);
    fx.memory(note,actionTitles[flag],lines);
  }
  function send(id,stop){
    const [,room,goals]=watchPosts[stop];
    travel.task(w.state,id,{kind:'schedule',token:stop,priority:10,room,goals});
  }
  function settle(success,observed=false){
    const live=w.state.street;
    if(!live)return;
    const inquiry=live.kind==='inquiry';
    const event=w.state.clock.events.find(e=>e.id===live.kind);
    event.result=success?(inquiry?'answered':'chalk'):(inquiry?'absent':'cancelled');
    fx.event('settled',{id:live.kind,result:event.result,observed});
    delete w.state.street;
    if(!success&&w.state.travel?.stranger){
      w.state.flags.scoutGone=true;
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

    fx.save?.();
  }
  function tickScene(dt){
    const live=w.state.street,a=w.state.travel.stranger;
    const inquiry=live.kind==='inquiry',keeper=travel.locate(w.state,'keeper');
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
    if(bark?.id===w.state.suspicion?.id)bark=null;
    const a=w.state.travel?.[w.state.suspicion?.id];
    if(a){
      if(a.listening&&w.state.suspicion.face)a.face=w.state.suspicion.face;
      delete a.listening;
    }
    if(w.state.suspicion)fx.event('alertEnd',{id:w.state.suspicion.id});
    exposure=null;
    delete w.state.suspicion;
  }
  function flee(id){
    fx.event("flee",{id});
    calm();
    const thief=id==='burglar';
    const pending=!!w.state.street;
    if(pending)settle(false);
    if(thief){
      if(atLock(w.state))w.state.chase={steps:0};
      w.state.flags.burglarFled=true;
      speak(id,'见鬼……让开！');
    }else{
      w.state.flags.scoutGone=true;
      speak(id,'改天再来。');
    }
    if(!pending)send(id,thief?'withdraw':'mark');
    fx.save?.();
  }
  function watch(){
    if(w.state.phase>=2)return;
    const scout=w.state.travel?.stranger,thief=w.state.travel?.burglar;
    if(thief&&!w.state.flags.burglarFled&&!w.state.flags.ledger&&
        (atLock(w.state)||thief.job?.token==='toLock'))return 'burglar';
    if(scout&&!w.state.flags.scoutGone&&!occurred(w.state,'scoutBack')&&
        (w.state.street||['toCounter','toMark'].includes(scout.job?.token)||
        occurred(w.state,'inquiry')==='answered'&&!occurred(w.state,'mark')||
        !occurred(w.state,'inquiry')&&scout.room==='inn'))return 'stranger';
  }
  function react(dt){
    const id=watch();
    if(w.state.suspicion&&w.state.suspicion.id!==id)calm();
    if(!id){exposure=null;return false;}
    const a=w.state.travel[id],sense=perceive(id);
    // A busy lobby is less suspicious than footsteps in a private hallway.
    const exposed=sense&&(sense.heard||sense.seen||!sense.wall&&sense.distance<1.5);
    const signal=sense&&[id,sense.seen,sense.heard,sense.wall,!!exposed].join('|');
    if(signal!==exposure){
      if(exposure||exposed)fx.event('perception',{id,exposed:!!exposed,sense});
      exposure=signal;
    }
    if(!w.state.suspicion&&!exposed)return false;
    const alert=w.state.suspicion??={id,ms:0,quiet:0};
    if(exposed){alert.ms+=dt;alert.quiet=0;}
    else alert.quiet+=dt;
    if(alert.quiet>800){calm();return false;}
    const thief=id==='burglar';
    if(alert.ms>=(thief?180:380)){
      if(!a.listening){fx.event("listening",{id});alert.face=a.face;a.listening=true;speak(id,thief?'谁？':'……有人跟着我？');}
      if(!a.step)a.face=heading(w.pos[0]-a.x,w.pos[1]-a.y)??a.face;
      if(alert.ms>(thief?780:2300))flee(id);
      return true;
    }
    return false;
  }
  function chase(){
    const c=w.state.chase,a=w.state.travel?.burglar;
    if(!c||!a||c.drop||w.state.flags.ledger)return false;
    if(!['inn','innUp','town'].includes(a.room)){delete w.state.chase;fx.event('lost',{id:'burglar'});return true;}
    const sense=perceive('burglar');
    if(a.room==='town'&&sense&&!sense.wall&&sense.distance<=5&&a.x>=9&&a.y<=12&&a.y>=3){
      c.drop=[a.x,a.y];fx.event('drop',{room:a.room,pos:c.drop});speak('burglar','糟了，我的包！');
      fx.save?.();return true;
    }
    return false;
  }
  function collect(){
    const next=act({...w.state,place:'inn',recovered:true},'ledger');
    delete next.recovered;
    if(!next.flags.ledger)return;
    w.state=next;delete w.state.chase;
    fx.memory(w.state.notes.at(-1),actionTitles.ledger,[{name:'掉落的布包',text:w.state.story}]);
    fx.render?.();
  }
  function interact(o){
    if(o.id==='lostLedger'){collect();return true;}
    if(o.id==='burglar'&&w.state.chase){
      if(!w.state.chase.drop&&(w.state.chase.steps>=2||w.state.travel.burglar.blocked))collect();
      return true;
    }
    if(o.id===watch()){
      flee(o.id);fx.render?.();return true;
    }
    return w.state.street?.kind==='inquiry'&&o.id==='keeper';
  }
  function footstep(){
    footsteps=550;
    if(w.state.chase)w.state.chase.steps++;
  }
  function finishWait(){
    if(w.state.suspicion)flee(w.state.suspicion.id);
    else if(w.state.street)settle(true);
    calm();footsteps=0;bark=chat=null;voice=null;fx.hide?.();
  }
  function tick(dt){
    visible=false;
    footsteps=Math.max(0,footsteps-dt);
    const alert=react(dt);
    const live=w.state.street;
    if(live&&!alert)tickScene(dt);
    else if(!live&&!alert)tickChat(dt);
    if(bark){
      if((bark.remaining-=dt)<=0)bark=null;
      else display(bark.id,bark.text);
    }
    if(!visible){voice=null;fx.hide?.();}
    const picking=w.area==='innUp'&&atLock(w.state)&&!fx.reduced?.();
    // Text moves independently of the canvas. Repaint only gestures, changes
    // of pose and scene completion, avoiding a full inn redraw for each word.
    return chase()||live!==w.state.street||alert||picking||
      (live?.kind==='mark'&&w.area==='innUp'&&!fx.reduced?.());
  }
  return {snapshot,tick,interact,finishWait,footstep,begin,nearby,converse,perceive};
}
