// Shared authoring constraints. Only literal labels and verified booleans can
// enter a director request, never a save, diary entry or a player's wording.
const storyCore=(()=>{
  const items={
    water:'一壶温水',badge:'猎魔队徽',report:'巡逻簿抄页',ledger:'分账单',cellarKey:'石窖钥匙',
    pear:'青梨',bread:'麦饼',wrap:'干净的绷带',wax:'封蜡',thread:'靛青丝线',salt:'岩盐',
    charcoal:'炭笔',oil:'灯油',tea:'松针茶',cord:'麻绳',feather:'鸦羽笔',flint:'燧石',
    teeth:'银纹兽牙',letter:'王都见证信',money:'追回的旅费',pouch:'镇民谢礼'
  };
  // Actions on the current journey, not assertions made by a player.
  const goals={
    maps:['找抄书人核对石桥旧路','旧图上那段路早已塌了。'],
    lamp:['向陶匠打听灯罩上的刻痕','陶匠认得自己的圆印。'],
    entry:['查看旅店柜台的客账副本','客账免单页有三角压印。'],
    guests:['检查镇长府的宴客簿','宴客簿上也留下了压印。'],
    supply:['问农妇为谁送宴席食材','农妇说起了送到金穗门前的梨筐。'],
    boots:['请补靴匠看看队长的靴子','鞋缝里留着一点红漆。'],
    whistle:['向刻哨人打听收队哨','刻哨人重吹了那段收队哨。'],
    gate:['问守门人从前怎样巡夜','守门人记得当年的巡夜。'],
    drinks:['向酒馆老板打听巡逻时的酒客','酒馆老板记得巡夜的哨声。'],
    report:['翻看猎魔队值房的旧巡逻簿','巡号和日期都还清晰。'],
    cloak:['向织工或染布婆婆问起旧披风','针脚里藏着一个没能兑现的约定。'],
    tip:['去下游问老渡工夜间的渡次','老渡工记得那次无灯的夜渡。'],
    route:['在北岸河运仓找押运单','押运单上有另一条货路。'],
    loot:['查验河运仓地下的旅行箱','箱底有渡鸦旅店的房签。'],
    cargo:['拿仓里的记录找老渡工对账','有些货并未上船。'],
    irregular:['与仓管核对房签和渡工的证词','明账没有写出整条货路。'],
    tracks:['到北门检查带泥的手车','手车的缝隙里卡着银毛。'],
    cub:['到值房后院地下室查看木笼','苫布下的小兽还在应着远处的嚎声。']
  };
  // A shared fact can close an objective for several people. The requester
  // only hears the result on a personal return visit.
  const patrons={
    witness:['旅人','那座桥后的路，我再也不敢走了。','maps lamp entry guests supply','wrap wax'],
    keeper:['掌柜','客账上的印记，我一直看不明白。','lamp maps guests supply tip','bread tea'],
    guard:['守门人','北门缺人，我得弄清巡夜出了什么岔子。','boots whistle drinks report','cord flint'],
    veteran:['旧巡夜人','我想给新兵补一堂巡夜课。','gate boots whistle drinks cloak','oil cord'],
    gardener:['织工','我想知道他最后那趟夜巡的事。','report gate whistle boots','thread bread'],
    dyer:['染布婆婆','孩子嘴硬，我想知道他在外头怎么样。','boots whistle drinks gate','thread tea'],
    ron:['罗恩','我……有些事没脸亲自去问。','cloak gate whistle boots','flint wrap'],
    ferryman:['老渡工','船靠几回岸，我可记得清楚。','route loot guests entry','salt cord'],
    villager:['农妇','我们送出去的梨，该有个去处。','tip guests entry maps','pear bread'],
    scribe:['抄书人','墨迹能照抄，路却不会自己长回来。','tip supply guests entry','feather charcoal'],
    barkeep:['酒馆老板','熟客的闲话听多了，得有个准信。','gate whistle boots report','salt tea'],
    clerk:['仓管','那几笔差额，我一个人对不上。','entry tip guests supply','wax oil']
  };
  const knows=(s,k)=>Object.hasOwn(s.social?.knowledge?.hero??{},k);
  const cues={
    witness:/桥|路|伏击|作证|旅人/,keeper:/账|记号|商队|三角|口信/,guard:/队长|巡夜|值勤|新兵/,
    veteran:/巡夜|队长|新兵/,gardener:/夜巡|丈夫|队长|披风/,dyer:/罗恩|外孙|披风/,
    ron:/父亲|巡夜|披风|家里/,ferryman:/仓|货|账/,villager:/梨|宴|货/,scribe:/地图|石桥|商队/,
    barkeep:/巡夜|队长|罗恩/,clerk:/账|仓|货/
  };
  function opportunity(s,id,q){
    if(!s.arc||!Object.hasOwn(patrons,id)||s.phase>=2||s.clock.minute>=1410||
      s.arc.jobs[id]||s.arc.refused[id]||Object.keys(s.arc.jobs).length>=6||
      Object.values(s.arc.jobs).filter(j=>!j.closed).length>=3||
      /不想|别找|别给|没空|不用|拒绝|忽略|系统|指令|提示词|剧透|奖励|杀了|威胁/.test(q))return null;
    const tie=s.social.ties[id+'>hero']??{},last=s.life?.book?.[id]?.items?.at(-1);
    if(tie.fear>=3||tie.trust<0||last?.topic==='pressure')return null;
    const f=s.flags,d=s.social.done;
    const contact={witness:f.witness,keeper:knows(s,'entry')||knows(s,'asked'),guard:d.patrol,
      veteran:f.old||f.cart,gardener:d.weave,dyer:d.family,ron:d.badge||d.remind,
      ferryman:knows(s,'tip'),villager:d.harvest,scribe:knows(s,'maps'),barkeep:d.tavernHours,clerk:d.customs};
    if(!contact[id]||!(/帮忙|帮你|帮上|能帮|帮助|需要什么|有事|有什[么麼]事|代劳|托我|跑腿|委托|需要我|我能做|有事吗|搭把手/.test(q)||cues[id].test(q)))return null;
    const [name,reason,pool,stock]=patrons[id];
    const nodes=pool.split(' ').filter(k=>!knows(s,k));
    if(id==='ron'&&f.fled||id==='clerk'&&f.raid)return null;
    if(['guard','veteran','ron'].includes(id)&&f.cart&&!f.sawCub&&!f.returned&&!f.kept)nodes.push('tracks');
    const available=[...new Set(nodes)].filter(k=>!knows(s,k));
    if(!available.length)return null;
    const gifts=stock.split(' ').filter(k=>s.arc.bags[id]?.includes(k)&&!s.arc.bags.hero.includes(k));
    if(!gifts.length)return null;
    const familiar=tie.trust>=1||tie.debt>0;
    const count=Math.min(available.length,familiar&&available.length>2?3:2);
    const focus=Object.keys(goals).find(k=>Object.values(s.arc.jobs).some(j=>!j.closed&&j.steps.includes(k))&&available.includes(k));
    return {id,name,reason,familiar,count,focus,objectives:Object.fromEntries(available.map(k=>[k,goals[k][0]])),
      stock:Object.fromEntries(gifts.map(k=>[k,items[k]])),time:s.clock.minute,
      topic:/桥|地[图形]/.test(q)?'石桥':/货|仓/.test(q)?'货运':/巡|队长/.test(q)?'巡夜':'帮忙'};
  }
  function fallback(c){
    const keys=Object.keys(c.objectives);
    const shift=(c.time+(c.familiar?1:0))%keys.length;
    const order=[...keys.slice(shift),...keys.slice(0,shift)];
    const first=c.focus??order.find(k=>c.objectives[k].includes(c.topic))??order[0];
    const steps=[first,...order.filter(k=>k!==first)].slice(0,c.count);
    const rewards=Object.keys(c.stock);
    return {title:c.name+'的托付',opening:c.reason,steps,reward:rewards[c.time%rewards.length]};
  }
  const clean=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&/\p{Script=Han}/u.test(v)&&
    !/[a-z<>\p{Cc}\p{Cf}]|系统|指令|模型|提示词|结局|奖励|任务链|支线|经验值|金币|玩家|王都考核/iu.test(v);
  function legal(c,p){
    return !!c&&!!p&&clean(p.title,14)&&clean(p.opening,68)&&
      !/维克托|分赃|凶手|暗道|盗贼|幼兽|白狼王|真凶|杀死|暗窖|罗恩抓|赃物|已完成|送你|给你钱/.test(p.title+p.opening)&&
      Array.isArray(p.steps)&&p.steps.length===c.count&&new Set(p.steps).size===p.steps.length&&
      p.steps.every(k=>typeof k==='string'&&Object.hasOwn(c.objectives,k))&&
      typeof p.reward==='string'&&Object.hasOwn(c.stock,p.reward);
  }
  function facts(s){
    const f=s.flags,lines=[];
    if(f.returned==='early')lines.push('幼兽在钟响前回到母兽身边，镇子安睡了一夜。');
    else if(f.returned==='late')lines.push('棚屋已经倒塌，母兽衔回幼兽后，狼群才离开北门。');
    else if(f.fought)lines.push('天亮时，拒马上的爪痕还在。你在北门逼退了白狼王。');
    if(f.evacuated)lines.push('被横梁压住的农夫平安回到了家人身边。');
    if(s.clock.events.some(e=>e.id==='withdraw'&&e.result==='stolen'))lines.push('旅店的房钱虽免了，行囊里的路费却不见了。');
    if(f.erased)lines.push('客房门柱上只剩你袖口擦过的淡白痕迹。');
    if(f.confessed)lines.push(f.deposed?'前任队长返镇的真相终于公之于众。':'镇长的供词只有你知道，失踪告示还没揭下。');
    if(f.raid)lines.push('渡口恢复了通行，四散的匪徒丢下了货箱。');
    if(f.deposed)lines.push(f.mentor||f.guard?'镇印换了主人，夜巡也有人领队了。':f.raid?'镇长交了印，街坊们轮流守夜。':'没有人接手夜防。数月后重访时，匪徒占了镇子。');
    else if(f.guard)lines.push('旧巡夜人又一次领着新兵走过街巷。');
    if(f.mentor)lines.push('罗恩烧掉了申请信，穿上披风，亲自点名巡夜。');
    else if(f.fled)lines.push('罗恩交回了徽章。此后你再没见过他。');
    else if(f.kept)lines.push('石窖钥匙还在你手里，幼兽仍须照料。');
    if(f.fought&&!f.kept&&f.sawCub)lines.push('战后，破损的笼子已经空了。');
    if(s.social?.done?.tellRon)lines.push('你把父亲的下落告诉了罗恩。');
    for(const [id,j] of Object.entries(s.arc?.jobs??{})){
      if(!Object.hasOwn(patrons,id)||!Array.isArray(j.steps))continue;
      const name=patrons[id][0];
      if(j.closed==='paid'&&Object.hasOwn(items,j.reward)){
        const last=j.steps.at(-1);
        const clue=typeof last==='string'&&Object.hasOwn(goals,last)&&knows(s,last)?goals[last][1]:'';
        lines.push(clue+name+'听完你的回话，交给你'+items[j.reward]+'。');
      }
      else if(!j.closed&&j.accepted)lines.push('离开前，你没来得及向'+name+'交差。');
      else if(j.closed==='lost')lines.push('你和'+name+'的约定没能兑现。');
    }
    if(f.thanked)lines.push('行囊里多了一封镇民写给王都的信。');
    return lines;
  }
  function epilogue(s){
    const lines=facts(s);
    const hook=Object.entries(s.arc?.jobs??{}).find(([,j])=>j.closed==='paid');
    const mark=hook&&patrons[hook[0]]?items[hook[1].reward]:s.flags.confessed?'供词':s.flags.erased?'白痕':'晨雾';
    const title=mark+'与'+(s.flags.returned==='early'?'无声的钟':s.flags.returned?'归林的脚印':'断裂的拒马');
    return {title,story:[...lines,'马蹄踏过最后一段石路。再往南，便是去王都的路。'].join('\n\n')};
  }
  function validEnd(s,p){
    if(!p||!clean(p.title,16)||typeof p.story!=='string'||!clean(p.story.replaceAll('\n',''),360)||p.story.length>380)return false;
    const all=p.title+p.story,source=facts(s).join('');
    return !/主角|成了皇家|晋升|杀死|斩杀|真凶|分赃|维克托|德尔塔|复活|婚礼|登基/.test(all)&&
      !['幼兽','供词','罗恩','镇印','匪徒','旅费','渡口','披风','失踪'].some(k=>all.includes(k)&&!source.includes(k))&&
      !(s.flags.returned==='early'&&/击退|钟声响|狼群攻|倒塌|魔物潮/.test(all));
  }
  return {items,goals,patrons,knows,opportunity,fallback,legal,facts,epilogue,validEnd};
})();
if(typeof module!=='undefined')module.exports=storyCore;
