const cast={
  hero:{name:'游历猎魔人',coat:'#627b69',trim:'#b77556',hair:'#75423f',shape:'hood'},
  mayor:{name:'镇长',coat:'#8f5674',trim:'#deac67',hair:'#d1bb9a',shape:'hat'},
  ron:{name:'罗恩',coat:'#496a87',trim:'#b4bec9',hair:'#63483a',shape:'sword'},
  guard:{name:'守门人',coat:'#536b7f',trim:'#c5b99b',hair:'#545d64',shape:'helm'},
  veteran:{name:'旧巡夜人',coat:'#6f7552',trim:'#a39164',hair:'#aab0a6',shape:'spear'},
  hunter:{name:'猎魔队员',coat:'#627b90',trim:'#b4bec9',hair:'#666566',shape:'spear'},
  witness:{name:'养伤的旅人',coat:'#9b624e',trim:'#ecdfb9',hair:'#4a392f',shape:'wrap'},
  keeper:{name:'旅店掌柜',coat:'#60784a',trim:'#e1ceb2',hair:'#725548',shape:'apron'},
  barkeep:{name:'酒馆老板',coat:'#755c47',trim:'#d9bc8f',hair:'#443631',shape:'apron'},
  patron:{name:'木匠',coat:'#9a7c46',trim:'#6c4633',hair:'#7b4d33',shape:'wrap'},
  villager:{name:'农妇',coat:'#a46d49',trim:'#c59c74',hair:'#64443a',shape:'cap'},
  refugee:{name:'农夫',coat:'#a46d49',trim:'#c59c74',hair:'#64443a',shape:'cap'},
  gardener:{name:'织工',coat:'#827396',trim:'#c3a0aa',hair:'#5d4853',shape:'wrap'},
  chief:   {name:'德尔塔庭院首领 · 维克托',coat:'#852638',trim:'#edb954',hair:'#787077',shape:'sword'},
  burglar: {name:'莱尔',coat:'#344567',trim:'#af743d',hair:'#d19b56',shape:'knife'},
  tracker: {name:'林巡弓手 · 茜拉',coat:'#576334',trim:'#c78541',hair:'#ac4924',shape:'bow'},
  sentry:  {name:'巡哨 · 布鲁诺',coat:'#604233',trim:'#dba133',hair:'#352329',shape:'spear'},
  clerk:   {name:'仓管 · 霍尔',coat:'#6d344c',trim:'#c38b47',hair:'#54372d',shape:'cap'},
  medic:   {name:'草药师 · 伊芙',coat:'#296064',trim:'#ccbda3',hair:'#332631',shape:'apron'},
  stranger:{name:'神秘人',coat:'#454554',trim:'#6e6476',hair:'#322c39',shape:'hood'}
};
const prompts={
  witness:'咳……风从门缝里钻进来了。能帮我递一下水吗？',
  keeper:'热水在炉边。二楼靠街那间留给了你。',
  mayor:'房钱算在我账上。赶路辛苦，今晚就放心歇着吧。',
  ron:'什么事？……是我的徽章。劳烦递给我。',
  guard:'顺着田间大道过石桥就是巡猎林。渡口在下游，得往东走。',
  veteran:'我还没收起这杆枪。你找我有什么事？',
  barkeep:'要点麦酒吗？先坐，炉火还旺着。',
  patron:'从前林子里一有动静，夜巡的人早就上路了。',
  villager:'我和丈夫在北门外种麦子、管梨园。你要是往王都去，带几个梨路上解渴吧。',
  gardener:'白日里，马车都绕过井边。夜里可就另说了。',
  refugee:'我腿被横梁压住了。看那边，还有人没跑到石屋！'
};
function voicedAction(id,s){
  if(lore.topics[id])return [lore.topics[id].who,s.story];
  switch(id){
    case 'askKeeper':return ['keeper',s.story];
    case 'witness':return ['witness','谢谢。我在这儿丢了钱，镇长给我画了条讨伐路线。那帮人就在他标出的石桥后面等我。我愿意作证，你别把我一个人留给镇长。'];
    case 'drunk':return ['ron','我翻到爹那封信，照着他画的路进了鸦之森。趁母狼不在，抱了只小的回来……在后院地下室。只要药剂师肯收，我就能去王都受训了。'];
    case 'find':return s.phase<2?['ron','是我抱回来的……我就想拿它换个去王都受训的机会。你听，它又在叫了。']:['ron','别碰笼子！……是我从林地带回来的。我以为它还小，没什么要紧。你听，外面每叫一声，它就抬头。'];
    case 'mentor':return ['ron','我把给药剂师的信烧了。娘替我织的披风，今晚总算能穿上了。幼兽有人照料。今晚的巡逻我带队。等哪天我真有本事，再自己去王都。'];
    case 'flee':return ['ron','徽章留在这儿。幼兽我托给了林地的饲养人。你若问我打算去哪儿，我也答不上来。'];
    case 'guard':return ['veteran','这是他最后一笔亲手写下的记录。我来带新人守北门。你去广场，把事情和大伙说清楚。'];
    case 'raid':return ['guard','渡口截住了。那头目丢下赃物逃进山里，剩下的人散了。你的旅费在这儿，拿好。'];
    case 'depose':return s.flags.confessed
      ?['mayor','一年前那晚，我借商宴和维克托谈分成。老队长进来禀报狼踪，维克托以为我设了埋伏，一刀杀了他。是我谎报失踪。……印章在这儿。']
      :['mayor','你把证据都带来了。我没什么可说了。印章在这儿。'];
    case 'ask':return ['mayor','石桥出了事，我也很遗憾。去叫人送药吧，医药费我来垫。'];
    case 'evacuate':return ['refugee','人都进石屋了！那头白狼王撞断了拒马，当心！'];
    case 'thanks':return ['villager',s.flags.returned==='early'?'守门人说你把小兽送回去了。这是干粮，还有我们写给王都的信。路上保重。':'这袋是我们凑的旅费，还有一封写给王都的见证信。昨晚多亏了你。'];
    default:return null;
  }
}

// Player-facing responses consult local experience. Unrelated discoveries
// and other characters' hidden memories cannot change what a speaker says.
function familiarLine(s,id,room){
  const bond=lore.relation(s,id);
  if(id==='ron'){
    if(lore.knows(s,id,'murder'))return '我还没想好怎么跟娘开口。让我自己告诉她，好吗？';
    if(lore.knows(s,id,'pledge'))return '今晚第一班我来。新人的名字，我都记住了。';
    if(bond.fear>=3)return '你还嫌刚才围观的人不够多吗？别再问了。';
    if(lore.knows(s,id,'safe'))return '刚才那声长嚎……小家伙认得它。我本来就下不去手。';
    if(lore.knows(s,id,'kept'))return '多谢你安顿它。那把钥匙……你还带在身上吧？';
    if(lore.knows(s,id,'absent')&&!s.flags.fought)return '笼子怎么空了……你进来的时候，有没有看见谁出去？';
    if(room==='tavern'&&s.social.done.drunk)return '刚才的话……能先替我保密吗？';
    if(room==='tavern'&&bond.trust>0)return '把凳子拉近些。有件事，我不敢跟队里的人说。';
    if(room==='cellar'&&s.phase<2)return '轻点儿。石阶底下空，踩重了，楼上全听得见。';
  }
  if(id==='witness'&&bond.promise)return '我记得咱们的约定。'+bond.promise+'。';
  if(id==='keeper'&&lore.knows(s,id,'asked')&&lore.knows(s,'hero','asked'))return '刚才那个人连名字都没留下。要是他再来，我会叫住他。';
  if(id==='mayor'&&lore.knows(s,id,'relic'))return '把声音放低些。那晚的事，我已经全说了。';
  if(id==='guard'&&lore.knows(s,id,'raid'))return '渡口已经清干净了。今晚我会多派两个人。';
  if(id==='dyer'&&lore.knows(s,id,'collected'))return '今早罗恩来拿了披风。我替他扣的扣子，一个都没扣错。';
  if(id==='veteran'&&bond.promise)return '今晚我带人去北门。你安心上路。';
  return null;
}
