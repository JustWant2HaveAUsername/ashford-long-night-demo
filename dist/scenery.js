// The renderer works in quarter-world-unit pixels, independently of collision tiles.
function fineArt(x,y,paint){
  ink.save();
  ink.translate(Math.round(x*4)/4,Math.round(y*4)/4);
  ink.scale(.25,.25);
  paint();
  ink.restore();
}
function wallLamps(area,width){
  const columns=[];
  for(let i=0;i<width;i+=3){
    if(area==='innUp'&&i===12)continue;
    columns.push(i);
  }
  return columns;
}
function grassTile(a,b,r,yard){
  box(a,b,32,32,yard?'#69694b':'#4d664c');
  for(let i=0;i<65;i++){
    const u=a+r(63)/2,v=b+r(63)/2;
    box(u,v,1+r(4)/2,.5,['#334e43','#60794c','#778151'][r(3)]);
    if(i%9===0){
      box(u,v,.5,1.5,'#283f33');box(u-.5,v-.5,.5,1,'#93a060');
      box(u+.5,v+.5,.5,1,'#a0a767');
    }
  }
}
function roads(){
  const r=rng(531);
  const paths=[
    [1.42,[[17.4,-1],[17.4,5],[17.1,9],[17.5,12.6],[17,16],[17.5,22.5]]],
    [.83,[[7.5,11.8],[7.5,12.8],[11,13.25],[16,12.8],[21,13],[25,14.45],[26.5,14.5],[26.5,13.7]]],
    [.73,[[18,8.5],[22,8.9],[26.5,8.6],[26.5,7.7]]],
    [.48,[[5.5,5.6],[5.5,6.45],[11.45,6.45],[11.5,5.7]]],
    [.49,[[11.5,6.45],[13,6.6],[16.9,7.5]]],
    [.48,[[11.6,6.5],[11.85,10],[11,13.25]]],
    [.53,[[6.5,18.65],[6.5,19.55],[9.55,19.55],[9.6,16],[10.6,13.15]]],
    [.53,[[9.55,19.55],[10,20.55],[11.5,20.55],[14,20.25],[17,19]]],
    [.52,[[17.1,17],[21,17.65],[22,20.55],[25.5,20.55],[28.5,20.25],[30.5,19.5],[30.5,18.7]]],
    [.55,[[21.4,18.35],[22.3,15.4],[25.3,14.45]]],
    [.43,[[25.5,20.5],[25.5,19.7]]]
  ];
  ink.save();
  ink.lineJoin='round';ink.lineCap='round';
  for(const [border,color] of [[6,'#665d48'],[4,'#967b58'],[0,'#b29770']]){
    for(const [radius,points] of paths){
      ink.beginPath();
      ink.moveTo(points[0][0]*32,points[0][1]*32);
      for(let i=1;i<points.length-1;i++){
        const [x,y]=points[i],[u,v]=points[i+1];
        ink.quadraticCurveTo(x*32,y*32,(x+u)*16,(y+v)*16);
      }
      const [x,y]=points.at(-1);
      ink.lineTo(x*32,y*32);
      ink.lineWidth=radius*64+border;ink.strokeStyle=color;ink.stroke();
    }
  }
  ink.restore();
  for(const [radius,points] of paths){
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j-1],[u,v]=points[j];
      const len=Math.hypot(u-x,v-y);
      for(let i=0;i<len*150;i++){
        const t=r(500)/500,side=(r(201)-100)*radius/100;
        const a=Math.round(64*(x+t*(u-x)+(v-y)*side/len))/2;
        const b=Math.round(64*(y+t*(v-y)-(u-x)*side/len))/2;
        box(a,b,.5+r(6)*.5,.5+r(2)*.5,['#92785b','#c7af82','#a58963','#856e54'][r(4)]);
        if(i%31===0)box(a,b+1,2,.5,'#dac599');
      }
    }
  }
  ink.save();ink.beginPath();ink.ellipse(17.45*32,12.55*32,116,79,0,0,Math.PI*2);ink.clip();
  stones(440,320,240,166,'#8c807a',615);
  ink.restore();
  for(const radius of [38,42])for(let i=0;i<60;i++){
    const angle=i*Math.PI/30;
    box(Math.round(560+radius*Math.cos(angle)),Math.round(400+radius*Math.sin(angle)),3,2,'#bba78b');
  }
}
function gardens(){
  const r=rng(737);
  for(const [x,y,w] of [[3,1,5],[24,1,6],[12,9,2],[30,10,2],[3,15,3],[24,15,3]]){
    fineArt(x*16,y*16,()=>{
      for(let j=0;j<3;j++){
        box(0,8+j*17,w*64,12,'#534838');
        for(let i=6;i<w*64;i+=13){
          const v=12+j*17+r(4);
          ellipse(i,v,6,4,'#344b36');ellipse(i-2,v-2,4,3,'#708445');
          box(i-2,v-3,3,2,'#9ca556');if(r(3)===0)box(i+3,v,3,3,'#d28c45');
        }
      }
    });
  }
  for(const [x,y,w] of [[2,8,2],[3,14,4],[12,2,2],[27,15,5],[22,4,1],[11,15,2],[24,9,5],[2,19,2]]){
    fineArt(x*16,y*16,()=>{
      for(let j=0;j<w*64;j+=6){
        ellipse(j,17+r(7),6,6,'#304337');
        ellipse(j,14+r(7),5,4,'#718044');
        if(r(3))box(j,14+r(6),3,3,r(2)?'#c77758':'#e6c683');
      }
      for(const v of [32,42]){box(0,v,w*64,5,'#453537');box(0,v,w*64,2,'#b68352');}
      for(let j=0;j<=w*64;j+=32){box(j,25,6,28,'#442e30');box(j,25,4,26,'#946342');box(j,25,5,3,'#d9ac72');}
    });
  }
}
function drawRoomDoors(pos){
  for(const x of [13,16,21]){
    const open=Math.abs(pos[0]-x)<1.2&&Math.abs(pos[1]-10)<1.65;
    fineArt(x*16,160,()=>{
      box(0,1,64,58,'#362633');box(5,6,54,50,'#503638');
      box(0,0,64,6,'#ba8352');
      for(const a of [1,58])box(a,4,5,56,'#96603d');
      if(open){
        box(8,6,48,54,'#89624e');
        for(let i=9;i<60;i+=12)box(8,i,48,1,'#624238');
        box(6,7,9,52,'#4a2a2a');box(7,8,4,50,'#bb8044');
      }else{
        for(let j=8;j<55;j+=8){box(j,8,7,48,'#93583a');box(j,8,1,48,'#c38d5d');}
        for(const j of [14,45]){box(7,j,48,4,dark);box(9,j,44,1,'#a3764e');}
        box(45,28,6,9,dark);box(46,30,4,4,gold);
      }
    });
  }
}
// Large furnishings take up real tiles. Wall hangings and floor trim stay walkable.
fixtures.innUp.push(furniture('partition',19,10,1,1));
const appointments={
  inn:[['shelf',11,6,3],['chest',20,6],['table',20,10,2],['stool',21,11],['bench',10,14,2],['table',11,12,2],['stool',11,13],['barrel',23,8],['planter',10,12],['shelf',21,15,2]],
  innUp:[['table',13,7],['stool',13,8],['chest',11,9],['shelf',16,6,2],['stool',18,9],['bench',11,13,3],['table',22,13],['planter',10,15],['planter',23,15]],
  tavern:[['barrel',23,6],['barrel',24,6],['bench',10,15,2],['stool',15,9],['stool',18,9],['stool',21,9],['table',19,14,2],['stool',20,15],['shelf',11,6,2],['planter',23,11]],
  yard:[['bench',10,10,2],['bench',21,14,2],['table',11,8,2],['shelf',17,6,2],['barrel',23,8],['chest',11,14],['stool',19,11]],
  backyard:[['barrel',22,10],['bench',13,13,3],['crate',21,14],['crate',22,14],['planter',10,10],['barrel',10,6]],
  cellar:[['crate',13,8],['crate',14,8],['barrel',12,12],['shelf',16,7,2],['crate',21,13]]
};
for(const [i,[id]] of households.entries()){
  appointments['home_'+id]=[['bench',11,11,2],['planter',20,12],['shelf',16,7,2],['barrel',21,9],['chest',18,8],[['crate','shelf','bench','stool','barrel','table'][i],12,9]];
}
for(const [room,items] of Object.entries(appointments)){
  for(const [type,x,y,w=1] of items)fixtures[room].push(furniture(type,x,y,w,1));
}
function person(x,y,coat,face='down',step=0,hero=false,role){
  const {hair,trim,shape}=cast[role]??cast.hero;
  const accent=accents[role]??trim,side=face==='left'||face==='right',back=face==='up';
  const reach=gesture?.role===role?gesture.amount:gesture?.reply===role?gesture.response:0;
  const stride=[0,4,7,5,0,-4,-7,-5][step%8];
  const rise=Math.floor(Math.abs(stride)*.35);
  const shadow=shade(coat,-32),shine=shade(coat,29),skin='#df9c6b';
  fineArt(x,y,()=>{
    ellipse(32,58,17,5,'#14132988');
    if(face==='left'){ink.translate(64,0);ink.scale(-1,1);}
    // Jointed legs, planted soles and opposite arm swing.
    function segment(ax,ay,bx,by,width,color){
      const n=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);
      for(let i=0;i<=n;i++){
        const u=Math.round(ax+(bx-ax)*i/n),v=Math.round(ay+(by-ay)*i/n);
        box(u-width-1,v-1,width*2+3,3,dark);
      }
      for(let i=0;i<=n;i++){
        const u=Math.round(ax+(bx-ax)*i/n),v=Math.round(ay+(by-ay)*i/n);
        box(u-width,v,width*2+1,1,color);box(u-width+1,v,1,1,shade(color,21));
      }
    }
    for(const s of [-1,1]){
      const hip=32+s*(side?2:5),knee=hip+(side?Math.round(s*stride/2)+2:s),foot=hip+(side?s*stride:s);
      const floor=57-(side?Math.max(0,s*stride-3):Math.round(s*stride/2));
      segment(hip,32-rise,knee,45-rise,3,'#484051');
      segment(knee,45-rise,foot,floor,3,'#593935');
      box(knee-4,44-rise,9,3,'#946247');box(foot-4,floor-2,side?13:9,5,dark);
      box(foot-3,floor-2,side?11:7,2,'#82513e');
    }
    ink.translate(0,-rise);
    if(hero||role==='stranger'||role==='mayor'){
      for(let j=0;j<33;j++){
        const lead=side?Math.floor(j*.24):0,w=9+Math.floor(j*.18);
        box(32-w-lead,10+j,w*2,1,dark);box(34-w-lead,10+j,w*2-4,1,shadow);
        box(35-w-lead,10+j,2,1,accent);
      }
    }
    const width=side?7:10;
    for(let j=0;j<27;j++){
      const w=width+(j>18?Math.floor((j-18)/3):j<5?1:0);
      box(31-w,j+9,w*2+2,1,dark);box(32-w,j+9,w*2,1,shadow);
      box(33-w,j+9,w+1,1,coat);box(34-w,j+9,2,1,shine);
    }
    box(31,12,2,22,trim);
    for(let i=0;i<4;i++)box(33,14+3*i,1,1,gold);
    if(shape==='apron'){box(26,14,12,23,'#cfb486');box(28,26,9,6,'#987158');box(28,26,9,1,ivory);}
    box(32-width,26,width*2,4,'#432832');box(30,26,5,4,gold);box(31,27,3,2,dark);
    if(hero||back){box(22,24,8,10,dark);box(23,25,6,7,'#89503c');box(24,27,4,2,gold);}
    if(role==='ron'||shape==='helm'||shape==='spear'){
      box(23,12,18,4,'#747684');box(25,12,14,1,'#d5d2be');
      for(const s of [-1,1])ellipse(32+s*9,12,4,3,trim);
    }
    for(const s of [-1,1]){
      if(side&&s<0)continue;
      const active=s>0&&reach>0;
      const shoulder=side?30:32+s*10;
      const hand=shoulder+(active?(side?Math.round(21*reach):s*3):side?-stride:s*2);
      const elbow=shoulder+Math.round((hand-shoulder)/2)+(side?-2:s*2);
      const endY=active?31-Math.round(reach*(back?27:side?13:-5)):31+Math.round(s*stride*.32);
      const mid=23-(active?Math.round(reach*(back?12:side?5:0)):0);
      segment(shoulder,13,elbow,mid,3,coat);segment(elbow,mid,hand,endY,2,shadow);
      box(hand-3,endY-3,7,2,trim);ellipse(hand,endY,2,2,skin);
    }
    const hx=side?34:32;
    box(29,5,6,6,'#a26854');
    ellipse(hx,1,7,9,dark);ellipse(hx,0,6,8,hair);
    if(!back){
      box(hx-4,0,10,7,'#be7859');box(hx-3,0,8,6,skin);
      for(const a of side?[hx+4]:[hx-3,hx+2]){box(a,1,2,2,dark);box(a,1,1,1,'#f6dcaf');}
      box(hx,5,3,1,'#854d44');
      if(['mayor','veteran','barkeep','ferryman'].includes(role)){box(hx-4,5,9,3,hair);box(hx-2,8,5,2,hair);}
    }
    if(shape==='helm'||shape==='hood'){
      const color=shape==='helm'?'#858795':shade(coat,-12);
      for(let j=0;j<9;j++){
        const w=4+Math.floor(j/2);
        box(hx-w,-9+j,w*2,1,dark);box(hx-w+1,-9+j,w*2-2,1,color);box(hx-w+2,-9+j,1,1,shine);
      }
      box(hx-7,0,3,7,color);if(back)box(hx-5,0,11,7,color);
    }else{
      box(hx-4,-5,8,2,shade(hair,30));box(hx-5,-3,2,6,hair);
      if(shape==='hat'||shape==='cap'){box(hx-6,-10,13,8,shadow);box(hx-9,-3,19,3,dark);box(hx-6,-5,13,2,accent);}
      if(shape==='wrap'||role==='keeper')box(hx-7,-3,15,3,accent);
    }
    if(role==='keeper'||role==='dyer')ellipse(hx-6,-5,4,4,hair);
    if(role==='scribe'||role==='mayor')linePixels(hx+4,-4,hx+11,-13,ivory);
    if(role==='ron'){box(hx-6,-6,10,4,'#754834');box(35,16,3,3,gold);}
    if(role==='gardener'||role==='refugee')for(let j=0;j<6;j++)box(24+j%2,5+3*j,3,4,hair);
    box(23,9,18,3,accent);box(24,9,8,1,shade(accent,42));
    if(hero||role==='stranger')for(let j=0;j<16;j++)box(24-Math.floor(j*.5)+Math.floor(stride/3),10+j,4,1,accent);
  });
}
function smallDetails(o){
  const w=(o.w||1)*64;
  fineArt(o.x*16,o.y*16,()=>{
    const r=rng(o.x*363+o.y);
    if(o.type==='shelf'){
      box(4,7,w-8,42,'#412e31');
      for(let i=8;i<w-16;i+=10){
        const y=12+r(8);
        box(i,y,9,44-y,['#83494b','#516050','#5b5163','#93644c'][r(4)]);
        box(i+1,y+2,7,1,gold);box(i+1,39,7,1,gold);
      }
      box(3,44,w-6,6,'#aa7852');
    }
    if(o.type==='bench'){
      for(const x of [7,w-13])box(x,17,7,41,dark);
      for(const y of [13,24,37,46]){
        box(2,y,w-4,10,'#442b31');box(3,y,w-6,8,'#9b6444');box(4,y,w-8,1,'#dfa76a');
        for(let i=8;i<w-9;i+=17)box(i,y+4,2,2,'#47313a');
      }
    }
    if(o.type==='crate'){
      box(5,10,55,47,dark);box(7,12,51,42,'#895539');
      for(let i=0;i<6;i++)box(8+i*9,12,2,42,'#c69158');
      for(let k=0;k<4;k++){linePixels(8,13+k,54,48+k,'#deab70');linePixels(8,49+k,54,14+k,'#b2814c');}
    }
    if(o.type==='planter'){
      ellipse(32,47,15,12,'#954837');box(15,35,34,6,'#ce8052');
      for(let j=0;j<25;j++){
        const x=10+r(44),y=4+r(29);linePixels(32,37,x,y,'#364f3d');
        ellipse(x,y,4,3,j%3?'#71854e':'#b87882');
      }
    }
    if(o.type==='table'||o.type==='counter'){
      for(let i=0;i<14;i++)box(9+r(w-25),13+r(29),3+r(8),1,'#7b463c');
      if(w>64){ellipse(24,29,11,7,'#523834');ellipse(24,27,10,6,'#d5b583');ellipse(24,27,7,4,'#a56c49');box(38,18,3,20,'#d9c4a1');}
    }
    if(o.type==='bed'){
      box(9,0,46,64,dark);box(12,2,40,60,'#704539');
      box(14,5,36,49,'#a48c76');box(16,6,32,11,'#f0dcb3');box(17,7,28,2,'#fff3d1');
      box(14,20,36,36,'#66785e');box(14,19,36,4,'#bbc09e');
      for(let i=0;i<8;i++)box(14+5*i,29,1,18,'#9baf80');
      for(let i=0;i<3;i++)box(14,35+3*i,36,1,'#d7cb94');
    }
    if(['stairs','barrel','chest','book','stool','hatch','cart','letter','sign','partition'].includes(o.type)){
      for(let i=0;i<12;i++)box(17+r(23),22+r(16),2+r(5),1,'#46263538');
    }
  });
}
