const {dusk,breakIn,midnight,sunrise,newClock,advanceTime,restoreClock,clockText,finishNight,occurred,markedDoor,atLock}=
  typeof module!=='undefined'?require('./timeline.js'):timeline;
const lore=typeof module!=='undefined'?require('./lore.js'):ashfordLore;
const places = {
  inn: ['旅店', '炉火与客房', '炉边晾着湿透的斗篷。掌柜递来一把铜钥匙，说镇长给赶路的人都留了房。'],
  tavern: ['酒馆', '长桌与壁炉', '最后一桌牌局还没散。一个披猎魔队斗篷的男人独占着炉边的位置。'],
  gate: ['北门', '通往林地', '坡下是旧王道。猎魔队刚拖回来一辆带泥的手车，车轮陷在门边。'],
  yard: ['猎魔队院', '值房与后院', '墙上挂着两排长矛，只有几把最近磨过。后院隐约传来木头摩擦的声音。'],
  square: ['镇广场', '水井与镇公所', '水井旁竖着一块去王都的路牌。镇长正在檐下和巡夜人说话。']
};
const times = ['傍晚', '入夜', '深夜', '翌日', '数月后'];
const fresh = () => ({clock:newClock(),social:lore.initial(),phase:0, place:'inn', flags:{}, notes:[], loot:[], title:'入住灰渡镇', story:'离王都还有三日路程。你赶在天黑前走进灰渡镇，镇长亲自在旅店门口迎你。他替你付了房钱，说这条路晚上不太平。'});
const ready=lore.collusion;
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
      if(flags.returned==='early')return ['平安夜色','回到旅店二楼，在床边休息到天亮'];
      if(room==='north')return ['夜半异响','向南回镇，查看北门警钟'];
      if(room==='innUp')return ['夜半异响','下楼出门，前往北门警钟处'];
      return ['夜半异响','前往镇北，查看北门警钟'];
    case 2:
      return flags.evacuated
        ? ['守住北门','迎战北门的白狼王']
        : ['救援镇民','到北门附近救出受伤的农夫'];
    case 3:
      return flags.thanked
        ? ['启程王都','前往镇南的王都路牌，离开小镇']
        : ['清晨的谢礼','与广场石井西侧的农妇交谈'];
    default:return null;
  }
}
function actions(s) {
  const {phase:p, place:l, flags:f}=s, a=[],items=lore.custody(s);
  const add=(id,label,story,change={},note='',loot='')=>a.push({id,label,story,change,note,loot});
  if(p===4)return a;
  for(const [id,t] of Object.entries(lore.topics)){
    if(s.actor&&s.actor!==t.who)continue;
    const speech=lore.utterance(s,t.who,id);
    if(speech)add(id,t.label,speech.text,t.change,t.title);
  }
  if(p<2 && l==='inn' && !f.witness)
    add('witness','给咳嗽的旅人倒杯水','旅人拉开衣袖给你看包扎过的伤口。「我在这儿丢了钱。镇长给我画了条讨伐路线。那帮人就在他标出的石桥后等着。」他愿意当面复述，只求你别把他单独留给镇长。',{witness:true},'旅人愿意为石桥伏击作证');
  if(p<2 && l==='inn' && markedDoor(s)){
    if(!f.scout)add('scout','俯身细看白痕','门柱下端画着一个白三角。粉末还松着，指腹轻轻一碰就沾上了。',{scout:true},'自己的房门下有个粉笔三角');
    else if(!occurred(s,'attempt'))add('erase','用袖口抹去三角','白痕消失了。你掸掉袖口的粉末，走廊里又静了下来。',{erased:true},'擦掉了门柱下的三角记号');
  }
  if(l==='inn' && occurred(s,'inquiry')==='answered' && !f.inquiry && !f.askedKeeper)
    add('askKeeper','有人来找过我吗？','有个戴灰兜帽的，说替商队捎话。我说你住楼上靠街那间。他连口信都没留。',{askedKeeper:true},'掌柜说有人打听我的住处');
  if(p===0 && l==='tavern' && !occurred(s,'ronLeaves') && !f.cub && !f.kept && !f.returned && lore.candid(s))
    add('drunk','坐下，听他把话说完','罗恩说他趁母兽不在偷走了幼兽，把它藏在值房地下室，想借药剂师的悬赏离开。',{cub:true},'罗恩说他把幼兽藏在地窖');
  if(p<=3 && l==='yard' && !f.old)
    add('old','查看值房里褪色的巡逻簿','一年前的新月夜。老队长写道：「已从鸦之森返镇。白狼王携幼，请王都速派皇家猎魔人收容。我先去镇长府禀报。」给王都的信夹在这里，封蜡还在。末尾签着巡号「灰隼七」。',{old:true},'新月夜，老队长曾经返镇');
  if(p<2 && l==='gate' && !f.cart)
    add('cart','查看带泥的手车','车板缝里卡着一撮银灰的软毛，轮印从森林一直通到猎魔队院里。值守的新兵说车是队长拉回来的，一路推到后院。',{cart:true},'银灰软毛与通向猎魔队院的车辙');
  if(p<=2 && l==='yard' && !f.sawCub && !f.returned && !f.kept)
    add('cage','掀开笼上的苫布','木笼里蜷着一只白狼幼兽。远处的长嚎一起，它就仰起头。笼盖上压着罗恩的信，写着「明早携活兽赴王都，恳请验取狼毛」。',{sawCub:true},'亲眼见到笼中的白狼幼兽');
  if(p<=2 && (p===2||occurred(s,'ronArrives')) && l==='yard' && !f.cub && !f.kept && !f.returned && (p===2||f.sawCub||lore.candid(s)))
    add('find','询问木笼里的动静','罗恩承认自己从林地抓来了幼兽。',{cub:true},p===2?'夜袭中的巨兽在寻找幼崽':'罗恩承认偷走了幼兽');
  const late=p===2||occurred(s,'pack')==='atGate';
  if(p<=2 && l==='yard' && f.sawCub && items.cub==='cellar'){
    add('return','带幼崽去林边，打开笼门',late?'母兽叼起幼崽，吼声在镇口止住。兽群随它退回林地。两间棚屋已经倒塌，伤者被抬进旅店。':'幼崽钻进林边的雾里。成年魔物走出树影，闻了闻你的手套，领它离开。原本聚在坡下的兽群也散回林中。',{returned:late?'late':'early'},'送回幼崽，母兽带走了兽群','银纹兽牙 · 可在边境呼唤一次援助');
    add('keep','帮罗恩把幼崽安置在石窖','你把幼兽转到后院更结实的石窖，收好锁门的铜钥匙。幼兽安静下来，林边的低吼还在继续。',{kept:true},'幼崽暂时安全，母兽仍在寻找');
  }
  if(l==='inn' && (atLock(s)&&!s.travel?.burglar||s.phase===1&&s.chase&&s.recovered&&!f.ledger))
    add('ledger','追上金发青年，取回分账单','你从掉落的布包里翻出分账单。上面有你的房号、三角记号，以及镇长惯用的印章。',{ledger:true},'带镇长印章的盗贼分账单','分账单');
  if(p===2 && l==='gate'){
    if(!f.evacuated)
      add('evacuate','掩护镇民退到石屋','你挡住扑向街心的魔物，把最后两名镇民送过井边。北门的拒马在白狼王面前裂开。',{evacuated:true});
    if(f.evacuated && !f.fought)
      add('fight','持剑迎战冲过拒马的巨兽','白狼王被你逼退，转身逃进林地。天亮时，镇民已经在井旁等你。',{fought:true,phase:3,place:'square'},'白狼王退回鸦之森');
  }
  if(p===3 && l==='yard' && items.cellarKey==='hero'){
    if(lore.candid(s))add('mentor','让罗恩交代真相，并留下重整队伍','罗恩在新人面前承认了自己的所作所为，把写给药剂师的信投入火盆。他为幼兽找来懂魔物习性的饲养人，并请你见证他的第一份夜巡轮值表。',{mentor:true},'罗恩公开认错，暂留灰渡镇重建猎魔队');
    add('flee','把石窖钥匙交还，让罗恩自行决定','罗恩把徽章留在桌上，当天下午便离开了镇子。临走前他把幼崽交给林地饲养人。后来有人说，在盗贼的营火旁见过他的斗篷。',{fled:true},'罗恩辞职离镇，幼崽交给饲养人');
  }
  if(p===3 && l==='yard' && (f.old||f.legacyOld) && !f.guard && !f.mentor)
    add('guard','请旧队员接管巡逻','旧巡夜人看完最后一页巡逻簿，取下炉边的长枪。「我可以带新人守北门。你去广场，把发生过的事讲清楚。」',{guard:true},'旧巡夜人答应临时整编防务');
  if(p===3 && l==='gate' && items.ledger==='hero' && !f.raid)
    add('raid','按分账单上的接头地点带人堵住渡口','你带着守门人抢在渡船离岸前截断退路。盗贼头目弃下装赃物的箱子逃入山中，同伙各自散去。',{raid:true},'盗贼团溃散，渡口重新开放','追回的旅费');
  if(p===3 && l==='square' && f.witness && !f.deposed){
    if(ready(s)){
      const full=lore.homicide(s);
      add('depose','请旅人与镇长在井边对质',full?
        '巡号、宴客簿与断牌对上了。镇长承认维克托在一年前的新月宴上杀了老队长。镇民当场收走他的印章。':
        '旅人指认了伏击路线。你出示往来凭据，镇民当场收走了镇长的印章。',
        full?{deposed:true,confessed:true}:{deposed:true},full?'镇长认罪，新月夜真相大白':'镇长已被罢免','镇民谢礼');
    }
    else if(!f.asked) add('ask','向镇长提起石桥伏击','镇长听完便叫人送来药膏，说可以替旅人垫付医药费。围观的人散开了。旅人的口述还无法证明路线是故意设下的。',{asked:true});
  }
  if(l==='inn' && p===0) add('night','回客房休息','你睡了一觉。醒来时，窗外已是一片漆黑。',{phase:1});
  if(l==='inn' && p===1 && f.returned==='early')add('dawn','休息到天亮','天色渐白。一整夜，北门的警钟都没有响。',{phase:3});
  if(p===1 && !f.returned) add('alarm',occurred(s,'pack')?'查看北门的火光':'守到午夜，查看北门的火光','北门的钟被敲响。低矮的兽群越过篱笆，一只白狼王紧随其后。猎魔队的新人在街上四散奔走。',{phase:2,place:'gate'});
  if(l==='square' && p===3 && !f.thanked)
    add('thanks','收下镇民的谢礼',f.returned==='early'?'旅店掌柜把一袋干粮和一封信递给你。守门人已经告诉她，夜里为什么平安无事。':'镇民在井边摆了张长桌。有人递来一袋旅费，有人替你写好一封给王都的见证信。',{thanked:true},'镇民写下这一夜的见证','王都见证信');
  if(l==='square' && p===3) add('leave','踏上去王都的路',ending(s),{phase:4});
  return a;
}
function ending(s) {
  const f=s.flags;
  const night = f.returned==='early'?'那一夜，灰渡镇的钟没有敲响。':f.returned==='late'?'镇口的棚屋仍要重建，母兽和幼崽已经回到林中。':'镇民仍记得你在拒马前击退了白狼王。';
  const town = !f.deposed ? f.raid?'数月后你路过灰渡，商队重新使用渡口，镇长依然在旅店门前招呼客人。':'数月后你路过灰渡，镇长依然在旅店门前招呼客人。' :
    f.guard||f.mentor ? f.raid?'重访时商队已经回归，重组的猎魔队守着重新开放的北门。':'重访时，巡逻队守住了北门。盗贼仍在山中，旅店已经重新开张。' :
    f.raid?'重访时，渡口已恢复通行。镇里仍靠民兵轮流守夜。':'重访时，盗贼占领了小镇。北门上挂着一盏画了三角记号的灯。';
  const ron=f.mentor?'在王都，你遇到通过正式试炼的罗恩。他把磨损的灰渡徽章缝在皇家猎魔人的斗篷内侧。':f.fled?'此后你没再见过罗恩。':'';
  const cub=f.fought&&!f.kept?'战后，破损的木笼空了。后来有巡夜人说，他在林缘发现了没能熬过寒夜的幼兽。':'';
  const theft=occurred(s,'withdraw')==='stolen'?'天亮时，你才发现行囊里的路费不翼而飞。':'';
  const truth=f.confessed?(f.deposed?'新月夜的供词记入镇志。老队长不再是那个擅离职守的失踪者。':'你记下了镇长的供词。那一夜的真相还没有公之于众。'):'';
  return [night,theft,town,truth,ron,cub].filter(Boolean).join('\n\n');
}
function act(s,id,nightState) {
  const a=actions(s).find(x=>x.id===id);
  if(!a)return s;
  const {phase=s.phase,place=s.place,...flags}=a.change;
  let next={...s,place,flags:{...s.flags,...flags},title:a.label,story:a.story,notes:a.note&&!s.notes.includes(a.note)?[...s.notes,a.note]:s.notes,loot:a.loot?[...s.loot,a.loot]:s.loot};
  if(id==='night'){
    next=nightState?{...next,phase:nightState.phase,clock:nightState.clock,travel:nightState.travel}:advanceTime(next,breakIn);
    if(atLock(next))next.story+='门外响起一声细小的刮擦。';
  }else if(id==='alarm')next={...advanceTime(next,midnight),phase:2};
  else if((phase===3&&s.phase!==3)||flags.returned==='late'){
    next=finishNight(next);
    if(occurred(next,'withdraw')==='stolen')next.story+='你伸手去摸行囊，装路费的钱袋不见了。';
  }else next.phase=phase;
  return lore.commit(next,id);
}
if(typeof module!=='undefined')module.exports={fresh,places,actions,act};
