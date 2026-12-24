const TILE=16, COLS=55, ROWS=22;
const areaName={town:'灰渡镇',inn:'渡鸦旅店 · 一楼',innUp:'渡鸦旅店 · 二楼',tavern:'灰炉酒馆',yard:'猎魔队 · 大厅',backyard:'猎魔队 · 后院',cellar:'猎魔队 · 地下室'};
const start={inn:[12,15],innUp:[20,14],tavern:[12,15],yard:[12,15],backyard:[12,15],cellar:[13,14],town:[15,15]};
const buildings=[
  {x:4,y:7,w:7,h:5,door:7,kind:'inn',name:'渡鸦旅店',palette:['#623d42','#a95952','#d38968','#deb38b']},
  {x:23,y:10,w:7,h:4,door:26,kind:'tavern',name:'灰炉酒馆',palette:['#3b5141','#658163','#a6ad78','#d5ad82']},
  {x:23,y:3,w:8,h:5,door:26,kind:'yard',name:'猎魔队值房',palette:['#3d515c','#638493','#a3b9b3','#aaaba2']},
  {x:3,y:3,w:5,h:3,door:5,name:'陶匠的小屋',palette:['#69483d','#a77a51','#d0a06e','#d1ac84']},
  {x:10,y:3,w:4,h:3,door:11,name:'抄书人之家',palette:['#414c59','#637887','#a1a9a2','#bea586']},
  {x:4,y:16,w:5,h:3,door:6,name:'染布婆婆与织工的家',palette:['#654e46','#906c5c','#c79174','#d9b88b']},
  {x:10,y:17,w:4,h:3,door:11,name:'补靴匠的家',palette:['#4b5544','#738263','#b8b583','#cdb492']},
  {x:23,y:17,w:5,h:3,door:25,name:'渡工的家',palette:['#5e464a','#976c71','#bd9092','#d9b499']},
  {x:29,y:16,w:4,h:3,door:30,name:'刻哨人的家',palette:['#62513e','#997941','#c7a366','#dbba8e']}
];
const bounds={inn:[10,6,14,11],innUp:[10,6,14,11],tavern:[9,6,16,11],yard:[10,6,14,11],backyard:[9,5,16,12],cellar:[11,7,12,9]};
const object=(id,x,y,type,name,opts={})=>({id,x,y,type,name,...opts});
const portal=(id,x,y,type,name,door,spawn)=>object(id,x,y,type,name,{door,spawn});
const furniture=(type,x,y,w,h)=>({type,x,y,w,h});
// One footprint per solid object. Tabletop clues own their supporting stand.
// The same footprint is used for navigation, depth sorting and rendering.
const fixtures={};
function furnish(room,items){
  fixtures[room]=items.map(([type,x,y,w=1,h=1,resident])=>({...furniture(type,x,y,w,h),resident}));
}
furnish('inn',[
  ['shelf',11,6,3],['keys',16,6,3],['chest',20,6],['counter',16,8,4],
  ['table',11,10,2],['stool',11,11],['bench',10,14,2],['planter',10,12],
  ['table',20,12,2],['stool',21,13],['stool',19,13],['bench',21,15,2],['barrel',23,9],['crate',23,10]
]);
furnish('innUp',[
  ['partition',10,10,3],['partition',14,10,2],['partition',17,10,4],['partition',22,10,2],
  ['partition',15,6,1,4],['partition',19,6,1,4],['bed',11,7,1,2,'keeper'],['bed',17,7,1,2,'witness'],
  ['chest',20,7],['table',13,7],['stool',13,8],['chest',18,7],
  ['bench',11,13,3],['table',22,13],['planter',10,15],['planter',23,15],['linen',15,15,2]
]);
furnish('tavern',[
  ['bottles',15,6,7],['counter',14,8,9],['barrel',23,6],['barrel',24,6],['barrel',10,7],
  ['bench',10,15,2],['stool',15,9],['stool',18,9],['stool',21,9],['shelf',11,6,2],
  ['table',11,11,3],['table',18,11,2],['table',22,14,2],
  ['stool',11,12],['stool',13,12],['stool',18,12],['stool',23,15],['planter',24,12]
]);
furnish('yard',[
  ['shelf',11,6,3],['table',14,9,5,2],['stool',14,8],['stool',17,8],['stool',14,11],['stool',17,11],
  ['chest',22,12],['bench',10,10,2],['bench',21,14,2],['rack',17,6,2],['stool',20,11],['barrel',23,8],['chest',11,14]
]);
furnish('backyard',[
  ['rack',11,7,4],['rack',19,7,4],['barrel',21,10],['barrel',22,10],['chest',12,10],
  ['bench',13,13,3],['crate',21,14],['crate',22,14],['planter',10,10],['barrel',10,6]
]);
furnish('cellar',[
  ['barrel',12,8],['chest',20,8,2],['barrel',20,13],['crate',13,8],['crate',14,8],
  ['barrel',12,12],['shelf',16,7,2],['crate',21,13]
]);
const scenes={
  town:[
    ...buildings.map(b=>object(b.kind??'home-'+b.door+'-'+b.y,b.door,b.y+b.h-1,'facade',b.name,b.kind?{door:b.kind,spawn:start[b.kind]}:{say:'门上的小木牌写着「夜里请轻敲」。屋内有人低声说话。'})),
    object('cart',14,5,'cart','带泥的手车',{place:'gate',acts:['cart'],say:'车板的缝隙里粘着泥和枯草。'}),
    object('guard',19,5,'npc','守门人',{hide:s=>s.phase===2&&!s.flags.evacuated,coat:'#526a83',place:'gate',acts:['raid'],say:'「顺着田间大道过石桥就是巡猎林。渡口在下游，得往东走。」'}),
    object('bell',15,3,'bell','北门警钟',{place:'gate',acts:['alarm'],say:'一根粗麻绳从生了铜锈的警钟垂下。'}),
    object('well',17,12,'well','石井',{say:'井沿被往来取水的人磨得光亮。'}),
    object('mayor',18,12,'npc','镇长',{coat:'#95637a',place:'square',acts:['depose','ask'],hide:s=>s.flags.deposed,say:'「路过灰渡的客人都可以歇一晚。房钱就算在我账上。」'}),
    object('villager',15,12,'npc','农妇',{coat:'#985e43',place:'square',acts:['thanks'],say:'「天快黑了。愿你在灰渡睡个好觉。」'}),
    object('road',19,19,'sign','王都路牌',{place:'square',acts:['leave'],say:'南行三日即是王都。镇外的山路夜间没有灯。'}),
    object('skirmishA',15,7,'npc','猎魔队员',{face:'up',role:'hunter',show:s=>s.phase===2&&!s.flags.evacuated,say:'再撑一下！先把街上的人送走！'}),
    object('skirmishB',19,7,'npc','守门人',{face:'up',role:'guard',show:s=>s.phase===2&&!s.flags.evacuated,say:'左边守不住了！谁来扶一把伤员？'}),
    ...[[15,'packA'],[19,'packB']].map(([x,id])=>object(id,x,6,'monster','鸦之森狼群',{face:x===19?'left':'right',show:s=>s.phase===2&&!s.flags.evacuated,say:'猎魔队挡住了它的去路。'})),
    object('beast',17,6,'beast','白狼王',{place:'gate',acts:['fight'],show:s=>s.phase===2,say:'白狼王低着头在断木间踱步。几名镇民还没越过拒马。'}),
    object('refugee',16,8,'npc','受伤的农夫',{coat:'#af7154',place:'gate',acts:['evacuate'],show:s=>s.phase===2&&!s.flags.evacuated,say:'横梁挡住了他们通向石屋的路。'}),
    object('gardener',8,15,'npc','织工',{coat:'#837297',say:'「白日里，马车都绕过井边。夜里可就另说了。」'})
  ],
  inn:[
    portal('out',12,16,'exit','走出旅店','town',[7,12]),
    {...portal('stairs',22,7,'stairs','去旅店二楼','innUp',start.innUp),upstairs:true},
    object('witness',13,10,'npc','养伤的旅人',{coat:'#a16b50',place:'inn',acts:['witness'],say:'旅人裹紧领口，望着炉火咳了几声。'}),
    object('keeper',17,7,'npc','旅店掌柜',{coat:'#667c55',place:'inn',acts:['askKeeper'],say:'「上楼后，靠街那间留给了你。」'}),
    object('fire',10,8,'fire','炉火',{say:'湿木偶尔在炉膛里轻响。'})
  ],
  innUp:[
    portal('stairs',20,15,'stairs','回旅店一楼','inn',[22,8]),
    object('window',22,6,'window','临街木窗',{say:'街对面的屋檐淌着水，窗玻璃上映着屋里的烛光。'}),
    object('bed',22,8,'bed','你的床铺',{h:2,resident:'hero',place:'inn',acts:['night','dawn'],say:'床头放着用细绳捆好的行囊。'})
  ],
  tavern:[
    portal('out',12,16,'exit','走出酒馆','town',[26,14]),
    object('barkeep',18,7,'npc','酒馆老板',{coat:'#718652',say:'「麦酒在桶里。想点一杯，到吧台后面也能找到我。」'}),
    object('ron',16,12,'npc','猎魔队长罗恩',{coat:'#53708b',place:'tavern',acts:['drunk'],show:s=>s.phase===0,say:'罗恩把空杯翻过来，低头拢了拢斗篷。'}),
    object('patron',14,11,'npc','喝酒的木匠',{coat:'#a68544',say:'「从前林子里一有动静，夜巡的人早就上路了。」'}),
    object('fire',9,9,'fire','壁炉',{say:'火光照在空着的长椅上。'})
  ],
  yard:[
    portal('out',12,16,'exit','走出值房','town',[26,8]),
    portal('rear',21,6,'exit','通往后院','backyard',start.backyard),
    object('book',20,10,'book','巡逻簿',{place:'yard',acts:['old'],say:'纸页皱起，有几处墨迹深得盖住了旧字。'}),
    object('veteran',13,13,'npc','旧巡夜人',{coat:'#777b51',place:'yard',acts:['guard'],say:'他一边磨枪尖，一边听着北门方向的声响。'})
  ],
  backyard:[
    portal('hall',12,16,'exit','回值房大厅','yard',[21,7]),
    portal('hatch',19,10,'hatch','地窖暗门','cellar',start.cellar),
    object('rack',16,7,'rack','兵器架',{say:'长柄兵器按长度排好。架子下有拖动重物留下的擦痕。'})
  ],
  cellar:[
    portal('stairs',13,15,'stairs','回到后院','backyard',[19,11]),
    object('cage',19,9,'cage','苫布下的木笼',{place:'yard',acts:['cage','return','keep'],hide:s=>lore.custody(s).cub!=='cellar',say:'苫布底下偶尔有擦过木板的声音。'}),
    object('ron',17,11,'npc','猎魔队长罗恩',{coat:'#53708b',place:'yard',acts:['find','mentor','flee'],show:s=>s.phase>=2&&!s.flags.fled,say:'队长把腰间的徽章摘下来，握在掌心。'})
  ]
};
const woods=[[1,2],[2,4],[1,8],[2,14],[1,17],[3,20],[4,20],[20,20],[32,20],[32,13],[32,5],[39,5],[38,2],[52,5],[53,8],[51,18],[49,19],[41,17],[34,18],[38,20],[52,20],[9,2],[21,3],[14,3],[20,3],[3,13],[13,10],[19,15],[31,10],[2,10],[2,18],[31,2]];
function postedObjects(area,s){
  const poses=s.npcs?.[s.phase]?.[area];
  return scenes[area].filter(o=>(!o.show||o.show(s))&&(!o.hide||!o.hide(s)))
    .map(o=>o.type==='npc'&&poses?.[o.id]?{...o,...poses[o.id]}:o);
}
// A traveller replaces every authored post, including during a change of shift.
// Dialogue is tied to the actual post. Crossing a street never unlocks a room action.
function activeObjects(area,s){
  const posted=postedObjects(area,s);
  if(area==='town'&&s.chase?.drop&&!s.flags.ledger){
    const [x,y]=s.chase.drop;
    posted.unshift(object('lostLedger',x,y,'book','拾起掉落的布包',{loose:true}));
  }
  if(!s.travel)return posted;
  const objects=posted.filter(o=>o.type!=='npc'||!s.travel[o.id]);
  for(const [id,a] of Object.entries(s.travel)){
    if(a.room!==area)continue;
    const post=posted.find(o=>o.type==='npc'&&o.id===id);
    const sprite=post??scenes[a.origin]?.find(o=>o.id===id&&o.type==='npc');
    if(!sprite)continue;
    const transit=post?{}:{show:null,hide:null,acts:[],greeting:'抱歉，我还得赶路。'};
    if(id==='burglar'&&s.chase&&!s.chase.drop&&!s.flags.ledger)transit.name='拦下金发青年';
    objects.push({...sprite,...transit,x:a.x,y:a.y,face:a.face??sprite.face});
  }
  return objects;
}
function travelReserved(s,room,x,y,except){
  for(const [id,a] of Object.entries(s.travel??{})){
    const step=a.step;
    if(id===except||!step)continue;
    if(a.room===room&&step.x===x&&step.y===y)return true;
    if(a.room===room&&step.u===x&&step.v===y)return true;
    const e=step.exit;
    if(e?.room===room&&(e.x===x&&e.y===y||e.u===x&&e.v===y))return true;
  }
  return false;
}
function covers(o,x,y){
  return x>=o.x&&x<o.x+(o.w??1)&&y>=o.y&&y<o.y+(o.h??1);
}
function tileBlocked(area,x,y,s,hidden=[],objects=activeObjects(area,s)){
  if(area==='north')return northBlocked(x,y)||objects.some(o=>!hidden.includes(o.id)&&covers(o,x,y));
  if(x<1||y<1||x>=COLS-1||y>=ROWS-1)return true;
  const inside=o=>covers(o,x,y);
  if(area==='town'){
    if(gateSolid(x,y,s)||buildings.some(inside)||woods.some(([tx,ty])=>tx===x&&ty===y))return true;
  }else{
    if(isWild(area)&&!northernGround.has(wildGrids[area][y]?.[x]))return true;
    const [a,b,w,h]=bounds[area];
    if(!inside({x:a,y:b,w,h})||fixtures[area].some(o=>inside(o)&&(!o.show||o.show(s))))return true;
  }
  return objects.some(o=>!hidden.includes(o.id)&&!o.loose&&o.type!=='tracks'&&inside(o));
}
// Coordinates are in world tiles. A diagonal needs both side squares clear,
// including any reserved position (the player during an NPC walk).
const directions={
  up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],
  upLeft:[-1,-1],upRight:[1,-1],downLeft:[-1,1],downRight:[1,1]
};
const compass=['right','downRight','down','downLeft','left','upLeft','up','upRight'];
function heading(dx,dy){
  if(!dx&&!dy)return null;
  return compass[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
}
function clearCorner(x,y,dx,dy,blocked){
  return !dx||!dy||(!blocked(x+dx,y)&&!blocked(x,y+dy));
}
function canStep(x,y,dx,dy,blocked){
  return !blocked(x+dx,y+dy)&&clearCorner(x,y,dx,dy,blocked);
}
const edges=Object.values(directions).map(([dx,dy])=>[dx,dy,Math.hypot(dx,dy)]);
function pathTo(area,from,goals,s,avoid,hidden=[]){
  // A* with Euclidean estimates and true edge lengths. Cache collision only
  // for this search so doors, story phases and moving actors stay current.
  const solid=new Map(),best=new Map(),objects=activeObjects(area,s);
  const blocked=(x,y)=>{
    const id=y*COLS+x;
    if(!solid.has(id))solid.set(id,(typeof avoid==='function'?avoid(x,y):avoid?.[0]===x&&avoid[1]===y)||tileBlocked(area,x,y,s,hidden,objects));
    return solid.get(id);
  };
  const queue=[];
  function enqueue(x,y,cost,prev){
    const id=y*COLS+x;
    if(cost>=(best.get(id)??Infinity)-1e-8)return;
    best.set(id,cost);
    const remaining=Math.min(...goals.map(([u,v])=>Math.hypot(u-x,v-y)));
    const score=cost+remaining;
    let i=queue.length;
    while(i&&queue[i-1].score<=score)i--;
    queue.splice(i,0,{x,y,id,cost,score,prev});
  }
  enqueue(...from,0,null);
  while(queue.length){
    const node=queue.pop(),{x,y,id,cost}=node;
    if(best.get(id)!==cost)continue;
    if(goals.some(([u,v])=>x===u&&y===v)){
      const path=[];
      for(let step=node;step.prev;step=step.prev)path.push([step.x,step.y]);
      return path.reverse();
    }
    for(const [dx,dy,length] of edges){
      if(canStep(x,y,dx,dy,blocked))enqueue(x+dx,y+dy,cost+length,node);
    }
  }
  return null;
}
function sides({x,y,w=1,h=1}){
  if(w===1&&h===1)return [[x,y+1],[x-1,y],[x+1,y],[x,y-1]];
  const points=[];
  for(let i=x;i<x+w;i++)points.push([i,y+h],[i,y-1]);
  for(let j=y;j<y+h;j++)points.push([x-1,j],[x+w,j]);
  return points;
}
function objectActions(s,o){
  return o.place ? actions({...s,place:o.place,actor:o.id}).filter(a=>o.acts.includes(a.id)) : [];
}
if(typeof module!=='undefined')module.exports={scenes,activeObjects,tileBlocked,pathTo,sides,start};
