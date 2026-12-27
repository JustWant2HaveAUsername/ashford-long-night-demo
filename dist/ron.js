// The model can choose a named destination, never a script, arbitrary tile,
// quest flag or reward. Both live play and replay resolve the move locally.
const ronDecision=(()=>{
  const spots={tavern:{bar:[16,9],quiet:[20,12]},cellar:{stairs:[14,14],wall:[22,12]}};
  function target(w,move){
    const {area,state,pos}=w,a=travel.locate(state,'ron');
    const point=spots[area]?.[move];
    if(!Array.isArray(point)||!a||a.room!==area||state.phase>=2||a.job||a.step||a.paused||a.listening||a.leaving||
       state.clock.minute>=(area==='tavern'?1258:1438))return null;
    const avoid=(x,y)=>x===pos[0]&&y===pos[1]||travelReserved(state,area,x,y,'ron');
    const path=pathTo(area,[a.x,a.y],[point],state,avoid,['ron']);
    return path?.length?point:null;
  }
  function accept(w,c,event){
    if(w.dialog?.id!=='ron'||c.version!=='ron-1'||c.area!==w.area||c.minute!==w.state.clock.minute)return false;
    const a=travel.locate(w.state,'ron');
    if(!a||a.room!==w.area||Math.hypot(a.x-w.pos[0],a.y-w.pos[1])>1.5)return false;
    const {text,move}=c;
    if(typeof text!=='string'||!text.trim()||text.length>96||/[<>\u0000-\u001f]/.test(text)||
       !['stay','bar','quiet','stairs','wall'].includes(move))return false;
    // Earlier recordings aimed at the cloth tile and always resolved to stay.
    const allowed=move==='stay'||(move!=='wall'||c.spots===2)&&!!target(w,move);
    w.dialog.plan=allowed?move:'stay';
    event('ronReply',{version:c.version,model:c.model,review:c.review,attempt:c.attempt,
      text,proposed:move,decision:w.dialog.plan});
    return true;
  }
  function leave(w,event){
    const move=w.dialog?.plan;
    if(!move||move==='stay')return;
    const p=target(w,move);
    // A normal shift (priority 10) supersedes a casual movement.
    const token=p&&issueOrder(w,'ron',{x:p[0],y:p[1],priority:4},'dispatch');
    event('ronMove',{move,token:token||null,result:token?'accepted':'blocked'});
  }
  return {accept,leave,target};
})();

// Classify a request before drafting, then check the actual line before it
// reaches the screen. Question text stays out of simulation inputs and saves.
const ronMotion=(()=>{
  function location(s,room){
    if(/吧台|柜台/.test(s))return 'bar';
    if(/楼梯|台阶/.test(s))return 'stairs';
    if(/墙边|墙角|靠墙|墙根/.test(s))return 'wall';
    if(/桌|靠窗|窗边|换座|挪座/.test(s))return 'quiet';
    if(/安静|清静|僻静|人少|私下|借一步|不显眼/.test(s))return room==='cellar'?'wall':'quiet';
  }
  function request(q,room){
    let result;
    for(const s of q.split(/[，,。！；？?!]/)){
      if(/别(?:跟我|换了|过去|去|走|动|挪|换|到)|别再(?:走|换|去|动)|不去(?:吧台|楼梯|墙边)|不换桌|别过来|先停下|不用(?:陪|跟|过去|去|换|动)|不(?:必|去|换|挪|走)了|作罢|留在这|就在这|不算了|改主意了|不用动|别挪了|取消换/.test(s)){
        result='cancel';continue;
      }
      const to=location(s,room);
      if(to&&/换|陪|带我|咱|一起|挪|移步|去|走到|走向|靠到|往|到.{0,8}(?:坐|说|聊)|借一步|找个|坐吧|坐会|过来|靠墙说|改在|移到|靠边|私下聊|换到|能不能到|能到|去坐|咱俩|坐到|离开这|聊聊吧/.test(s)&&
        !/在哪|怎么去|怎么走|谁去|何时去|刚才|上次|昨天|自己去|你说过|去过|去了|有没有去|为什么去|为啥去|你常去|你平时去|^我去|哪天去/.test(s))result=to;
    }
    return result;
  }
  function plan(w,q){
    const to=request(q,w.area);
    if(!to||to==='cancel')return to;
    return ronDecision.target(w,to)?to:'blocked';
  }
  function classify(raw){
    const s=raw.normalize('NFKC').replace(/[\s\p{Cf}]/gu,'');
    if(/有什么事不能|不能在这儿说吗|不去吗|不行吗/.test(s))return 'unclear';
    if(/不行|不成|不去|不动|换桌倒不用|还是站这|习惯待在这|别去|不挪|不坐|不换|不能|不陪|不跟|不想|没法|去不了|换不了|走不开(?!太久)|走不了|走不掉|免了|算了|下次吧|改天|你自己|你去吧|我留|留在|我待这|就[在坐]这|在这儿说|就在原地|我哪儿也不|我没答应|我没应|先不|^不了[,。]|不用换/.test(s))return 'decline';
    if(/要是|如果|除非|只要|等.+(?:再|才)|先告诉我.{1,6}再|答应我.{1,6}再|先.{1,14}(?:再说|才去|再去|再换)|说完再决定|看情况/.test(s))return 'conditional';
    if(/(?:行|好|可以|成)(?:吗|不行|不好|么|[?？])|凭什么|干嘛非|为什么非/.test(s))return 'unclear';
    if(/(?:^|[,.!?…。，！？]|换桌|换座|过去|靠窗|那桌|那张|那儿|楼梯口|墙边|倒是|也|桌)(?:嗯|那就|倒是|倒也)?(?:行|好|成|可以|没问题|走)(?:吧|啊|呀|的|了)?(?:[,.!?…。，！？]|$)|小桌就小桌|去呗|吧台就吧台|就坐那|就换|坐过去|换过去|挪过去|走吧|跟我来|我跟你|我陪你|我带你|一起去|我去吧台|靠窗就靠窗|换个安静|咱们去|过去说|过去吧|我去墙边|去楼梯口说|去吧台说|我在那边等你|咱们换|去那桌|跟你过去|我这就去|去那边说|我坐一会/.test(s))return 'accept';
    return 'unclear';
  }
  function conflict(intent,text,move,room){
    const kind=classify(text);
    if(intent==='cancel')return move!=='stay'||kind==='accept'&&!/不动|不去|不换|留下|留这|原地|这儿|这里/.test(text);
    if(move==='stay')return kind==='accept'&&(!!intent||/换桌|走吧|坐过去|挪过去|换过去|我去吧台|我跟你过去/.test(text));
    if((intent&&intent!==move)||kind==='decline'||kind==='conditional')return true;
    // A previous destination can be mentioned before the new agreement.
    const named=location(text.split(/(?:刚才|之前).{0,24}?[。！？]/).at(-1),room);
    return !!(named&&named!==move)||(!!intent&&kind!=='accept');
  }
  function line(move){
    return {quiet:'小点声。行，咱们去那张安静的桌子。',bar:'成，去吧台说。我可只喝一杯。',wall:'行，咱们靠墙说，别太大声。',stairs:'好，去楼梯口说。',cancel:'那就不挪了，在这儿说吧。',stay:'我先不挪了。有什么话，就在这儿说吧。'}[move];
  }
  return {request,plan,classify,conflict,line};
})();
