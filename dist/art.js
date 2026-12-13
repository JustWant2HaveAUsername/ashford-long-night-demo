// Artwork uses a 32-pixel grid. The world and pathfinder keep their original units.
const dark='#211e2c',iron='#585669',gold='#e7b971',ivory='#ffe1a0';
function localArt(x,y,paint){
  ink.save();ink.translate(Math.round(x*2)/2,Math.round(y*2)/2);ink.scale(.5,.5);paint();ink.restore();
}
function linePixels(x,y,u,v,c){
  const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
  for(let i=0;i<=n;i++)box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),1,1,c);
}
function ellipse(x,y,w,h,c){
  for(let i=-h;i<=h;i++){
    const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
    box(x-r,y+i,2*r+1,1,c);
  }
}
function shade(c,n){
  return '#'+[1,3,5].map(i=>Math.min(255,Math.max(0,parseInt(c.slice(i,i+2),16)+n)).toString(16).padStart(2,'0')).join('');
}
function rng(seed){
  return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
}
function stones(x,y,w,h,base,seed){
  const roll=rng(seed);
  box(x,y,w,h,shade(base,-28));
  for(let j=0;j<h;j+=7){
    let left=0;
    while(left<w){
      const width=Math.min(w-left,9+roll(10)),height=Math.min(7,h-j);
      if(width>1&&height>1){
        box(x+left,y+j,width-1,height-1,shade(base,roll(17)-8));
        box(x+left+1,y+j,width-2,1,shade(base,13));
        if(width>7)box(x+left+3,y+j+2,3,1,shade(base,-12));
      }
      left+=width;
    }
  }
}
function lantern(x,y){
  box(x-1,y-3,3,4,dark);box(x-4,y,9,11,dark);box(x-3,y+1,7,8,'#b45a32');
  box(x-2,y+2,5,6,'#ffa942');box(x-1,y+3,2,4,'#fff1a8');box(x-4,y+9,9,1,gold);
}
function tree(x,y,n=0){
  localArt(x,y,()=>{
    const r=rng(314+x*31+y*93);
    ellipse(16,28,17,4,'#19223575');
    box(12,9,8,21,'#302735');box(14,15,2,14,'#765241');
    for(let row=0;row<4;row++){
      const radius=17-row*3,cy=17-row*9;
      for(let j=-radius;j<=radius;j+=5){
        const a=16+j,b=cy+r(5)-Math.floor(Math.abs(j)/3);
        ellipse(a,b,6,6,'#192832');ellipse(a-1,b-2,5,5,n?'#2b4644':'#25423e');
        ellipse(a-2,b-4,4,3,n?'#486452':'#395b50');
        for(let k=0;k<5;k++)box(a-5+r(7),b-6+r(4),2,1,k%2?'#6a8159':'#557453');
      }
    }
  });
}
function gothicWindow(x,y){
  for(let i=0;i<8;i++){
    const w=2*i+1;
    box(x-i,y+i,w,19-i,dark);
    if(i>1)box(x-i+2,y+i,w-4,16-i,i<5?'#ffdd92':'#db8945');
  }
  box(x-1,y+3,2,14,'#513036');box(x-6,y+10,13,1,'#563937');
  box(x-9,y+18,19,3,'#392935');box(x-8,y+18,16,1,'#dbac7e');
}
function house(b){
  localArt(b.x*16,b.y*16,()=>{
    const w=b.w*32,h=b.h*32,door=(b.door-b.x)*32+16,fort=b.kind==='yard';
    const [edge,roof,trim]=b.palette,front=h-(b.kind?48:37),r=rng(w+b.x*91);
    box(5,10,w,h-4,'#1e1e2b75');stones(3,front,w-6,h-front,'#74676a',b.x);
    if(!fort){
      for(let j=4;j<w-10;j+=16){
        box(j,front,15,h-front-8,'#bc936e');box(j,front,2,h-front-8,'#5b3940');
        for(let i=0;i<7;i++)box(j+3+r(9),front+r(h-front-9),2,1,'#aa805f');
      }
    }
    for(let j=0;j<w;j+=32){
      if(Math.abs(j+16-door)<12)continue;
      if(b.kind==='inn'&&j+16===door+32)continue;
      if(j>0&&j<w-32)gothicWindow(j+16,h-31);
      else{box(j+13,front,6,h-front-5,edge);box(j+14,front,1,h-front-5,trim);}
    }
    const top=fort?12:4;
    for(let y=top;y<front+3;y+=6){
      const inset=Math.max(0,Math.floor((front-y)*.22));
      box(inset,y,w-2*inset,7,dark);
      for(let x=inset+1;x<w-inset-2;x+=10){
        const a=Math.min(9,w-inset-x-1);
        box(x,y,a,5,shade(roof,r(26)-22));box(x+1,y+.5,Math.max(1,a-2),.5,shade(roof,-26));box(x+1,y+2,.5,2,trim);box(x+1,y+4,a-1,1,shade(trim,-16));
        box(x,y,1,4,edge);
      }
    }
    box(0,front+3,w,5,dark);box(0,front+3,w,1,trim);
    if(fort){
      for(const x of [0,w-30]){
        stones(x,6,30,h-6,'#696874',x+5);
        for(let j=0;j<30;j+=11)box(x+j,0,8,8,'#8b8990');
        gothicWindow(x+15,h-32);box(x+6,12,17,36,'#743c4b');box(x+13,16,3,25,gold);box(x+9,24,11,2,gold);
      }
    }else{
      stones(w-43,-5,14,24,'#66505a',w);box(w-45,-6,18,4,dark);box(w-44,-6,16,1,'#ba9381');
      for(const center of b.kind?[49,w-49]:[Math.floor(w/2)]){
        const base=front-10;
        box(center-12,base-22,25,22,edge);
        for(let i=0;i<16;i++)box(center-i,base-35+i,i*2+1,2,i%3?dark:trim);
        gothicWindow(center,base-21);
      }
    }
    if(b.kind==='tavern'){
      for(let j=0;j<10;j++)box(door-35+j*7,h-42,7,10,j%2?'#e1bb83':'#7f3f42');
    }
    for(let i=0;i<12;i++)box(door-i,h-36+i,2*i+1,36-i,dark);
    for(let i=-8;i<=8;i++)box(door+i,h-29+Math.floor(Math.abs(i)/2),1,28-Math.floor(Math.abs(i)/2),i%4?'#87563d':'#5b3833');
    box(door-8,h-20,17,2,dark);box(door-8,h-6,17,2,dark);box(door+4,h-13,3,3,gold);
    box(door-14,h-2,29,3,'#c3aa8a');lantern(door-16,h-24);
    if(b.kind==='inn'){
      box(door+12,h-38,28,2,dark);box(door+32,h-36,1,5,dark);
      box(door+24,h-31,18,15,dark);box(door+25,h-30,16,13,'#82414a');
      box(door+28,h-24,10,3,ivory);box(door+28,h-26,2,7,ivory);
    }
  });
}
function terrain(area){
  localArt(0,0,()=>{
    const town=area==='town',yard=area==='backyard',stone=area==='cellar';
    const [l,t,w,h]=town?[0,0,COLS,ROWS]:bounds[area];
    const r=rng(508+area.length);
    if(!town){
      stones(l*32-9,t*32-32,w*32+18,h*32+40,stone?'#494653':'#65505a',25);
      for(let i=0;i<w;i++){
        const a=(l+i)*32;
        if(i%3===1&&!stone&&!yard&&!(area==='innUp'&&l+i===23))gothicWindow(a+16,t*32-28);
        if(wallLamps(area,w).includes(i))lantern(a+16,t*32-17);
      }
    }
    for(let y=t;y<t+h;y++)for(let x=l;x<l+w;x++){
      const a=x*32,b=y*32;
      if(town||yard){
        grassTile(a,b,r,yard);
      }else if(stone){
        stones(a,b,32,32,'#5a5360',a*19+b);
      }else{
        for(let k=0;k<4;k++){
          const v=b+k*8;
          box(a,v,32,8,'#52393a');box(a,v,32,7,shade('#885d48',r(16)-8));
          box(a,v,32,.5,'#af7c55');box(a+2,v+1,.5,.5,dark);box(a+2,v+5,.5,.5,dark);box(a+(k%2)*16,v,1,7,'#69473f');
          for(let i=0;i<6;i++)box(a+r(25),v+2+r(5),r(6)+1,1,i%2?'#714638':'#a37151');
        }
      }
    }
    if(!town&&!yard&&!stone){
      const x=(l+Math.floor(w/2))*32-70,y=(t+h-3)*32;
      const c=area==='tavern'?'#355957':area==='yard'?'#414965':'#793a48';
      box(x,y,140,61,dark);box(x+2,y+2,136,57,c);
      for(const k of [4,9]){box(x+k,y+k,140-2*k,1,gold);box(x+k,y+60-k,140-2*k,1,gold);box(x+k,y+k,1,60-2*k,gold);box(x+139-k,y+k,1,60-2*k,gold);}
      for(let u=24;u<135;u+=23)for(let i=-10;i<=10;i++){
        const length=10-Math.abs(i);box(x+u-length,y+30+i,2*length+1,1,Math.abs(i)<3?'#af7454':'#b89560');
        if(length>2)box(x+u-length+2,y+30+i,2*length-3,1,c);
      }
    }
    if(town){
      roads();
      for(const x of [14,20]){stones(x*32,64,29,59,'#696676',x);lantern(x*32+14,82);}
    }
  });
  if(area==='town'){
    for(let i=0;i<COLS;i++)if(i<15||i>19)tree(i*16,-3,i%2);
    for(let j=1;j<ROWS;j++){tree(0,j*16,j%2);tree(528,j*16,(j+1)%2);}
    for(const [x,y] of woods)tree(x*16,y*16,(x+y)%2);
    for(const b of buildings)house(b);
    gardens();
  }
}
const accents={hero:'#c55842',ron:'#7eabc5',mayor:'#daa354',gardener:'#bb8fa3',stranger:'#59516c',veteran:'#d5bf92',keeper:'#dfc48e',barkeep:'#b56649',hunter:'#6f96ab',guard:'#98aeb0',patron:'#bb8048',witness:'#dfcfa6',villager:'#a77150',refugee:'#da8661',potter:'#d58751',scribe:'#718aa4',dyer:'#a980ac',cobbler:'#bf9466',ferryman:'#628d89',carver:'#90a76b'};
let gesture=null;
function furnishingDetail(o){
  const w=(o.w??1)*32,h=(o.h??1)*32;
  localArt(o.x*16,o.y*16,()=>{
    const r=rng(o.x*359+o.y);
    if(['table','counter','chest','partition'].includes(o.type)){
      for(let j=0;j<w/2;j++)box(6+r(w-15),7+r(h-16),4,1,j%2?'#80453266':'#ffd18052');
      box(3,h-7,w-6,2,'#51323b');box(3,h-5,w-6,1,'#c99154');
      for(let a=6;a<w-5;a+=18){box(a,h-6,2,4,dark);box(a,h-6,2,1,gold);}
      if(o.type==='counter'){
        for(let a=14;a<w-15;a+=35){
          box(a,12,10,6,'#4d3137');box(a+1,11,8,5,'#c19968');box(a+2,11,6,1,ivory);
          box(a+7,7,3,6,'#8a3937');box(a+8,4,1,4,gold);
        }
      }
    }
    if(['shelf','rack','bottles'].includes(o.type)){
      for(let a=10;a<w-9;a+=12){box(a,15,1,6,'#eccf90');box(a+1,13,3,1,gold);}
      box(4,25,w-8,1,'#342535');box(4,27,w-8,1,'#d49759');
    }
    if(o.type==='barrel'||o.type==='stool'){
      for(let i=0;i<4;i++)box(9+i*4,12,1,6,'#603d35');box(9,11,14,1,'#dfae6c');
    }
    if(o.type==='fire'){
      stones(0,0,32,30,'#625663',31);box(4,8,24,18,dark);
      for(let i=0;i<18;i++){
        const x=7+r(17),height=r(11)+2;
        box(x,24-height,3,height,'#e2532c');box(x+1,25-Math.floor(height/2),2,Math.floor(height/2),'#ffcd54');
      }
      box(-2,1,36,3,'#a57a5a');box(-2,1,36,1,'#e8bb81');
    }
    if(o.type==='bed'){
      box(7,6,18,4,'#e8d6b6');box(8,5,16,1,'#ffecbf');
      for(let j=8;j<25;j+=3)box(j,14,1,10,'#606b57');
      box(6,20,20,2,'#d5af78');box(6,24,20,1,'#4d3a3b');
    }
    if(o.type==='well'){
      stones(2,14,28,16,'#736c69',26);ellipse(16,15,14,6,'#b3a599');ellipse(16,15,11,4,'#27333c');
      box(5,0,2,19,'#533737');box(24,0,2,19,'#533737');box(5,1,21,2,'#aa7e4b');box(16,2,1,15,gold);
      for(let i=0;i<8;i++)box(14-i*2,-8+i,4+i*4,2,i%2?'#674043':'#93504b');
    }
    if(o.type==='cart'){
      for(const x of [7,22]){ellipse(x,24,6,6,dark);ellipse(x,24,4,4,'#946841');box(x-1,23,3,3,iron);}
      for(let j=0;j<3;j++)box(2,9+j*4,23,1,'#c79358');
    }
    if(o.type==='bell'){
      box(0,0,32,4,dark);box(0,1,32,1,'#9f7954');
      for(let i=0;i<13;i++){const a=Math.floor(i/4);box(12-a,6+i,8+2*a,1,'#bd8046');box(13-a,6+i,2,1,ivory);}
      box(8,17,16,2,gold);box(9,19,14,1,dark);
    }
    if(o.type==='window'){
      gothicWindow(16,-27);
      box(5,-7,23,3,'#362531');box(6,-7,21,1,'#d7ad73');
      box(4,-22,3,28,'#763644');box(25,-22,3,28,'#763644');
      box(3,4,5,2,gold);box(24,4,5,2,gold);
      for(let i=0;i<12;i++)box(8-i/2,i,16+i,1,'#f2b64c20');
    }
    if(['exit','stairs','hatch'].includes(o.type)){
      for(let i=0;i<3;i++){box(4,7+i*7,24,1,'#ecc17e');box(4,9+i*7,24,1,'#643d37');}
      box(4,5,2,21,dark);box(26,5,2,21,dark);
      if(o.type==='hatch'){ellipse(19,17,4,4,gold);ellipse(19,17,2,2,dark);}
    }
    if(o.type==='cage'){
      for(let i=1;i<30;i+=5){box(i,4,2,23,'#423539');box(i,5,1,21,'#a1a08e');}
      box(2,5,28,1,'#e7bc83');box(14,19,5,6,gold);box(16,21,1,2,dark);
    }
    if(o.type==='book'||o.type==='markedLamp'||o.type==='sign'){
      box(8,10,12,1,'#d8ae75');box(9,12,6,1,'#603539');box(11,14,10,1,'#633f3f');
    }
  });
}
function lightPool(x,y,radius){
  const glow=ink.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,'#ffb74c69');glow.addColorStop(.36,'#fe97312d');glow.addColorStop(1,'#ff8a2600');
  box(x-radius,y-radius,radius*2,radius*2,glow);
}
function drawAnimal(o){
  localArt(o.x*16,o.y*16,()=>{
    const small=o.type==='monster', fur=small?'#885554':'#a7b9bc',t=shade(fur,-43);
    if(small){ink.translate(4,9);ink.scale(.75,.75);}
    if(o.face==='right'){ink.translate(32,0);ink.scale(-1,1);}
    ellipse(15,28,19,4,'#22213288');
    for(let i=0;i<12;i++)box(26+i,8-Math.floor(i*.6),3,6,t);
    for(let i=0;i<4;i++)box(6+i*6,18,4,11-(i%2),dark);
    ellipse(17,13,16,11,dark);ellipse(17,13,15,10,t);ellipse(18,10,13,7,fur);
    for(let i=0;i<9;i++)box(3+3*i,2+i%3,4,5,i%2?fur:t);
    for(let i=0;i<8;i++){box(-3+i,1+i,4,7,dark);box(14-i,-2+i,4,8,t);}
    ellipse(5,14,10,9,dark);ellipse(5,14,9,8,fur);
    box(-6,16,9,5,t);box(-7,16,3,3,dark);box(0,12,6,3,dark);box(1,13,3,1,'#ff943e');
    for(let i=0;i<6;i++)box(6+i*2,15+i%3,2,6,shade(fur,18));
    box(-3,21,2,2,ivory);
  });
}
