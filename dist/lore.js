// Static author data lives here. Saves carry only the changes for this journey.
// Never serialize world() or the raw save into a character's conversation.
const ashfordLore=(()=>{
const people={
  hero:['游历猎魔人','旅人','赶往王都，今夜借宿','由玩家决定'],
  mayor:['镇长','镇公所','保住地位、分成和体面','热情周到，惯于转移问题'],
  ron:['罗恩','猎魔队长','害怕带队送命，想借悬赏离镇','先逞强，紧张时反复改口'],
  former:['老队长','前任猎魔队长','保护居民，把白狼王的踪迹上报王都','简短严谨，只留有遗物与书信'],
  guard:['守门人','北门守卫','守住北门，不再代人领队','说话直截了当'],
  veteran:['旧巡夜人','猎魔队','让新人活着回来','重视值勤记录'],
  hunter:['猎魔队员','猎魔队','完成第一次夜巡','紧张，习惯向前辈求证'],
  keeper:['旅店掌柜','渡鸦旅店','照看住客与客账','记人也记房间'],
  witness:['养伤的旅人','旅人','追回财物，避免再次遇伏','怕隔墙有耳'],
  barkeep:['酒馆老板','灰炉酒馆','照看生意，免得客人惹事','善记熟客习惯'],
  patron:['木匠','工匠','结清镇长府工钱，修好北门','喜欢谈尺寸和木料'],
  villager:['农妇','麦农','照料农田，为宴席供梨','重视家人，记得每笔货款'],
  refugee:['农夫','麦农','照看果园，按时送货','熟悉田野和送货路线'],
  gardener:['织工','织工','等丈夫归来，护着儿子','说到家人时小心措辞'],
  dyer:['染布婆婆','染坊','替女婿留着约好的披风','用染布的细节记事'],
  potter:['陶匠阿槐','工匠','不让外人冒用自己的圆印','习惯辨认刻痕'],
  scribe:['抄书人芮安','抄书人','查明旧路图被反复誊抄的原因','区分原稿与猜测'],
  cobbler:['补靴匠南叔','工匠','照料巡夜人的靴子','从磨痕推想足迹'],
  ferryman:['老渡工','渡口与河运仓','守渡、对账，不替人背锅','说到夜渡会压低声音'],
  carver:['刻哨人小栎','工匠','做一支可靠的收队哨','爱模仿哨声'],
  chief:['维克托','德尔塔庭院首领','维持分赃、保护营地','冷静多疑，绝不向生人交底'],
  stranger:['神秘人','德尔塔庭院','确认落脚房间并留记号','常借商队名义行事'],
  burglar:['莱尔','德尔塔庭院','按记号开锁，避开守卫','少言，先找退路'],
  tracker:['茜拉','德尔塔庭院','查清林中异常足迹','只报告自己看见的踪迹'],
  sentry:['布鲁诺','德尔塔庭院','守住林中通路','习惯听声辨位'],
  clerk:['霍尔','德尔塔庭院','管好仓库和暗窖','只谈明账'],
  medic:['伊芙','德尔塔庭院','处理营地伤员','熟悉药性，避免谈伤者来历']
};
const profiles=Object.fromEntries(Object.entries(people).map(([id,[name,role,goal,voice]])=>
  [id,{id,name,role,goal,voice,alive:id!=='former'}]));
// A claim has one stable key. Belief and provenance belong to the listener.
// The official explanation and the scout's cover are deliberate lies.
const claims={
  road:'猎魔人途经灰渡，准备去王都。',room:'镇长替猎魔人付了渡鸦旅店靠街客房的房费。',
  command:'老队长失踪后，镇长扶持还是新人的罗恩接任。罗恩看中薪水，逃避训练、夜巡和狩猎。',refusal:'庭院答应保护小镇，白狼王来袭时却拒绝出手。',
  trade:'有一支商队常受邀到镇长府赴宴。',pact:'三年前维克托接掌庭院。镇长以留宿外人为饵，换取居民免遭劫掠。',
  split:'镇长后来收取分成，假借商宴与庭院谈分赃。',cover:'镇长称老队长在鸦之森夜巡时失踪。',
  report:'一年前的新月夜，老队长从鸦之森回镇，写下未寄出的白狼王携幼报告，要去镇长府汇报。',
  murder:'当晚老队长闯入分赃宴。维克托误以为遭围剿，突袭杀死了他。镇长隐瞒其死讯。',
  collected:'罗恩今早领走了巡猎披风。',cloak:'织工织布、婆婆染色。老队长约好夜巡后取走新披风，次日带儿子罗恩第一次巡猎。',
  deputy:'守门人原是副队长，替罗恩管过队伍，后来卸任。',avoid:'罗恩数次在林口折返，巡逻时常去饮酒或在河边躲清闲。',
  drinks:'酒馆老板曾在巡逻时辰给罗恩倒酒。',gate:'守门人见过罗恩在鸦之森前徘徊又折返。',
  warehouse:'镇长用河运仓换取庭院庇护，暗窖存放赃物。',cargo:'渡工在仓西歪树下见过不在渡船货单里的包裹。',
  irregular:'仓西的货绕开了渡船和明账，另有一条陆路通往林中。',absent:'原来关幼兽的木笼已经空了。',
  supply:'麦农夫妇长期为镇长府的商宴送麦子和梨。',bounty:'一个月前皇家药剂师悬赏白狼王的毛，许以奖金及入王都受训的机会。',
  capture:'罗恩今天翻到父亲的报告，趁母兽不在抓走幼兽，藏入地下室，准备明早赴王都。',
  cubTalk:'罗恩说他把从林中带回的幼兽藏在值房后院地下室。',cub:'地下室的笼子里确实有一只白狼幼兽。',
  tracks:'带泥的手车上有银白软毛，车辙通往猎魔队院。',wolf:'林里有大得出奇的爪印和一道白影。',
  ambush:'旅人按镇长给的路线追赃，在石桥后遭到伏击。',maps:'抄书人多次受命照抄同一条已塌的旧路。',
  asked:'灰兜帽向掌柜打听了猎魔人的住处。',message:'灰兜帽声称替商队捎话。',mark:'客房门柱下出现白三角。',mud:'带缺角的泥鞋印在客房前折返。',
  entry:'旅店免单页有三角压印。',guests:'镇长府新月夜的宴客簿上，商队署名旁有三角压印。',
  seal:'主帐的印戒有三角纹和一处缺口。',relic:'主帐铁箱夹着半块刻有「灰隼七」的断牌，缠着宴席用的金穗丝线。',
  loot:'暗窖被撬开的旅行箱里压着渡鸦旅店的房签。',route:'河运仓西侧的歪树指向营地暗道。',ledger:'分账单上有房号、三角记号和镇长印章。',
  pick:'金发青年在房门外撬锁。',erased:'客房门柱下的三角被擦掉了。',alarm:'白狼王率领狼群来到北门。',
  retreat:'白狼王已退回森林。',safe:'幼兽已回到母兽身边。',kept:'幼兽被转移到安全的石窖。',rescue:'游历猎魔人救出了受伤的农夫。',
  dismissed:'镇长已被罢免。',raid:'守门人带人堵住渡口，庭院四散。',pledge:'罗恩承诺亲自带队巡夜。',fled:'罗恩交还徽章离职。',
  lamp:'本地灯罩盖圆印，有人试图抹去陌生的三角刻痕。',boots:'罗恩的靴底磨得很少，鞋缝里有红漆。',whistle:'罗恩听到收队哨时吓了一跳。',
  promise:'旅人同意出面作证，要求有人陪同。',panic:'罗恩否认去过鸦之森。',tip:'渡工曾在三角灯亮起时独自送镇长过河。'
};
const privateFacts={
  hero:['road','room'],mayor:['room','pact','split','murder','warehouse','trade','deputy'],
  chief:['pact','split','murder','warehouse','seal'],former:['report','cloak'],ron:['report','cloak','capture','cub','avoid','bounty','command'],
  guard:['deputy','gate'],veteran:['deputy'],hunter:[],keeper:['room','entry'],witness:['ambush'],
  barkeep:['drinks'],patron:['trade'],villager:['supply','trade'],refugee:['supply','trade'],gardener:['cloak'],dyer:['cloak'],
  ferryman:['cargo','tip'],scribe:['maps'],potter:['lamp'],cobbler:['boots'],carver:['whistle'],
  clerk:['warehouse','route','loot','irregular'],stranger:['route'],burglar:['route'],tracker:['wolf','route'],sentry:['route'],medic:['route']
};
const links=[
  ['ron','former','父亲','儿子'],['ron','gardener','母亲','儿子'],['ron','dyer','外婆','外孙'],
  ['gardener','former','丈夫','妻子'],['gardener','dyer','母亲','女儿'],['former','dyer','岳母','女婿'],
  ['refugee','villager','妻子','丈夫'],['ron','mayor','任命者','受任队长'],['guard','former','昔日上司','副队长'],
  ['guard','ron','曾代他领队','曾替我领队'],['hunter','ron','队长','新兵'],['veteran','hunter','后辈','前辈'],
  ['chief','mayor','分赃合伙人','分赃合伙人'],['chief','former','死于我手','袭击者'],
  ['ferryman','clerk','仓管','协管渡工'],['burglar','stranger','踩点搭档','开锁搭档'],
  ...['clerk','tracker','medic','sentry','stranger','burglar'].map(id=>[id,'chief','首领','部下'])
];
const incident={
  asked:['keeper','stranger'],mark:['stranger'],pick:['burglar'],alarm:['guard','hunter','refugee']
};
function initial(){return {version:2,met:{},knowledge:{},ties:{},done:{}};}
function relation(s,from,to='hero'){
  const edge=links.find(([a,b])=>a===from&&b===to||b===from&&a===to);
  const title=edge?.[edge[0]===from?2:3]??'陌生人';
  const danger=from==='witness'?2:from==='ron'?1:0;
  const acquainted=from==='hero'&&s.social?.met[to]||to==='hero'&&s.social?.met[from];
  return {title:acquainted?'初识':title,trust:edge?2:0,fear:to==='hero'?danger:0,debt:0,interest:0,promise:null,...s.social?.ties[from+'>'+to]};
}
function knowledge(s,id){
  if(!Object.hasOwn(profiles,id))return {};
  const facts={};
  const put=(key,kind,source,at=null)=>{facts[key]={kind,source,at};};
  for(const key of privateFacts[id])put(key,'亲历','本人');
  if(id!=='hero'&&id!=='former'){
    if(!facts.trade&&!['witness','stranger','burglar','chief','medic','clerk','sentry','tracker'].includes(id))put('trade','听闻','街坊');
    if(!facts.murder)put('cover','听闻','镇长公告');
    if(['ron','guard','veteran','hunter','medic'].includes(id))put('bounty','文书','王都悬赏');
  }
  if(id==='mayor')put('cover','谎言','本人');
  if(id==='tracker')put('wolf','推测','林中足迹');
  if(id==='stranger')put('message','谎言','本人');
  for(const event of s.clock.events){
    const key={answered:'asked',chalk:'mark',picking:'pick',atGate:'alarm'}[event.result];
    if(incident[key]?.includes(id))put(key,'亲历','本人',event.at);
    if(key==='asked'&&id==='keeper')put('message','听闻','灰兜帽',event.at);
  }
  if(id==='ron'&&(!s.travel?.ron||s.travel.ron.room==='cellar')&&s.clock.events.some(e=>e.id==='ronArrives')&&(s.flags.returned||s.flags.kept))
    put('absent','亲历','本人',Math.max(1275,s.social?.knowledge?.hero?.[s.flags.kept?'kept':'safe']?.at??0));
  if(s.clock.events.some(e=>e.result==='atGate')&&['chief','sentry','tracker'].includes(id))put('refusal','亲历','本人',1440);
  for(const [key,record] of Object.entries(s.social?.knowledge?.[id]??{})){
    if(Object.hasOwn(claims,key))facts[key]={kind:record.kind,source:record.source,at:record.at};
  }
  return facts;
}
const knows=(s,id,key)=>Object.hasOwn(knowledge(s,id),key);
function learn(s,id,key,kind,source){
  if(!Object.hasOwn(claims,key)||!Object.hasOwn(profiles,id))throw Error('Unknown observation '+id+'/'+key);
  const data=s.social,known=data.knowledge[id]??{};
  const previous=known[key];
  if(previous&&(['亲历','物证','文书'].includes(previous.kind)||previous.kind===kind&&previous.source===source))return s;
  const fact={kind,source,at:s.clock.minute};
  return {...s,social:{...data,knowledge:{...data.knowledge,[id]:{...known,[key]:fact}}}};
}
function meet(s,id,room){
  if(!Object.hasOwn(profiles,id)||id==='hero')return s;
  if(s.social.met[id]?.room===room&&s.social.met[id].at===s.clock.minute)return s;
  const met={...s.social.met,[id]:{room,at:s.clock.minute}};
  return {...s,social:{...s.social,met}};
}
function adjust(s,id,delta,to='hero'){
  const before=relation(s,id,to),after={...before};
  for(const key of ['trust','fear','interest','debt'])after[key]=Math.min(5,Math.max(key==='trust'?-5:0,before[key]+(delta[key]??0)));
  if('promise' in delta)after.promise=delta.promise;
  if(!links.some(([a,b])=>a===id&&b===to||b===id&&a===to))
    after.title=after.trust<0?'戒备':after.trust>=3?'信赖':after.trust?'相熟':'初识';
  return {...s,social:{...s.social,ties:{...s.social.ties,[id+'>'+to]:after}}};
}
// Produce a filtered copy, never references back to global facts or another mind.
function perspective(s,id){
  if(!Object.hasOwn(profiles,id))return null;
  const records=knowledge(s,id);
  const contacts=new Set(id==='hero'?Object.keys(s.social.met):['hero']);
  for(const [a,b] of links){
    if(id===a)contacts.add(b);
    if(id===b)contacts.add(a);
  }
  return {minute:s.clock.minute,profile:{...profiles[id]},
    relations:[...contacts].map(other=>({other,...relation(s,id,other)})),
    knowledge:Object.entries(records).map(([key,value])=>({key,text:claims[key],...value}))};
}
function custody(s){
  const f=s.flags,event=id=>s.clock.events.find(e=>e.id===id)?.result;
  return {
    cub:f.returned?'mother':f.fled||f.mentor?'handler':f.kept?'stoneVault':f.fought?'lost':'cellar',
    cellarKey:f.kept&&!f.fled&&!f.mentor?'hero':'ron',roomKey:'hero',
    report:'yard',cloak:f.mentor?'ron':'home_dyer',relic:'chiefTentRoom',
    ledger:f.raid?'guard':f.ledger?'hero':s.chase?.drop?'town':'burglar',purse:event('withdraw')==='stolen'?'burglar':'hero',
    mark:f.erased?'erased':event('mark')==='chalk'?'innUp':'absent'
  };
}
function world(s){
  const f=s.flags,event=id=>s.clock.events.find(e=>e.id===id)?.result;
  return {minute:s.clock.minute,phase:s.phase,
    history:['pact','split','report','murder','cloak','deputy','warehouse','command','bounty','capture'].map(key=>claims[key]),
    mayor:f.deposed?'被罢免':'在任',captain:f.fled?'离职':f.mentor?'重新带队':'罗恩',
    court:f.raid?'溃散':'活动中',pack:f.fought||f.returned?'退回森林':event('pack')==='atGate'?'北门':'寻幼',
    defenses:{gateClosed:!!f.gateClosed,barricadesDeployed:!!f.barricadesDeployed,patrol:f.guard?'旧巡夜人':f.mentor?'罗恩':'新兵'},
    events:s.clock.events.map(e=>({...e})),courtIntervened:event('pack')==='atGate'?false:null,
    objects:custody(s),rewards:[...(s.loot??[])]};
}
// A physical observation, a statement, and permission to act are separate.
const observations={
  'inn:detail-15-8':['entry','文书'],'innUp:mud':['mud','物证'],'yard:detail-12-8':['bounty','文书'],
  'manor:guests':['guests','文书'],'chiefTentRoom:ironCase':['relic','物证'],'chiefTentRoom:seal':['seal','物证'],
  'vault:loot':['loot','物证'],'vault:waybill':['route','文书'],'home_dyer:keepsake':['cloak','物证']
};
const speakers={potter:'lamp',scribe:'maps',cobbler:'boots',carver:'whistle',ferryman:'tip',tracker:'wolf'};
function inspect(s,o,room){
  if(o.type==='npc'){
    const id=o.role??o.id;
    s=meet(s,id,room);
    if(speakers[id])s=learn(s,'hero',speakers[id],id==='tracker'?'推测':'听闻',profiles[id].name);
  }
  const observed=observations[room+':'+o.id];
  return observed?learn(s,'hero',...observed,o.name):s;
}
const has=(s,key)=>knows(s,'hero',key);
const collusion=s=>!!(s.flags.witness&&(s.flags.ledger||s.social?.legacyCase||
  ['entry','loot','guests','seal'].every(key=>has(s,key))));
const homicide=s=>!!(s.flags.old&&has(s,'guests')&&has(s,'relic'));
const candid=s=>{
  const r=relation(s,'ron');
  return r.trust+r.debt>=2&&r.fear<3;
};
// Each topic is a one-shot social event. The topic's author must specify
// the speaker's knowledge, what is actually revealed, and any exchange.
const topics={
  badge:{who:'ron',place:'tavern',label:'把脚边的徽章递还给他',title:'酒杯下的队徽',
    text:'我的……谢谢。上回丢了它，新人们找了一整夜。坐吧，这儿背风。',
    when:s=>s.phase===0&&!s.flags.cub&&!s.clock.events.some(e=>e.id==='ronLeaves'),delta:{trust:1,debt:1}},
  press:{who:'ron',place:'tavern',label:'当众质问他今天去了哪里',title:'罗恩矢口否认',requires:'capture',reveal:'panic',
    text:'谁说我去了鸦之森？我今天连北门都没出过！掌柜，结账。',
    when:s=>!s.flags.cub&&!s.phase&&(s.flags.cart||has(s,'gate'))&&!s.clock.events.some(e=>e.id==='ronLeaves'),delta:{fear:3,trust:-2}},
  remind:{who:'ron',label:'提起那件没穿上的披风',title:'父亲答应的第一次巡猎',requires:'cloak',reveal:'cloak',
    text:'娘织的，外婆染的。爹说天一亮就来叫我。我坐在门槛上，靴子都没脱……等了一整夜。',
    when:s=>has(s,'cloak')&&!s.flags.mentor&&!s.flags.fled,delta:{trust:4,fear:-3}},
  patrol:{who:'guard',label:'问起从前的夜巡',title:'卸任的副队长',requires:'gate',reveal:'gate',
    text:'我原是副队长。替罗恩带了好一阵队，才退下来守门。你问他？有几回我看他在鸦之森前转了三圈，最后坐到了河边。',delta:{trust:1}},
  tavernHours:{who:'barkeep',label:'问罗恩平常几时来',title:'巡逻时辰的酒客',requires:'drinks',reveal:'drinks',
    text:'每天都来。巡夜哨响第二遍，他有时还坐在这儿。要是有人来找，他就从后头溜了。',delta:{trust:1}},
  family:{who:'dyer',label:'问起架上的旧披风',title:'未曾穿上的披风',requires:'cloak',reveal:'cloak',
    text:'闺女织的，我给染的。去年新月那晚，我女婿说巡完夜来拿，天亮就带罗恩头一回进林子。后来……他们只给我送来一张失踪告示。',delta:{trust:1}},
  weave:{who:'gardener',label:'问她为谁织的披风',title:'织工的儿子',requires:'cloak',reveal:'cloak',
    text:'给我儿子罗恩的。他爹是上一任队长，原说要亲手给他系上。我娘连扣眼都改了三回。',delta:{trust:1}},
  harvest:{who:'villager',label:'打听镇上谁家常办酒席',title:'金穗门前的梨筐',requires:'supply',reveal:'supply',
    text:'我和丈夫给镇长府送麦子和梨。每回那支商队进镇，后厨都得再添两张长桌。',delta:{trust:1}},
  cargo:{who:'ferryman',label:'拿货单上的数目请他核对',title:'没上过渡船的货',requires:'cargo',reveal:'cargo',
    when:s=>has(s,'route')||has(s,'loot'),text:'我替河运仓管货，每一趟都记了。可仓西歪树底下，那几捆货我连碰都没碰过。你可别说是我漏的账。',delta:{interest:2,trust:1}},
  customs:{who:'clerk',label:'拿房签问他货物的来路',title:'霍尔的顾虑',requires:'loot',receive:'loot',
    when:s=>has(s,'loot')&&!s.flags.raid,delta:{interest:2,fear:1},text:'放低点，别让领班看见。我只管写账。要是渡工把差额算到我头上，这活我就保不住了。'},
  bypass:{who:'clerk',label:'用渡工的证词替他核清差额',title:'明账之外的货路',requires:'irregular',reveal:'irregular',receive:'cargo',
    when:s=>has(s,'cargo')&&relation(s,'clerk').interest>=2&&!s.flags.raid,delta:{trust:2,interest:-2,debt:1},
    text:'好，你替我作证。歪树下的货走林子，不上船，也不进明账。你看到的那些房签，就是从那条路运来的。'},
  missing:{who:'mayor',label:'询问上一任队长的下落',title:'镇长的失踪说法',requires:'cover',reveal:'cover',
    when:s=>!s.flags.confessed&&!s.flags.deposed&&(s.flags.old||has(s,'cloak')||has(s,'gate')),
    text:'去年的新月夜，他在鸦之森失了踪。那一晚，他根本没有回来。',delta:{fear:1}},
  confront:{who:'mayor',label:'对照巡号、宴客簿和断牌',title:'新月夜的供词',requires:'murder',reveal:'murder',
    when:s=>homicide(s)&&!s.flags.confessed&&!s.flags.deposed,change:{confessed:true},
    text:'他来报告狼踪，撞见我跟维克托谈分成。维克托以为我带人来围剿，拔刀就砍。我……是我把那一夜写成了失踪。',delta:{trust:-3,fear:4}},
  tellRon:{who:'ron',label:'把镇长的供词告诉罗恩',title:'罗恩听到了真相',requires:'cloak',receive:'murder',
    when:s=>s.flags.confessed&&has(s,'murder')&&!s.flags.fled,
    text:'他回来了……爹那晚真的回来了。让我坐一会儿。等我想好怎么跟娘说，我自己去。',delta:{trust:2,fear:-2,promise:'亲自去告诉母亲'}},
  deal:{who:'mayor',label:'追问他为何替外乡人付房费',title:'三年前的交易',requires:'pact',reveal:'pact',
    when:s=>s.flags.confessed&&!s.flags.deposed,
    text:'三年前，维克托换了手下的规矩，隔三差五就来抢。我替旅人付房钱，换他们放过镇民。后来分到第一袋银子，我就再也没提过收手。',delta:{fear:1}},
  protection:{who:'mayor',label:'对照暗窖房签，追问建仓缘由',title:'以河运仓换来的庇护',requires:'warehouse',reveal:'warehouse',
    when:s=>s.social.done.deal&&has(s,'irregular')&&!s.flags.deposed,
    text:'副队长退了，罗恩又撑不起那支队。我把仓修在北岸，准他们在底下藏东西，换他们护镇。他们倒是真会挑对手。',delta:{fear:1}}
};
function available(s,id){
  const t=topics[id];
  if(!Object.hasOwn(topics,id)||s.phase===4)return false;
  if(s.actor&&s.actor!==t.who)return false;
  if(id==='family'&&s.flags.mentor)return false;
  if(t.who==='mayor'&&s.flags.deposed||t.who==='clerk'&&s.flags.raid)return false;
  if(t.who==='ron'&&(s.flags.fled||s.flags.mentor))return false;
  if(t.who==='ron'&&s.place==='tavern'&&s.clock.events.some(e=>e.id==='ronLeaves'))return false;
  return !s.social?.done[id]&&(!t.place||s.place===t.place)&&(!t.requires||knows(s,t.who,t.requires))&&(!t.when||t.when(s));
}
const events={
  witness:['ambush','听闻','witness',{trust:2,fear:-1,debt:1,promise:'有人陪同就出面作证'}],
  askKeeper:['asked','听闻','keeper',{trust:1}],inquiry:['asked','亲历','柜台'],scout:['mark','物证','客房门柱'],
  erase:['erased','亲历','客房门柱'],drunk:['cubTalk','听闻','ron',{trust:1,debt:-1}],find:['cubTalk','听闻','ron',{trust:1}],
  cart:['tracks','物证','手车'],old:['report','文书','值房巡逻簿'],cage:['cub','亲历','地下室'],
  keep:['kept','亲历','地下室'],return:['safe','亲历','林缘'],ledger:['ledger','文书','分账单'],
  alarm:['alarm','亲历','北门'],fight:['retreat','亲历','北门'],evacuate:['rescue','亲历','refugee',{trust:3,debt:2}],
  guard:[null,null,'veteran',{trust:2,promise:'带新人守北门'}],mentor:['pledge','听闻','ron',{trust:2,promise:'亲自带队巡夜'}],
  flee:['fled','亲历','ron',{trust:-1}],raid:['raid','亲历','guard',{trust:2}],depose:['dismissed','亲历','mayor',{fear:3,trust:-3}]
};
function commit(s,id){
  if(!s.social||s.social.done[id])return s;
  const t=topics[id];
  const [key,kind,source,delta]=t?[t.reveal,'听闻',t.who,t.delta]:events[id]??[];
  const mark={...s.social.done,[id]:true};
  s={...s,social:{...s.social,done:mark}};
  if(key)s=learn(s,'hero',key,kind,profiles[source]?.name??source);
  if(delta)s=adjust(s,source,delta);
  if(t?.receive&&!knows(s,t.who,t.receive))s=learn(s,t.who,t.receive,'听闻','游历猎魔人');
  if(id==='mentor')s=learn(s,'dyer','collected','亲历','本人');
  if(id==='tellRon')s=adjust(s,'ron',{trust:-5,fear:2},'mayor');
  if(id==='press')s=learn(s,'ron','panic','谎言','本人');
  if(id==='inquiry')s=learn(s,'hero','message','听闻','灰兜帽');
  if(id==='askKeeper')s=learn(s,'hero','message','听闻','旅店掌柜');
  if(id==='patrol')s=learn(s,'hero','deputy','听闻','守门人');
  if(id==='ask')s=adjust(learn(s,'mayor','ambush','听闻','游历猎魔人'),'mayor',{fear:1,trust:-1});
  if(id==='thanks')s=adjust(s,'villager',{trust:2});
  if(id==='raid')s=learn(s,'guard','ledger','文书','分账单');
  if(id==='witness')s=learn(s,'witness','promise','亲历','本人');
  if(id==='ledger')s=learn(s,'hero','pick','亲历','客房门前');
  if(id==='confront'||id==='depose'&&s.flags.confessed){
    s=learn(s,'hero','murder','供词','镇长');
    s=learn(s,'hero','split','供词','镇长');
    s=learn(s,'mayor','relic','听闻','游历猎魔人');
  }
  if(id==='depose'){
    s=learn(s,'mayor','dismissed','亲历','井边');
    s=learn(s,'mayor','ambush','听闻','养伤的旅人');
    s=adjust(s,'witness',{promise:'已在井边作证',fear:-1});
    s=learn(s,'witness','dismissed','亲历','井边');
    s=adjust(s,'mayor',{trust:-5},'chief');
  }
  if(id==='keep'||id==='return'){
    const present=s.clock.events.some(e=>e.id==='ronArrives');
    if(present){
      s=learn(s,'ron',key,'亲历','地下室');
      s=adjust(s,'ron',id==='keep'?{trust:2,debt:1}:{trust:-1,interest:1});
    }
  }
  if(id==='evacuate'||id==='raid'||id==='mentor'||id==='flee')s=learn(s,source,key,'亲历','本人');
  return s;
}
function restore(s){
  if(s.social?.version===2&&s.social.met&&s.social.knowledge&&s.social.ties&&s.social.done)return s;
  const f=s.flags;
  let next={...s,social:{...initial(),legacyCase:!!(f.witness&&f.scout&&f.old)}};
  for(const [flag,id] of Object.entries({inquiry:'inquiry',scout:'scout',askedKeeper:'askKeeper',witness:'witness',cart:'cart',
    ledger:'ledger',returned:'return',kept:'keep',evacuated:'evacuate',fought:'fight',deposed:'depose',raid:'raid'})){
    if(f[flag])next=commit(next,id);
  }
  if(f.mentor)next=commit(next,'mentor');
  if(f.fled)next=commit(next,'flee');
  if(f.kept&&!f.mentor&&!f.fled&&!candid(next))next=adjust(next,'ron',{trust:2});
  if(f.cub&&!f.kept&&!f.returned)next=learn(next,'hero','cubTalk','听闻','旧日见闻');
  // The old patrol book mentioned a different incident. Never count it as the new report.
  if(f.old)next={...next,flags:{...f,legacyOld:true,old:false}};
  return next;
}
// Conversation input is narrower than the private perspective. A topic
// returns only the line allowed now, never the motive or the hidden claim.
function utterance(s,actor,id){
  const topic=topics[id];
  if(!topic||topic.who!==actor||!available(s,id))return null;
  return {actor,voice:profiles[actor].voice,text:topic.text};
}
return {adjust,name:id=>profiles[id]?.name,custody,utterance,initial,restore,meet,inspect,learn,knows,knowledge,perspective,relation,world,commit,collusion,homicide,candid,topics,available};
})();
if(typeof module!=='undefined')module.exports=ashfordLore;
