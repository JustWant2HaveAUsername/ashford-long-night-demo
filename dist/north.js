// Northern valley. The bridge and the two landings are deliberately different
// routes: the washed-out towpath east of the bridge never crosses the ridge.
const northCols=48,northRows=40;
const northGrid=Array.from({length:northRows},()=>Array(northCols).fill('pine'));
const northRoads=[
  [68,[17.5,41],[17.5,35],[17.2,30],[17.5,24]],
  [34,[17.5,32.5],[8.5,32.5],[3.5,32.6]],
  [27,[9.5,32.5],[9.5,26.5],[17.5,26.5]],
  [33,[17.5,26.5],[24,26.5],[32.5,26.8],[38.5,25.5],[38.5,24]],
  [24,[17.5,34.5],[22.5,34.5],[32.5,34.5],[35.5,32],[35.5,26.5]],
  [32,[17.5,18],[17.5,14.5],[14.5,12.5],[13.5,9.5],[9.5,7.5],[7.5,7.5]],
  [23,[17.5,16.5],[21.5,16.5],[24.3,15.5],[26.5,15.5]],
  [16,[14.5,12.5],[18.5,11.5],[21.5,8.5],[21.5,6.5]],
  [24,[38.5,18],[38.5,16.5],[35.5,16.5]]
];
function layNorth(x,y,w,h,tile){
  for(let j=y;j<y+h;j++)northGrid[j].fill(tile,x,x+w);
}
function riverTop(x){
  if(x<13)return 17+Math.round(Math.cos((13-x)*.39));
  if(x>20&&x<35)return 18-Math.round(2.2*Math.sin((x-20)*Math.PI/15)**2);
  return x>41?18+Math.round((x-41)*.34):18;
}
function buildNorth(){
  // Fan-shaped forest clearings and patrol trails.
  for(const [x,y,rx,ry] of [[7,7,5,4],[12,9,4,3],[14,12,4,3],[18,12,3,2],[21,7,4,5],[17,15,4,3]]){
    for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++){
      if((i/rx)**2+(j/ry)**2<=1)northGrid[y+j][x+i]='grass';
    }
  }
  layNorth(15,14,6,5,'grass');layNorth(19,15,8,3,'gravel');
  layNorth(23,14,4,2,'gravel');
  for(let x=27;x<=32;x++)for(let y=0;y<19;y++)if((x*y+3*y)%5!==1)northGrid[y][x]='rock';
  for(const [x,y] of [[6,4],[5,4],[4,5],[8,4],[9,5],[10,5],[6,6],[10,6],[21,4],[18,7],[15,10],[23,14],[25,14],[24,17],[26,14]])northGrid[y][x]='rock';
  layNorth(6,5,3,1,'den');layNorth(18,5,2,2,'hide');
  layNorth(22,6,1,1,'rack');layNorth(23,6,1,1,'crate');
  // The concealed path doubles back behind the landing. Leave no bare
  // ground joining the two banks or bypassing the palisade.
  layNorth(33,15,11,4,'gravel');layNorth(36,14,7,2,'grass');
  layNorth(41,12,2,3,'moss');layNorth(38,12,4,1,'moss');
  layNorth(38,10,2,3,'moss');layNorth(36,10,3,1,'moss');
  layNorth(36,8,1,2,'moss');
  for(const [x,y] of [[34,14],[35,14],[36,13],[37,13],[39,14],[40,14],[43,14],[44,15],[40,11],[41,11],[37,11],[35,9]])northGrid[y][x]='rock';
  layNorth(32,2,13,7,'earth');
  for(const x of [32,44])layNorth(x,2,1,7,'stakes');
  for(const y of [2,8])layNorth(32,y,13,1,'stakes');
  northGrid[8][36]='earth';
  for(const x of [33,37,41])layNorth(x,3,3,2,'tent');
  layNorth(33,6,2,2,'watch');layNorth(38,6,1,1,'firepit');
  layNorth(41,6,1,1,'rack');layNorth(42,6,2,1,'crate');layNorth(43,7,1,1,'barrel');
  layNorth(33,16,1,1,'barrel');layNorth(34,16,1,1,'crate');
  // The banks share their contour with the collision mask.
  for(let x=0;x<northCols;x++){
    const y=riverTop(x);
    layNorth(x,y,1,6,'water');
    layNorth(x,y+6,1,39-(y+6),'grass');
    if(x<=2||x>=45)layNorth(x,y+7,1,39-(y+7),'pine');
  }
  layNorth(16,18,3,6,'bridge');
  for(const y of [18,22])layNorth(37,y,3,2,'pier');
  for(const [x,y] of [[7,3],[4,4],[7,4],[9,4],[10,4],[17,7],[46,26]])northGrid[y][x]='pine';
  // Plots are separated by walkable furrows. No collision on low crops.
  layNorth(4,27,5,5,'wheat');layNorth(10,27,5,5,'wheat');
  layNorth(5,34,4,3,'greens');layNorth(10,34,5,3,'wheat');
  for(const y of [28,30,32])for(let x=22;x<=33;x+=2)northGrid[y][x]='pear';
  for(const y of [27,33])for(let x=21;x<=34;x++)if(![25,30,34].includes(x))northGrid[y][x]='rail';
  for(const y of [33,37])for(let x=5;x<15;x++)if(x!==9)northGrid[y][x]='rail';
  layNorth(5,24,3,2,'barn');layNorth(8,25,1,1,'hay');
  layNorth(12,25,2,1,'hay');layNorth(14,25,1,1,'cart');
  layNorth(21,35,3,2,'barn');layNorth(24,36,1,1,'crate');
  layNorth(25,36,1,1,'barrel');layNorth(31,35,2,1,'crate');
  layNorth(41,25,2,1,'crate');layNorth(43,25,1,1,'barrel');
  layNorth(15,39,5,1,'grass');
  for(const [x,y] of [[3,36],[4,37],[14,38],[20,38],[23,38],[28,36],[30,37],[31,38],[33,37],[35,36],[37,37],[39,35],[40,37],[41,33],[43,36],[39,32],[41,29],[44,30],[44,32],[42,31],[42,37],[37,29],[43,27]])northGrid[y][x]='pine';
}
buildNorth();
const northernGround=new Set(['grass','bridge','pier','moss','gravel','earth','wheat','greens']);
function northBlocked(x,y){
  return x<1||x>=northCols-1||y<1||y>=northRows-1||!northernGround.has(northGrid[y][x]);
}
areaName.north='灰渡镇 · 北郊';
start.north=[17,37];fixtures.north=[];
scenes.town.push(portal('northGate',19,1,'sign','出北门 · 田野与石桥','north',start.north));
scenes.north=[
  portal('townGate',19,38,'sign','回灰渡镇 · 北门','town',[17,2]),
  portal('crossNorth',38,22,'winch','拉缆渡河 · 去北岸','north',[38,18]),
  portal('crossSouth',38,19,'winch','拉缆渡河 · 回南岸','north',[38,23]),
  object('refugee',11,31,'npc','农夫',{show:s=>s.phase===0||s.phase===3&&!!s.flags.returned&&!s.flags.evacuated,
    greeting:'我和妻子种着这几畦麦子，也照看东边的梨园。她去镇上井边打水了。'}),
  object('fork',19,25,'post','田间路牌',{say:'北行过石桥，通往巡猎林。往西是麦田和菜畦，往东沿梨园走到下游渡口。'}),
  object('watchSign',18,14,'post','猎魔队的路标',{say:'西北 · 兽穴　　东北 · 观察哨。桥东旧滩道已塌。'})
];
function northLocation([x,y]){
  if(x>=36&&y>=22&&y<=27)return '下游渡口 · 南岸';
  if(y>=riverTop(x)+6)return x<16?'北郊 · 农田':x>=21?'北郊 · 梨园':areaName.north;
  if(x>=32)return y<=8?'林中营地':y<=13?'密林':'下游渡口 · 北岸';
  if(y>=18)return '灰渡河 · 石桥';
  if(x>19&&y>=14)return '灰渡河 · 旧滩道';
  return x<11?'巡猎林 · 兽穴':y<10&&x>=18?'巡猎林 · 观察哨':'巡猎林';
}
// Walk straight through the gate, or use its sign from either side.
function gateCrossing(room,[x,y],dir){
  if(x<16||x>18)return;
  if(room==='town'&&y===1&&directions[dir][1]<0)return ['north',[x,37]];
  if(room==='north'&&y===38&&directions[dir][1]>0)return ['town',[x,2]];
}

// Native 512 px terrain blocks. Keep just the blocks intersecting the
// sliding window, evicting before painting the next strip (at most 16 MiB).
const northChunks=new Map(),northTiles=new Map();
function drawNorthernWindow(view,partial){
  const left=-view.x/64,top=-view.y/64;
  const inside=(x,y)=>x+8>left&&x<left+northWindow&&y+8>top&&y<top+northWindow;
  if(!partial)for(const [key,c] of northChunks){
    if(!inside(key%northCols,Math.floor(key/northCols))){
      c.width=0;northChunks.delete(key);
    }
  }
  for(let y=top-top%8;y<top+northWindow;y+=8)for(let x=left-left%8;x<left+northWindow;x+=8){
    if(partial&&(x>partial[0]+4||x+8<partial[0]-3||y>partial[1]+4||y+8<partial[1]-3))continue;
    const key=y*northCols+x;
    if(!northChunks.has(key))northChunks.set(key,surface(512,512,()=>northTerrain(x,y)));
    ink.drawImage(northChunks.get(key),view.x+x*64,view.y+y*64);
  }
}
function northSprite(id,w,h,draw,x,y){
  if(!northTiles.has(id))northTiles.set(id,surface(w,h,draw));
  ink.drawImage(northTiles.get(id),x,y);
}
function northTerrain(l,t){
  ink.translate(-l*64,-t*64);
  meadow(l*64,t*64,512,512,rng(143+l*155+t));
  const minX=Math.max(0,l-3),maxX=Math.min(northCols,l+11),minY=Math.max(0,t-2),maxY=Math.min(northRows,t+11);
  function scan(draw){
    for(let j=minY;j<maxY;j++)for(let i=minX;i<maxX;i++){
      draw(northGrid[j][i],i,j,i*64,j*64,(i*5+j*11+i*j)%5);
    }
  }
  scan((tile,i,j,x,y,n)=>{
    if(j<15)box(x,y,64,64,'#10223358');
    if(i>=32&&i<=44&&j>=2&&j<=8)tile='earth';
    if((tile==='crate'||tile==='barrel')&&j===16)tile='gravel';
    if(tile==='earth'||tile==='gravel'||tile==='moss'){
      northSprite(tile+n,64,64,()=>{
        const r=rng(456+n*71),dirt=tile==='earth',moss=tile==='moss';
        box(0,0,64,64,dirt?'#674d3f':moss?'#344a3b':'#696359');
        for(let k=0;k<98;k++){
          const a=r(64),b=r(64),c=moss?'#688256':dirt?'#a5754f':'#b19a77';
          box(a,b,r(8)+1,1+r(3),k%2?'#29203855':c+'66');
          if(!moss&&k%14===1)rim(a,b,6+r(7),4+r(3),dirt?'#886252':'#847669');
        }
        if(moss)for(const a of [17,37])for(let b=3;b<64;b+=18)box(a+r(13),b,5,8,'#af95745c');
      },x,y);
    }
  });
  // Use the same seed at a block boundary, regardless of cache order.
  const routes=northRoads.filter(route=>{
    const [, ...points]=route;
    if(points.every(([x])=>x<l-2)||points.every(([x])=>x>l+10)||
       points.every(([,y])=>y<t-2)||points.every(([,y])=>y>t+10))return;
    return true;
  });
  pave(routes,rng(319),[l,t]);
  if(t<=24&&t+8>=15)riverSection(l,t);
  if(l<=8&&t<=8)beastTracks();
  if(l>=16&&l<=24&&t>=8&&t<=16)washout();
  scan(northDecoration);
  if(l>=32&&t<=8)for(const x of [35,37])at(x*64+32,8*64,()=>{
    timber(-4,-45,8,100);rim(-19,-44,38,6,'#9b6440',gold);
    poly('#4f1e30',-16,-39,16,-39,16,13,0,2,-16,13);
    stroke('#e59e63',2,-9,-11,0,-29,9,-11,-9,-11);
    lamp(0,29);
  });
}
function northDecoration(tile,i,j,x,y,n){
  if(tile==='wheat'||tile==='greens')northSprite(tile+n,64,64,()=>cropTile(tile,n),x,y);
  if(tile==='pine'){
    // Shorter understory on the south edge of a trail leaves the path readable.
    const above=northernGround.has(northGrid[j-1]?.[i]);
    if(above&&j<18)northSprite('bush'+n,88,82,()=>shrub(44,52,33,rng(n+93)),x-12,y-18);
    else{
      const r=rng(i*881+j*479);
      conifer(x+24+r(18),y+44+r(14),(i+j)%2);
      if(!r(5))northSprite('fern'+n,88,82,()=>shrub(44,52,27,rng(n+838)),x-9,y-8);
    }
  }
  if(tile==='rock')northSprite('ledge'+n,84,100,()=>northRock(n),x-10,y-36);
  if(tile==='pear')northSprite('pear'+n,128,160,()=>pearTree(n),x-32,y-96);
  if(tile==='rail'||tile==='stakes')northSprite(tile,64,96,()=>northFence(tile==='stakes'),x,y-32);
  if(['crate','barrel','cart','rack'].includes(tile)){
    northSprite('prop-'+tile,80,144,()=>at(8,74,()=>drawProp({type:tile,x:0,y:0},'north')),x-8,y-74);
  }
  if(tile==='hay')northSprite('hay',72,95,hayStack,x-4,y-31);
  if(tile==='firepit')northSprite('pit',114,114,campFire,x-25,y-50);
  if(['tent','barn','hide','watch','den'].includes(tile)&&northGrid[j][i-1]!==tile&&northGrid[j-1]?.[i]!==tile){
    northSprite(tile,224,208,()=>at(16,80,()=>shelter(tile)),x-16,y-80);
  }
}
function beastTracks(){
  const r=rng(930);
  for(let i=0;i<10;i++){
    const x=464+i*33,y=413+i*23+(i%2)*21;
    ellipse(x,y,9,7,'#342631a8');
    for(let d=-1;d<=1;d++){
      const a=x+d*8-7,b=y-10+d*-3;
      ellipse(a,b,3,4,'#38252cbe');box(a-3,b-5,2,3,'#bd915e');
    }
    if(i%3===0)for(let n=0;n<7;n++)stroke(n%2?iron:ivory,1,x+15+n,y+9,x+10+n,y-r(12));
  }
}
function washout(){
  // Broken retaining stakes and pale scree mark the abrupt end of the old road.
  const r=rng(3);
  for(let i=0;i<60;i++){
    const x=1585+r(140),y=956+r(43);
    ellipse(x,y,5+r(6),4,'#42313c');ellipse(x,y-3,6,4,'#ac9785');
  }
  for(const x of [1580,1630,1690]){
    timber(x,995,9,31);stroke('#a27a5c',4,x,1002,x+20,1016);
  }
}
// Interpolate neighbouring bank heights at half-tile boundaries. The
// navigable centre of each land tile stays dry even around the bends.
function waterBand(left,right,variant,clear,lilies){
  const r=rng(389+variant*387);
  for(let x=0;x<64;x++){
    const d=32-x;
    const offset=d>0?d*left:-d*right;
    const y=40+offset+Math.round(2*Math.sin(x*Math.PI/32));
    box(x,y,1,384,'#214959');
    for(const s of [0,1]){
      const a=s?y+384:y;
      for(const [h,c] of [[24,'#285e63'],[12,'#4a8177'],[7,'#92b19b'],[4,'#2a3541']])box(x,s?a-h:a,1,h,c);
    }
  }
  for(let k=0;k<520;k++){
    const x=r(64),y=40+(x<32?(32-x)*left:(x-32)*right)+22+r(332);
    box(x,y,2+r(21),1+r(4),['#173b50','#285a68','#285268','#31727a'][r(4)]);
    if(k%8===0)box(x,y,4+r(16),1,k%3?'#51939a':'#88b9b8');
  }
  for(let x=0;x<64;x+=4){
    const y=40+(x<32?(32-x)*left:(x-32)*right);
    for(const a of [y,y+384]){
      ellipse(x,a,5,4,'#26343b');ellipse(x,a-2,4,3,'#807561');box(x-2,a-4,5,1,'#c6af7e');
      if(!r(4)&&!clear){
        for(let k=0;k<5;k++)stroke(k%2?'#56733c':'#b0b353',2,x,a,x+r(17)-8,a-6-r(18));
      }
    }
  }
  if(lilies)for(let k=0;k<7;k++){
    const x=r(51)+6,y=(variant%2?91:340)+r(29);
    ellipse(x,y,7,4,'#1d3743');ellipse(x,y-2,7,4,'#658949');box(x-3,y-5,5,1,'#b6c87a');
    if(!k)ellipse(x,y-5,3,3,'#edbfa3');
  }
}
function riverSection(l,t){
  for(let i=l;i<l+8;i++){
    const top=riverTop(i),clear=[16,17,18,37,38,39].includes(i);
    const lilies=[3,8,14,21,26,32,36,43].includes(i);
    const signature=[riverTop(i-1)-top,riverTop(i+1)-top,i%3,clear,lilies];
    northSprite('river'+signature,64,464,()=>waterBand(...signature),i*64,top*64-40);
  }
  if((l===8||l===16)&&t===16)at(16*64,18*64,()=>{
    for(const s of [-1,1])at(s===1?192:0,0,()=>{
      ink.scale(s,1);
      for(let j=0;j<384;j+=9)box(0,j,15+j%7,8,'#111a3973');
      for(const j of [36,188,340]){
        ellipse(6,j+2,21,34,'#0f293e');
        ellipse(6,j-3,19,30,'#899092');
        for(let k=-21;k<22;k+=9)rim(0,j+k,22-Math.floor(Math.abs(k)/2),9,'#686679');
        stroke('#82c2bc',2,17,j-23,26,j-14,29,j-1);
        stroke('#c2d7ca',1,25,j+13,35,j+8,45,j+8);
      }
    });
    box(0,0,192,384,'#162335');bricks(12,0,168,384,'#8b8181',17);
    for(const a of [1,174]){
      for(let j=0;j<384;j+=24)rim(a,j,17,23,'#a39587','#e4cbae','#554c58');
      for(const j of [0,176,352]){
        rim(a-3,j,23,31,'#625968');rim(a-5,j-2,27,17,'#b29e89');
        if(j!==176)lamp(a+8,j-9);
      }
    }
    for(const a of [56,132])box(a,0,4,384,'#3726364a');
    for(const x of [17,168])for(let j=24;j<364;j+=24){
      rim(x,j,7,21,'#65586a');box(x+2,j+2,3,13,'#ad916d');
    }
    for(let j=32;j<366;j+=64)for(const d of [8,5])poly(d===8?'#5e5156':'#caad81',96,j-d,96+d,j,96,j+d,96-d,j);
    stroke(gold,2,176,22,183,10,190,22,176,22);
    for(const j of [0,368])box(23,j,145,16,'#40354640');
  });
  if(l===32&&t===16)at(37*64,18*64,()=>{
    for(const v of [0,256]){
      box(0,v,192,128,dark);
      for(let j=0;j<8;j++)timber(1,v+j*16,190,17,j%2?'#805239':'#915d42');
      for(const x of [8,180])for(const y of [v+10,v+109]){
        timber(x-6,y-11,13,27);ellipse(x,y-10,8,6,dark);ellipse(x,y-11,6,4,'#cd996b');
        rim(x-8,y,16,6,'#c29861');
      }
    }
    for(const x of [73,117])box(x,112,2,161,'#cda269');
    // Shallow draft cable barge with paired oars and a load of barrels.
    at(96,192,()=>{
      for(const [a,b,c] of [[90,52,dark],[86,48,'#cc8852'],[80,42,'#452635']])
        poly(c,-a,0,-a+26,-b,a-26,-b,a,0,a-26,b,-a+26,b);
      for(let i=-6;i<=6;i++)timber(i*10-4,-34,11,68,i%2?'#80503d':'#704534');
      for(const i of [-40,0,40])timber(i-6,-44,13,88,'#ae7651');
      for(const s of [-1,1]){stroke(dark,6,10*s,0,50*s,56*s);stroke('#e4b77b',3,11*s,0,51*s,56*s);}
      at(-53,-27,cask);
    });
  });
}


function northRock(n){
  const r=rng(500+n*341);
  for(let i=0;i<4;i++){
    const x=i?6+r(42):8,y=i?30+r(37):22,w=i?28+r(9):66,h=i?21+r(12):70;
    poly('#242437',x,y+18,x+13,y,x+w-9,y+1,x+w,y+16,x+w-3,y+h,x,y+h-5);
    poly('#534f62',x+1,y+16,x+14,y+3,x+w-9,y+3,x+w-4,y+17,x+w-13,y+h-5,x+3,y+h-8);
    poly('#827987',x+1,y+16,x+14,y+2,x+w-9,y+3,x+w-4,y+10,x+14,y+19);
    stroke('#a49c93',2,x+2,y+14,x+13,y+2,x+w-10,y+3);
    stroke('#383748',3,x+13,y+19,x+16,y+27,x+10,y+h-10);
    for(let k=0;k<20;k++)box(x+7+r(w-14),y+4+r(12),2+r(6),2,k%3?'#4b664d':'#8e9b61');
  }
}
function shrub(x,y,size,r){
  for(let i=0;i<28;i++){
    const a=x+r(size*2)-size,b=y+r(size)-size;
    ellipse(a,b,9,10,'#172f34');ellipse(a,b-3,8,8,'#315645');
    for(let k=0;k<8;k++)box(a+r(13)-7,b-r(10)-2,3+r(4),2+r(3),k<3?'#91ab59':'#638348');
  }
}
function pearTree(n){
  const r=rng(79+n*211);
  ellipse(64,144,44,10,'#1c21309e');
  for(const s of [-1,1]){
    stroke('#251e2a',13,58,136,55,89,58+s*32,55);
    stroke('#724038',7,61,137,58,91,62+s*33,58);
    stroke('#b17a46',2,60,139,59,92,63+s*33,59);
    stroke('#372532',6,62,135,62+23*s,145);
  }
  for(const [x,y] of [[63,67],[36,92],[86,89],[61,46],[64,96]])shrub(x,y,26,r);
  for(let i=0;i<18;i++){
    const x=22+r(84),y=52+r(40)-(Math.abs(x-64)<22?r(26):0);
    stroke(dark,2,x,y,x+2,y-8);
    ellipse(x,y+3,5,6,'#633b31');ellipse(x,y,3,6,'#e2a443');
    ellipse(x,y+3,4,4,'#f2bf46');box(x-2,y-2,2,5,ivory);box(x+3,y-6,6,2,'#9fc050');
  }
}
function cropTile(tile,n){
  const r=rng(297+n*99);
  box(0,0,64,64,'#654331');
  for(let j=0;j<64;j+=16){
    box(0,j,64,3,'#412c32');box(0,j+5,64,2,'#926147');
    if(tile==='greens'){
      for(let i=6;i<64;i+=16){
        ellipse(i,j+9,8,6,'#1c352f');
        for(let k=0;k<6;k++)ellipse(i+r(9)-5,j+r(8)+4,4,4,k<3?'#65874d':'#80a34d');
        box(i-1,j+4,5,3,'#ced178');
      }
    }else for(let i=0;i<64;i+=3){
      const x=i+r(4),y=j+14-r(4),a=x+r(6)-1,b=y-12-r(4);
      stroke('#713b27',3,x,y,a,b);
      stroke('#d39137',1,x,y,a,b);
      for(let k=0;k<3;k++)box(a+k%2*2-1,b+k*3,2,3,k===0?'#f9da78':r(2)?'#cb8329':'#efba49');
    }
  }
}
function northFence(stockade){
  if(stockade){
    for(let x=0;x<64;x+=13){
      timber(x,15,13,81,'#815240');
      poly('#d19c68',x,16,x+5,x%3*2,x+12,16);
      poly('#80503c',x+6,16,x+5,x%3*2,x+12,16);
    }
    for(const y of [27,71]){timber(0,y,64,9,'#674337');box(20,y+3,3,3,iron);}
  }else{
    timber(11,39,9,47);timber(0,45,64,9,'#a47043');timber(0,64,64,8,'#845436');
    rim(9,37,13,6,'#c48c5d');box(14,48,3,3,dark);
  }
}
function hayStack(){
  for(const [x,y] of [[4,68],[37,68],[22,35]]){
    rim(x,y-19,31,39,'#bb792e',gold);
    for(let j=0;j<31;j+=3)box(x+j,y-18+j%3,2,34,'#efbb56');
    for(const d of [-12,9])rim(x,y+d,32,5,'#946038');
  }
}
function campFire(){
  ellipse(57,77,34,17,'#281e29');
  for(let i=0;i<12;i++){
    const x=57+Math.round(Math.cos(i*.524)*34),y=76+Math.round(Math.sin(i*.524)*17);
    ellipse(x,y,9,6,dark);ellipse(x,y-2,8,5,'#756b69');box(x-4,y-6,6,2,'#af9781');
  }
  for(const s of [-1,1])stroke('#6f3327',8,54-s*18,65,54+s*18,80);
  for(let i=0;i<7;i++){
    const a=36+i*7,b=12+Math.abs(i-3)*10+(i%2)*11;
    poly('#d4361d',a-9,76,a+4,b,a+9,77);poly('#ff9c23',a-7,79,a-2,b+9,a+8,78);
    poly('#ffde64',a-4,79,a,b+22,a+6,79);
  }
  radiance(56,60,57,'#ff841590');
}
function shelter(tile){
  const r=rng(712);
  if(tile==='den'){
    for(const [x,y] of [[0,12],[112,10],[26,-19],[78,-23],[54,-32]])at(x,y-36,()=>northRock(r(6)));
    arch(96,-24,49,85,'#343143');arch(96,-16,44,76,'#111421');
    ellipse(96,56,61,10,'#151626');
    for(let j=0;j<42;j++)box(31+r(125),48+r(12),r(8)+2,2,j%2?'#846650':'#c2b59e');
    for(const x of [58,120,135])stroke(ivory,3,x,52,x+11,43);
    return;
  }
  box(1,1,tile==='tent'||tile==='barn'?192:128,124,'#241a2988');
  if(tile==='tent'){
    poly('#281c2b',-5,122,20,4,97,-32,177,3,197,123);
    poly('#735142',0,119,23,4,96,-28,171,4,190,119);
    for(let i=0;i<12;i++){
      const x=i*16;
      poly(i%2?'#92533e':'#884035',96,-28,x+15,112,x,115);
      stroke('#e4a074',1,96,-28,x,115);
    }
    poly('#281929',47,124,93,4,144,124);
    poly('#c08c58',91,7,78,114,45,125);
    poly('#995635',95,7,119,89,145,124,107,111);
    stroke(gold,2,15,97,51,91,95,-26,142,91,179,97);
    timber(93,-66,6,42);
    poly('#3c2537',97,-65,153,-56,97,-41);stroke('#dfa064',2,109,-60,106,-51,119,-53,109,-60);
    return;
  }
  const barn=tile==='barn',w=barn?192:128;
  for(let x=0;x<w;x+=16)timber(x,0,17,124,'#60403a');
  if(barn){
    box(28,35,136,88,'#30202b');at(36,33,hayStack);at(90,33,hayStack);
    wheel(150,105);
  }else{
    for(const a of [4,108])timber(a,27,15,101);
    for(const s of [-1,1])stroke('#b87944',7,62-s*53,39,62+s*53,116);
    box(8,-9,112,43,'#281e2e');
    for(let i=0;i<3;i++)timber(-4,23+i*10,136,11);
    for(let x=3;x<126;x+=36)timber(x,3,7,49);
    for(const x of [78,106])timber(x,48,5,78);
    for(let i=0;i<6;i++)timber(76,49+i*13,37,5);
    lamp(20,19);
  }
  const eave=barn?30:-8;
  for(let j=0;j<8;j++){
    const y=eave-56+j*7,c=barn?'#b78744':'#58494a';
    timber(-j,y,w+2*j,11,shade(c,-r(20)));
    for(let x=0;x<w;x+=6)box(x,y+3,2,6,barn?'#d4a758':'#92705f');
  }
  timber(-10,eave,w+20,8);
}
