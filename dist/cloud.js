(() => {
  if(!/^https?:$/.test(location.protocol)||!window.supabase)return;
  const client=window.supabase.createClient('https://nwzmwrgedjufehtdirte.supabase.co','sb_publishable_hg_4mqnDhNuDdzfZ0gI7VQ_L33Mf7Jv',{
    auth:{storageKey:'ashford-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}
  });
  const dialog=$('accountDialog'), entry=$('accountButton'), pause=$('pauseCloud');
  const form=$('authForm'), message=$('accountMessage'), options=$('cloudAccount');
  const fields='revision,updated_at,payload';
  const server=()=>client.from('ashford_saves');
  let player=null, mode='login',authBusy=false,sessionUser=null,recover=false;
  const guest=()=>({format:1,journey:readGuest()||fresh(),endings:readEndings()});
  const hasData=p=>p&&(p.journey.begun||p.journey.phase||p.journey.notes?.length||p.endings.length);
  function valid(p){
    const s=p?.journey;
    return p?.format===1&&s&&Number.isInteger(s.phase)&&times[s.phase]&&Object.hasOwn(places,s.place)
      &&s.flags&&typeof s.flags==='object'&&Array.isArray(s.notes)&&s.notes.every(n=>typeof n==='string')
      &&Array.isArray(s.loot)&&typeof s.story==='string'&&Array.isArray(p.endings)
      &&p.endings.every(e=>e&&typeof e.title==='string'&&typeof e.story==='string'&&Array.isArray(e.loot));
  }
  function describe(p){
    if(!hasData(p))return '尚无进度';
    const s=p.journey;
    return (s.phase===4?'已通关':times[s.phase]+' '+clockText(restoreClock(s).clock.minute)+' · '+(areaName[s.area]||'灰渡镇'))+
      '　见闻 '+s.notes.length+' · 结局 '+p.endings.length;
  }
  function say(text,warn=false){
    message.textContent=text;
    message.dataset.warn=String(warn);
  }
  function status(text,warning=false){
    const label=player?text:'登录 · 云存档';
    entry.textContent=label;
    pause.textContent=player?text+'　·　同步':'游客存档 · 返回标题登录';
    pause.disabled=!player||!!player.busy;
    entry.dataset.warn=pause.dataset.warn=String(warning);
    $('syncNow').disabled=!!player?.busy;
    $('syncNow').hidden=!!player?.choice;
    if(player&&!recover)say(text,warning);
  }
  function showDialog(){
    if(!dialog.open)dialog.showModal();
  }
  function authMode(next){
    mode=next;
    const reset=mode==='reset',forgot=mode==='forgot';
    const title={login:'登录',signup:'注册',forgot:'发送重置邮件',reset:'保存新密码'}[mode];
    form.hidden=!!player&&!reset;
    options.hidden=!form.hidden;
    $('accountHeading').textContent=options.hidden?'旅行者账号':'云存档';
    $('accountWho').textContent=options.hidden?(reset?'设置新密码':forgot?'请输入注册邮箱。':'游客可直接游玩。登录后跨设备同步进度和异闻录。'):player.email;
    $('authPassword').value='';
    $('authPassword').autocomplete=mode==='login'?'current-password':'new-password';
    $('authPassword').minLength=mode==='login'?6:8;
    $('authPassword').placeholder=mode==='login'?'请输入密码':'至少 8 位';
    $('passwordRow').hidden=$('authPassword').disabled=forgot;
    $('emailRow').hidden=$('authEmail').disabled=reset;
    $('authSubmit').textContent=title;
    $('changeAuth').textContent=reset?'取消重置':mode==='login'?'注册账号':'返回登录';
    $('changeAuth').hidden=false;
    $('forgot').hidden=mode!=='login';
    say('');
  }
  function authError(error){
    return ({
      invalid_credentials:'邮箱或密码错误，请重新输入。',
      email_not_confirmed:'邮箱尚未验证，请先打开确认邮件。',
      weak_password:'请使用更强的密码。',
      user_already_exists:'该邮箱已注册，请直接登录。',
      signup_disabled:'当前未开放注册。',
      email_address_not_authorized:'邮件服务暂未开放给该地址，请联系游戏管理员。',
      over_email_send_rate_limit:'邮件发送次数已达上限，请稍后再试。',
      over_request_rate_limit:'请求过于频繁，请稍后再试。',
      otp_expired:'邮件链接已过期，请重新申请。'
    })[error.code]||'请求未成功，请检查网络或稍后重试。';
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    if(authBusy)return;
    authBusy=true;
    for(const b of form.querySelectorAll('button'))b.disabled=true;
    const email=$('authEmail').value.trim(),password=$('authPassword').value,request=mode;
    const redirect=location.origin+location.pathname;
    say('正在连接…');
    try{
      let result;
      if(request==='reset')result=await client.auth.updateUser({password});
      else if(request==='forgot')result=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect});
      else if(request==='signup')result=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect}});
      else result=await client.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      $('authPassword').value='';
      if(request==='reset'){recover=false;authMode('login');say('密码已更新。');}
      else if(request==='forgot'||(request==='signup'&&!result.data.session)){
        authMode('login');
        say(request==='forgot'?'请查看邮箱中的密码重置链接。':'请在邮箱中确认注册，再回来登录。');
      }
    }catch(error){say(authError(error),true);}
    finally{
      authBusy=false;
      for(const b of form.querySelectorAll('button'))b.disabled=false;
    }
  };
  $('changeAuth').onclick=()=>{
    recover=false;
    authMode(mode==='login'?'signup':'login');
  };
  $('forgot').onclick=()=>authMode('forgot');
$('closeAccount').onclick=()=>dialog.close();
  dialog.onclose=()=>{$('authPassword').value='';};
  entry.onclick=showDialog;
  for(const id of ['newGame','continueGame','endingButton']){
    $(id).addEventListener('click',event=>{
      if(!player?.choice&&!recover&&!(player?.busy&&!player.checked))return;
      event.preventDefault();event.stopImmediatePropagation();showDialog();
    },true);
  }
  $('signOut').onclick=async()=>{
    if(!player)return;
    const current=player;
    if(player.dirty&&!await askInGame('退出账号？','还有进度未同步。\n退出后，进度会保留在本机的当前账号下。','退出账号'))return;
    if(current!==player)return;
    const {error}=await client.auth.signOut({scope:'local'});
    if(error)say('退出失败，请检查网络。',true);
  };
  function restore(data){
    clearTimeout(saveTimer);
    restoreJourney(data?.journey?structuredClone(data.journey):null);
    unlocked.splice(0,unlocked.length,...(data?.endings||[]));
    $('continueGame').disabled=!hasJourney();
  }
  function cache(p){
    try{
      localStorage.setItem(p.key,JSON.stringify({data:p.data,dirty:p.dirty,revision:p.revision}));
      return true;
    }catch{return false;}
  }
  // Keep each browser's last known revision in memory, so an old tab can
  // never silently overwrite an upload made by another device or tab.
  function save(p,journey,endings){
    if(player!==p||!journey.begun&&journey.phase===0&&!journey.notes.length)return;
    const data={format:1,journey,endings};
    const encoded=JSON.stringify(data);
    if(encoded===p.last)return;
    p.data=JSON.parse(encoded);p.last=encoded;p.dirty=true;
    const stored=cache(p);
    if(p.choice){status('存档冲突 · 回标题处理',true);return;}
    if(!stored)status('本机空间不足',true);
    else status(navigator.onLine?'等待同步':'离线 · 已存本机');
    schedule(p);
  }
  function schedule(p){
    if(p.timer||p.busy||p.choice)return;
    p.timer=setTimeout(()=>{p.timer=null;void sync(p);},2200);
  }
  function choose(p,row,fromGuest){
    p.choice={row,fromGuest};
    const candidate=fromGuest?guest():p.data;
    $('saveChoice').hidden=false;
    $('chooseServer').textContent=row?'读取云端\n'+describe(row.payload)+'\n'+new Date(row.updated_at).toLocaleString('zh-CN'):'新建空白账号存档';
    $('chooseLocal').disabled=!candidate;
    $('chooseLocal').textContent=(fromGuest?'复制游客进度到账号':'使用本机进度')+'\n'+describe(candidate);
    $('choiceHint').textContent=(row?'选择本机会替换云端旅程，已解锁结局将合并。':'')+(fromGuest?'原游客存档会保留。':'');
    status(onTitle?'请选择存档':'存档冲突 · 回标题处理',true);
    if(onTitle&&!recover)showDialog();
  }
  function merge(data,other){
    const endings=[...data.endings];
    for(const e of other?.endings||[])if(!endings.some(x=>x.title===e.title&&x.story===e.story))endings.push(e);
    return {...data,endings};
  }
  function resolveChoice(local){
    const p=player;
    if(!p?.choice||!onTitle)return;
    const {row,fromGuest}=p.choice;
    const candidate=fromGuest?guest():p.data;
    const base=row?.payload;
    const data=local?merge(candidate,base):fromGuest?base:merge(base||{format:1,journey:fresh(),endings:[]},candidate);
    p.choice=null;$('saveChoice').hidden=true;
    p.revision=row?.revision||0;p.data=data||null;p.last=JSON.stringify(p.data);
    p.dirty=local||!!(base&&p.data.endings.length>base.endings.length);
    restore(p.data);cache(p);
    if(p.dirty)void sync(p);
    else status(row?'已读取云存档':'已登录 · 新旅程');
  }
  $('chooseServer').onclick=()=>resolveChoice(false);
  $('chooseLocal').onclick=()=>resolveChoice(true);
  async function queryRow(p){
    const {data,error}=await server().select(fields).eq('user_id',p.id).maybeSingle();
    if(error)throw error;
    if(data&&(!valid(data.payload)||!Number.isSafeInteger(data.revision)))throw Error('incompatible');
    return data;
  }
  async function sync(p,check=false){
    if(!p||p!==player||p.busy||p.choice||sessionUser?.id!==p.id)return;
    clearTimeout(p.timer);p.timer=null;
    if(!navigator.onLine){status('离线 · 等待联网',true);return;}
    p.busy=true;status('同步中…');
    let ok=false;
    try{
      if(check||!p.checked){
        const row=await queryRow(p);
        if(player!==p)return;
        p.checked=true;
        const rev=row?.revision||0;
        if(p.first&&hasData(guest())&&!p.data&&onTitle){
          p.first=false;choose(p,row,true);return;
        }
        p.first=false;
        if(rev!==p.revision||row&&!p.data){
          if(p.dirty||!onTitle||!row){choose(p,row,false);return;}
          p.data=row.payload;p.revision=rev;p.last=JSON.stringify(p.data);
          restore(p.data);cache(p);
        }else if(!p.dirty)cache(p);
      }
      if(p.dirty){
        const payload=p.data;
        const request=p.revision
          ?server().update({payload}).eq('user_id',p.id).eq('revision',p.revision)
          :server().insert({user_id:p.id,payload});
        const {data,error}=await request.select('revision').maybeSingle();
        if(player!==p)return;
        if(error&&error.code!=='23505')throw error;
        if(!data){
          const row=await queryRow(p);
          if(player===p)choose(p,row,false);
          return;
        }
        p.revision=data.revision;p.dirty=p.data!==payload;
        cache(p);
      }
      ok=true;
      status(p.dirty?'等待同步':p.revision?'云端已同步':'已登录 · 新旅程');
    }catch(error){
      if(player===p)status(error.message==='incompatible'?'存档版本不兼容':'同步失败 · 点击重试',true);
    }finally{
      p.busy=false;
      if(player===p){
        $('syncNow').disabled=false;pause.disabled=false;
        if(ok&&p.dirty)schedule(p);
      }
    }
  }
  ronChat.connect({
    ready:()=>!!player&&player.id===sessionUser?.id&&!recover,
    async ask(question,history,signal,intent,speaker,direct){
      const p=player;
      if(!navigator.onLine)return {error:'offline'};
      if(!p||p.choice||p.id!==sessionUser?.id)return {error:'login'};
      // Bind the turn to the save made when the conversation opened.
      for(let i=0;i<40&&p.busy&&!signal.aborted;i++)await new Promise(done=>setTimeout(done,50));
      if(p.dirty&&!signal.aborted)await sync(p);
      const current=()=>player===p&&sessionUser?.id===p.id&&!p.dirty&&!p.busy&&!p.choice&&p.revision&&!signal.aborted;
      if(!current())return {error:'stale'};
      const revision=p.revision;
      const {data,error}=await client.functions.invoke('ron',{body:{provider:'deepseek',question,history,revision,intent,speaker,direct},signal});
      if(!current()||revision!==p.revision)return {error:'stale'};
      if(error)return await error.context?.json?.().catch(()=>null)??{error:'unavailable'};
      return data;
    }
  });
  function accountChanged(){
    if(!onTitle||$('journal').open)return;
    if((player?.id||null)===(sessionUser?.id||null)){
      if(player?.choice)choose(player,player.choice.row,player.choice.fromGuest);
      else if(player?.dirty)void sync(player);
      return;
    }
    clearTimeout(player?.timer);
    player=null;accountSave=null;$('saveChoice').hidden=true;
    if(!sessionUser){
      restore(guest());authMode('login');status('');return;
    }
    const id=sessionUser.id,slot='ashford-cloud-v1:'+id;
    let local;
    try{local=JSON.parse(localStorage.getItem(slot));}catch{}
    if(local?.data&&!valid(local.data))local=null;
    const p=player={id,key:slot,email:sessionUser.email,revision:local?.revision||0,
      dirty:!!local?.dirty,data:local?.data||null,first:!local,last:JSON.stringify(local?.data||null)};
    accountSave=(journey,endings)=>save(p,journey,endings);
    restore(p.data);authMode(recover?'reset':'login');
    if(recover)showDialog();
    void sync(p,true);
  }
  function manual(){
    if(player?.choice){if(onTitle)showDialog();else status('请回标题选择存档',true);return;}
    if(!onTitle&&!cinematic)saveJourney();
    void sync(player,true);
  }
  pause.onclick=$('syncNow').onclick=manual;
  window.addEventListener('online',()=>sync(player,true));
  window.addEventListener('ashford:title',accountChanged);
  $('journal').addEventListener('close',accountChanged);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!onTitle&&!cinematic){saveJourney();void sync(player);}
    else if(!document.hidden&&onTitle)void sync(player,true);
  });
  entry.hidden=pause.hidden=false;
  authMode('login');status('');
  client.auth.onAuthStateChange((event,session)=>{
    if(sessionUser?.id!==session?.user?.id)ronChat.stop();
    sessionUser=session?.user||null;
    if(event==='PASSWORD_RECOVERY')recover=true;
    if(!sessionUser)recover=false;
    setTimeout(()=>{
      if(!onTitle&&player?.id!==sessionUser?.id){status('账号已变化 · 请回标题',true);return;}
      accountChanged();
      if(recover&&onTitle&&player){authMode('reset');showDialog();}
    },0);
  });
})();
