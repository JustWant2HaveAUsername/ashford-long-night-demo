// Tent interiors use local tiles starting at (1,1). The outside door and the
// tile reached on exit share a single anchor with the camp's collision mask.
function makeTent(id,name,fabric,furniture,items){
  const [x,y]=tentSites[id],chief=id==='chiefTentRoom';
  const width=chief?11:9,height=chief?8:6,mid=(width+1)/2;
  areaName[id]=name;
  bounds[id]=[1,1,width,height];
  start[id]=[mid,height-1];
  tentFabric[id]=fabric;
  furnish(id,furniture);
  scenes.camp.push({...portal(id,x,y,'facade',name,id,start[id]),flap:true});
  scenes[id]=[{...portal('tentOut',mid,height,'exit','掀帘回到营地','camp',[x,y+1]),flap:true},...items];
}
const tentFabric={};
makeTent('chiefTentRoom','盗贼首领的主帐','#80223e',[
  ['furBed',1,1,2,2,'chief'],['standardLight',4,1],['highSeat',6,1,1,2],['standardLight',8,1],
  ['rack',10,1,2],['stool',9,3],['cloakStand',1,6],['barrel',2,7],
  ['stool',4,4],['stool',8,4],['sideboard',10,6,2],['chest',10,7,2]
],[
  object('warMap',5,4,'battleMap','钉着铜针的灰渡镇沙盘',{w:3,h:2,
    say:'蓝绸嵌进木槽，正是灰渡河的走向。石桥、渡口和北门都钉了铜针。最细的那根红线，绕过镇上所有街巷，系在旅店二楼。'}),
  object('seal',10,3,'sealDesk','火漆与三角印戒',{w:2,
    say:'印戒内侧磨得发亮。旁边的火漆还没凉透，三角印痕缺了个角，还粘着一小缕金线。'}),
  object('ironCase',1,3,'lockedCase','包铁的私人长箱',{w:2,
    say:'铁箱锁死了。箱盖缝里夹着半块猎魔队的断牌，依稀能读出「灰隼七」。断口缠着镇长府宴席专用的金穗丝线。'})
]);
makeTent('storesTent','粮秣帐','#854634',[
  ['barrel',1,1],['barrel',2,1],['barrel',1,2],['bottles',4,1,2],['crate',8,1,2],
  ['sacks',8,2,2],['crate',1,4],['crate',2,4],['sacks',1,5,2],['rope',9,5],
  ['barrel',8,5],['stool',6,4]
],[
  object('weigh',4,3,'scales','缺了一枚砝码的天平',{w:2,
    say:'最小的砝码不见了。有人用五枚磨平了字的铜钱缝成一包，刚好配平。'}),
  object('loaves',7,3,'bread','分好的黑面包',{say:'黑面包上划了四道分食用的刻痕，硬皮上烙着麦穗。'})
]);
makeTent('armsTent','军械帐','#39545a',[
  ['rack',1,1,3],['rack',7,1,3],['crate',1,2],['shields',8,2,2],['barrel',9,5],
  ['stool',4,4],['chest',1,5,2],['rope',7,5]
],[
  object('repair',4,3,'smithBench','拆开的手弩',{w:3,
    say:'弩机的卡齿磨圆了。旁边摆着半截锉刀和几枚刚削好的木销，刨花还卷成一圈圈。'}),
  object('quiver',2,3,'quiver','盛满短矢的皮筒',{say:'黑羽短矢捆成十支一束，每一束都用不同颜色的线收尾。'})
]);
makeTent('bunkTent','夜哨寝帐','#784330',[
  ['fieldCot',1,1,1,2,'stranger'],['fieldCot',3,1,1,2,'burglar'],['fieldCot',7,1,1,2,'tracker'],['fieldCot',9,1,1,2,'sentry'],
  ['cloakStand',5,1],['boots',2,1],['chest',1,6,2],['chest',8,5,2],
  ['stool',1,4],['stool',4,4],['linenBasket',9,3]
],[
  object('dice',2,4,'diceTable','一局没掷完的骰子',{w:2,
    say:'六枚铜子排成两行。两颗骰子停在桌边，第三颗嵌在了木板缝里。'}),
  object('roster',8,1,'letter','压在枕边的换哨表',{say:'纸背写着铺位。主帐归维克托。寝帐从左到右，灰兜帽、莱尔、茜拉、布鲁诺。医帐两铺归伊芙和霍尔，有伤员就腾出来。'})
]);
makeTent('medicTent','草药医帐','#33575b',[
  ['bottles',1,1,2],['linen',4,1,2],['fieldCot',7,1,1,2,'medic'],['fieldCot',9,1,1,2,'clerk'],
  ['linenBasket',9,4],['barrel',1,5],['bowl',2,5],['bench',6,4,2],['stool',4,3]
],[
  object('mortar',2,3,'apothecary','沾了绿汁的石臼',{w:2,
    say:'薄荷的凉味下面藏着一股辛辣味。臼边挂着一张小纸条，写着「外敷，别再泡茶」。'}),
  object('gauze',8,1,'bandages','裁好的亚麻绷带',{say:'绷带的边角还留着绣花，像是从一件体面的衬衫上剪下来的。'})
]);


// The scout and the burglar are distinct actors, even during the inn scenes.
const courtMembers={
  chief:   ['chiefTentRoom',8,5,'downLeft','隔着一条河，镇里的人看不见这儿。你倒是找到了。说吧，谁带的路？'],
  stranger:['camp',10,14,'downRight','我见过你。……也许是在渡口。那儿人多，容易记岔。'],
  burglar: ['camp',14,10,'left','嘘，听见那声轻响了吗？就差一簧了。等我把这把旧锁打开再说。'],
  medic:   ['medicTent',5,2,'downLeft','把靴底的泥刮干净再进来。我才把绷带煮过。'],
  clerk:   ['warehouse',13,13,'down','梨筐过秤，麦袋点数。渡工管船，我管账。提货得先给我看票。'],
  tracker: ['north',11,9,'downLeft','瞧这爪印，比我张开的手还大。刚才林子里闪过一片白，我连弓都没敢抬。'],
  sentry:  ['north',16,12,'left','别往林子里喊。刚才我吹了声哨，回来三声狼嚎，一声比一声近。']
};
// A cutaway canvas roof, stitched panels and tiebacks surround the walkable floor.
function tentGround(room){
  const [l,t,cols,rows]=bounds[room],w=cols*64,h=rows*64,c=w/2;
  const chief=room==='chiefTentRoom',cloth=tentFabric[room],r=rng(56394+cloth.charCodeAt(2));
  at(l*64,t*64,()=>{
    const peak=chief?-158:-129,hem=chief?'#e9ac57':'#ba8e63';
    // Low earthen platform. In the main tent raised boards keep the silks dry.
    box(-25,-68,w+50,h+98,dark);
    if(chief){
      for(let y=0;y<h;y+=16)for(let x=-r(120);x<w;x+=136){
        const a=Math.max(0,x),b=Math.min(w,x+136);
        if(b-a>3)timber(a,y,b-a,17,shade('#624036',r(19)-10));
      }
      carpet(c-92,24,184,h-17,'#762133');
      carpet(c-166,139,332,216,'#352043');
      for(const d of [-1,1]){
        const a=c+d*256;
        carpet(a-81,6,162,207,'#562336');
        for(let i=0;i<240;i++){
          const x=a+r(96)-48,y=258+r(67);
          box(x,y,r(10)+2,1+r(2),'#cea36123');
        }
      }
    }else{
      box(0,0,w,h,'#513b35');
      for(let i=0;i<4000;i++){
        const x=r(w),y=r(h);
        box(x,y,Math.min(r(11)+2,w-x),1+r(3),['#432d32','#795743','#614435','#362731'][r(4)]);
        if(!r(14))stroke('#937049',1,x,y,x+r(14)-7,y+r(9)-4);
      }
      const mat=room==='medicTent'?'#466760':room==='bunkTent'?'#73433c':'#806040';
      for(const [a,b,m,n] of [[c-53,24,106,h-30],[22,14,168,128],[w-190,14,168,128]]){
        box(a-2,b-2,m+4,n+4,'#291e2b');box(a,b,m,n,mat);
        for(let j=0;j<n;j+=4)box(a,b+j,m,2,'#f0c98b26');
        for(const x of [a+5,a+m-10]){
          box(x,b,4,n,'#332331');for(let j=3;j<n;j+=12)box(x-2,b+j,8,2,hem);
        }
        for(let i=0;i<m;i+=4)box(a+i,b+n,2,2+r(5),hem);
      }
    }
    if(solidTerrain)return;
    // Roof slopes and seams converge at the ridge pole.
    box(0,-79,w,82,shade(cloth,-34));
    for(let i=0;i<w;i+=32){
      const color=shade(cloth,r(16)-13);
      poly(color,c,peak,i,-79,i+32,-79);
      stroke(shade(color,25),1,c,peak,i,-79);
      for(let x=i;x<i+32;x++){
        const v=Math.round(10*Math.sin(x*.21)+4*Math.cos(x*.53));
        box(x,-76,1,80,shade(color,v-9));
      }
      for(let y=-70;y<0;y+=8)box(i+2,y,1,4,'#eed3a967');
    }
    timber(-12,-84,w+24,10,'#533033');
    timber(-7,-7,w+14,10,'#492c2c');
    for(const d of [-1,1])at(c,0,()=>{
      ink.scale(d,1);
      stroke('#241726',9,-4,peak-3,c+10,-83);stroke(hem,3,0,peak,c+13,-80);
      for(const a of [c,chief?127:99]){
        timber(a-6,-88,13,93,'#633931');
        for(let y=-76;y<-64;y+=3)rim(a-8,y,17,3,hem);
        if(a!==c){
          stroke('#301e29',3,a,-73,a,-37);
          lamp(a,-33);radiance(a,4,112,'#ff952144');
        }
      }
      for(let j=0;j<h;j+=64){
        rim(c,j,25,65,shade(cloth,-22));
        poly(cloth,c+1,j,c+16,j+7,c+11,j+58,c+1,j+64);
        stroke(hem,1,c+3,j,c+3,j+63);
      }
      for(const y of [9,h/2,h-4]){
        rim(c-5,y-7,36,14,'#542d30',hem);
        for(let a=0;a<3;a++)box(c+3+a*5,y-6,2,11,hem);
      }
      // Folded flaps leave a one-square gap over the exit marker.
      rim(34,h,c-16,20,shade(cloth,-20),hem);
      for(let i=41;i<c;i+=15)poly(cloth,i-7,h+2,i+7,h+2,i,h+16);
      poly(dark,31,h+25,44,h-49,90,h-2,81,h+29);
      poly(cloth,34,h+22,46,h-45,85,h,78,h+26);
      stroke(hem,2,34,h+21,45,h-43,80,h-1);
      stroke(shade(cloth,32),3,45,h+17,48,h-32,64,h+9);
      rim(36,h-13,31,7,'#ae713f',gold);
      timber(c-7,-101,14,108,'#55302c');
      if(chief){
        // Gilded swags and two long gathered side curtains.
        for(let j=0;j<3;j++)for(let i=0;i<c;i++){
          const bend=Math.round((36-j*6)*Math.sin(Math.PI*i/c)),y=-104+j*8+bend;
          box(i,y,1,19,shade(cloth,18-j*19));
          box(i,y+16,1,2,j===2?gold:'#541832');
          if(j===2&&i%21===9){box(i,y+18,1,7,hem);box(i-1,y+24,3,4,gold);}
        }
        poly('#51132d',c-81,-90,c+3,-90,c-7,37,c-49,22,c-23,-27);
        for(let i=0;i<4;i++)stroke(i%2?'#7d1834':'#b13746',5,c-73+i*16,-90,c-24+i*5,-24,c-46+i*10,21);
        stroke(hem,3,c-78,-90,c-27,-24,c-50,19);
        rim(c-31,-30,32,8,'#a97540',gold);
      }
    });
    if(chief)at(c,-94,skullBanner);
    else at(c,-77,()=>{
      // Objects strung up to dry, kept off the work surfaces.
      stroke('#c69259',2,-76,-6,0,6,76,-6);
      for(let x=-56;x<=56;x+=28){
        const y=4-Math.floor(Math.abs(x)/7);
        stroke('#b78450',2,x,y,x,y+12);
        if(room==='medicTent'||room==='storesTent'){
          const herb=room==='medicTent'?'#729455':'#bb6337';
          for(let i=-2;i<=2;i++){
            const len=20+r(14);stroke(shade(herb,r(60)-20),3,x,y+8,x+i*4,y+len);
            ellipse(x+i*4,y+len,3,4,room==='medicTent'?'#9676ab':'#df9249');
          }
        }else{
          const dye=room==='armsTent'?'#605775':'#8e6053';
          poly(dye,x-8,y,x+8,y,x+10,y+33,x-5,y+39);
          stroke(hem,1,x-3,y+29,x+8,y+26);
        }
        rim(x-2,y-4,5,9,'#b78c58');
      }
    });
    for(const x of [0,w]){
      radiance(x,h*.48,167,'#120e25a6');
      radiance(x,h-24,134,'#120e25b8');
    }
    radiance(c,h,123,'#ffc26b30');
    if(chief)radiance(c,238,203,'#f987313c');
  });
}
function skullBanner(){
  poly('#281831',-66,-27,0,-61,67,-27,60,61,0,98,-60,61);
  for(const d of [-1,1])at(0,0,()=>{
    ink.scale(d,1);
    stroke(gold,3,0,-56,60,-24,56,58,0,92);
    stroke('#f7c976',4,0,-44,45,37,0,37);
    for(const [weight,color] of [[7,'#241523'],[4,'#d6b083'],[1,ivory]]){
      const a=-Math.floor(weight/2);
      stroke(color,weight,9+a,1,28+a,-5,39+a,-20,59+a,-24,77+a,-44);
      stroke(color,weight,39+a,-20,34+a,-35,38+a,-45);
      stroke(color,weight,60+a,-24,55+a,-43);
      stroke(color,weight,68+a,-34,86+a,-30);
    }
    poly('#bf9066',0,-15,15,-11,22,2,12,13,6,30,0,32);
    poly('#ffe7b1',0,-12,12,-9,17,1,8,15,3,29,0,29);
    poly(dark,4,1,16,-2,13,7,7,8);
    stroke('#473036',2,2,20,3,26);
    for(let k=0;k<3;k++)box(30+k*8,74-k*5,2,8,gold);
  });
  stroke('#c99862',1,-3,-11,2,-6,-2,0,2,10);
}


// The little model repeats the north valley's geography. The two pins sit at
// opposite sides of the crossing and the red cord leads back to the inn.
function strategyTable(r){
  sideTable(192,128);
  for(const x of [5,176])rim(x,93,11,29,'#b07740',gold);
  rim(13,6,166,78,'#3a2430',gold);
  rim(17,9,158,72,'#977041',ivory);
  for(let y=11;y<80;y++)box(19,y,154,1,shade('#ceac72',r(11)-5));
  for(let i=0;i<180;i++)box(22+r(146),14+r(62),1+r(4),1,'#7956314a');
  for(let k=0;k<38;k++){
    const a=25+r(107),b=13+r(14);
    poly('#3d4639',a-4,b+4,a,b-6,a+4,b+4);box(a,b-3,2,5,'#74835a');
  }
  for(let x=19;x<=171;x++){
    const y=Math.round(41+4*Math.sin(x/12)-Math.max(0,x-100)/6);
    box(x,y-2,1,10,'#87683d');box(x,y,1,7,'#417480');box(x,y+1,1,1,'#9ec4ae');
  }
  for(let j=0;j<6;j++)rim(79,39+j*3,12,4,'#825544',ivory);
  for(const [x,y] of [[55,69],[69,70],[85,63],[96,70],[110,69],[144,24]]){
    box(x-5,y-6,11,8,'#784333');box(x-5,y-6,6,8,'#edd4a6');
    poly('#772937',x-7,y-5,x-1,y-13,x+7,y-5);box(x-2,y-2,3,4,dark);
  }
  stroke('#982533',2,54,65,86,60,123,48,145,39,144,19,113,16);
  for(const [x,y] of [[54,65],[85,60],[145,39],[144,19],[113,16]]){
    stroke(dark,2,x,y,x-1,y-10);ellipse(x-1,y-10,4,4,'#6d2525');
    ellipse(x-2,y-11,3,3,'#d04634');box(x-3,y-13,2,2,ivory);
  }
  ellipse(153,63,12,12,'#594134');ellipse(153,63,10,10,'#f3d391');
  poly('#30344b',153,51,156,63,153,75,150,63);poly('#99514b',143,63,153,61,164,63,153,65);
  for(const x of [9,182]){taper(x,17);taper(x,84);}
  rim(67,86,58,19,'#652439',gold);
  stroke(gold,2,88,99,96,88,104,99,88,99);
}
const tentProps={
  battleMap:strategyTable,
  highSeat(){
    // The solid back occupies the rear square. drawLayer restores this translation.
    ink.translate(0,64);
    for(const d of [-1,1])at(32,0,()=>{
      ink.scale(d,1);
      timber(19,-58,8,116,'#522334');rim(18,-62,10,10,'#9a6739',gold);
      poly('#cc9147',17,-64,23,-76,29,-64,23,-57);
      poly('#351928',0,-73,21,-55,21,26,0,26);
      poly('#8d1b3a',0,-66,17,-52,17,20,0,20);
      stroke(gold,2,0,-70,19,-54,19,18);
      for(let y=-39;y<=0;y+=14)stroke('#ae3852',1,0,y,14,y+8,0,y+14);
      timber(22,12,8,41);rim(17,6,16,13,'#ad6e36',gold);
    });
    rim(11,17,43,18,'#aa3145','#ed615b');
    rim(10,34,44,10,'#602b31',gold);
    stroke(gold,2,21,-35,32,-54,43,-35,21,-35);
  },
  standardLight(){
    ellipse(32,51,19,6,dark);ellipse(32,48,17,5,'#b78440');
    rim(28,-9,9,58,'#976038',gold);
    for(const y of [5,33,43])rim(24,y,17,6,'#af783c',ivory);
    for(const d of [-1,1])stroke(gold,3,31,3,12*d+31,-4,19*d+31,-17);
    for(const x of [13,32,51])taper(x,x===32?-25:-14);
    radiance(32,-16,104,'#ff91294e');
  },
  furBed(r){
    at(3,1,()=>{ink.scale(1.9,1);bed(122,'#611833');});
    for(let x=14;x<=112;x++){
      const y=20+Math.round(7*Math.sin(x*.09))+r(8),n=55+r(10);
      box(x,y,1,n,shade('#9d8065',r(44)-22));
      box(x,y+2,1,r(12)+6,'#e4cba0');
      for(let j=0;j<7;j++)box(x,y+r(n-8),1,r(7)+2,'#3d293459');
    }
    for(let i=0;i<16;i++)ellipse(22+r(80),37+r(24),3,6,'#5c3d3475');
  },
  sealDesk(){
    sideTable(128,64,true);papers(36,21);at(54,0,()=>deskItem('quill'));taper(113,14);
    ellipse(58,17,7,5,dark);ellipse(58,16,6,4,gold);ellipse(58,16,4,2,'#732339');
    box(54,9,8,5,'#ae3a3a');box(55,8,5,2,ivory);
  },
  lockedCase(){
    rim(3,2,122,51,'#482e35',gold,dark);
    for(let i=0;i<6;i++)timber(5,2+i*8,118,9,'#64313a');
    box(4,19,120,5,dark);
    for(const x of [7,33,89,111])rim(x,0,10,53,'#414258','#958b84');
    for(let i=0;i<17;i++){
      const x=8+7*i,y=12+Math.round(21*Math.sin(i/16*Math.PI));
      ellipse(x,y,5,4,dark);ellipse(x,y-1,4,3,iron);box(x-2,y-3,5,1,ivory);
    }
    for(const x of [28,63,98]){
      rim(x-6,17,14,16,'#a67c41',gold);box(x-1,22,4,6,dark);
    }
  },
  sideboard(){
    sideTable(128,64,true);taper(14,18);bottle(41,15,'#962c44');tankard(65,24);supper(96,18);
  },
  fieldCot(r,room){
    const color=room==='medicTent'?'#cdc5a3':r(10)>4?'#485969':'#99583c';
    for(const x of [6,51])timber(x,0,7,121);
    rim(11,3,43,111,'#876441',ivory);
    rim(13,6,39,24,'#d8bd94',ivory);
    for(let y=32;y<115;y++)box(10,y,45,1,shade(color,Math.round(7*Math.sin(y*.22))+r(7)));
    for(const y of [36,40,103,108])box(11,y,42,2,'#583b46');
    poly(shade(color,-24),12,43,44,63,12,84);
    stroke('#ffe4a6',1,13,42,43,63,12,84);
    for(const x of [8,50])for(let j=0;j<3;j++)box(x,13+j*4,6,2,'#e1bb7c');
  },
  cloakStand(){
    timber(27,-48,10,102);timber(4,-37,56,8);timber(10,46,44,10);
    for(const x of [15,44]){
      poly('#212033',x,-38,x+13,-33,x+17,38,x-14,42,x-8,-24);
      poly(x===15?'#45525c':'#6f3344',x,-36,x+9,-28,x+14,35,x-9,39);
      stroke('#daa15f',2,x,-27,x+5,31,x+12,32);
      rim(x,-32,6,6,'#99693e',ivory);
    }
  },
  sacks(r){
    for(const [x,y] of [[28,39],[94,39],[62,56]]){
      ellipse(x,y-18,27,20,dark);ellipse(x,y-19,25,19,'#c39357');
      ellipse(x,y-23,22,13,'#e3bd79');rim(x-7,y-43,15,10,'#c6985a');
      rim(x-11,y-36,22,5,'#714439',gold);
      for(let k=0;k<40;k++)box(x+r(34)-17,y-r(17)-10,2,2,'#82513770');
      stroke('#764537',2,x-5,y-13,x,y-26,x+6,y-13,x-5,y-13);
    }
  },
  scales(){
    sideTable(128,64);rim(44,15,39,7,'#855735',gold);
    rim(61,-35,7,53,'#ac804b',gold);rim(18,-30,93,5,'#a66b3f',ivory);
    ellipse(64,-32,5,5,gold);
    for(const x of [26,102]){
      stroke(gold,1,x-17,0,x,-28,x+17,0);
      poly('#c8944c',x-18,0,x+18,0,x+9,8,x-10,8);box(x-18,0,36,2,ivory);
    }
    for(let i=0;i<3;i++)rim(84+10*i,10+i*2,8,10,'#525264',iron);
  },
  shields(){
    for(const x of [32,92]){
      ellipse(x,26,30,30,dark);ellipse(x,25,28,28,'#828290');ellipse(x,25,23,23,'#633138');
      for(let k=-16;k<=16;k+=8)box(x+k,10,1,32,'#321d2e');
      ellipse(x,25,11,11,'#bd9159');ellipse(x,25,8,8,'#434259');box(x-5,19,6,3,ivory);
      for(let i=0;i<8;i++)box(x-1+Math.round(25*Math.cos(i*.785)),24+Math.round(25*Math.sin(i*.785)),3,3,gold);
    }
  },
  smithBench(r){
    sideTable(192,64,true);
    for(let i=0;i<35;i++)box(40+r(99),r(26),r(4)+1,2,'#ead290');
    stroke(dark,7,47,21,56,8,90,-9,121,6,131,20);
    stroke('#9aa5b8',3,48,22,58,10,91,-7,121,8,132,21);
    box(49,22,84,1,ivory);timber(86,-10,11,41,'#884333');rim(86,11,12,8,iron,ivory);
    for(let i=0;i<3;i++)rim(144,3+i*7,31,4,'#6a6b7e',ivory);
    taper(19,15);
  },
  quiver(){
    for(let i=0;i<8;i++){
      const x=9+i*6,y=-23+i%3*5;
      stroke('#af7443',3,x,y,32,40);poly('#28324b',x-4,y,x+4,y-6,x+4,y+14,x-3,y+9);
      box(x,y,2,8,iron);
    }
    rim(12,5,40,50,'#6f3931',gold);rim(9,4,46,8,'#985733',gold);rim(12,42,40,9,'#333148',iron);
  },
  diceTable(){
    sideTable(128,64);tankard(16,19);tankard(104,22,true);
    for(let i=0;i<6;i++)ellipse(69+i%3*6,9+Math.floor(i/3)*6,4,3,gold);
    for(const [x,y] of [[36,14],[49,3],[56,21]]){
      rim(x,y,10,10,'#f5dfb6',ivory);box(x+2,y+2,2,2,dark);box(x+6,y+5,2,2,dark);
    }
  },
  apothecary(r){
    sideTable(128,64,true);bottle(15,14,'#589854');bottle(28,23,'#447388');taper(111,13);
    ellipse(60,9,20,12,'#6e7483');ellipse(60,2,21,9,'#bbbdaf');ellipse(60,2,18,6,'#51613e');
    stroke('#c5af8d',6,58,0,81,-20);
    for(let j=0;j<12;j++)ellipse(84+r(13),10+r(13),4,2,j%2?'#7b9c4d':'#49693c');
  }
};
