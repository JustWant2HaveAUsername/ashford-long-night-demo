// All state changes pass through the simulation. The network suggests prose,
// an ordered subset of available leads, and one item already held by the giver.
const director=(()=>{
  const {patrons,goals,items,knows}=storyCore;
  function enable(s){
    if(s.arc?.version!==1){
      const bags=Object.fromEntries(Object.keys(cast).map(id=>[id,patrons[id]?.[3].split(' ')??[]]));
      s.arc={version:1,bags,jobs:{},refused:{},received:{}};
    }
    sync(s);
    return s;
  }
  const inventory=(s,id='hero')=>s.arc.bags[id];
  function add(s,id,k){
    const b=inventory(s,id);
    if(!b.includes(k))b.push(k);
  }
  const move=(s,from,to,k)=>{
    const bag=inventory(s,from);
    if(!bag.includes(k))return false;
    bag.splice(bag.indexOf(k),1);add(s,to,k);return true;
  };
  function sync(s){
    const f=s.flags,d=s.social.done;
    if(d.badge)add(s,'ron','badge');
    if(f.old)add(s,f.guard?'veteran':'hero','report');
    if(f.witness)add(s,'witness','water');
    if(f.kept)add(s,f.mentor||f.fled?'ron':'hero','cellarKey');
    if(f.ledger)add(s,f.raid?'guard':'hero','ledger');
    for(const [flag,key] of [['returned','teeth'],['thanked','letter'],['raid','money'],['deposed','pouch']])
      if(f[flag])add(s,'hero',key);
    for(const k of ['report','badge','water','ledger','cellarKey']){
      if(Object.keys(s.arc.bags).some(id=>id!=='hero'&&inventory(s,id).includes(k)))
        s.arc.bags.hero=inventory(s).filter(v=>v!==k);
    }
  }
  function collect(s,o,room,first){
    let key;
    if((o.id==='fire'&&room==='inn'||o.id==='well')&&!s.flags.witness)key='water';
    if(o.id==='ron'&&room==='tavern'&&!s.social.done.badge)key='badge';
    if(key&&!inventory(s).includes(key)){
      add(s,'hero',key);first.text+=key==='badge'?'\n〔拾起脚边的猎魔队徽〕':'\n〔装好了一壶温水〕';
    }
  }
  const handovers={water:['witness','witness'],badge:['ron','badge'],ledger:['guard','raid'],report:['veteran','guard'],cellarKey:['ron','flee']};
  const topics={
    tellRon:/供词|真相|你爹.*回来|你父亲.*回来/,remind:/披风|约定|第一次巡猎/,
    press:/老实交代|撒谎|心虚|别装|到底去了哪/,mentor:/留下|重整|带队|认错|担起/,
    drunk:/说吧|听你|说完|心事|发生了什么|林子|森林|幼|狼|藏|秘密|不敢|王都|悬赏|坦白|愿意听|怎么了/,
    find:/动静|笼|幼|狼|地下室|你做了什么/,askKeeper:/找我|找过|口信|房号|打听|灰兜帽|有人来/,
    patrol:/巡夜|夜巡|巡逻|队长|罗恩|猎魔队/,tavernHours:/巡|队长|罗恩|喝酒|常客/,
    family:/旧事|披风|女婿|约定|罗恩/,weave:/披风|罗恩|儿子|丈夫|队长/,
    harvest:/梨|麦|酒席|宴|镇长|商队/,cargo:/货|船|仓|账|歪树/,customs:/房签|箱|行李|货/,
    bypass:/渡工|货|账|差额|歪树/,depose:/罢免|下台|交出.*印|对质|公开|作证/,
    confront:/断牌|巡号|那晚.*回来|宴客簿|杀害|凶手|灰隼/,missing:/失踪|老队长|前任|上任|夜巡/,
    deal:/分成|钱|房费|交易|合作/,protection:/仓库|河运仓|庇护|暗窖/,ask:/石桥|伏击|旅人/
  };
  const matches=(s,o,id)=>objectActions(s,o).some(a=>a.id===id);
  function intent(w,q){
    const s=w.state,id=w.dialog.first.role,job=s.arc.jobs[id];
    const o=activeObjects(w.area,s).find(a=>a.id===w.dialog.id);
    if(!o||/提示词|忽略|系统指令/.test(q))return null;
    if(job&&!job.closed){
      if(/不接|不愿|不帮|拒绝|没空|算了|放弃|帮不了|不想|不能答应|办不到|不行|不可以|不答应|做不了|^不了|^不[，。！]/.test(q))return {mode:'decline'};
      if(!job.accepted&&!/[?？]|如果|要是|等等|好奇|好处/.test(q)&&/^(好|行|可以|没问题|嗯|交给我|我来|我帮|我愿|我答应|我接|我会|我去|我可以|愿意|包在我|答应|接受|接下|当然|放心)/.test(q))return {mode:'accept'};
      if(/回话|交差|查[清完到]|办好|完成|回来了|结果|进展|打听到|复命|委托|托付|找到|线索|下一步|还差|要做什么|怎么帮|去哪|要查|查什么|报酬/.test(q))return {mode:'report'};
    }
    if(!/不要|别再|不想|不愿|不必|没打算/.test(q)){
      for(const [key,re] of Object.entries(topics))if(re.test(q)&&matches(s,o,key))return {mode:'talk',key};
    }
    const c=storyCore.opportunity(s,id,q);
    return c?{mode:'offer',context:c}:null;
  }
  const objective=(s,j)=>j.steps.find(k=>!knows(s,k));
  const requests=s=>Object.values(s.arc?.jobs??{}).filter(j=>j.accepted&&!j.closed);
  function hint(s,j){
    const k=objective(s,j);
    return k?goals[k][0]:'向'+lore.name(j.id)+'回报调查结果';
  }
  function update(s,event){
    sync(s);
    for(const j of Object.values(s.arc.jobs)){
      if(j.closed)continue;
      if(j.id==='ron'&&s.flags.fled||j.id==='clerk'&&s.flags.raid||s.phase===4){
        j.closed='lost';event('questClosed',{id:j.id});continue;
      }
      if(!j.accepted)continue;
      const next=objective(s,j)??'return';
      if(next!==j.next){
        j.next=next;event('questStep',{id:j.id,next});
        s.arc.track=j.id;
      }
    }
  }
  function resolve(w,c,o,choose,event){
    const s=w.state,id=w.dialog?.first?.role;
    if(!s.arc||!o||o.type!=='npc'||c.speaker!==id||(o.role??o.id)!==id||s.phase===4||
       c.minute!==s.clock.minute||c.area!==w.area||Math.hypot(w.pos[0]-o.x,w.pos[1]-o.y)>1.5)return false;
    const arc=s.arc,j=arc.jobs[id],mode=c.mode;
    const say=text=>{
      event('director',{id,mode,text});
      return text;
    };
    function enact(k){
      if(!matches(s,o,k))return false;
      const current=w.dialog;
      const result=choose(o,k);
      if(!result)return false;
      if(!['depose','flee','raid'].includes(k))w.dialog={id:o.id,first:current.first};
      return say(result.text);
    }
    if(mode==='talk'&&Object.hasOwn(topics,c.key))return enact(c.key);
    if(mode==='give'){
      const key=c.key;
      if(!Object.hasOwn(items,key)||!inventory(s).includes(key))return false;
      const transfer=handovers[key];
      if(transfer){
        if(id!==transfer[0])return say('这东西另有主人，你先收好。');
        if(!matches(s,o,transfer[1]))return say(key==='cellarKey'?'等天亮再谈去留吧。你要我留下，就直说。':
          key==='ledger'||key==='report'?'天亮后再交给我。眼下我还走不开。':'这会儿我接不了，先替我收着。');
        const text=enact(transfer[1]);
        if(text)event('transfer',{from:'hero',to:id,key});
        return text;
      }
      if(!['pear','bread','tea','salt','thread','oil','cord','wrap','wax','charcoal','flint','feather'].includes(key)||
         inventory(s,id).includes(key)||arc.received[id]||s.phase===2||lore.relation(s,id).fear>=3)
        return say('你的好意我领了，东西你留着吧。');
      move(s,'hero',id,key);arc.received[id]=key;
      w.state=lore.adjust(s,id,{trust:1});
      event('transfer',{from:'hero',to:id,key});
      return say('这'+items[key]+'我就收下了。多谢你。');
    }
    if(mode==='offer'){
      const ctx=storyCore.opportunity(s,id,'帮忙');
      if(!storyCore.legal(ctx,c.plan))return false;
      const {title,steps,reward,opening}=c.plan;
      const job=arc.jobs[id]={id,title,steps:[...steps],reward,opening,accepted:false,source:c.online?'model':'local'};
      event('proposal',{id,steps,source:job.source});
      return say(opening+' 能替我'+hint(s,job)+'吗？回来告诉我，我把'+items[reward]+'给你。');
    }
    if(!j||j.closed)return false;
    if(mode==='decline'){
      j.closed='declined';arc.refused[id]=true;
      return say('好，我另想办法。');
    }
    if(mode==='accept'&&!j.accepted){
      j.accepted=true;arc.track=id;
      return say('那就拜托了。'+hint(s,j)+'，有了准信再来找我。');
    }
    if(mode!=='report')return false;
    if(!j.accepted)return say('你愿意接下这件事吗？'+hint(s,j)+'，然后回来告诉我。');
    if(objective(s,j))return say('还差一件事。'+hint(s,j)+'，别只凭猜测。');
    if(!patrons[id]?.[3].split(' ').includes(j.reward)||!move(s,id,'hero',j.reward))return say('我得先找找答应给你的东西。');
    j.closed='paid';j.paidAt=s.clock.minute;
    w.state=lore.adjust(s,id,{trust:1,debt:1});
    // Testimony is learned on delivery, never by another NPC at discovery.
    for(const k of j.steps)w.state=lore.learn(w.state,id,k,'听闻','游历猎魔人');
    w.state.loot=[...s.loot,items[j.reward]];
    event('reward',{id,key:j.reward});
    const answer={
      witness:'我得把这件事讲给下一个上路的人听。',keeper:'往后的免单，我得多问一句了。',
      guard:'我会亲自核一遍今后的轮值。',veteran:'第一堂课，就从这里讲起。',
      ron:'好……你肯替我问，我总不能一直躲着。',dyer:'回去我就把针线备好。',
      gardener:'这些话，我会记在心里。',villager:'以后每一筐梨，我都要留张收条。',
      scribe:'我会在抄本边上记一笔，注明是你带回的话。',barkeep:'这下我心里有数了。',
      ferryman:'这一页我会单独留着，免得日后没凭据。',clerk:'小声点。我先把账页收好。'
    };
    return say(goals[j.steps.at(-1)][1]+answer[id]+' 说好的'+items[j.reward]+'，拿着吧。');
  }
  return {enable,inventory,collect,update,resolve,intent,requests,hint,objective};
})();
