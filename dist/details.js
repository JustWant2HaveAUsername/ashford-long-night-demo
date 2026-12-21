const curios=[
  ['town',31,7,'post','东街路引','沿值房往东，北侧是守门人的家，南侧是猎魔队宿舍。金穗旗下面是镇长宅邸。沿酒馆东行，南边是麦农夫妇的家和木匠铺，路尽头是队长官舍。'],
  ['innUp',10,8,'keys','掌柜的旧钥匙','房门的钥匙都在楼下，这里只挂着掌柜自己用的那一串。'],
  ['innUp',18,8,'bandages','换下来的绷带','一圈干透的血迹。床头的字条上写着「下楼烤烤火，回来换药」。'],
  ['town',6,13,'pears','卖梨人的提篮','底下压着一张纸，上面只写着「最甜的两个留给阿婆」。'],
  ['town',21,11,'post','旧告示板','三张寻物启事，房号各不相同，落款却都是渡鸦旅店。','寻物启事都指向渡鸦旅店。'],
  ['town',15,5,'tracks','车辙里的银毛','两道轮印朝值房拐去。辙沟里挂着银白的绒毛，附近的手车还没洗。','车辙里的银毛一直延伸到值房方向。'],
  ['town',20,15,'pot','迷迭香','条条细枝都朝着西边，背风的一面结了几颗紫花。'],
  ['town',3,6,'shards','待送的陶片','碎瓷边缘已磨平，孩子们拿它们在路上画格子。'],
  ['town',28,14,'post','酒馆外的价牌','热汤两铜，借碗押一铜。下面另补了一行「队长也一样」。'],
  ['inn',15,8,'ledger','客账副本','住宿费全免的那几页，页脚都压出一个小小的三角。','免房钱的客账上有三角压印。'],
  ['inn',19,12,'kettle','铜壶','壶嘴缠着细麻布，桌沿留着一圈圈白垢。'],
  ['innUp',12,7,'linenBasket','洗衣篮','折好的床单闻起来有淡淡的松脂味。'],
  ['innUp',22,11,'boots','走廊上的泥靴','鞋底沾着河滩黑泥。鞋跟缺的一角，和窗台上的泥印对得上。','客房外的泥靴和窗台留下了相同的缺角印。'],
  ['tavern',20,11,'mug','倒扣的木杯','杯底用刀尖刻着「罗恩」。杯沿有一道新磕出来的豁口。'],
  ['tavern',10,14,'bread','一篮面包','有一只烤成了兔子的形状，两只耳朵焦了一半。'],
  ['yard',12,8,'letter','调任申请','纸角折了好几遍。申请人只填了名字，调任理由那一栏被擦破了。','罗恩很早就在准备调离灰渡镇。'],
  ['backyard',18,9,'tracks','被刮伤的石板','两道平行白痕消失在木板边。白痕尽头粘着几根银毛。','后院有重物被拖到暗门边。'],
  ['cellar',15,9,'bowl','温水碗','碗口留着几排细小牙印，水面映着一根银灰色的毛。'],
  ['cellar',21,11,'cloth','一角旧布','布上绣着猎魔队的旧徽章，背面缝了三次。']
];
for(const [room,x,y,type,name,say,note] of curios){
  scenes[room].push(object('detail-'+x+'-'+y,x,y,type,name,{say,note}));
}
for(const [i,[id]] of households.entries()){
  const types=['ceramics','quill','lace','last','rope','pottery'];
  const names=['一摞试釉片','用秃的鹅毛笔','未收尾的花边','小号木楦','挂绳的木桩','木屑罐'];
  const stories=['同一团泥，烧出了六种不同的青。','笔管里塞着一小卷纸，写满练习过的花体字。','暗红的线里错织了一根亮黄线。','鞋头歪出一点，显然是照着某个孩子的脚削的。','绳结干透了，里面还藏着几粒河沙。','木屑里混着几个没钻好孔的小哨子。'];
  scenes['home_'+id].push(object('work',19,12,types[i],names[i],{say:stories[i]}));
}

// Local coordinates are measured from the top left of the occupied tile.
// Small objects use a shared baseline on the TOP of their supporting surface.
function pitcher(x,y,c,small=false){
  at(x,y,()=>{
    if(small)ink.scale(.75,.75);
    ellipse(0,-10,12,11,dark);ellipse(0,-11,10,9,c);
    rim(-7,-23,14,6,c);ellipse(0,-23,7,2,dark);box(-6,-25,11,1,shade(c,52));
    box(-8,-13,3,7,shade(c,40));box(-5,-16,4,3,shade(c,80));
    box(-8,-4,16,2,shade(c,-28));box(-6,-2,12,2,dark);
  });
}
function tankard(x,y,flip=false){
  at(x,y,()=>{
    if(flip){ink.translate(0,-18);ink.scale(1,-1);}
    stroke(dark,4,6,-15,12,-15,13,-8,9,-4,6,-4);
    stroke('#d48e49',2,7,-14,13,-14,13,-8,10,-4,6,-4);
    timber(-8,-17,17,18,'#96552c');
    for(let j=-5;j<7;j+=4)box(j,-14,1,11,'#e8a257');
    for(const j of [-16,-5])rim(-8,j,17,4,'#93867a',ivory);
    ellipse(0,-17,8,3,dark);ellipse(0,-17,7,2,flip?'#dda563':'#642c22');
    if(flip)stroke('#72392b',1,-4,-18,2,-16,4,-18);
    else box(-5,-19,8,2,'#ffda79');
  });
}
function bottle(x,y,c){
  at(x,y,()=>{
    poly(dark,-4,0,-5,-12,-2,-16,-2,-23,3,-23,3,-16,6,-12,5,0);
    box(-3,-13,7,11,c);box(-1,-20,3,9,c);box(-3,-11,2,7,shade(c,65));box(-2,-10,6,4,'#c9ad7d');
    box(-2,-23,5,3,'#a86d41');box(-2,-19,2,3,ivory);
  });
}
function taper(x,y){
  box(x-8,y-3,16,4,dark);rim(x-6,y-4,12,3,'#b1804b');
  rim(x-2,y-19,6,16,'#ead3a0',ivory);box(x,y-22,1,4,dark);
  poly('#e86a23',x-4,y-22,x+2,y-34,x+4,y-22,x,y-20);
  ellipse(x,y-25,2,4,'#fffcc2');radiance(x,y-25,46,'#ffac275e');
}
function papers(x,y,map=false){
  at(x,y,()=>{
    poly('#362035',-22,-13,16,-17,24,0,-18,5);
    poly('#dba769',-20,-15,16,-19,22,-2,-16,3);
    rim(-15,-21,32,21,'#ecd092',ivory);
    if(map){
      stroke('#557e83',2,-13,-16,-4,-11,-3,-5,5,-2);
      stroke('#9d4533',1,-10,-5,6,-15,13,-14);stroke('#753736',1,5,-18,11,-12);
      stroke('#753736',1,11,-18,5,-12);
    }else for(let j=0;j<5;j++)box(-11,-18+j*3,20-(j%3)*4,1,'#8f6047');
    ellipse(10,-5,5,5,'#872339');ellipse(9,-6,3,3,'#cc4135');box(8,-8,3,1,'#ff9465');
  });
}
function sideTable(w,h,closed=false){
  for(const x of [5,w-14]){
    timber(x,h-45,10,36,'#603831');rim(x-1,h-14,13,7,'#704136');
  }
  if(closed){
    timber(2,h-34,w-4,27,'#643535');
    for(let x=7;x<w-20;x+=32)rim(x,h-31,Math.min(w-x-6,28),19,'#7e4837');
  }
  timber(1,h-40,w-2,15,'#723b31');
  for(let j=0;j<4;j++)timber(0,j*(h/4-8)-3,w,h/4-6,shade('#996041',j%2?3:-6));
  box(1,h-35,w-2,2,'#e4a462');
  for(let x=5;x<w-4;x+=23)box(x,h-31,2,2,'#d69960');
}
function basket(type){
  stroke(dark,4,13,27,14,13,22,5,37,5,46,13,47,28);
  stroke('#e0a15c',2,14,27,15,13,23,6,37,6,46,14,48,28);
  ellipse(32,31,25,9,'#422633');
  if(type==='linenBasket'){
    for(let i=0;i<3;i++)rim(12+i*2,27-i*6,36,8,['#cbab8d','#82979e','#f9dfb4'][i]);
  }else if(type==='bread'){
    for(let i=0;i<4;i++){
      const x=15+11*i,y=i%2?25:19;
      ellipse(x,y,6,14,'#63322a');ellipse(x,y,5,13,'#ce7336');
      for(let k=0;k<3;k++)stroke('#ffce74',2,x-3,y-7+k*6,x+2,y-10+k*6);
    }
  }else for(let i=0;i<8;i++){
    const x=13+(i%4)*12+(i<4?2:0),y=22+Math.floor(i/4)*9+i%3*2;
    if(type==='shards'){
      poly(iron,x-7,y+4,x-2,y-9,x+8,y-3,x+5,y+4);stroke('#e3e1ce',2,x-6,y+3,x-2,y-9,x+8,y-3);
      stroke('#579999',2,x-4,y-2,x+4,y);
    }else{
      ellipse(x,y,6,6,'#bb7527');ellipse(x-1,y-3,4,6,i%2?'#f2c447':'#c7d655');
      box(x-3,y-4,2,3,ivory);stroke('#40342a',2,x,y-8,x+2,y-12);box(x-4,y-11,5,3,'#82953f');
    }
  }
  poly(dark,5,31,59,31,54,51,42,55,21,55,10,51);
  for(let j=0;j<5;j++)for(let i=9+j;i<54-j;i+=6)rim(i,32+j*4,6,5,(i+j)%4?'#af6935':'#d79b50');
  rim(6,30,52,5,'#ca8547',gold);
}
function plant(){
  pitcher(32,57,'#ad5138');
  for(let j=-6;j<=6;j++){
    const a=32+j*4,b=-8+Math.abs(j)*3+(j%2)*6;
    stroke('#192c31',2,32,34,a,b);
    for(let k=0;k<6;k++){
      const u=Math.round(a+(32-a)*k/7),v=Math.round(b+(34-b)*k/7);
      for(const s of [-1,1])stroke(s<0?'#579353':'#94ac60',2,u,v,u+5*s,v-4);
    }
    if(j%2){ellipse(a,b-3,3,6,'#754989');box(a-2,b-7,3,5,'#db9dec');box(a+1,b-2,2,2,ivory);}
  }
}
function deskItem(type){
  switch(type){
    case 'bandages':
      for(let i=0;i<4;i++)rim(11+i*4,16-i*4,32,8,'#d7c6a5',ivory);
      for(const [x,y] of [[21,13],[27,14],[30,9],[28,12]])ellipse(x,y,3,2,'#994039');
      break;
    case 'vase':
      ellipse(32,18,13,4,dark);
      for(let y=-22;y<20;y++){
        const w=y<-8?6:Math.round(8+7*Math.sin((y+8)*Math.PI/28));
        box(32-w,y,2*w,1,'#1b344f');box(33-w,y,w+3,1,'#306b8f');box(35-w,y,3,1,'#88c4cf');
      }
      for(const [y,w] of [[-23,9],[-11,7],[0,14],[11,14],[18,10]])rim(32-w,y,w*2,3,'#d59852',ivory);
      for(const a of [22,32,42])poly(ivory,a,3,a+3,6,a,9,a-3,6);
      break;
    case 'kettle':
      stroke(dark,5,19,5,19,-13,27,-21,38,-21,46,-13,46,6);
      stroke('#e4a259',2,20,1,20,-13,27,-20,39,-20,47,-12,47,2);
      poly('#582b29',25,13,11,9,4,-5,1,-7,13,-7,16,0,25,1);
      stroke('#f9ab5b',3,5,-6,10,-5,14,3,20,4);
      pitcher(33,21,'#c56730');rim(22,-3,23,5,'#cb793e',ivory);box(31,-6,6,4,gold);
      for(let i=0;i<3;i++)stroke(ivory,1,10+i,-2+i,14+i,-4+i);
      break;
    case 'ledger':case 'book':
      rim(7,1,50,25,'#77323a',gold,dark);
      for(const a of [10,33]){
        rim(a,0,22,23,'#e1b879',ivory);
        for(let j=3;j<=17;j+=3)box(a+3,j,11+j%6,1,'#8c5741');
      }
      box(30,0,2,23,'#78503a');box(37,12,3,17,'#b02f39');
      if(type==='ledger')stroke('#93333b',2,43,19,47,11,51,19,43,19);
      break;
    case 'mug':tankard(30,22,true);break;
    case 'letter':case 'chart':papers(32,22,type==='chart');break;
    case 'quill':
      rim(18,9,19,13,'#344159',iron);rim(21,5,13,6,dark,iron);
      poly('#d8b787',27,6,34,-14,53,-28,48,-10);
      stroke(ivory,2,26,10,39,-11,53,-28);stroke('#806358',1,39,-8,45,-10);break;
    case 'ceramics':
      for(let j=0;j<6;j++)rim(11+j,18-4*j,36,6,['#41646a','#5d9d91','#8bcec2','#325d6d','#5399ab','#a2dacc'][j]);break;
    case 'markedLamp':
      pitcher(32,22,'#cb6733');rim(22,-2,21,5,'#efab59',gold);
      poly('#f9b730',28,-3,34,-18,37,-4);box(31,-10,3,7,ivory);
      stroke('#452136',2,25,15,32,4,38,15,25,15);radiance(32,-6,34,'#ff902644');break;
    case 'lace':case 'tag':
      for(let j=0;j<3;j++)rim(11+j*2,14-j*6,39,10,['#9b4251','#445d80','#ede1bd'][j]);
      if(type==='lace'){
        box(24,5,20,32,'#98344c');for(let j=8;j<38;j+=6)stroke(j===20?'#ffbd2f':'#ffcdab',2,24,j,29,j-4,36,j,41,j-4);
      }else{rim(31,6,14,23,'#f5cd92');for(let j=11;j<24;j+=3)box(34,j,8,1,'#7d4941');}
      break;
    case 'last':case 'sole':
      for(let x of [18,40]){
        const c=type==='last'?'#d3924e':'#442937';ellipse(x,5,8,10,c);ellipse(x-2,16,9,6,c);box(x-7,4,3,12,shade(c,42));
        if(type==='last')rim(x-3,-11,9,13,c);else{box(x,17,5,3,'#bf3330');stroke(gold,1,x-4,-3,x+4,0,x+6,14);}
      }
      break;
    case 'tides':timber(10,-7,44,26);for(let j=0;j<6;j++)stroke(gold,2,15+j*4,-2,13+j*4,12);
      stroke(ivory,1,37,11,42,0,48,11,37,11);break;
    case 'whistles':
      for(let i=0;i<2;i++){
        const y=i*14;timber(11,y,42-i*9,10,'#cb8846');box(15,y+2,6,5,dark);
        for(let j=0;j<3;j++)box(26+j*5,y+3,3,3,dark);
      }break;
    case 'pottery':pitcher(31,24,'#976146');for(let i=0;i<7;i++)stroke(gold,2,26+i*2,0,16+i*5,-5-i%3*4);break;
    default:throw Error('Missing desk art '+type);
  }
}
