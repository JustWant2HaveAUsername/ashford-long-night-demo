const encounterLines={
  scout:[
    ['stranger','刚进镇的那位猎魔人，住的是哪一间？我是替商队捎话的。','keeper'],
    ['keeper','楼上靠街。你把话留给我，我转告。','stranger']
  ],
  mark:[
    ['hero','他在门柱下画了个三角……那是我的房间。']
  ],
  ledger:[
    ['burglar','……你还醒着？见鬼！']
  ]
};
// Existing saves use the original note strings as discovery keys. Keep them
// stable, and save the chosen dialogue separately from the quest state.
const actionTitles={
  ...Object.fromEntries(Object.entries(lore.topics).map(([id,t])=>[id,t.title])),
  witness:'石桥伏击的证人',inquiry:'柜台前的陌生人',askKeeper:'没留下的口信',scout:'门柱下的三角记号',erase:'擦去白痕',drunk:'罗恩的醉话',old:'老队长的最后一笔',
  cart:'手车里的银毛',cage:'笼中的白狼幼兽',find:'罗恩的供述',return:'母兽带走幼崽',
  keep:'石窖的钥匙',ledger:'盖着镇印的分账单',fight:'北门退敌',mentor:'罗恩的夜巡表',
  flee:'留下的徽章',guard:'旧巡夜人归队',raid:'渡口截赃',depose:'镇长下台',thanks:'写给王都的信'
};
const objectTitles={
  potter:'陶灯上的陌生刻印',scribe:'三张相同的剿匪图',dyer:'未曾穿上的披风',
  cobbler:'官靴上的红漆',ferryman:'镇长夜渡',carver:'吓坏队长的警哨',
  '皇家药剂师的悬赏':'药剂师的悬赏','旧告示板':'旅店的寻物启事','车辙里的银毛':'通往值房的车辙','客账副本':'免单页的三角压印',
  '走廊上的泥靴':'窗台与缺角靴印','调任申请':'罗恩的调任申请','被刮伤的石板':'暗门前的拖痕'
};
function objectTitle(o){return objectTitles[o.id]??objectTitles[o.name]??o.name;}
function actionLine(o,id,s){
  const voice=voicedAction(id,s);
  if(!voice)return {name:o.name,text:s.story};
  const [role,text]=voice;
  return {role,name:cast[role].name,text};
}
function memoryLines(id,first,result){
  const lines=(id==='scout'?[]:encounterLines[id]??[]).map(([role,text,other])=>({name:cast[role].name,role,text,other}));
  return [first,...lines,result].filter(line=>line?.text);
}
function objectLine(o,room,phase,s){
  const role=o.role??o.id;
  const inBattle=o.id.startsWith('skirmish');
  const ron=role==='ron'&&room==='cellar'?'别站在门口……外面的声音你也听见了吧？':null;
  const reply=s&&o.type==='npc'&&!inBattle?familiarLine(s,role,room):null;
  const intro=o.type==='npc'?(inBattle?o.say:reply??o.greeting??ron??prompts[role]??o.say):
    o.id==='bell'&&phase===1?'钟绳猛地抖起来。门缝间掠过一片火光。':o.say;
  return {name:o.name,text:intro,role:o.type==='npc'?role:null};
}
