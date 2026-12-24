// Each home is linked to its existing street door. All residents use the same
// collision, dialogue, portrait and NPC control code as the original cast.
const households=[
  ['potter','陶匠阿槐','apron','#a06346','我给客栈烧的灯罩，底下都有我的圆印。昨晚有人拿来一盏刻着三角的，问能不能烧掉那道印。那不是我做的。','灰渡的陶灯原本盖圆印，另有人在灯上刻三角。','三角灯罩','三条刻痕深浅不一，沟里还有新刮下的陶粉。','shelf'],
  ['scribe','抄书人芮安','cap','#657485','镇长让我誊过三张剿匪路图。过石桥往东的滩道早塌了，他偏要我一笔不改地画。我只好把草稿留下。','镇长多次让人誊抄同一条过石桥的旧路。','压着镇印的草图','三张旧稿在石桥处都有同一道折痕。','table'],
  ['dyer','染布婆婆','wrap','#856996','这蓝得染三回。最后那遍不下水，披风见了雨就要掉色。',null,'未曾穿上的披风','披风里缝着一张字条。「娘织，外婆染。给罗恩，明早跟爹头一回巡猎。」落款是老队长，日期是一年前的新月夜。','chest'],
  ['cobbler','补靴匠南叔','apron','#927448','罗恩那双官靴，后跟一点没磨，鞋尖倒磕坏了。他说是追狼，我在鞋缝里挑出来的分明是地窖门那种红漆。','罗恩的官靴很少走山路，鞋上却沾着门漆。','待补的靴底','厚底几乎没磨平，鞋头留着一小块暗红漆皮。','stool'],
  ['ferryman','老渡工','cap','#4f7875','石桥那头是山路。粮食和梨子要往下游送，都从梨园东边的渡口装船。桥头的三角灯一亮，我就留船。头一回我以为是商队，等来的却是镇长一个人。他在对岸下船，连灯都不许我点。','老渡工曾在三角灯亮起时送镇长独自过河。','潮汐木牌','渡次刻痕里夹着三角。旁边一行小字写着「不点船灯」。','barrel'],
  ['carver','刻哨人小栎','hood','#7c7553','北门两短一长，是收队的哨。前天新人练这个，才吹了第一声，罗恩就把汤碗扣在头上了。我们都装作没看见。','罗恩听到警哨时慌了神。','一对木哨','大哨边缘已经磨圆，小哨上的队徽还没刻完。','shelf']
];
buildings.filter(b=>!b.kind).forEach((b,i)=>{
  const [id,name,shape,coat,say,note,propName,description,workbench]=households[i];
  const room='home_'+id;
  const door=scenes.town.find(o=>o.type==='facade'&&o.x===b.door&&o.y===b.y+b.h-1);
  door.door=room;door.spawn=[13,13];
  areaName[room]=b.name;start[room]=door.spawn;bounds[room]=[11,7,11,8];
  furnish(room,[
    ['bed',20,8,1,2,id],...(id==='dyer'?[['bed',16,8,1,2,'gardener']]:[]),[workbench,12,8,2],['table',17,10,2],['stool',18,11],
    ['bench',11,11,2],['planter',21,12],['shelf',16,7,2],['chest',18,8],
    [['crate','linen','linen','crate','barrel','crate'][i],11,9]
  ]);
  cast[id]={name,shape,coat,hair:'#665047',trim:'#c1a578'};
  scenes[room]=[portal('out',13,14,'exit','走出民居','town',[door.x,door.y+1]),
    object(id,15,10,'npc',name,{say,note}),object('keepsake',14,8,['markedLamp','chart','cloth','sole','tides','whistles'][i],propName,{say:description})];
});

// East Street extends beyond the original map. Keep the street door, the
// return tile and the interior entrance together, even when a plot moves.
function residence(room,name,rect,entry,items,objects,plot){
  const [,t,,h]=rect;
  areaName[room]=name;bounds[room]=rect;start[room]=entry;
  furnish(room,items);scenes[room]=objects;
  if(!plot)return;
  const [x,y,cols,rows,door,palette]=plot;
  buildings.push({kind:room,name,x,y,w:cols,h:rows,door,palette});
  scenes.town.push(portal(room,door,y+rows-1,'facade',name,room,entry));
  objects.unshift(portal('out',entry[0],t+h-1,'exit','回到东街','town',[door,y+rows]));
}
function upstairs(lower,upper,x,y){
  scenes[lower].push({...portal('stairs',x,y,'stairs','上楼 · '+areaName[upper],upper,start[upper]),upstairs:true});
  const [u,v]=start[upper];
  scenes[upper].push(portal('stairs',u,v+1,'stairs','下楼 · '+areaName[lower],lower,[x,y+1]));
}
function belonging(id,x,y,type,name,say){return object(id,x,y,type,name,{say});}

residence('home_guard','守门人的家',[11,7,10,8],[15,13],[
  ['bed',12,8,1,2,'guard'],['chest',13,8],['rack',17,7,2],['fire',20,8],
  ['table',17,11,2],['stool',18,12],['bench',11,12,2],['planter',20,13]
],[
  belonging('watch',15,8,'whistles','换岗用的哨子','一长一短两支哨子。绳结上缝着一小片蓝布，跟守门人肩头缺的那一角正好相称。'),
  belonging('pair',14,13,'boots','两只左靴','两只都是左脚，靴口各写了半个名字。守门人和接班的伙计，大概还没发现穿错了。')
],[33,4,5,4,35,['#394356','#536b81','#94acb2','#c4ac87']]);

residence('barracks','猎魔队宿舍',[10,6,14,10],[16,14],[
  ['bed',11,7,1,2,'veteran'],['bed',14,7,1,2,'hunter'],['bed',18,7,1,2],['bed',21,7,1,2],
  ['chest',12,7],['chest',15,7],['chest',19,7],['chest',22,7],
  ['rack',10,11,2],['bench',14,10,5],['table',14,11,5],['bench',14,12,5],
  ['linen',21,13,2],['barrel',10,14],['fire',23,10]
],[
  belonging('roll',12,11,'book','宿舍点名册','最左边一铺归老巡夜人，隔壁昨天刚搬来个新兵。往后的名字一个个用细线划掉了，最末一笔墨还没干。'),
  belonging('patch',21,11,'tag','缝到一半的臂章','新兵照着老巡夜人的样子缝了只狼头。两只耳朵一高一低，倒像只刚睡醒的小狗。'),
  object('hunter',19,12,'npc','猎魔队员',{show:s=>s.phase===0||s.phase===3,
    say:'我刚搬来。靠窗那铺是老巡夜人的，他说夜里光听风声就能知道北门关没关严。'})
],[33,10,6,4,35,['#3c445a','#52677b','#93acb3','#b3a58e']]);

residence('home_ron','罗恩的队长官舍',[11,7,11,8],[16,13],[
  ['bed',19,8,1,2,'ron'],['chest',20,8],['rack',12,7,2],['shelf',15,7,2],
  ['table',12,11,2],['stool',13,12],['bench',18,12,2],['planter',11,13],['fire',21,11]
],[
  belonging('letter',16,9,'letter','没寄出的家书','「等我到了王都，就接你们来看阅兵。」纸上只有这一句。落款处的「皇家」两个字，写了又刮，刮了又写。'),
  belonging('case',18,9,'chest','擦得发亮的行李箱','箱底已经捆好了两根背带。提手上系着一张写有「王都」的木签。')
],[48,11,5,4,50,['#393d56','#535580','#b2a4ac','#dcc5a6']]);

residence('home_well','麦农夫妇的家',[11,7,12,8],[16,13],[
  ['bed',12,8,1,2,'villager'],['bed',20,8,1,2,'refugee'],['linen',14,7,2],
  ['shelf',17,7,2],['chest',21,8],['table',14,11,2],['stool',14,12],['stool',15,10],
  ['bench',19,12,2],['crate',21,12],['fire',11,11],['planter',22,13]
],[
  belonging('harvest',22,12,'pears','自家收的梨','篮沿有一道深深的扁担印。最底层的梨用干麦秸隔开，搬回家时一个也没碰坏。'),
  belonging('water',16,11,'kettle','井水壶','壶底刻着两个人的名字。壶把上系着一条红布，和井边那位农妇的发带一样。'),
  belonging('linen',19,8,'linenBasket','床头的布篮','上面压着一张字条。「我去井边了。你先回来就生火，饭等我回来一起吃。」'),
  object('refugee',19,10,'npc','腿上缠着绷带的农夫',{show:s=>s.phase===3&&s.flags.evacuated,
    greeting:'昨晚要不是你搬开横梁，我哪能走回家。她从井边提了两趟水，替我洗伤口，自己却到天亮才合眼。'})
],[35,16,5,3,37,['#6e4142','#b36350','#edac7d','#d9b585']]);

residence('home_patron','木匠的家',[11,7,11,8],[16,13],[
  ['bed',20,8,1,2,'patron'],['chest',19,8],['shelf',12,7,3],['crate',11,9],['crate',12,9],
  ['bench',12,12,2],['stool',14,12],['table',18,11,2],['stool',19,12],['barrel',21,13]
],[
  belonging('work',14,9,'pottery','装满刨花的陶罐','木匠把卷得最圆的刨花都挑了出来。旁边搁着几只没装尾巴的小木羊。'),
  belonging('plan',16,9,'chart','门窗尺寸图','一整张纸都画满了镇长宅邸的窗子。余下窄窄的一条，才是北门坏掉的门闩。')
],[42,16,5,4,44,['#64432f','#987138','#d5ad64','#c9aa87']]);

residence('home_barkeep','灰炉酒馆 · 酒保阁楼',[12,8,9,7],[19,13],[
  ['bed',13,9,1,2,'barkeep'],['chest',14,9],['bottles',17,8,3],
  ['table',15,11,2],['stool',15,12],['barrel',12,13],['planter',20,10]
],[
  belonging('baking',17,11,'bread','一篮烤糊的兔子面包','耳朵都烤焦了。篮子里搁着一块小牌子，写着「留给自己，不许端下楼」。')
]);
upstairs('tavern','home_barkeep',23,9);

residence('manor','镇长宅邸 · 金穗大厅',[9,6,15,11],[16,15],[
  ['shelf',10,6,3],['shelf',20,6,2],['fire',16,6],
  ['planter',14,7],['planter',18,7],['planter',14,15],['planter',18,15],
  ['table',10,10,4],['bench',10,9,4],['bench',10,11,4],
  ['table',19,10,4],['bench',19,9,4],['bench',19,11,4],
  ['chest',10,14,2],['chest',21,14,2]
],[
  belonging('guests',13,13,'ledger','鎏金宴客簿','一年前的新月夜，座上又是那支常来的商队。客名旁的三角压印缺了个角，印缝里还留着金粉。'),
  belonging('wine',19,13,'vase','蓝釉长颈瓶','瓶底贴着渡口的货签。只这一只瓶子的运费，就够给整队猎魔人换双新靴子了。')
],[40,2,11,6,45,['#312640','#573357','#c88676','#ddc2a1']]);

residence('manorUp','镇长宅邸 · 私人书房与卧室',[10,6,14,10],[22,13],[
  ['bed',12,8,2,2,'mayor'],['chest',10,8],['chest',14,8],['linen',11,12,3],
  ['partition',16,6,1,5],['shelf',17,6,3],['shelf',21,6,2],
  ['counter',18,10,3],['stool',19,9],['bench',18,12,3],['planter',23,8],['planter',10,14]
],[
  belonging('seal',21,10,'quill','印泥旁的羽毛笔','笔尖沾着渡口常用的蓝墨水。镇公所的公文一向只用黑墨。'),
  belonging('lamp',14,10,'markedLamp','帷帐边的陶灯','金线织成的帷帐旁，偏偏搁着一盏粗陶灯。朝墙的那面，有三道连在一起的刻痕。')
]);
upstairs('manor','manorUp',22,7);
