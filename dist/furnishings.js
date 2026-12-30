function library(type,w,r){
  timber(2,-41,w-4,96,'#593334');box(7,-36,w-14,75,'#221826');
  for(const y of [-3,31]){
    for(let x=11;x<w-(type==='linen'?36:18);){
      if(type==='bottles'){
        bottle(x+6,y,['#487963','#983636','#b46f32','#5a7092'][r(4)]);x+=14+r(9);
      }else if(type==='keys'){
        if(x%64>49){x+=10;continue;}
        ellipse(x+6,y-21,4,5,gold);ellipse(x+6,y-21,2,3,dark);
        box(x+5,y-17,2,13,gold);box(x+5,y-7,6,3,gold);box(x+3,y-24,5,1,ivory);x+=20;
      }else if(type==='linen'){
        for(let i=0;i<3;i++)rim(x,y-8-i*8,30,8,i%2?'#a88b7a':'#e7d7ba');x+=34;
      }else{
        const h=15+r(14),bw=6+r(6);
        rim(x,y-h,bw,h,['#64324a','#764436','#a37442','#3e6869','#584769'][r(5)]);
        for(const j of [4,h-5])box(x+1,y-j,bw-3,1,gold);x+=bw+1;
      }
    }
    timber(4,y,w-8,7);
  }
  for(let x=6;x<w;x+=64)timber(x-3,-35,7,72);
  timber(0,-44,w,9);timber(1,39,w-2,14);
  for(let x=24;x<w;x+=32)box(x,44,4,3,gold);
}
function armoury(w){
  for(const x of [4,w-12])timber(x,-21,9,77);
  for(const y of [-17,16,41])timber(0,y,w,10,'#6d4032');
  for(let x=17;x<w-5;x+=30){
    if(x%60===17){
      stroke(dark,5,x-5,48,x+1,-40);stroke('#b07845',2,x-4,48,x+2,-40);
      poly(dark,x-5,-38,x+6,-65,x+11,-38,x+3,-32);
      poly('#b4cfdf',x-3,-39,x+6,-62,x+3,-34);poly('#687594',x+6,-62,x+10,-39,x+3,-34);
      box(x,-34,7,4,gold);box(x-1,-30,8,3,'#982c3c');
    }else{
      poly(dark,x-6,-13,x+6,-13,x+4,32,x,44,x-5,33);
      poly('#7e8aa6',x-4,-12,x+4,-12,x,41);stroke('#eff2db',2,x-4,-12,x-2,29,x,39);
      box(x-3,-33,6,23,dark);box(x-2,-35,5,5,gold);rim(x-12,-15,24,5,'#ac7845',ivory);
      for(let j=-29;j<-16;j+=3)box(x-2,j,4,1,'#b9794f');
    }
  }
  timber(1,24,w-2,7);
}
function cask(){
  ellipse(32,46,23,10,dark);
  for(let i=-21;i<=21;i++){
    const v=Math.round(Math.sqrt(441-i*i)*.34);
    box(32+i,5-v,1,39+v*2,shade('#905535',-i-(i%7===0?43:0)));
  }
  for(let i=0;i<2;i++)for(let x=-22;x<=22;x++){
    const y=14+i*23+Math.round(Math.sqrt(484-x*x)/3);
    box(x+32,y,1,6,'#252237');box(x+32,y,1,3,shade('#716777',-x));
    if(x%7===0)box(x+32,y,1,2,ivory);
  }
  ellipse(32,5,22,8,dark);ellipse(32,4,20,7,'#c07c49');ellipse(32,5,18,5,'#704032');
  for(let x=22;x<46;x+=5)box(x,2,1,7,'#af6539');
}
function bed(h,c){
  timber(4,-31,56,h+19,'#613138');
  for(const x of [3,54]){timber(x,-35,8,h+29);ellipse(x+3,-36,5,5,gold);}
  rim(9,-21,46,h+6,'#e2c9af',ivory);
  rim(13,-19,38,21,'#fae5c4',ivory,'#ba9585');box(17,-16,29,1,'#cfaf97');
  rim(8,5,48,h-18,c,shade(c,44));
  for(let x=12;x<54;x+=6)box(x,6,2,h-22,'#18102a3d');
  for(const y of [8,13,h-26,h-22])box(10,y,44,2,'#ebb566');
  timber(4,h-18,56,14);for(const x of [4,56])rim(x,h-22,6,19,'#894436',gold);
}
function canopyBed(h){
  at(0,0,()=>{ink.scale(2,1);bed(h,'#8e2546');});
  for(const x of [7,113]){
    timber(x,-55,8,h+50,'#713741');
    for(const y of [-55,-9,h-20])rim(x-2,y,12,8,'#ab7445',ivory);
    const s=x<50?1:-1;
    poly('#611835',x,-48,x+28*s,-48,x+9*s,12,x+19*s,68,x,68);
    stroke('#be4460',4,x+15*s,-42,x+5*s,13,x+10*s,64);
    rim(x+(s<0?-12:0),10,15,5,'#c58346',ivory);
  }
  rim(2,-54,124,21,'#902440',gold);
  for(let i=0;i<5;i++)ellipse(16+i*24,-34,12,5,'#b07746');
  ellipse(64,-40,22,22,gold);ellipse(64,-40,20,20,'#74223e');sheaf(64,-40);
}
function hearth(){
  bricks(13,-59,38,49,'#765860',9);bricks(1,-21,62,76,'#77616a',9);
  arch(32,-12,23,62,dark);timber(-2,-24,68,10);rim(0,47,64,11,'#a98873');
  for(let j=0;j<3;j++)stroke('#a65634',5,13,39-j*3,44,34+j*3);
  for(let j=0;j<7;j++){
    const x=14+6*j,y=10+Math.round(Math.abs(j-3)*5)+j%2*5;
    poly('#f04a1b',x-3,38,x+2,y,x+7,39);poly('#ffb22d',x-2,39,x+2,y+7,x+6,40);
  }
  ellipse(32,36,9,3,ivory);radiance(32,26,52,'#ff702673');
  taper(12,-23);pitcher(46,-23,'#467879',true);
}
function supper(x,y){
  ellipse(x,y+1,18,9,dark);ellipse(x,y,17,8,'#ecc9a0');ellipse(x,y,14,6,'#916043');
  for(let i=0;i<3;i++){
    ellipse(x-7+7*i,y-i%2*3,6,4,'#d87a37');stroke('#ffda83',2,x-10+7*i,y-2,x-7+7*i,y-5);
  }
  stroke(iron,2,x+20,y+4,x+20,y-8);box(x+19,y+1,4,6,'#512634');
}
function steps(down){
  box(0,0,64,58,dark);
  for(let j=0;j<7;j++){
    const i=down?6-j:j,a=down?i:0;
    timber(2+a,down?j*8:j*13-36,61-2*a,down?9:14,shade('#b17b55',-i*8));
  }
  const d=down?1:-1;
  for(let j=0;j<2;j++)stroke('#4b2433',4,21,17*d+11+j*10,31,26*d+11+j*10,41,17*d+11+j*10);
  for(let j=0;j<2;j++)stroke(ivory,2,22,17*d+12+j*10,32,26*d+12+j*10,42,17*d+12+j*10);
  for(const x of [0,57]){timber(x,down?0:-41,7,down?57:98);rim(x,43,7,6,'#d18b4c',ivory);}
}
function doorMat(){
  box(1,1,62,65,dark);timber(4,1,56,60);
  for(let j=0;j<6;j++)box(6,4+j*10,52,2,'#c78c5b');
  rim(8,5,48,39,'#812e42',gold);
  for(let j=0;j<2;j++)stroke(gold,2,22,15+8*j,32,24+8*j,42,15+8*j);
  for(const x of [0,56])timber(x,46,8,24);
}
function hatch(){
  rim(0,5,64,52,'#282134',iron);
  for(let i=0;i<6;i++)timber(3+i*10,8,10,46,'#893936');
  for(const y of [12,43]){
    rim(3,y,57,6,'#494459',iron);
    for(const x of [6,16,49,55])box(x,y+1,2,2,gold);
  }
  ellipse(43,30,7,7,dark);ellipse(43,30,5,5,gold);ellipse(43,30,3,3,'#41232a');
}
function cage(){
  box(0,-8,64,61,dark);
  for(const x of [21,39])poly('#98b9c8',x-4,21,x-5,3,x+7,14);
  ellipse(31,25,14,11,'#75829a');ellipse(32,32,9,5,'#f2e3c6');
  for(const x of [24,38])box(x,23,3,2,'#ffe464');
  for(let x=2;x<63;x+=11)timber(x,-10,5,60);
  timber(0,43,64,12);
  poly('#23263b',-1,-12,55,-12,65,1,64,38,49,30,39,5,16,10,-2,23);
  poly('#497071',0,-10,54,-10,61,4,61,32,52,25,44,0,12,6,0,15);
  stroke('#97aaa0',2,1,-10,52,-10,56,7,58,22);stroke('#213949',2,6,4,21,-5,40,-4);
}
function wheel(x,y){
  ellipse(x,y,17,17,dark);ellipse(x,y,15,15,'#bd7b43');ellipse(x,y,13,13,'#39283a');
  for(let j=0;j<8;j++)stroke('#c1894f',2,x,y,x+Math.round(12*Math.cos(j*.7854)),y+Math.round(12*Math.sin(j*.7854)));
  ellipse(x,y,5,5,dark);ellipse(x,y,3,3,gold);
}
function outdoorItem(type){
  if(type==='cart'){
    for(const a of [6,36])stroke('#462532',5,a,16,a+28,54);
    poly('#ba844a',-2,0,41,0,58,20,10,20);
    poly('#362433',3,2,39,2,51,16,12,16);
    for(let i=0;i<2;i++)timber(6,15+i*9,50,10);
    for(let j=0;j<5;j++)stroke('#dfc28a',1,12+j*4,14,24+j*6,4+j);
    wheel(24,40);
  }else if(type==='bell'){
    for(const x of [2,54]){timber(x,-47,9,103);rim(x-2,44,13,13,iron);}
    timber(0,-48,64,11);box(28,-40,8,54,dark);
    for(let i=0;i<40;i++){
      const a=Math.round(5+Math.sqrt(Math.min(1,i/14))*6+Math.pow(i/40,5)*10);
      box(32-a,i-33,a*2,1,'#592f30');box(34-a,i-33,2*a-6,1,'#b36e32');
      box(36-a,i-33,Math.floor(a*.4),1,gold);box(37-a,i-33,2,1,ivory);
    }
    rim(10,4,44,6,'#d79a43',ivory);ellipse(32,12,4,5,'#ae6740');
    stroke('#e5b876',2,31,14,33,26,31,43);ellipse(32,43,3,4,'#9e6237');
  }else if(type==='well'){
    for(let j=0;j<4;j++){
      const y=41-7*j;
      ellipse(32,y,32,14,'#282838');ellipse(32,y-2,32,13,'#74727c');
      for(let i=-2;i<3;i++)box(31+i*12+j%2*5,y+Math.round(10-i*i),2,6,'#484453');
    }
    ellipse(32,15,32,14,'#c6aa87');ellipse(32,15,24,10,dark);ellipse(32,18,21,6,'#2a4859');
    for(const x of [4,54])timber(x,-32,7,54);
    timber(0,-28,64,8);for(let i=23;i<39;i+=3)rim(i,-30,4,12,'#d59c55');
    box(32,-18,2,34,'#cfa567');timber(1,19,17,17);box(1,25,17,3,iron);
  }else if(type==='post'){
    for(const x of [9,48])timber(x,-17,7,73);
    for(let i=0;i<4;i++)timber(2,-16+i*11,60,12);
    timber(0,-22,64,8,'#4d3034');
    for(let i=0;i<3;i++){
      const x=8+i*17,y=-9+i%2*7;
      rim(x,y,15,22,'#edc989');box(x+6,y+1,3,3,'#8a3034');
      for(let j=0;j<4;j++)box(x+2,y+6+j*3,10-j,1,'#78514a');
    }
  }else if(type==='sign'){
    timber(26,-19,11,73);timber(4,-11,56,23);
    stroke(ivory,3,29,-8,29,7);stroke(ivory,3,20,-1,29,7,38,-1);
    timber(14,15,39,14);stroke(gold,2,22,21,44,21);
  }
}
function drawProp(o,room){
  if(relief.furnishing(o,room))return;
  const w=(o.w||1)*64,h=(o.h||1)*64,r=rng(o.x*37+o.y*757);
  if(!['partition','tracks','window','exit'].includes(o.type)){
    ellipse(w/2,h-11,Math.max(22,w/2-3),9,'#130d205c');
  }
  if(tentSites[room]&&tentProps[o.type]){tentProps[o.type](r,room);return;}
  switch(o.type){
    case 'passage':
      for(const [x,y] of [[12,38],[42,36],[25,27],[29,15]]){
        ellipse(x,y,12,8,dark);ellipse(x,y-2,11,7,'#716778');box(x-7,y-7,12,2,'#b9afa2');
      }
      stroke(gold,2,23,16,29,8,35,16,23,16);
      break;
    case 'spoils':stolenGoods(w);break;
    case 'partition':
      if(h>64){
        timber(10,-6,44,h+15);for(let j=0;j<h;j+=24)rim(14,j,36,22,'#67414a');
      }else{
        bricks(0,-17,w,75,'#865a51',12);
        for(let x=0;x<w;x+=32)timber(x,-20,7,76);
        timber(0,-21,w,9);timber(0,47,w,12);
      }break;
    case 'barrel':cask();break;
    case 'chest':case 'crate':
      for(let j=0;j<6;j++)timber(4,j*9,w-8,10);
      if(o.id==='looseCrate')for(const x of [9,44]){
        stroke('#ba8660',2,x,55,x-12,62);stroke('#49303a',2,x+3,56,x-8,63);
      }
      if(o.type==='crate'){
        for(const s of [0,1])stroke('#bf814b',5,6,2+s*45,53,47-s*45);
      }else{
        for(const x of [9,w-17])rim(x,0,8,53,'#504b54',iron);
        box(4,20,w-8,3,dark);rim(w/2-6,17,12,14,'#d79e4f',ivory);box(w/2-1,21,3,6,dark);
      }break;
    case 'bed':
      if(o.resident==='mayor'){canopyBed(h);break;}
      bed(h-(o.id?18:0),o.id?'#346064':room==='innUp'?'#86384a':'#4f5677');
      if(o.id){
        ellipse(47,-3,11,8,'#512f2e');rim(36,-11,22,14,'#864330',gold);
        for(const a of [40,52])box(a,-12,2,16,'#e1ae5b');
      }
      break;
    case 'rack':armoury(w);break;
    case 'bottles':case 'keys':case 'linen':case 'shelf':library(o.type,w,r);break;
    case 'stool':case 'bench':{
      const bench=o.type==='bench';
      for(const x of [12,w-20])timber(x,24,8,32);
      if(bench){
        for(const x of [9,w-17])timber(x,-10,8,49);
        for(let j=0;j<2;j++)timber(3,j*12-9,w-6,13);
      }
      for(let j=0;j<3;j++)timber(bench?4:10,16+j*8,bench?w-8:w-20,9,'#8c5134');
      break;
    }
    case 'table':case 'counter':
      sideTable(w,h,o.type==='counter');
      if(room==='yard'){papers(98,54,true);papers(181,61);taper(246,42);taper(33,36);break;}
      if(room==='manor'){
        for(const x of [32,94,161,220])supper(x,18);
        for(const x of [62,190])tankard(x,16);
        taper(126,15);break;
      }
      if(room==='tavern'){
        for(let x=25;x<w-28;x+=76){
          if(x===101||x===405)supper(x,16);
          else if(x===253)taper(x,17);
          else{
            tankard(x,23);
            if(x+34<w)bottle(x+27,17,r(2)?'#406d58':'#914731');
          }
        }
        if(w>145)taper(w-22,17);
      }else{
        taper(24,17);
        if(w>80){
          if(o.type==='counter'||room==='home_scribe')papers(w-39,23,room==='home_scribe');
          else if(room==='inn'&&o.y===12){tankard(w-45,23);tankard(w-76,24);}
          else supper(w-45,18);
        }
        if(w>150){bottle(89,20,'#486775');tankard(119,21);}
      }break;
    case 'exit':if(o.id==='rear')doorway(32,54);else doorMat();break;
    case 'stairs':steps(!o.upstairs);break;
    case 'hatch':hatch();break;
    case 'fire':hearth();break;
    case 'window':windowArt(32,-3,true);timber(2,0,60,11);stroke('#ffdb89',2,20,8,24,2,28,8,20,8);break;
    case 'cage':cage();break;
    case 'cart':case 'bell':case 'well':case 'post':outdoorItem(o.type);break;
    case 'winch':
      for(const x of [7,48])timber(x,-5,10,57);
      timber(1,2,62,15,'#634143');
      for(let i=0;i<7;i++)rim(15+i*5,0,6,20,'#c58746',ivory);
      wheel(48,17);stroke(gold,3,48,17,55,32);
      break;
    case 'sign':
      if(o.id==='northGate'){
        outdoorItem('sign');timber(4,-11,56,23);
        stroke(ivory,3,29,7,29,-8);stroke(ivory,3,20,1,29,-8,38,1);
      }else outdoorItem('sign');
      break;
    case 'tracks':
      if(o.id==='chalk'){
        stroke('#613d35',5,56,34,60,24,64,34,56,34);
        stroke('#fff0c9',2,56,34,60,24,64,34,56,34);
        box(53,38,2,2,ivory);box(58,41,3,1,ivory);break;
      }
      if(o.id==='mud'){
        for(const [x,y] of [[18,39],[42,14]]){
          ellipse(x,y,8,12,'#30202b');ellipse(x,y-1,6,9,'#53362e');
          box(x-6,y+13,12,7,'#2c2029');box(x-5,y+14,x===42?6:10,5,'#644135');
          for(let i=0;i<3;i++)stroke('#906043',1,x-5,y-6+i*5,x+5,y-8+i*5);
          box(x+9,y-4,2,4,'#33202a');box(x-12,y+8,3,2,'#452129');
        }break;
      }
      for(const x of [10,38])for(let j=0;j<9;j++)stroke(room==='town'?'#302333':'#c9b8a3',3,x+j*2,3+j*6,x+j*2+2,6+j*6);
      for(let j=0;j<6;j++)stroke(j%2?ivory:'#a0c5df',1,18+j,39,34,22+j,42+j,18);
      break;
    case 'pot':case 'planter':plant();break;
    case 'pears':case 'shards':case 'linenBasket':case 'bread':basket(o.type);break;
    case 'boots':
      for(const x of [8,32]){
        timber(x,12,17,33,'#794135');ellipse(x+8,12,9,4,'#251c2c');rim(x-1,16,19,5,'#a4623e');
        rim(x,38,24,12,'#683932');box(x,48,24,4,dark);box(x+17,40,5,2,'#ba8252');box(x+9,26,5,4,gold);
      }break;
    case 'bowl':
      ellipse(32,42,20,10,'#c69258');ellipse(32,36,22,10,ivory);ellipse(32,36,19,8,'#355471');
      ellipse(32,38,16,5,'#679ca5');stroke(ivory,2,21,37,25,35,34,36);break;
    case 'cloth':
      poly('#305061',7,13,49,22,55,52,26,46,8,53,15,37);
      stroke('#d0b27c',2,15,24,43,29,33,41,22,42,15,24);stroke('#e8d5aa',2,25,28,32,38,35,28,24,37);
      break;
    case 'rope':
      timber(22,-6,20,62);for(let j=0;j<5;j++)rim(18,8+j*5,28,6,'#c8995d');
      stroke('#dba859',4,45,13,54,34,50,47,39,54);break;
    default:
      if(room==='town'&&o.type==='book')papers(32,45);
      else{sideTable(64,64,o.type==='ledger');deskItem(o.type);}
  }
}
