const places = {
  inn: ['旅店', '炉火与客房', '炉边晾着湿透的斗篷。掌柜递来一把铜钥匙，说镇长给赶路的人都留了房。'],
  tavern: ['酒馆', '长桌与壁炉', '最后一桌牌局还没散。一个披猎魔队斗篷的男人独占着炉边的位置。'],
  gate: ['北门', '通往林地', '坡下是旧王道。猎魔队刚拖回来一辆带泥的手车，车轮陷在门边。'],
  yard: ['猎魔队院', '值房与马厩', '墙上挂着两排长矛，只有几把最近磨过。后院隐约传来木头摩擦的声音。'],
  square: ['镇广场', '水井与镇公所', '水井旁竖着一块去王都的路牌。镇长正在檐下和巡夜人说话。']
};
const times = ['傍晚', '入夜', '深夜', '翌日', '数月后'];
const fresh = () => ({phase:0, place:'inn', flags:{}, notes:[], loot:[], title:'入住灰渡镇', story:'离王都还有三日路程。你赶在天黑前走进灰渡镇，镇长亲自在旅店门口迎你。他替你付了房钱，说这条路晚上不太平。'});
const ready = s => s.flags.witness && (s.flags.ledger || s.flags.old && s.flags.scout);
// Derive the objective from committed story events, including older saves.
// NPC commands have no API for selecting or completing a main quest.
function mainQuest({phase,flags},room){
  switch(phase){
    case 0:
      if(room==='north')return ['旅店落脚','向南回镇，到渡鸦旅店休息'];
      if(room==='inn')return ['旅店落脚','从右上方的楼梯前往二楼'];
      if(room==='innUp')return ['旅店落脚','到右侧客房的床边休息'];
      return ['旅店落脚','回到镇西的渡鸦旅店休息'];
    case 1:
      if(room==='north')return ['夜半异响','向南回镇，查看北门警钟'];
      if(room==='innUp')return ['夜半异响','下楼出门，前往北门警钟处'];
      return ['夜半异响','前往镇北，查看北门警钟'];
    case 2:
      return flags.evacuated
        ? ['守住北门','迎战北门的银灰巨兽']
        : ['救援镇民','到北门附近救出受伤的农夫'];
    case 3:
      return flags.thanked
        ? ['启程王都','前往镇南的王都路牌，离开小镇']
        : ['清晨的谢礼','与广场石井西侧的农妇交谈'];
    default:return null;
  }
}
function actions(s) {
  const {phase:p, place:l, flags:f}=s, a=[];
  const add=(id,label,story,change={},note='',loot='')=>a.push({id,label,story,change,note,loot});
  if(p===4)return a;
  if(p<2 && l==='inn' && !f.witness)
    add('witness','给咳嗽的旅人倒杯水','旅人拉开衣袖给你看包扎过的伤口。「我在这儿丢了钱。镇长给我画了条讨伐路线。那帮人就在他标出的石桥后等着。」他愿意当面复述，只求你别把他单独留给镇长。',{witness:true},'旅人愿意为石桥伏击作证');
  if(p<2 && l==='inn' && !f.scout)
    add('scout','留意柜台旁问房号的人','那人打听的是你的房号。他走后，你在窗框外发现一道新刻的三角记号。门闩已被人从外面动过。',{scout:true},'自己的窗框被刻了三角记号');
  if(p===0 && l==='tavern' && !f.cub)
    add('drunk','坐到披斗篷的人旁边','队长罗恩认出自己的徽章掉在你脚边。他醉得拿错了酒杯。「幼崽也算活捉，对吧？只要王都肯收，我明天就不用在这里等死。」',{cub:true},'罗恩把幼崽关在猎魔队后院');
  if(p<3 && l==='yard' && !f.old)
    add('old','查看值房里褪色的巡逻簿','两年前，老队长最后一条亲笔记录写着：「石桥亮了三角灯。镇长独自往桥那边去了，我跟上看看。」之后的报告只写了他自行失踪。',{old:true},'老队长失踪前记录了石桥与三角灯');
  if(p<2 && l==='gate' && !f.cart)
    add('cart','查看带泥的手车','车板缝里卡着一撮银灰的软毛，轮印从森林一直通到猎魔队院里。值守的新兵说车是队长拉回来的，停在马厩后头。',{cart:true},'银灰软毛与通向猎魔队院的车辙');
  if(p<2 && l==='yard' && !f.cub && f.cart)
    add('cage','循着轮印查看马厩','木笼中蜷着一只银灰幼兽。它每叫一声，林地方向就有一声更低的回应。笼盖上压着队长填了一半的晋升申请。',{cub:true},'林地里的成年魔物正在回应幼崽');
  if(p===2 && l==='yard' && !f.cub)
    add('find','查看马厩里的动静','罗恩躲在草料后，用身体抵住一只被撞歪的木笼。他承认自己抓了幼崽。城外那声吼叫一响，笼里的小兽就抬起头。',{cub:true},'夜袭中的巨兽在寻找幼崽');
  if(p<=2 && l==='yard' && f.cub && !f.returned && !f.kept)
    add('return','带幼崽去林边，打开笼门',p===2?'母兽叼起幼崽，吼声在镇口止住。兽群随它退回林地。两间棚屋已经倒塌，伤者被抬进旅店。':'幼崽钻进林边的雾里。成年魔物走出树影，闻了闻你的手套，领它离开。原本聚在坡下的兽群也散回林中。',{returned:p===2?'late':'early',phase:3,place:'square'},'送回幼崽，母兽带走了兽群','银纹兽牙 · 可在边境呼唤一次援助');
  if(p<=2 && l==='yard' && f.cub && !f.kept)
    add('keep','帮罗恩把幼崽安置在石窖','你们把幼崽安置在结实的石窖里。罗恩把钥匙交给你。幼兽安静下来，林边的低吼还在继续。',{kept:true},'幼崽暂时安全，母兽仍在寻找');
  if((p===1 || p===2) && l==='inn' && f.scout && !f.ledger)
    add('ledger','追上在门外撬锁的人','金发青年收起开锁的工具，转身逃了。他和先前打听房号的灰兜帽显然是两个人。你在他翻落的布包里找到一张分账单。上面有你的房号、三角记号，以及镇长惯用的印章。',{ledger:true},'带镇长印章的盗贼分账单','分账单');
  if(p===2 && l==='gate'){
    if(!f.evacuated)
      add('evacuate','掩护镇民退到石屋','你挡住扑向街心的魔物，把最后两名镇民送过井边。北门的拒马在银灰巨兽面前裂开。',{evacuated:true});
    if(f.evacuated && !f.fought)
      add('fight','持剑迎战冲过拒马的巨兽','银灰巨兽被你逼退，转身逃进林地。天亮时，镇民已经在井旁等你。',{fought:true,phase:3,place:'square'},'击退精英魔物，魔物潮退去');
  }
  if(p===3 && l==='yard' && f.kept && !f.mentor && !f.fled){
    add('mentor','让罗恩交代真相，并留下重整队伍','罗恩在新人面前承认了自己的所作所为，把晋升申请投入火盆。他为幼兽找来懂魔物习性的饲养人，并请你见证他的第一份夜巡轮值表。',{mentor:true},'罗恩公开认错，暂留灰渡镇重建猎魔队');
    add('flee','把石窖钥匙交还，让罗恩自行决定','罗恩把徽章留在桌上，当天下午便离开了镇子。临走前他把幼崽交给林地饲养人。后来有人说，在盗贼的营火旁见过他的斗篷。',{fled:true},'罗恩辞职离镇，幼崽交给饲养人');
  }
  if(p===3 && l==='yard' && f.old && !f.guard && !f.mentor)
    add('guard','请旧队员回镇接管巡逻','旧巡夜人看完最后一页巡逻簿，取下炉边的长枪。「我可以带新人守北门。你去广场，把发生过的事讲清楚。」',{guard:true},'旧巡夜人答应临时整编防务');
  if(p===3 && l==='gate' && f.ledger && !f.raid)
    add('raid','按分账单上的接头地点带人堵住渡口','你带着守门人抢在渡船离岸前截断退路。盗贼头目弃下装赃物的箱子逃入山中，同伙各自散去。',{raid:true},'盗贼团溃散，渡口重新开放','追回的旅费');
  if(p===3 && l==='square' && f.witness && !f.deposed){
    if(ready(s)) add('depose','请旅人与镇长在井边对质',
      f.old && f.ledger ? '旅人指认伏击路线，旧巡逻簿与分账单印证了三角记号。镇长承认，两年前盗贼头子杀了跟踪他的老队长，是他亲手盖章把此事写成了失踪。镇民夺下他的印章。' :
      '旅人当众讲述伏击经过。你出示的证据让前来阻拦的猎魔队新人停下脚步。镇民收走镇长的印章，将他赶下台。',{deposed:true},'镇长已被罢免','镇民谢礼');
    else if(!f.asked) add('ask','向镇长提起石桥伏击','镇长听完便叫人送来药膏，说可以替旅人垫付医药费。围观的人散开了。旅人的口述还无法证明路线是故意设下的。',{asked:true});
  }
  if(l==='inn' && p===0) add('night','回客房休息','楼梯上传来最后一串脚步声，旅店的门闩落下。窗外的林子忽然一片安静。',{phase:1});
  if(p===1) add('alarm','走出去查看北门的火光','北门的钟被敲响。低矮的兽群越过篱笆，一只银灰巨兽紧随其后。猎魔队的新人在街上四散奔走。',{phase:2,place:'gate'});
  if(l==='square' && p===3 && !f.thanked)
    add('thanks','收下镇民的谢礼',f.returned==='early'?'旅店掌柜把一袋干粮和一封信递给你。守门人已经告诉她，夜里为什么平安无事。':'镇民在井边摆了张长桌。有人递来一袋旅费，有人替你写好一封给王都的见证信。',{thanked:true},'镇民写下这一夜的见证','王都见证信');
  if(l==='square' && p===3) add('leave','踏上去王都的路',ending(s),{phase:4});
  return a;
}
function ending({flags:f}) {
  const night = f.returned==='early'?'那一夜，灰渡镇的钟没有敲响。':f.returned==='late'?'镇口的棚屋仍要重建，母兽和幼崽已经回到林中。':'镇民仍记得你在拒马前击退了那头精英魔物。';
  const town = !f.deposed ? f.raid?'数月后你路过灰渡，商队重新使用渡口，镇长依然在旅店门前招呼客人。':'数月后你路过灰渡，镇长依然在旅店门前招呼客人。' :
    f.guard||f.mentor ? f.raid?'重访时商队已经回归，重组的猎魔队守着重新开放的北门。':'重访时，巡逻队守住了北门。盗贼仍在山中，旅店已经重新开张。' :
    f.raid?'重访时，渡口已恢复通行。镇里仍靠民兵轮流守夜。':'重访时，盗贼占领了小镇。北门上挂着一盏画了三角记号的灯。';
  const ron=f.mentor?'在王都，你遇到通过正式试炼的罗恩。他把磨损的灰渡徽章缝在皇家猎魔人的斗篷内侧。':f.fled?'此后你没再见过罗恩。':'';
  const cub=f.fought&&!f.kept?'战后，破损的木笼空了。后来有巡夜人说，他在林缘发现了没能熬过寒夜的幼兽。':'';
  return [night,town,ron,cub].filter(Boolean).join('\n\n');
}
function act(s,id) {
  const a=actions(s).find(x=>x.id===id);
  if(!a)return s;
  const {phase=s.phase,place=s.place,...flags}=a.change;
  return {...s,phase,place,flags:{...s.flags,...flags},title:a.label,story:a.story,notes:a.note&&!s.notes.includes(a.note)?[...s.notes,a.note]:s.notes,loot:a.loot?[...s.loot,a.loot]:s.loot};
}
if(typeof module!=='undefined')module.exports={fresh,places,actions,act};
