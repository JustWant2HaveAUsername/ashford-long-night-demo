const TILE=16, COLS=34, ROWS=22;
const areaName={town:'灰渡镇',inn:'渡鸦旅店 · 一楼',innUp:'渡鸦旅店 · 二楼',tavern:'灰炉酒馆',yard:'猎魔队 · 大厅',backyard:'猎魔队 · 后院',cellar:'猎魔队 · 地下室'};
const start={inn:[12,15],innUp:[20,14],tavern:[12,15],yard:[12,15],backyard:[12,15],cellar:[13,14],town:[15,15]};
const buildings=[
  {x:4,y:7,w:7,h:5,door:7,kind:'inn',name:'渡鸦旅店',palette:['#623d42','#a95952','#d38968','#deb38b']},
  {x:23,y:10,w:7,h:4,door:26,kind:'tavern',name:'灰炉酒馆',palette:['#3b5141','#658163','#a6ad78','#d5ad82']},
  {x:23,y:3,w:8,h:5,door:26,kind:'yard',name:'猎魔队值房',palette:['#3d515c','#638493','#a3b9b3','#aaaba2']},
  {x:3,y:3,w:5,h:3,door:5,name:'陶匠的小屋',palette:['#69483d','#a77a51','#d0a06e','#d1ac84']},
  {x:10,y:3,w:4,h:3,door:11,name:'北巷民居',palette:['#414c59','#637887','#a1a9a2','#bea586']},
  {x:4,y:16,w:5,h:3,door:6,name:'织工的小屋',palette:['#654e46','#906c5c','#c79174','#d9b88b']},
  {x:10,y:17,w:4,h:3,door:11,name:'南街民居',palette:['#4b5544','#738263','#b8b583','#cdb492']},
  {x:23,y:17,w:5,h:3,door:25,name:'渡工的家',palette:['#5e464a','#976c71','#bd9092','#d9b499']},
  {x:29,y:16,w:4,h:3,door:30,name:'南巷民居',palette:['#62513e','#997941','#c7a366','#dbba8e']}
];
const bounds={inn:[10,6,14,11],innUp:[10,6,14,11],tavern:[9,6,16,11],yard:[10,6,14,11],backyard:[9,5,16,12],cellar:[11,7,12,9]};
const object=(id,x,y,type,name,opts={})=>({id,x,y,type,name,...opts});
const portal=(id,x,y,type,name,door,spawn)=>object(id,x,y,type,name,{door,spawn});
const furniture=(type,x,y,w,h)=>({type,x,y,w,h});
const fixtures={
  inn:[furniture('counter',15,8,5,1),furniture('shelf',16,6,3,1),furniture('table',11,10,2,1),furniture('stool',11,11,1,1),furniture('barrel',22,12,1,1)],
  innUp:[furniture('partition',10,10,3,1),furniture('partition',14,10,2,1),furniture('partition',17,10,2,1),furniture('partition',20,10,1,1),furniture('partition',22,10,2,1),furniture('partition',15,6,1,4),furniture('partition',19,6,1,4),furniture('bed',11,7,1,1),furniture('bed',17,7,1,1),furniture('chest',21,7,1,1)],
  tavern:[furniture('bottles',15,6,7,1),furniture('counter',14,8,9,1),furniture('table',11,11,3,1),furniture('table',18,11,2,1),furniture('table',21,13,2,1),furniture('stool',11,12,1,1),furniture('stool',13,12,1,1),furniture('stool',18,12,1,1),furniture('stool',22,14,1,1),furniture('barrel',10,7,1,1)],
  yard:[furniture('shelf',11,6,3,1),furniture('table',14,9,5,2),furniture('stool',14,8,1,1),furniture('stool',17,8,1,1),furniture('stool',14,11,1,1),furniture('stool',17,11,1,1),furniture('chest',22,12,1,1)],
  backyard:[furniture('rack',11,7,4,1),furniture('rack',19,7,4,1),furniture('barrel',21,10,1,1),furniture('chest',12,10,1,1)],
  cellar:[furniture('barrel',12,8,1,1),furniture('chest',20,8,2,1),furniture('barrel',20,13,1,1)]
};
const scenes={
  town:[
    ...buildings.map(b=>object(b.kind??'home-'+b.door+'-'+b.y,b.door,b.y+b.h-1,'facade',b.name,b.kind?{door:b.kind,spawn:start[b.kind]}:{say:'门上的小木牌写着「夜里请轻敲」。屋内有人低声说话。'})),
    object('cart',15,5,'cart','带泥的手车',{place:'gate',acts:['cart'],say:'车板的缝隙里粘着泥和枯草。'}),
    object('guard',19,5,'npc','守门人',{coat:'#526a83',place:'gate',acts:['raid'],say:'「往北就是林地。天黑之后，过桥得多留个心眼。」'}),
    object('bell',17,3,'bell','北门警钟',{place:'gate',acts:['alarm'],say:'一根粗麻绳从生了铜锈的警钟垂下。'}),
    object('well',17,12,'well','石井',{say:'井沿被往来取水的人磨得光亮。'}),
    object('mayor',18,12,'npc','镇长',{coat:'#95637a',place:'square',acts:['depose','ask'],hide:s=>s.flags.deposed,say:'「路过灰渡的客人都可以歇一晚。房钱就算在我账上。」'}),
    object('villager',15,12,'npc','镇民',{coat:'#985e43',place:'square',acts:['thanks'],say:'「天快黑了。愿你在灰渡睡个好觉。」'}),
    object('road',17,20,'sign','王都路牌',{place:'square',acts:['leave'],say:'南行三日即是王都。镇外的山路夜间没有灯。'}),
    object('skirmishA',15,7,'npc','猎魔队员',{role:'hunter',show:s=>s.phase===2&&!s.flags.evacuated,say:'再撑一下！先把街上的人送走！'}),
    object('skirmishB',19,7,'npc','守门人',{role:'guard',show:s=>s.phase===2&&!s.flags.evacuated,say:'左边守不住了！谁来扶一把伤员？'}),
    ...[[15,'packA'],[19,'packB']].map(([x,id])=>object(id,x,6,'monster','林地魔物',{show:s=>s.phase===2&&!s.flags.evacuated,say:'猎魔队挡住了它的去路。'})),
    object('beast',17,6,'beast','银灰巨兽',{place:'gate',acts:['fight'],show:s=>s.phase===2,say:'巨兽低着头在断木间踱步。几名镇民还没越过拒马。'}),
    object('refugee',16,8,'npc','被困的镇民',{coat:'#af7154',place:'gate',acts:['evacuate'],show:s=>s.phase===2&&!s.flags.evacuated,say:'横梁挡住了他们通向石屋的路。'}),
    object('gardener',8,15,'npc','织工',{coat:'#837297',say:'「白日里，马车都绕过井边。夜里可就另说了。」'})
  ],
  inn:[
    portal('out',12,16,'exit','走出旅店','town',[7,12]),
    portal('stairs',22,7,'stairs','去旅店二楼','innUp',start.innUp),
    object('witness',13,10,'npc','养伤的旅人',{coat:'#a16b50',place:'inn',acts:['witness'],say:'旅人裹紧领口，望着炉火咳了几声。'}),
    object('keeper',17,7,'npc','旅店掌柜',{coat:'#667c55',say:'「上楼后，靠街那间留给了你。」'}),
    object('fire',10,8,'fire','炉火',{say:'湿木偶尔在炉膛里轻响。'})
  ],
  innUp:[
    portal('stairs',20,15,'stairs','回旅店一楼','inn',[22,8]),
    object('window',22,6,'window','临街木窗',{place:'inn',acts:['scout','ledger'],say:'透过它能看见旅店后门和柜台侧面的半扇窗。'}),
    object('bed',22,8,'bed','你的床铺',{place:'inn',acts:['night'],say:'床头放着用细绳捆好的行囊。'})
  ],
  tavern:[
    portal('out',12,16,'exit','走出酒馆','town',[26,14]),
    object('barkeep',18,7,'npc','酒保',{coat:'#718652',say:'「麦酒在桶里。想点一杯，到吧台后面也能找到我。」'}),
    object('ron',16,12,'npc','猎魔队长罗恩',{coat:'#53708b',place:'tavern',acts:['drunk'],show:s=>s.phase===0,say:'罗恩把空杯翻过来，低头拢了拢斗篷。'}),
    object('patron',14,11,'npc','喝酒的木匠',{coat:'#a68544',say:'「从前林子里一有动静，夜巡的人早就上路了。」'}),
    object('fire',10,9,'fire','壁炉',{say:'火光照在空着的长椅上。'})
  ],
  yard:[
    portal('out',12,16,'exit','走出值房','town',[26,8]),
    portal('rear',21,6,'exit','通往后院','backyard',start.backyard),
    object('book',20,9,'book','巡逻簿',{place:'yard',acts:['old'],say:'纸页皱起，有几处墨迹深得盖住了旧字。'}),
    object('veteran',13,13,'npc','旧巡夜人',{coat:'#777b51',place:'yard',acts:['guard'],say:'他一边磨枪尖，一边听着北门方向的声响。'})
  ],
  backyard:[
    portal('hall',12,16,'exit','回值房大厅','yard',[21,7]),
    portal('hatch',19,10,'hatch','地窖暗门','cellar',start.cellar),
    object('rack',16,7,'rack','兵器架',{say:'长柄兵器按长度排好。架子下有拖动重物留下的擦痕。'})
  ],
  cellar:[
    portal('stairs',13,15,'stairs','回到后院','backyard',[19,11]),
    object('cage',19,9,'cage','苫布下的木笼',{place:'yard',acts:['cage','find','return','keep'],hide:s=>s.flags.returned||s.flags.fought&&!s.flags.kept,say:'苫布底下偶尔有擦过木板的声音。'}),
    object('ron',17,11,'npc','猎魔队长罗恩',{coat:'#53708b',place:'yard',acts:['find','mentor','flee'],show:s=>s.phase>=2&&!s.flags.fled,say:'队长把腰间的徽章摘下来，握在掌心。'})
  ]
};
const woods=[[1,2],[2,4],[1,8],[2,14],[1,17],[3,20],[9,20],[21,20],[31,20],[32,13],[32,9],[32,5],[9,2],[21,3]];
function activeObjects(area,s){
  const poses=s.npcs?.[s.phase]?.[area];
  return scenes[area].filter(o=>(!o.show||o.show(s))&&(!o.hide||!o.hide(s)))
    .map(o=>o.type==='npc'&&poses?.[o.id]?{...o,...poses[o.id]}:o);
}
function tileBlocked(area,x,y,s,hidden=[]){
  if(x<1||y<1||x>=COLS-1||y>=ROWS-1)return true;
  const inside=({x:a,y:b,w,h})=>x>=a&&x<a+w&&y>=b&&y<b+h;
  if(area==='town'){
    if(buildings.some(inside)||woods.some(([tx,ty])=>tx===x&&ty===y))return true;
  }else{
    const [a,b,w,h]=bounds[area];
    if(!inside({x:a,y:b,w,h})||fixtures[area].some(inside))return true;
  }
  return activeObjects(area,s).some(o=>!hidden.includes(o.id)&&o.x===x&&o.y===y);
}
function pathTo(area,from,goals,s,avoid,hidden=[]){
  const queue=[[from,[]]], seen=new Set([from.join(',')]);
  for(let i=0;i<queue.length;i++){
    const [[x,y],path]=queue[i];
    if(goals.some(([a,b])=>x===a&&y===b))return path;
    for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const next=[x+dx,y+dy], k=next.join(',');
      if(avoid&&next[0]===avoid[0]&&next[1]===avoid[1])continue;
      if(!seen.has(k)&&!tileBlocked(area,...next,s,hidden)){
        seen.add(k);queue.push([next,[...path,next]]);
      }
    }
  }
  return null;
}
const sides=({x,y})=>[[x,y+1],[x-1,y],[x+1,y],[x,y-1]];
function objectActions(s,o){
  return o.place ? actions({...s,place:o.place}).filter(a=>o.acts.includes(a.id)) : [];
}
if(typeof module!=='undefined')module.exports={scenes,activeObjects,tileBlocked,pathTo,sides,start};
