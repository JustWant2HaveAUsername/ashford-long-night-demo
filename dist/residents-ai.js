// Deterministic local decisions. Real time and fast-forward consume the same
// minute slots. No provider calls in the scheduler, replay, or background.
const residentsAI=(()=>{
  const eligible=id=>id==='ron'||Object.hasOwn(residentVoices,id);
  function enable(s){
    if(s.life?.version!==1||!s.life.book||typeof s.life.book!=='object'||Array.isArray(s.life.book))s.life={version:1,book:{}};
    for(const [id,past] of Object.entries(s.life.book)){
      if(!eligible(id)||!Number.isInteger(past?.count)||!Array.isArray(past.items)){delete s.life.book[id];continue;}
      past.items=past.items.filter(x=>x&&Number.isInteger(x.at)&&x.at>=1080&&x.at<=s.clock.minute&&
        Object.hasOwn(conversationTopics,x.topic)).slice(-5);
    }
    return s;
  }
  const chores={
    guard:'查看门闩',keeper:'整理客账',witness:'靠炉取暖',barkeep:'收拾柜台',patron:'查看木料',
    mayor:'巡视门前',villager:'整理梨筐',refugee:'照料田地',gardener:'整理织物',dyer:'查看染布',
    scribe:'取纸誊图',potter:'查看陶灯',cobbler:'检查靴底',carver:'收拾木哨',ferryman:'核对渡次',
    veteran:'巡看值房',hunter:'操练步法',chief:'巡视帐内',clerk:'清点货物',medic:'整理药瓶',
    stranger:'观察营地',burglar:'查看退路'
  };
  // The scout, burglar and keeper must be at their posts during the live scenes.
  function protectedPost(id,room,m){
    return id==='keeper'&&m>=1135&&m<=1145||id==='stranger'&&(room!=='camp'||m>=1102&&m<=1198)||
      id==='burglar'&&(room!=='camp'||m>=1361)||id==='ron'||m>=1438;
  }
  const times=[];
  Object.keys(chores).forEach((who,i)=>{
    for(let at=1085+i*2;at<1432;at+=52){
      times.push({at,who,round:Math.floor((at-1080)/52)});
      times.push({at:at+4,who,back:true});
    }
  });
  times.sort((a,b)=>a.at-b.at);
  function slots(from,to){return times.filter(t=>t.at>from&&t.at<=to);}
  function nearby(s,a,id,p,origin,range){
    const blocked=(x,y)=>p.room===a.room&&p.tiles.some(([u,v])=>x===u&&y===v)||travelReserved(s,a.room,x,y,id);
    const [ox,oy]=origin,list=[],objects=activeObjects(a.room,s);
    const free=(x,y)=>!blocked(x,y)&&!tileBlocked(a.room,x,y,s,[id],objects);
    for(let r=range;r>=1;r--)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=ox+dx*r,y=oy+dy*r;
      if(x===a.x&&y===a.y||!free(x,y)||
         scenes[a.room].some(o=>o.door&&Math.hypot(o.x-x,o.y-y)<1.5)||
         (start[a.room]?.[0]===x&&start[a.room]?.[1]===y))continue;
      if(Object.values(s.travel??{}).some(b=>b.job?.room===a.room&&b.job.goals.some(([u,v])=>x===u&&y===v)))continue;
      if(r===1||free(ox+dx,oy+dy))list.push([x,y]);
    }
    return list;
  }
  function duty(s,{who:id,back,round,at},p,report){
    if(s.phase>=2||s.flags.raid&&Object.hasOwn(courtMembers,id)||id==='mayor'&&s.flags.deposed)return;
    const a=travel.locate(s,id);
    if(!a||a.paused||a.listening||a.leaving||a.step||a.job||protectedPost(id,a.room,at))return;
    const post=postedObjects(a.room,s).find(o=>o.id===id&&o.type==='npc');
    if(!post||!back&&p.room===a.room&&p.tiles.some(([u,v])=>Math.hypot(u-a.x,v-a.y)<=2.1))return;
    let dest=[post.x,post.y];
    if(!back){
      if(a.x!==post.x||a.y!==post.y)return;
      const list=nearby(s,a,id,p,dest,['witness','keeper','barkeep','guard','medic'].includes(id)?1:2);
      if(!list.length)return;
      // Workers prefer their tools. Lookouts prefer the edges of their post.
      const work=(fixtures[a.room]??[]).filter(o=>/table|desk|chest|shelf|barrel|rack|counter|bottle/i.test(o.type));
      const distance=([x,y])=>Math.min(10,...work.map(o=>Math.hypot(o.x-x,o.y-y)));
      if(work.length)list.sort((a,b)=>distance(a)-distance(b));
      dest=list[round%Math.min(list.length,work.length?2:4)];
    }else if(a.x===post.x&&a.y===post.y||tileBlocked(a.room,...dest,s,[id])||
       p.room===a.room&&p.tiles.some(([u,v])=>u===post.x&&v===post.y))return;
    const token='duty-'+id+'-'+at;
    if(travel.task(s,id,{kind:'duty',token,room:a.room,goals:[dest],priority:2}))
      report?.('routine',{id,minute:at,token,activity:back?'回到岗位':chores[id],room:a.room,dest});
  }
  function topic(q){
    const options=[
      ['pressure',/威胁|揍你|宰了你|杀了你|给我老实|不说就|逼你/],['kind',/多谢|谢谢|辛苦|保重|别害怕/],
      ['seat',/挪|借一步|让一让|停一停|稍等|换桌|靠墙|去吧台/],['family',/父|娘|家人|丈夫|儿子|外婆|披风|旧事/],
      ['watch',/巡|守门|队长|守卫|换岗/],['lodging',/旅店|住处|客房|住宿|房钱/],['river',/渡|河|货|桥|船|仓/],
      ['woods',/林|爪印|狼|魔兽/],['trade',/活计|工作|梨|麦|田|生意|商队|手艺|买卖/],['health',/伤|药|疼|病/]
    ];
    return options.find(([,re])=>re.test(q))?.[0]??'chat';
  }
  // A small vocabulary of player-stated preferences, never names or free text.
  function preference(q){
    q=q.trim().split(/[，,。！!；;]/,1)[0];
    if(/[?？]|听说|他说|她说|你说|假如|要是|以前|曾经/.test(q))return;
    if(/^我(?:现在|其实|平时)?(?:不喝酒|不喝麦酒|戒酒|只喝水)/.test(q))return 'water';
    if(/^我(?:现在|其实|平时)?(?:爱喝|喜欢喝|想喝)麦酒/.test(q))return 'ale';
    if(/^我(?:想住|喜欢|偏爱|想找).{0,3}(?:清静|安静)/.test(q))return 'quiet';
  }
  // A visible pedestrian yields to the approaching player only while on
  // ordinary duty. It never changes jobs or alerts people in another room.
  function approach(w,street,event){
    const s=w.state;
    if(!s.life||s.phase>=2||s.street||s.chase||s.suspicion||w.dialog)return;
    for(const [id,a] of Object.entries(s.travel??{})){
      if(!eligible(id)||a.room!==w.area||a.paused||a.listening||a.step?.exit||a.step?.u!=null||
         !['duty','schedule','patrol'].includes(a.job?.kind)||a.job.priority>10||
         protectedPost(id,a.room,s.clock.minute)||a.noticed+10>s.clock.minute)continue;
      const sense=fieldSense(s,a,w.area,w.pos,true);
      if(!sense?.seen||sense.distance>1.5)continue;
      const past=s.life.book[id],guarded=past?.items.at(-1)?.topic==='pressure';
      const token='yield-'+id+'-'+s.clock.minute,previous=a.job.token;
      if(!travel.task(s,id,{kind:'pause',room:a.room,goals:[],priority:11,token,remaining:1600},'interrupt'))continue;
      a.noticed=s.clock.minute;
      const text=guarded?'离我远点。':({mayor:'贵客先请。',villager:'慢些，别碰散了梨子。',witness:'咳……让我缓缓。',guard:'当心脚下。',tracker:'嘘，别惊动林子。',sentry:'放轻脚步。'})[id]??(past?'又碰面了。你先过吧。':'你先过吧。');
      street.converse([{id,text}]);
      event('yield',{id,token,previous});return;
    }
    // Returning acquaintances can recognise the player without opening a
    // dialogue. No omniscient greeting from behind a wall or across a map.
    for(const [id,past] of Object.entries(s.life.book)){
      if(!eligible(id)||past.greeted+20>s.clock.minute||protectedPost(id,w.area,s.clock.minute))continue;
      const last=past.items.at(-1);
      if(!last||last.at+3>s.clock.minute)continue;
      const avoid=last.topic==='pressure'||lore.relation(s,id).fear>=3;
      const greeting=avoid?'别再逼我了。':
        id==='keeper'&&past.preference==='quiet'?'楼上清静，歇脚去吧。':
        id==='barkeep'&&past.preference==='water'?'这回也喝水吧？':
        id==='barkeep'&&past.preference==='ale'?'还是麦酒？':
        last.topic==='kind'&&id==='witness'?'咳……方才多谢你。':
        last.topic==='kind'&&id==='guard'?'回来了？路上还顺利吧？':null;
      if(!greeting)continue;
      const a=travel.locate(s,id);
      if(!a||a.job||a.step||a.paused||a.listening||a.leaving||a.room!==w.area)continue;
      const sight=fieldSense(s,a,w.area,w.pos);
      if(!sight.seen||sight.distance>2.5||!street.converse([{id,text:greeting}]))continue;
      past.greeted=s.clock.minute;
      const dest=avoid&&aside(w,a,id);
      const retreat=dest&&Math.hypot(dest[0]-w.pos[0],dest[1]-w.pos[1])>sight.distance&&
        !['guard','keeper','tracker','sentry','witness'].includes(id)&&
        travel.task(s,id,{kind:'aside',room:a.room,goals:[dest],priority:4,token:'avoid-'+id+'-'+s.clock.minute});
      event('recognition',{id,move:retreat?'aside':'stay'});return;
    }
  }
  function remember(w,c){
    if(!w.state.life||!Object.hasOwn(conversationTopics,c.topic))return;
    if(['water','ale','quiet'].includes(c.preference))w.dialog.preference=c.preference;
    const list=w.dialog.recent??=[];
    if(list.includes(c.topic))list.splice(list.indexOf(c.topic),1);
    list.push(c.topic);
    if(list.length>5)list.shift();
  }
  function commit(w,event){
    const {recent,first}=w.dialog??{},id=first?.role;
    if(!recent?.length||!eligible(id)||!w.state.life)return;
    const book=w.state.life.book,entry=book[id]??={count:0,items:[]};
    entry.count=Math.min(999,entry.count+1);
    if(w.dialog.preference)entry.preference=w.dialog.preference;
    for(const k of recent){
      entry.items=entry.items.filter(x=>x.topic!==k);
      entry.items.push({topic:k,at:w.state.clock.minute});
    }
    entry.items=entry.items.slice(-5);
    event('recollection',{id,topics:recent,count:entry.count});
  }
  function recall(s,id){
    const job=s.arc?.jobs?.[id];
    if(job?.closed==='paid')return '记得。你替我查过那件事，'+storyCore.items[job.reward]+'还是我亲手交给你的。';
    if(job?.accepted&&!job.closed)return '当然记得。我拜托你的事有眉目了吗？';
    const last=s.life?.book?.[id]?.items?.at(-1);
    const pref=s.life?.book?.[id]?.preference;
    if(pref==='water')return '记得。你说过不喝酒，我没忘。';
    if(pref==='ale')return '你上次提过喜欢麦酒，我记着呢。';
    if(pref==='quiet')return '你说过喜欢清静，我还记得。';
    const story=Object.keys(sharedStories).reverse().find(k=>s.social.done[k]&&sharedStories[k][0]===id);
    if(story)return sharedStories[story][1];
    if(id==='ron'&&s.social.done.badge)return '当然记得，你还过我那枚队徽。';
    return last&&Object.hasOwn(conversationTopics,last.topic)?
      '记得。上回'+clockText(last.at)+'，咱们谈过'+conversationTopics[last.topic]+'。':'我们还没细聊过。你想说什么？';
  }
  function offer(w,id,q){
    const s=w.state,a=travel.locate(s,id),past=s.life?.book?.[id],r=lore.relation(s,id);
    if(!a||s.phase>=2||a.room!==w.area||a.paused||a.leaving||a.listening||a.step?.exit||a.step?.u!=null||
       protectedPost(id,a.room,s.clock.minute)||w.dialog.id!==id||r.fear>=3||r.trust<0||
       past?.items?.at(-1)?.topic==='pressure'||past?.lastMove+3>s.clock.minute||
       /不用|别动|别去|不用等|继续走|算了|留在这|不必/.test(q))return 'stay';
    if(a.job)return ['schedule','duty','patrol'].includes(a.job.kind)&&a.job.priority<=10?'pause':'stay';
    if(a.step||['tracker','sentry'].includes(id))return 'stay';
    return aside(w,a,id)?'aside':'stay';
  }
  function aside(w,a,id){
    const p={room:w.area,tiles:[w.pos]};
    const dist=([x,y])=>Math.hypot(x-w.pos[0],y-w.pos[1]);
    return nearby(w.state,a,id,p,[a.x,a.y],1).sort((a,b)=>dist(b)-dist(a))[0];
  }
  function accept(w,c,event){
    const id=w.dialog?.first?.role;
    if(!Object.hasOwn(residentVoices,id)||c.speaker!==id||c.version!=='npc-1'||c.area!==w.area||c.minute!==w.state.clock.minute||
       !['stay','aside','pause'].includes(c.move)||typeof c.text!=='string'||!c.text.trim()||c.text.length>96||/[<>\p{Cc}]/u.test(c.text))return false;
    const o=activeObjects(w.area,w.state).find(x=>x.id===w.dialog.id&&x.type==='npc'&&(x.role??x.id)===id);
    if(!o||Math.hypot(o.x-w.pos[0],o.y-w.pos[1])>1.5||c.move!=='stay'&&offer(w,id,'')!==c.move)return false;
    w.dialog.response=c.move;
    remember(w,c);
    event('npcReply',{id,text:c.text,model:c.model,review:c.review,decision:c.move});
    return true;
  }
  function leave(w,event){
    const move=w.dialog?.response,id=w.dialog?.first?.role;
    if(!move||move==='stay'||offer(w,id,'')!==move)return;
    const a=travel.locate(w.state,id),p=move==='aside'?aside(w,a,id):null;
    const token='talk-'+id+'-'+w.state.clock.minute;
    const job={kind:move,token,room:a.room,goals:p?[p]:[],priority:move==='pause'?12:4};
    if(move==='pause')job.remaining=3200;
    const previous=a.job?.token;
    if(!travel.task(w.state,id,job,'interrupt'))return;
    if(w.state.life?.book[id])w.state.life.book[id].lastMove=w.state.clock.minute;
    event('npcIntent',{id,move,token,previous});
  }
  return {approach,preference,enable,eligible,topic,remember,commit,recall,slots,duty,offer,accept,leave};
})();
