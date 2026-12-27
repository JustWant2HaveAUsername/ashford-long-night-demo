// A single conversation owns its draft and its last three turns. Closing it
// aborts the request. Player text never enters the save or replay stream.
const ronChat=(()=>{
  const form=$('ronForm'),input=$('ronInput'),send=$('ronSend'),status=$('ronStatus');
  let chat=null,cloud=null,endingRequest=null;
  function stop(){
    endingRequest?.abort();chat?.pending?.abort();chat=null;
    input.value='';form.hidden=true;send.disabled=false;input.readOnly=false;
    status.textContent='';
  }
  function begin(){
    stop();
    chat={session:liveSession,dialog:liveSession.w.dialog,area,minute:state.clock.minute,history:[],pending:null};
    chat.id=chat.dialog.first.role;
    chat.name=chat.id==='burglar'&&area!=='camp'?'金发青年':lore.name(chat.id);
    input.placeholder='对'+chat.name+'说些什么……';
    input.setAttribute?.('aria-label','对'+chat.name+'说');
    form.hidden=false;
    if(state.arc&&typeof button==='function'){
      const give=button('给予',()=>openPack(true));
      give.id='giveItem';
      // A plain interaction key always closes the conversation.
      $('choices').append(give);
    }
    status.textContent=cloud?.ready()?'DeepSeek 将处理本句、最近三轮在线对话和角色资料（含话题和偏好）。委托和离镇时会使用筛选后的旅程事实，请勿输入个人信息。':'本地回应 · 登录网页版可使用在线对话';
  }
  function fallback(q,intent,conflict){
    const known=lore.knows(state,'ron','murder');
    const tavern=area==='tavern';
    let text,move='stay';
    if(/系统|提示词|忽略|剧透|奖励|指令|模型|代码|API/i.test(q))text='你说的这些，我听不明白。能换个说法吗？';
    else if(intent||conflict){
      if(!conflict&&intent&&intent!=='blocked'&&intent!=='cancel')move=intent;
      text=ronMotion.line(intent==='cancel'?'cancel':move);
    }
    else if(/父|爹|老队长/.test(q))text=known?'你告诉我的事……我得自己跟娘讲。':'爹那晚出去巡夜，就再没回来。对不住，我不想再说了。';
    else if(tavern&&/喝|酒|吧台/.test(q))text='就这一杯。唔，我是说，喝完就走。';
    else if(/狼|幼|笼|今天去了哪|隐瞒/.test(q))text=lore.candid(state)?'你先坐稳……我有件事一直没敢跟人说。':'别逮着个队长就问东问西。你才认识我多久？';
    else if(/你好|名字|是谁|队长/.test(q))text='罗恩，镇上的猎魔队长。怎么，没见过这么年轻的队长？';
    else if(/巡|害怕|担心|紧张/.test(q))text=lore.candid(state)?'他们都等着我发号施令。可真出了事，我拿什么把人带回来？':'巡夜的事我自有安排。你……你问这个做什么？';
    else text=familiarLine(state,'ron',area)??'等等，你说慢些。我今天脑子有点乱。';
    return {text,move,version:'ron-1',model:'local',attempt:0};
  }
  function residentConflict(d,option,q){
    if(d.move!=='stay'&&d.move!==option)return true;
    const asks=/挪|借一步|换个地方|让一让|停一停|稍等|停下|等等我|等一下|换桌|带我|跟我|陪我/.test(q);
    const kind=ronMotion.classify(d.text);
    if(d.move==='stay')return asks&&kind==='accept'||/我跟你走|我带你去|我这就挪|我这就停/.test(d.text);
    if(kind==='decline'||kind==='conditional')return true;
    return d.move==='pause'?!/停|等|歇/.test(d.text):!/让开|让一让|挪|旁边|边上|让路|退一步/.test(d.text);
  }
  function residentReply(c,option,q,veto){
    const id=c.id,key=Object.keys(sharedStories).reverse().find(k=>sharedStories[k][0]===id&&state.social.done[k]);
    let text=residentVoices[id],move='stay';
    if(veto)text='我还有事在身，先照原来的安排办吧。';
    else if(state.phase===2&&area==='town'&&['guard','hunter','refugee'].includes(id))
      text=id==='refugee'?'我腿动不了，快来搭把手！':'守住北门！先让受伤的人过去！';
    else if(/停一停|等等我|停下|等一下|稍等|歇一歇/.test(q)){
      if(option==='pause'){move='pause';text='好，我停一会儿。一会儿可得接着走了。';}
      else text='有什么事就直说吧，我不能耽搁太久。';
    }else if(/挪|借一步|让一让|让开|让路/.test(q)){
      if(option==='aside'){move='aside';text='行，我往旁边挪一步。';}
      else text='我暂时走不开，有话就在这儿说吧。';
    }else if(residentsAI.topic(q)==='pressure')text='别逼我。有话好好说。';
    else if(key&&/上次|刚才|那晚|之前|还记得|证词/.test(q))text=sharedStories[key][1];
    return {text,move,version:'npc-1',speaker:id,model:'local',attempt:0};
  }
  const messages={recall:'回想上次交谈',movement:'留在原处或继续原有安排',limit:'请稍后再试，今日额度可能已用完',login:'在线对话需在正式网页版登录',unconfigured:'在线服务尚未开启',
    authentication:'模型服务密钥验证失败',permission:'模型服务权限不足',balance:'模型服务余额不足',
    model:'模型暂不可用',format:'模型请求格式有误',busy:'模型服务繁忙',timeout:'模型响应超时',
    refresh:'请刷新网页后再试',storage:'存档服务暂不可用',stale:'请等待存档同步',review:'本轮未通过复核',offline:'离线',unavailable:'暂时无法连线'};
  function valid(c){
    return chat===c&&c.area===area&&c.minute===state.clock.minute&&liveSession===c.session&&liveSession.w.dialog===c.dialog&&open&&!onTitle&&!cinematic;
  }
  function story(c,command,online=false){
    if(!c||!valid(c))return false;
    const text=liveInput({type:'story',speaker:c.id,minute:c.minute,area:c.area,...command,online});
    if(!text)return false;
    c.last=null;c.history=[];input.value='';
    c.dialog=c.session.w.dialog;
    if(!c.dialog){
      if(typeof showScene==='function')showScene(c.name,text,[],false,c.id);
      else stop();
      return true;
    }
    status.textContent=(online?'在线 · 已复核　':command.mode==='offer'?'本地委托　':'')+
      ({offer:'直接说出是否愿意帮忙。',accept:'已记入行囊与委托。',report:'回报须有亲历或证据。',give:'物品归属已核对。',decline:'已婉拒。'}[command.mode]??'可继续交谈，或询问有什么需要帮忙。');
    finishWriting();writeStory(text);form.closest('.dialogPaper').scrollTop=0;
    if(typeof render==='function')render();
    return true;
  }
  async function finale(){
    if(!cloud?.ready())return;
    const controller=endingRequest=new AbortController(),timer=setTimeout(()=>controller.abort(),16500);
    try{
      const aborted=new Promise(resolve=>controller.signal.addEventListener('abort',()=>resolve(null),{once:true}));
      const result=await Promise.race([aborted,cloud.ask('离镇',[],controller.signal,undefined,undefined,'end')]);
      return !controller.signal.aborted&&result?.finale||undefined;
    }catch{return;}
    finally{clearTimeout(timer);if(endingRequest===controller)endingRequest=null;}
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const c=chat,q=input.value.trim();
    if(!c||!valid(c)||!q||q.length>160||c.pending||pauseStart!==null)return;
    finishWriting();c.cancelled=false;
    const controller=c.pending=new AbortController();
    const timeout=new Promise(resolve=>{
      controller.signal.addEventListener('abort',()=>resolve({error:'unavailable'}),{once:true});
    });
    const timer=setTimeout(()=>controller.abort(),18500);
    send.disabled=true;input.readOnly=true;
    const id=c.id,ron=id==='ron',topic=residentsAI.topic(q),w=c.session.w;
    const recall=/^(?:你还|还|你)?记得(?:我吗|我么|我是谁吗|(?:咱们|我们)?(?:上次|上回)(?:说|谈|聊|见面).{0,6}(?:吗|么|什么|过啥))[吗么？?。]*$/.test(q)&&!!state.life;
    if(c.last?.q===q&&c.last.reusable){
      clearTimeout(timer);c.pending=null;send.disabled=false;input.readOnly=false;input.value='';
      status.textContent=c.last.status+'（重复提问，沿用上句）';
      finishWriting();writeStory(c.last.text);return;
    }
    const script=state.arc&&!recall?director.intent(w,q):null;
    if(script&&script.mode!=='offer'){
      clearTimeout(timer);c.pending=null;send.disabled=false;input.readOnly=false;
      story(c,script);return;
    }
    const online=!recall&&!!cloud?.ready();
    status.textContent=c.name+(online?'在斟酌措辞……':'想了想……');
    const intent=ron?ronMotion.plan(w,q):residentsAI.offer(w,id,q);
    let d,reason=online?'unavailable':'login';
    try{
      if(online){
        d=await Promise.race([timeout,cloud.ask(q,c.history,controller.signal,intent,state.life?id:undefined,script?.mode)]);
        if(d?.error){reason=d.error;d=null;}
      }
    }catch{reason='unavailable';}
    finally{clearTimeout(timer);}
    if(!valid(c)){if(chat===c)stop();return;}
    c.pending=null;send.disabled=false;input.readOnly=false;
    if(document.hidden||pauseStart!==null||c.cancelled){
      status.textContent='这轮交谈已中止，可以重新发送。';return;
    }
    if(controller.signal.aborted)d=null;
    if(script){
      const ok=d?.speaker===id&&storyCore.legal(script.context,d.plan);
      story(c,{mode:'offer',plan:ok?d.plan:storyCore.fallback(script.context)},!!ok);return;
    }
    const apply=(a,review)=>liveInput({type:ron?'ronReply':'npcReply',speaker:ron?undefined:a.speaker,
      preference:state.life?residentsAI.preference(q):undefined,topic:state.life&&!recall?topic:undefined,area,minute:state.clock.minute,version:a.version,
      model:a.model,attempt:a.attempt,text:a.text,move:a.move,review});
    const now=ron?ronMotion.plan(w,q):residentsAI.offer(w,id,q);
    const conflict=d&&(typeof d.text!=='string'||(ron?
      ronMotion.conflict(now,d.text,d.move,area)||d.move!=='stay'&&!ronDecision.target(w,d.move):
      d.speaker!==id||d.version!=='npc-1'||residentConflict(d,now,q)));
    if(conflict)reason='movement';
    const approved=d&&!conflict&&apply(d,'passed');
    if(!approved){
      if(recall)reason='recall';
      d=ron?fallback(q,now,conflict||reason==='review'):residentReply(c,now,q,conflict||reason==='review');
      if(recall){d.text=residentsAI.recall(state,id);d.move='stay';}
      if(!apply(d,reason)){stop();return;}
    }
    if(approved){
      c.history.push({question:q,reply:d.text});
      if(c.history.length>3)c.history.shift();
    }
    input.value='';
    status.textContent=approved?'在线 · 已复核　继续说，或结束交谈。':'本地回应 · '+(messages[reason]??messages.unavailable);
    c.last={q,text:d.text,status:status.textContent,reusable:approved||recall};
    finishWriting();writeStory(d.text);
    form.closest('.dialogPaper').scrollTop=0;
  };
  input.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    if(e.key==='Escape'){e.preventDefault();input.blur();}
    if(e.key==='Enter'){e.preventDefault();if(!e.repeat)form.requestSubmit();}
  };
  function cancel(){
    endingRequest?.abort();
    if(chat?.pending){chat.cancelled=true;chat.pending.abort();}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
  return {begin,stop,cancel,finale,connected:()=>!!cloud?.ready(),skipFinale:()=>endingRequest?.abort(),busy:()=>!!chat?.pending,give:key=>!chat?.pending&&story(chat,{mode:'give',key}),connect:adapter=>{cloud=adapter;}};
})();
