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
  [27,[17.5,18],[17.5,15.5],[19.5,14.5],[21.5,13.6]],
  [23,[17.5,16.5],[21.5,16.5],[24.3,15.5],[26.5,15.5]],
  [30,[38.5,10],[38.5,8.5],[39.5,7.5],[39.5,5.8]]
];
function layNorth(x,y,w,h,tile){
  for(let j=y;j<y+h;j++)northGrid[j].fill(tile,x,x+w);
}
function riverBottom(x){return x>=29?Math.min(24,22+x-28)+Math.max(0,Math.round((x-41)*.34)):riverTop(x)+6;}
function riverTop(x){
  if(x>=29)return Math.max(10,44-x);
  if(x<13)return 17+Math.round(Math.cos((13-x)*.39));
  if(x>20&&x<35)return 18-Math.round(2.2*Math.sin((x-20)*Math.PI/15)**2);
  return 18;
}
// The worn patches follow the actual gaps in the trees. No paving past the post.
const wolfTrail=[[16,14],[14,13],[14,11],[12,10],[10,10],[9,8],[7,8],[7,6],[5,6],[4,4]];
function buildNorth(){
  // Clearings linked by staggered, narrow gaps, with a deep screen of pines
  // between the den and the guard post.
  for(const [x,y,w,h] of [
    [2,3,5,3],[3,6,6,1],[6,7,4,2],[9,8,5,3],[10,10,6,2],
    [13,11,6,3],[14,14,11,2],[15,16,6,3],[16,10,8,4],
    [17,8,7,2],[19,6,4,2],[15,9,3,1]
  ])layNorth(x,y,w,h,'grass');
  layNorth(19,15,8,3,'gravel');layNorth(23,14,4,2,'gravel');
  for(let x=27;x<=32;x++)for(let y=0;y<19;y++)if((x*y+3*y)%5!==1)northGrid[y][x]='rock';
  for(const [x,y] of [[2,3],[2,4],[3,2],[5,2],[6,3],[6,4],[3,6],[8,7],[12,8],[10,11],[18,9],[22,6],[23,14],[25,14],[24,17],[26,14]])northGrid[y][x]='rock';
  layNorth(3,3,3,1,'den');layNorth(19,10,5,3,'outpost');
  for(const x of [14,15])northGrid[15][x]='rail';
  layNorth(24,13,1,1,'rack');layNorth(23,13,1,1,'crate');
  layNorth(19,13,1,1,'barrel');
  // The bonded warehouse sits on a shelf above the downstream landing.
  layNorth(29,1,4,6,'pine');
  layNorth(33,4,12,6,'grass');
  layNorth(34,7,10,3,'gravel');
  layNorth(36,2,7,4,'warehouse');
  northGrid[5][34]='crooked';
  for(const [x,y] of [[35,4],[33,9],[44,4],[44,5]])northGrid[y][x]='rock';
  layNorth(33,4,2,1,'pine');
  layNorth(41,8,2,1,'crate');layNorth(43,8,1,1,'barrel');
  layNorth(34,8,1,1,'barrel');layNorth(35,8,1,1,'cart');
  // The banks share their contour with the collision mask.
  for(let x=0;x<northCols;x++){
    const y=riverTop(x),bottom=riverBottom(x);
    layNorth(x,y,1,bottom-y,'water');
    layNorth(x,bottom,1,39-bottom,'grass');
    if(x<=2||x>=45)layNorth(x,bottom+1,1,38-bottom,'pine');
  }
  layNorth(16,18,3,6,'bridge');
  for(const y of [10,22])layNorth(36,y,5,2,'pier');
  northGrid[26][46]='pine';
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
scenes.town.push({...portal('northGate',19,2,'sign','出北门 · 田野与石桥','north',start.north),hide:gateSealed});
scenes.north=[
  {...portal('townGate',19,38,'sign','回灰渡镇 · 北门','town',[17,2]),hide:gateSealed},
  portal('warehouse',39,5,'facade','镇立河运仓','warehouse',[16,15]),
  {...portal('crookedTree',34,5,'branch','歪脖子树','trail',[18,18]),show:s=>s.flags.treeClue===true},
  portal('crossNorth',38,22,'winch','拉缆渡河 · 去北岸','north',[38,10]),
  portal('crossSouth',38,11,'winch','拉缆渡河 · 回南岸','north',[38,23]),
  object('refugee',11,31,'npc','农夫',{show:s=>s.phase===0||s.phase===3&&!!s.flags.returned&&!s.flags.evacuated,
    greeting:'我和妻子种着这几畦麦子，也照看东边的梨园。她去镇上井边打水了。'}),
  object('fork',19,25,'post','田间路牌',{say:'北行过石桥，通往巡猎林。往西是麦田和菜畦，往东沿梨园走到下游渡口。'}),
  object('watchSign',18,14,'post','猎魔队的路标',{say:'东北 · 猎魔队林口哨站。巡猎林以外无路，切勿独行。桥东旧滩道已塌。'})
];
for(const [id,[room,x,y,face,say]] of Object.entries(courtMembers)){
  scenes[room].push(object(id,x,y,'npc',cast[id].name,{face,say,coat:cast[id].coat,
    hide:s=>s.flags.raid}));
}
function northLocation([x,y]){
  if(x>=36&&y>=22&&y<=27)return '下游渡口 · 南岸';
  if(y>=riverBottom(x))return x<16?'北郊 · 农田':x>=21?'北郊 · 梨园':areaName.north;
  if(x>=32)return y<=6?'北岸 · 河运仓':'下游渡口 · 北岸';
  if(y>=18)return '灰渡河 · 石桥';
  if(x>19&&y>=14)return '灰渡河 · 旧滩道';
  if(x<=6&&y<=5)return '鸦之森 · 白狼王巢穴';
  if(x>=18&&y>=10)return '巡猎林 · 林口哨站';
  return x<13?'鸦之森 · 密林':'鸦之森 · 巡猎林';
}
// Walk straight through the gate, or use its sign from either side.
function gateCrossing(room,[x,y],dir,s){
  if(gateSealed(s))return;
  if(x<16||x>18)return;
  if(room==='town'&&y===1&&directions[dir][1]<0)return ['north',[x,37]];
  if(room==='north'&&y===38&&directions[dir][1]>0)return ['town',[x,2]];
}

// Native 512 px terrain blocks. Keep just the blocks intersecting the
// sliding window, evicting before painting the next strip (at most 16 MiB).
const northChunks=new Map(),northTiles=new Map();
function drawNorthernWindow(view,partial,place){
  const left=-view.x/64,top=-view.y/tileRise;
  const inside=(x,y)=>x+8>left&&x<left+northWindow&&y+8>top&&y<top+northWindow;
  if(!partial)for(const [key,c] of northChunks){
    if(!inside(key%northCols,Math.floor(key/northCols))){
      c.width=0;northChunks.delete(key);
    }
  }
  for(let y=top-top%8;y<top+northWindow;y+=8)for(let x=left-left%8;x<left+northWindow;x+=8){
    if(partial&&(x>partial[0]+4||x+8<partial[0]-3||y>partial[1]+5||y+8<partial[1]-4))continue;
    const key=y*northCols+x;
    if(!northChunks.has(key))northChunks.set(key,surface(512,512,()=>northTerrain(x,y)));
    if(place)place(northChunks.get(key),x*64,y*tileRise);
    else ink.drawImage(northChunks.get(key),view.x+x*64,view.y+y*tileRise,512,8*tileRise);
  }
}
function northImage(id,w,h,draw){
  if(!northTiles.has(id))northTiles.set(id,surface(w,h,draw));
  return northTiles.get(id);
}
function northSprite(id,w,h,draw,x,y){
  ink.drawImage(northImage(id,w,h,draw),x,y);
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
    if(i>=34&&i<=43&&j===8)tile='gravel';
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
  if(l<=16&&t<=8)beastTracks();
  if(!solidTerrain&&l>=16&&l<=24&&t>=8&&t<=16)washout();
  scan((tile,i,j,x,y,n)=>{
    if(!solidTerrain&&(tile==='wheat'||tile==='greens')&&!relief.stamp(tile,x,y+64))northSprite(tile+n,64,64,()=>cropTile(tile,n),x,y);
  });
}
// One reference per object, shared sprites per variant. Don't cut a tree
// into different sorting layers at a terrain chunk boundary.
function northScenery(layers){
  for(let j=0;j<northRows;j++)for(let i=0;i<northCols;i++){
    northDecoration(layers,northGrid[j][i],i,j,i*64,j*64,(i*5+j*11+i*j)%5,northGrid);
  }
  if(!relief.ready)landingLandmarks(layers);
}
function northDecoration(layers,tile,i,j,x,y,n,grid){
  if(relief.ready){
    const model=relief.woodland(tile,i,j,grid);
    if(model){
      relief.layer(layers,model[0],x,y+model[1]*64);
      return;
    }
    if(tile==='pine'&&j<18&&northernGround.has(grid[j-1]?.[i])){
      relief.layer(layers,'bush',x,y+64);return;
    }
  }
  const place=(id,w,h,draw,u,v,rows=1)=>scenery(layers,northImage(id,w,h,draw),u,v,y+rows*64);
  if(tile==='pine'){
    // Shorter understory on the south edge of a trail leaves the path readable.
    const above=northernGround.has(grid[j-1]?.[i]);
    if(above&&j<18)place('bush'+n,88,82,()=>shrub(44,52,33,rng(n+93)),x-12,y-18);
    else{
      const r=rng(i*881+j*479);
      conifer(layers,x+24+r(18),y+44+r(14),(i+j)%2);
      if(!r(5))solidTerrain?layers.push({solid:'fern',x:x+35,y:y+44,depth:j+1}):place('fern'+n,88,82,()=>shrub(44,52,27,rng(n+838)),x-9,y-8);
    }
  }
  if(tile==='rock')place('ledge'+n,84,100,()=>northRock(n),x-10,y-36);
  if(tile==='pear')place('pear'+n,128,160,()=>pearTree(n),x-32,y-96);
  if(tile==='rail'||tile==='stakes')place(tile,64,96,()=>northFence(tile==='stakes'),x,y-32);
  if(['crate','barrel','cart','rack'].includes(tile)){
    place('prop-'+tile,80,144,()=>at(8,74,()=>drawProp({type:tile,x:0,y:0},'north')),x-8,y-74);
  }
  if(tile==='hay')place('hay',72,95,hayStack,x-4,y-31);
  if(tile==='firepit')place('pit',114,114,campFire,x-25,y-50);
  if(tile==='outpost'&&grid[j][i-1]!==tile&&grid[j-1]?.[i]!==tile)
    place('outpost',352,332,forestPost,x-16,y-140,3);
  if(['tent','barn','watch','den'].includes(tile)&&grid[j][i-1]!==tile&&grid[j-1]?.[i]!==tile){
    const fabric=tile==='tent'?(i<10?'#885342':'#516260'):'';
    place(tile+fabric,224,208,()=>at(16,80,()=>shelter(tile,fabric)),x-16,y-80,tile==='den'?1:2);
  }
}
function beastTracks(){
  const r=rng(930);
  for(let i=1;i<wolfTrail.length;i++){
    const [x,y]=wolfTrail[i-1],[u,v]=wolfTrail[i];
    for(let j=0;j<54;j++){
      const f=j/54,a=Math.round(32+64*(x+(u-x)*f)),b=Math.round(32+64*(y+(v-y)*f));
      if(r(6))ellipse(a+r(11)-5,b+r(13)-6,8+r(10),5+r(7),'#85563d33');
      for(let k=0;k<4;k++)box(a+r(40)-20,b+r(34)-17,1+r(5),2,k%2?'#c7a26766':'#36263866');
      if(i>=4&&j%26===9){
        const d=(u-x)*3,e=(v-y)*3;
        ellipse(a,b,6,5,'#2d2230b3');
        for(let z=-1;z<=1;z++)ellipse(a+d-z*e,b+e+z*d,2,2,'#2d2230b3');
        if(!r(3))stroke('#bdc9c6',1,a+12,b-4,a+19,b-12);
      }
    }
  }
}
function forestPost(){
  // Two timber galleries around an elevated central lookout.
  const r=rng(416);
  function slate(x,y,w,rows){
    for(let j=0;j<rows;j++){
      const start=x-j*3,edge=x+w+j*3;
      for(let a=start;a<edge;){
        const width=Math.min(a===start&&j%2?8:16,edge-a);
        rim(a,y+8*j,width,11,shade('#43586b',r(25)-14),'#8997a0','#202639');
        if(width>9)box(a+2,y+8*j+6,4,1,'#acb8b6');
        a+=width;
      }
    }
    timber(x-rows*3,y+8*rows,w+rows*6,9,'#774836');
    timber(x,y-4,w,7,'#936043');
  }
  bricks(19,288,314,44,'#666272');
  for(const x of [22,230]){
    for(let y=177;y<292;y+=13)timber(x,y,100,14,'#684539');
    windowArt(x+50,263);
    for(const a of [x,x+86])timber(a,177,14,132,'#492f31');
    timber(x-3,286,106,10);slate(x+11,126,78,8);
  }
  box(116,78,120,254,'#231e2a');
  for(const x of [119,218])timber(x,69,15,262,'#714635');
  for(const a of [0,1]){
    const x=133+84*a,u=217-84*a;
    stroke('#402534',11,x-5,206,u-5,314);
    stroke('#996042',6,x-2,206,u-2,314);
    rim(x-12,305,19,27,'#7d7370');
    timber(154+38*a,194,7,137,'#ac7445');
  }
  for(let y=201;y<331;y+=14)timber(152,y,49,6,'#b17b4a');
  for(let j=0;j<5;j++)timber(99,134+j*13,154,14,'#814830');
  for(let x=104;x<=246;x+=28)timber(x,118,8,74);
  timber(94,121,164,10,'#af7640');timber(95,192,162,12,'#50343a');
  for(const x of [110,242]){lamp(x,166);lamp(x,230);}
  for(const x of [137,209])timber(x,82,7,46);
  slate(119,24,114,9);
  for(const d of [-1,1]){
    const x=176+d*57;
    timber(x,3,5,32);poly('#943348',x,4,x+d*41,11,x+d*24,16,x+d*39,22,x,19);
    stroke(gold,1,x,4,x+d*38,11);
  }
  // Steel wolf-head device on a blue swallowtail banner.
  poly('#152035',148,124,204,124,204,200,176,217,148,200);
  poly('#334f77',151,126,201,126,201,198,176,214,151,198);
  stroke(gold,2,152,127,152,197,176,211,199,197,199,127);
  for(const d of [-1,1]){
    poly('#c3cacf',176,149,176+d*8,148,176+d*19,138,176+d*16,157,176+d*19,169,176+d*12,166,176,191);
    poly('#737e99',176,149,176+d*8,154,176+d*15,147,176+d*5,166,176,182);
    stroke(dark,3,175+d*12,157,175+d*4,162);
  }
  ellipse(176,182,4,3,dark);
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
function waterBand(left,right,variant,clear,lilies,height,bl,br){
  const r=rng(389+variant*387);
  for(let x=0;x<64;x++){
    const d=32-x;
    const offset=d>0?d*left:-d*right;
    const y=40+offset+Math.round(2*Math.sin(x*Math.PI/32));
    const bottom=40+height+(d>0?d*bl:-d*br);
    box(x,y,1,bottom-y,'#214959');
    for(const s of [0,1]){
      const a=s?bottom:y;
      for(const [h,c] of [[24,'#285e63'],[12,'#4a8177'],[7,'#92b19b'],[4,'#2a3541']])box(x,s?a-h:a,1,h,c);
    }
  }
  for(let k=0;k<height*1.4;k++){
    const x=r(64),a=x<32?(32-x)*left:(x-32)*right,b=x<32?(32-x)*bl:(x-32)*br;
    const y=62+a+r(height+b-a-46);
    box(x,y,2+r(21),1+r(4),['#173b50','#285a68','#285268','#31727a'][r(4)]);
    if(k%8===0)box(x,y,4+r(16),1,k%3?'#51939a':'#88b9b8');
  }
  for(let x=0;x<64;x+=4){
    const y=40+(x<32?(32-x)*left:(x-32)*right);
    for(const a of [y,40+height+(x<32?(32-x)*bl:(x-32)*br)]){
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
    const top=riverTop(i),bottom=riverBottom(i),height=(bottom-top)*64,clear=[16,17,18,36,37,38,39,40].includes(i);
    const lilies=[3,8,14,21,26,32,36,43].includes(i);
    const signature=[riverTop(i-1)-top,riverTop(i+1)-top,i%3,clear,lilies,height,riverBottom(i-1)-bottom,riverBottom(i+1)-bottom];
    northSprite('river'+signature,64,height+80,()=>waterBand(...signature),i*64,top*64-40);
  }
  if(relief.ready){
    if(solidTerrain)return;
    if(l>=8&&l<=16&&t>=8&&t<=24)relief.stamp('bridge',16*64,24*64);
    if(l>=32){
      for(const a of [103,216]){
        box(36*64+a,11*64,4,12*64,'#302334');box(36*64+a+1,11*64,1,12*64,'#d4ac70');
      }
      for(const row of [12,24])relief.stamp('dock',36*64,row*64);
    }
    return;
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
  if(l>=32&&t>=8&&t<=16)ferryLanding();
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
function shelter(tile,fabric){
  const r=rng(712);
  if(tile==='den'){
    for(const [x,y] of [[0,12],[112,10],[26,-19],[78,-23],[54,-32]])at(x,y-36,()=>northRock(r(6)));
    // Broken basalt ribs and roots around a low, irregular hollow.
    ellipse(96,52,75,13,'#151626');
    poly('#11121e',32,54,44,6,69,-17,110,-24,144,-4,157,48,119,59);
    poly('#090e19',55,49,72,4,99,-1,131,18,141,52);
    for(const d of [-1,1])at(96,0,()=>{
      ink.scale(d,1);
      for(const [x,y,w,h] of [[51,18,26,38],[44,-6,24,29],[29,-22,25,24],[4,-29,32,18]]){
        poly('#26253a',x-5,y+7,x+12,y-8,x+w,y,x+w-5,y+h,x+3,y+h+3);
        poly('#5c5866',x-3,y+7,x+13,y-7,x+w,y,x+w-12,y+12,x+4,y+h-4);
        poly('#969287',x-3,y+7,x+13,y-7,x+w,y,x+14,y+2);
        for(let i=0;i<14;i++)box(x+r(w),y+r(5)-3,4,2,i%2?'#45604b':'#79864a');
      }
      for(let j=0;j<6;j++){
        const x=7+r(42);
        stroke('#354c3e',2,x,-31,x+5,-18,x-1,-8+r(21));
      }
    });
    for(let j=0;j<90;j++)box(31+r(125),49+r(14),r(8)+2,2,j%2?'#846650':'#c2b59e');
    for(const x of [58,120,135]){
      stroke(ivory,3,x,52,x+11,43);ellipse(x,52,3,3,'#d9cfaf');
    }
    return;
  }
  box(1,1,tile==='tent'||tile==='barn'?192:128,124,'#241a2988');
  if(tile==='tent'){
    poly('#281c2b',-5,122,20,4,97,-32,177,3,197,123);
    poly('#735142',0,119,23,4,96,-28,171,4,190,119);
    for(let i=0;i<12;i++){
      const x=i*16;
      poly(shade(fabric,i%2?9:-9),96,-28,x+15,112,x,115);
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

// Disjoint loops on wide ground. A player can always pass beside a sentry.
const forestRoutes={
  tracker:[[11,9],[10,9],[10,10],[11,10],[12,10],[13,10],[13,9],[12,9]],
  sentry:[[16,12],[15,12],[14,12],[14,13],[15,13],[16,13],[17,13],[17,12]]
};

// At a shallow angle the far bank may be beyond the normal 24-tile window.
// Retain the full-resolution walking cache. Draw just the distant, potentially
// visible blocks at 1/4 linear resolution (at most 30 × 64 KiB for the valley).
function distantValley(camera,place){
  const [co,si,cp,sp]=camera.basis;
  const {width,height,zoom,distance}=camera;
  for(let j=0;j<northRows;j+=8)for(let i=0;i<northCols;i+=8){
    if(northChunks.has(j*northCols+i))continue;
    const dx=(i+4)*64-camera.x,dy=(j+4)*64-camera.y/groundScale;
    const f=dx*si+dy*co,side=dx*co-dy*si,r=256*(Math.abs(si)+Math.abs(co));
    // Conservative test against the projected horizontal and vertical limits.
    const half=(1/zoom-(f-r)*cp/distance)*.5;
    if(half<=0||Math.abs(side)-r>width*half||(Math.abs(f)-r)*sp>height*half)continue;
    const tile=northImage('far-'+i+'-'+j,128,128,()=>{
      ink.scale(.25,.25);northTerrain(i,j);
    });
    place(tile,i*64,j*tileRise,512,8*tileRise);
  }
}
