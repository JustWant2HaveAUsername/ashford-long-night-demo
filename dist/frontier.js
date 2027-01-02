// North gate and the hidden route. Missing flags in older saves are false.
function gateSealed(s){return !!(s.flags.gateClosed||s.flags.barricadesDeployed);}
function gateSolid(x,y,s){
  if(y===1&&x>=15&&x<=19)return x===15||x===19||gateSealed(s);
  if(s.flags.barricadesDeployed)return y===2&&x>=16&&x<=18;
  return y===4&&(x===14||x===20);
}

areaName.warehouse='镇立河运仓';bounds.warehouse=[9,6,16,11];start.warehouse=[16,15];
areaName.vault='河运仓 · 暗窖';bounds.vault=[10,7,14,9];start.vault=[21,13];
furnish('warehouse',[
  ['barrel',10,6],['barrel',11,6],['barrel',10,7],['crate',13,6,2],['crate',14,7],
  ['shelf',16,6,3],['crate',20,6,2],['crate',22,6],['crate',24,6],['crate',24,7],
  ['crate',10,10],['crate',11,10],['crate',10,11,2],['barrel',12,11],
  ['crate',19,9],['crate',20,9,2],['barrel',22,9],['crate',23,9],
  ['barrel',21,12],['barrel',22,12],['barrel',23,12],['crate',22,13,2],
  ['counter',11,14,3],['stool',12,13],['cart',19,14],['crate',9,15]
]);
fixtures.warehouse.push({...furniture('crate',23,6,1,1),show:s=>s.flags.warehouseHatch});
scenes.warehouse=[
  portal('out',16,16,'exit','回到北岸','north',[39,6]),
  object('manifest',14,14,'book','镇长盖印的货单',{say:'镇立河运仓。麦子四十袋，秋梨二十筐。仓租已由镇公所付清。纸角烫着一束金穗。'}),
  object('fruit',13,11,'pears','待发的秋梨',{say:'每只梨都垫了晒干的麦秆。'}),
  object('looseCrate',23,7,'crate','擦痕旁的空箱',{hide:s=>s.flags.warehouseHatch,
    say:'箱底没有钉死。你把它往墙边一推，露出一扇嵌在地板里的活门。'}),
  {...portal('down',23,7,'hatch','沿木梯下去','vault',start.vault),show:s=>s.flags.warehouseHatch}
];
furnish('vault',[
  ['chest',11,8,2],['spoils',14,8,2],['chest',16,8],['rack',18,7,2],
  ['chest',21,8],['crate',22,8],['crate',22,9],['crate',23,9],
  ['crate',11,11],['spoils',12,11,2],['chest',13,13,2],['crate',11,14],
  ['table',17,11,2],['stool',18,12],['barrel',23,14]
]);
scenes.vault=[
  {...portal('up',21,14,'stairs','爬回河运仓','warehouse',[22,7]),upstairs:true},
  object('waybill',19,11,'letter','押运单背面的树形图',{say:'一棵树歪向左边，枝梢的墨线一直伸入林中。图下写着「仓西找歪树，顺枝穿林，货从营门进」。',
    note:'河运仓西侧歪树的枝梢指向林中暗道。'}),
  object('loot',17,8,'chest','撬开的旅行箱',{say:'箱锁被撬烂了。几张渡鸦旅店的房签压在银器下面，名字各不相同。'}),
  object('bundle',16,14,'cloth','绣着商会徽章的包袱',{say:'包袱上的姓氏被刀刮过。夹层里还藏着几枚外地金币。'})
];

// Two independent clearings: no part of the camp is visible from the quay.
const wildGrids={};
function isWild(room){return room==='trail'||room==='camp';}
function woodland(room,name,spawn,objects){
  areaName[room]=name;start[room]=spawn;scenes[room]=objects;
  bounds[room]=[1,1,22,20];fixtures[room]=[];
  const grid=wildGrids[room]=Array.from({length:22},()=>Array(24).fill('pine'));
  return (x,y,w,h,type)=>{for(let i=y;i<y+h;i++)grid[i].fill(type,x,x+w);};
}
const trailPath=[[18,20],[18,16],[12,16],[12,13],[6,13],[6,10],[10,10],[10,6],[5,6],[5,2]];
{
  const put=woodland('trail','密林暗道',[18,18],[
    portal('trailBack',18,20,'passage','原路返回河运仓','north',[34,6]),
    portal('encampment',5,2,'passage','穿过林隙','camp',[11,18])
  ]);
  for(let n=1;n<trailPath.length;n++){
    const [x,y]=trailPath[n-1],[u,v]=trailPath[n];
    put(Math.min(x,u)-1,Math.min(y,v)-1,Math.abs(x-u)+3,Math.abs(y-v)+3,'moss');
  }
  for(const [x,y] of [[16,15],[14,17],[10,12],[7,14],[5,11],[9,8],[11,9],[7,5],[4,4]])put(x,y,1,1,'rock');
}
// The centre of each front flap is both its interaction tile and return landmark.
const tentSites={
  chiefTentRoom:[11,5], storesTent:[5,5], armsTent:[17,5], bunkTent:[5,11], medicTent:[18,11]
};
{
  const put=woodland('camp','密林深处 · 盗贼营地',[11,18],[
    portal('campBack',11,20,'passage','退回林中暗道','trail',[5,3])
  ]);
  put(2,3,20,14,'earth');put(10,16,3,6,'moss');
  for(const y of [3,16])put(2,y,20,1,'stakes');
  for(const x of [2,21])put(x,3,1,14,'stakes');
  put(10,16,3,1,'earth');
  for(const [id,[x,y]] of Object.entries(tentSites)){
    if(id==='chiefTentRoom')put(x-2,y-1,5,2,'pavilion');
    else put(x-1,y-1,3,2,'tent');
  }
  for(const x of [7,14])put(x,14,2,2,'watch');
  put(11,10,1,1,'firepit');put(3,7,2,1,'crate');put(6,7,1,1,'barrel');
  put(18,7,2,1,'rack');put(4,14,2,1,'rack');put(17,14,2,1,'crate');
  put(19,14,1,1,'barrel');put(14,7,1,1,'cart');
  for(const x of [9,13])put(x,10,1,1,'bench');
  put(11,8,1,1,'bench');put(11,12,1,1,'bench');
}
function wildGround(room,layers){
  const grid=wildGrids[room],r=rng(958);
  meadow(0,0,1536,1408,r);
  box(0,0,1536,1408,'#0b223089');
  if(room==='camp'){
    box(160,226,1220,820,'#594437');
    for(let i=0;i<11500;i++){
      const x=160+r(1218),y=226+r(814);
      box(x,y,3+r(13),r(4)+1,i%2?'#754f3d':'#493635');
    }
    for(const a of [69,105,143]){
      ink.strokeStyle='#321c2360';ink.lineWidth=6;
      ink.beginPath();ink.ellipse(736,679,a+31,a,0,0,Math.PI*2);ink.stroke();
    }
    carpet(657,373,158,99,'#732037');
    for(const x of [5,17])for(const y of [6,12]){
      const u=64*x+32,v=64*y;
      for(let j=0;j<155;j++)box(u-47+r(90),v+r(72),r(10)+2,r(4)+1,'#9c704958');
    }
    radiance(736,672,256,'#ff952452');
  }else{
    for(let i=1;i<trailPath.length;i++){
      const [a,b]=trailPath[i-1],[x,y]=trailPath[i],n=100*Math.hypot(x-a,y-b);
      for(let j=0;j<n;j++){
        const bend=17*Math.sin(j/n*2*Math.PI);
        const u=Math.round((a+(x-a)*j/n)*64+(x===a?bend:0))+r(55);
        const v=Math.round((b+(y-b)*j/n)*64+(y===b?bend:0))+r(55);
        box(u,v,3+r(13),1+r(5),['#655548','#4b4940','#95704a','#3a3935'][r(4)]);
      }
    }
  }
  for(let j=0;j<22;j++)for(let i=0;i<24;i++){
    const type=grid[j][i],x=i*64,y=j*64;
    if(relief.ready&&type==='bench')relief.layer(layers,'bench-1-1',x,y+64);
    else if(type==='bench'){
      const seat=northImage('campSeat',64,80,()=>at(0,16,()=>drawProp({type,x:i,y:j},room)));
      scenery(layers,seat,x,y-16,y+64);
    }else if(solidTerrain&&type==='pine'&&grid[j-1]?.[i]==='moss')relief.layer(layers,'bush',x,y+64);
    else if(type==='pine'&&grid[j-1]?.[i]==='moss')shrub(x+32,y+53,32,r);
    else northDecoration(layers,type,i,j,x,y,(i+j*7)%5,grid);
  }
  if(room==='trail'){
    for(const [i,j] of [[16,15],[14,17],[11,12],[6,14],[5,10],[8,9],[11,7],[4,5],[6,3],[19,18]]){
      if(solidTerrain){layers.push({solid:'mushrooms',x:64*i+31,y:64*j+54,depth:j+1});continue;}
      at(64*i+31,64*j+54,()=>{
        radiance(0,0,78,'#46d1af34');
        for(let k=0;k<5;k++){
          const x=r(40)-20,y=r(14),h=9+r(11);
          box(x-1,y-h,3,h,'#cec59d');
          ellipse(x,y-h,8,4,'#182235');ellipse(x,y-h-2,7,4,'#439d99');box(x-3,y-h-5,5,2,'#c2f4c4');
        }
      });
    }
    return;
  }
  const [x,y]=tentSites.chiefTentRoom;
  if(!relief.ready){
  const pavilion=surface(340,276,()=>at(170,256,chiefTent));
  scenery(layers,pavilion,x*64+32-170,(y+1)*64-256,(y+1)*64);
  }
  if(solidTerrain){
    layers.push({solid:'spit',x:736,y:672,depth:11});
    for(const x of [9,13])layers.push({solid:'flag',x:x*64+32,y:1076,depth:17});
    return;
  }
  const spit=surface(100,116,()=>at(50,96,()=>{
    for(const d of [-1,1]){
      stroke(dark,7,42*d,13,0,-89);stroke('#b17c52',3,42*d,13,0,-89);
    }
    stroke(iron,3,0,-82,0,-54);
    stroke(iron,2,-20,-42,0,-61,20,-42);
    ellipse(0,-32,21,17,dark);rim(-24,-47,48,7,'#4d4352',iron);
    stroke('#be6441',3,-16,-27,-9,-20,7,-20,16,-26);
  }));
  scenery(layers,spit,686,579,704);
  for(const x of [9,13]){
    const flag=surface(80,160,()=>at(40,92,()=>{
      timber(-5,-88,10,138);rim(-25,-85,50,7,'#915a39');
      poly('#661e39',-19,-78,19,-78,19,-14,0,-28,-19,-14);
      stroke(gold,3,-12,-42,0,-67,12,-42,-12,-42);lamp(0,24);
    }));
    scenery(layers,flag,x*64-8,932,1088);
  }
}

function chiefTent(){
  ellipse(0,-6,158,21,'#1f142690');
  for(const d of [-1,1])at(0,0,()=>{
    ink.scale(d,1);
    stroke('#e1a25c',3,0,-223,155,-7);
    timber(147,-28,9,31);
    poly('#341829',0,-201,128,-98,138,-4,0,-4);
    for(let j=0;j<8;j++){
      const a=j*16;
      poly(j%2?'#942e43':'#742039',0,-199,a,-99,a+16,-99);
      poly(j%2?'#732136':'#571f33',a,-99,a+16,-99,a+24,-10,a+8,-10);
    }
    stroke(gold,3,0,-201,128,-99,0,-99);
    for(let x=0;x<125;x+=16)poly('#dfab5d',x,-95,x+16,-95,x+8,-83);
    poly('#25172a',0,-93,58,-5,0,-5);
    poly('#c38849',0,-94,65,-13,96,-6,41,-60);
    timber(105,-94,7,90);lamp(108,-53);
  });
  timber(-4,-247,8,51);
  poly('#7a1b38',4,-249,89,-240,65,-222,86,-212,4,-217);
  stroke(gold,3,17,-225,30,-243,43,-225,17,-225);
  ellipse(0,-134,32,32,dark);ellipse(0,-134,30,30,gold);ellipse(0,-134,27,27,'#422338');
  stroke(ivory,4,-18,-122,0,-156,18,-122,-18,-122);
}
function defenseLayers(s,outside){
  if(relief.ready)return relief.defenses(s,outside);
  // Composite the gate after static terrain so a switch does not repaint the whole town.
  const closed=!!s.flags.gateClosed,ready=!!s.flags.barricadesDeployed;
  const key='gate:'+closed+':'+outside+':'+(outside&&ready);
  if(!sprites.has(key))sprites.set(key,surface(512,256,()=>{
    if(outside&&ready)for(const x of [192,256,320])barricade(x,237);
    at(256,outside?247:125,()=>{
      for(const side of [-1,1])at(122*side,0,()=>{
        bricks(-26,-98,52,98,'#67637a',11);
        for(const y of [-107,-80,-12])rim(-30,y,60,12,'#827571','#d8bb8c');
        for(let x=-24;x<25;x+=18)rim(x,-122,13,18,'#857a7c');
        lamp(0,-52);
      });
      for(const d of [-1,1])at(-96*d,0,()=>{
        ink.scale(d,1);
        // Swing the leaf in perspective and keep clear of the three road tiles.
        const w=closed?96:18,rise=closed?0:outside?-66:62;
        for(let j=0;j<=7;j++){
          const x=Math.round(j*w/7),y=Math.round(j*rise/7),h=81+j*3;
          rim(x-3,y-h,6,h,'#454558','#acb4bb',dark);
          poly(dark,x-6,y-h,x,y-h-17,x+7,y-h);
          poly('#d1b273',x-3,y-h,x,y-h-13,x+3,y-h);
        }
        for(const y of [-68,-28,-9]){
          stroke(dark,7,0,y,w,rise+y);
          stroke('#77798a',2,0,y+1,w,rise+y+1);
          for(let j=0;j<=7;j++)box(Math.round(j*w/7),y+Math.round(j*rise/7)+2,3,3,gold);
        }
        if(closed)stroke('#a77a46',3,1,-25,w,-65);
      });
      if(closed){rim(-18,-47,36,13,'#b78a51',ivory);rim(-5,-43,10,14,gold);box(-1,-39,3,6,dark);}
    });
  }));
  const gate={image:sprites.get(key),x:13.5,y:outside?40-247/64:0,h:outside?247/64:closed?2:3};
  if(outside)return [gate];
  if(!sprites.has('stakes'))sprites.set('stakes',surface(84,80,()=>barricade(42,69)));
  const row=ready?2:4;
  const stakes=(ready?[16,17,18]:[14,20]).map(x=>({
    image:sprites.get('stakes'),x:x-10/64,y:row-15/64,h:1+15/64
  }));
  return [gate,...stakes];
}
function barricade(x,y){
  at(x,y,()=>{
    ellipse(0,-4,34,9,'#16142b88');
    for(const a of [-22,21]){
      for(const d of [-1,1]){
        stroke(dark,8,a-11*d-4,-6,a+10*d-4,-55);
        stroke('#a56739',5,a-11*d-3,-6,a+10*d-3,-55);
        stroke('#edb45e',1,a-11*d-3,-6,a+10*d-3,-55);
        poly('#b9b5ae',a+10*d-5,-49,a+17*d,-68,a+10*d+4,-49);
      }
    }
    timber(-33,-34,66,11,'#613639');
    for(const a of [-23,-7,10,23]){
      stroke('#ab6c3c',4,a,-25,a+3,-48);rim(a-4,-35,8,13,'#555264',iron);
      poly('#c8d1cd',a-2,-47,a+5,-62,a+7,-47);
      box(a-1,-31,3,3,gold);
    }
  });
}
function stolenGoods(w){
  timber(3,0,w-6,54,'#60273a');rim(6,4,w-12,24,'#201625',gold);
  const r=rng(w*7);
  for(let j=0;j<w;j++){
    const x=10+r(w-20),y=12+r(17);
    ellipse(x,y,4,3,'#a5622e');ellipse(x,y-2,4,2,j%4?gold:ivory);
  }
  for(const x of [12,w-21])rim(x,4,9,48,'#b67c42',gold);
  for(const x of [27,w-30]){ellipse(x,11,7,7,ivory);ellipse(x,11,5,5,'#3d90b8');}
  rim(w/2-5,28,10,14,gold,ivory);box(w/2-1,32,3,6,dark);
}
function landingLandmarks(layers){
  // The warehouse shares the mayor's wheat crest.
  const warehouse=surface(448,256,()=>{
    bricks(6,103,436,153,'#776969',14);
    for(let x=8;x<435;x+=13)timber(x,111,14,117,'#745045');
    for(const x of [10,107,168,270,331,424])timber(x,106,13,146,'#452b33');
    for(const x of [61,386]){
      rim(x-33,144,66,46,'#2a2131',gold);
      for(let i=-27;i<28;i+=9)rim(x+i,145,5,43,iron);
      timber(x-35,187,70,9);lamp(x,212);
    }
    for(const x of [125,286]){
      for(let j=0;j<6;j++)timber(x,143+j*11,39,12);
      stroke('#462a32',5,x,144,x+34,205);
    }
    doorway(224,256);
    for(const d of [-1,1]){
      const x=224+41*d;
      timber(x-6,136,12,116,'#502935');lamp(x,188);
    }
    const r=rng(462);
    for(let j=0;j<13;j++){
      const a=40-j*3;
      for(let x=a;x<448-a;x+=16)rim(x,j*9,Math.min(16,448-a-x),10,shade('#45546b',r(24)-14),'#697487');
    }
    timber(35,0,378,9,'#48363b');timber(0,114,448,13);
    poly('#35253a',149,129,224,35,300,129);
    for(const d of [-1,1])stroke('#ebbd7c',4,224,40,224+73*d,127);
    ellipse(224,95,27,27,gold);ellipse(224,95,24,24,'#742438');sheaf(224,96);
    rim(170,124,108,17,'#57303a',gold);
    for(let i=0;i<6;i++)box(189+13*i,130,7,4,gold);
  });
  scenery(layers,warehouse,36*64,2*64,6*64);
  const tree=surface(304,260,()=>at(214,244,()=>{
    const r=rng(663);
    ellipse(0,0,43,12,'#1613279a');
    for(const [x,y] of [[-32,6],[33,7],[7,10]])stroke('#532e32',8,-6,-35,x,y);
    for(const [width,c] of [[31,dark],[25,'#684036'],[13,'#a0653d'],[5,'#d39157']]){
      const k=-Math.floor(width/2);
      stroke(c,width,k,-21,k+10,-67,k-38,-113,k-23,-163);
    }
    for(const [x,y,u,v] of [[-33,-108,-111,-115],[-105,-115,-171,-159],[-105,-115,-134,-108],[-31,-140,40,-174],[23,-166,38,-213],[-27,-155,-85,-205]]){
      stroke(dark,13,x-6,y-6,u-6,v-6);stroke('#986042',8,x-4,y-5,u-4,v-5);stroke('#e6ad6d',2,x-3,y-5,u-3,v-5);
    }
    for(const [x,y] of [[-92,-190],[-32,-184],[12,-166],[47,-184],[-44,-161],[-79,-150]])shrub(x,y,34,r);
    for(const [x,y] of [[-202,-163],[-181,-184]]){
      stroke(dark,6,-165,-156,x,y);stroke('#d99761',3,-165,-156,x,y);
    }
    for(const x of [-80,-65,-53])vine(x,-118,14+r(25),r);
    ellipse(-8,-67,8,13,'#442735');ellipse(-8,-67,4,9,'#231e2b');
  }));
  scenery(layers,tree,34*64+32-214,5*64+52-244,6*64);
}
function ferryLanding(){
  at(36*64,10*64,()=>{
    for(const a of [103,216]){
      box(a,113,4,692,'#312636');box(a+1,113,1,692,'#d0ad78');
    }
    for(const y of [0,768]){
      box(0,y,320,128,dark);
      for(let j=0;j<8;j++)for(let x=0;x<320;x+=160)timber(x,y+j*16,160,17,j%2?'#855437':'#916442');
      for(const x of [9,309]){
        for(const b of [y+16,y+105]){
          timber(x-7,b-19,15,40);ellipse(x,b-17,10,6,'#362135');ellipse(x,b-18,7,5,'#c48457');
          rim(x-10,b,20,6,'#d29c58',ivory);
        }
        stroke('#e6c07d',2,x,y,x,y+66);
        lamp(x,y+43);
      }
    }
  });
}
// Park the flatboat at the landing on the player's bank, independent of terrain chunks.
function ferryBoat([x,y],height){
  const quay=height!=null?groundY(height):x>=33&&y<=11?12*tileRise+78:22*tileRise-79;
  if(relief.stamp('boat',36*64,quay+14))return;
  northSprite('flatboat',320,228,()=>at(160,102,()=>{
      for(const [a,b,c] of [[138,74,dark],[132,69,'#be8049'],[124,63,'#4b3037']])
        poly(c,-a,0,-a+39,-b,a-37,-b,a,0,a-37,b,-a+39,b);
      for(let i=-8;i<=8;i++)timber(i*12-6,-52,13,104,i%2?'#88573f':'#714534');
      for(const i of [-76,0,76])timber(i-6,-63,13,126,'#ba8661');
      for(const d of [-1,1]){
        stroke(dark,7,36*d,-39,95*d,89);stroke('#e1af70',3,36*d,-39,95*d,89);
        stroke('#8f5240',9,91*d,79,105*d,103);
      }
      at(-76,-38,cask);at(17,-31,()=>drawProp({type:'crate',x:0,y:0},'north'));
      lamp(0,-49);
  }),36*64,quay-102);
}
