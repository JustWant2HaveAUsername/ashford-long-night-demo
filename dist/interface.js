// The title and the field guide share the game's pixel palette.
let coverFrame=0;
function landscape(t){
  const sky=$('dusk'), ctx=sky.getContext('2d');
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  const random=rng(930);
  const horizon=ctx.createLinearGradient(0,0,0,190);
  for(const [p,c] of [[0,'#323147'],[.35,'#825371'],[.68,'#e68059'],[1,'#ffca79']])horizon.addColorStop(p,c);
  rect(0,0,480,300,horizon);
  for(let j=-27;j<=27;j++){
    const radius=Math.round(Math.sqrt(729-j*j));
    rect(326-radius,120+j,2*radius+1,1,'#ffde94');
  }
  for(let j=0;j<50;j++){
    const x=random(520)-40,y=25+random(116);
    rect(x,y,13+random(63),random(3)+1,j%3?'#ffb5744d':'#53385344');
  }
  for(let layer=0;layer<3;layer++){
    for(let x=0;x<480;x++){
      const n=x+Math.floor(t*(layer+1)*.002);
      const y=147+layer*20+Math.round(Math.sin(n/41+layer*2)*13+Math.sin(n/15)*4+Math.sin(n/7)*2);
      rect(x,y,1,230-y,['#975566','#623f54','#353248'][layer]);
    }
  }
  const castleX=218-Math.floor(t*.003)%580;
  for(const shift of [castleX,castleX+580]){
    for(const [x,y,w] of [[0,143,16],[15,151,47],[23,120,14],[39,137,10],[57,132,15]]){
      rect(shift+x,y,w,180-y,'#463246');
      for(let j=0;j<w;j++)rect(shift+x+Math.floor((w-j)/2),y-w*2+2*j,j+1,2,'#413046');
      for(let j=0;j<w-3;j+=6)rect(shift+x+j+2,y+5,2,4,'#ffbc67');
    }
  }
  function pine(x,y,h,color){
    rect(x-1,y-h,3,h,color);
    for(let j=0;j<h*.85;j+=2){
      const w=Math.floor(j*.21*(.65+(j%12)/23));
      rect(x-w,y-h+j,2*w+1,3,color);
    }
  }
  for(let i=0;i<43;i++)pine(i*12-Math.floor(t*.011)%12,216,21+Math.round(10*Math.sin(i*1.6)),'#282739');
  rect(0,211,480,90,'#282332');
  for(let y=0;y<34;y++)rect(0,219+y,480,1,y%3?'#a8644b':'#885142');
  for(let j=0;j<270;j++)rect((random(500)+500-Math.floor(t*.075)%500)%500-10,220+random(30),random(8)+1,1,j%3?'#d49261':'#583948');
  // Side-on rider, saddle, mane and four alternating leg strokes.
  const phase=Math.floor(t/95)%8;
  ctx.save();ctx.translate(310,225);ctx.scale(2,2);
  const bob=[0,-1,-2,-1,0,-1,-2,-1][phase],hide='#251d2c';
  rect(-20,6,39,2,'#552e39');
  for(const side of [-1,1])for(const pair of [-1,1]){
    const swing=Math.round(Math.sin(phase*Math.PI/4+pair*.8)*side*4);
    const x=pair*8;
    for(let j=0;j<11;j++)rect(x+swing*j/10,-5+j,2,2,hide);
    rect(x+swing,5-(swing>1?2:0),3,2,hide);
  }
  ctx.translate(0,bob);
  rect(-13,-12,26,10,hide);rect(-11,-13,20,3,'#49303c');rect(-10,-10,20,5,'#663b39');
  for(let j=0;j<8;j++){rect(7+j,-9-j,6,5,hide);rect(-14-j,-11+Math.floor(j*.75),4,4,hide);}
  rect(13,-18,7,6,hide);rect(18,-16,4,5,hide);rect(15,-20,2,4,hide);rect(18,-16,1,1,'#ffc278');
  rect(-7,-14,13,5,'#a44d38');rect(-6,-10,11,1,'#ecaa55');
  rect(-5,-25,9,13,hide);rect(-4,-25,6,10,'#415555');rect(-3,-31,7,7,hide);rect(-2,-32,5,2,hide);rect(2,-29,3,3,'#d68d53');
  for(let j=0;j<17;j++)rect(-4-j,-25+Math.round(j*.33+Math.sin(j*.35+phase*.7)),2,3,'#b44e36');
  for(let j=0;j<11;j++)rect(1+j,-22+Math.floor(j*.6),3,2,hide);
  rect(0,-14,4,11,hide);rect(2,-5,4,2,hide);
  ctx.restore();
  for(let i=0;i<560;i++){
    const x=(random(512)+512-Math.floor(t*.12)%512)%512;
    rect(x,251+random(26),random(4)+1,random(12)+1,'#181a27');
  }
  rect(0,270,480,30,'#181a27');
  for(let i=0;i<6;i++)pine(510-i*111-Math.floor(t*.034)%111,216,76+Math.round(Math.sin(i)*31),'#232234');
}
function animateCover(){
  cancelAnimationFrame(coverFrame);
  let previous=-100;
  function tick(t){
    if(!onTitle)return;
    if(t-previous>=40){landscape(t);previous=t;}
    if(!motionPreference.matches)coverFrame=requestAnimationFrame(tick);
  }
  tick(0);
}
let pauseStart=null,pausedTime=0;
function gameFrame(callback){
  function tick(now){
    if(pauseStart!==null)requestAnimationFrame(tick);
    else callback(now-pausedTime);
  }
  requestAnimationFrame(tick);
}
function gameNow(){return (pauseStart??performance.now())-pausedTime;}
function pauseGame(){
  if(onTitle||$('pause').open||$('journal').open)return;
  stopInput();pauseStart=performance.now();$('pause').showModal();$('resume').focus();
}
function resumeGame(){
  $('pause').close();
  if(pauseStart!==null)pausedTime+=performance.now()-pauseStart;
  pauseStart=null;
}
let bookIndex=0,bookEndings=false;
function pagePicture(text){
  const c=$('plate'), original=ink;
  ink=c.getContext('2d');
  ink.clearRect(0,0,c.width,c.height);
  ink.save();
  try{
    if(bookEndings){
      ink.translate(32,3);ink.scale(.74,.74);house(buildings[0]);return;
    }
    const ref=[[/钟/,'bell'],[/幼|笼|母兽/,'cage'],[/北门|巡|队长|猎魔/,'rack'],[/窗|房号/,'window'],[/三角|灯/,'markedLamp'],[/靴/,'boots'],[/毛|手车|轮/,'cart'],[/渡|路|桥/,'sign'],[/酒/,'mug']];
    const type=ref.find(([re])=>re.test(text))?.[1]??'book';
    ink.translate(43,type==='window'?65:4);ink.scale(4,4);
    const item={type,x:0,y:0};prop(item);furnishingDetail(item);smallDetails(item);
  }finally{ink.restore();ink=original;}
}
function turnPage(delta=0){
  const entries=bookEndings?unlocked:state.notes;
  bookIndex=Math.max(0,Math.min(bookIndex+delta,entries.length-1));
  const item=entries[bookIndex];
  $('bookName').textContent=bookEndings?'异闻录':'见闻簿';
  $('pageTitle').textContent=bookEndings?item?.title??'':item?'灰渡镇 · 见闻':'';
  $('pageText').textContent=bookEndings?item?.story??'离开灰渡镇后，结局将记在这里。':item??'还没有记下见闻。';
  const loot=bookEndings?item?.loot:state.loot;
  $('rewards').textContent=loot?.length&&(!bookIndex||bookEndings)?'行囊 · '+loot.join('、'):'';
  $('plate').hidden=!item;
  if(item)pagePicture($('pageText').textContent);
  $('prev').disabled=bookIndex===0;$('next').disabled=bookIndex>=entries.length-1;
  $('folio').textContent=entries.length?(bookIndex+1)+' / '+entries.length:'';
  $('page').scrollTop=0;
  $('replay').hidden=!(bookEndings&&item);
  $('replay').onclick=async()=>{
    $('journal').close();showGame();
    await runCutscene(()=>roadCredits(item.story));
    showTitle();openBook(true,bookIndex);
  };
}
function openBook(endings,index=0){
  bookEndings=endings;bookIndex=index;turnPage();$('journal').showModal();
}
let lastCamera=null;
function positionCamera(room,point,shot){
  const w=window.innerWidth,h=window.innerHeight;
  const view=viewFor(room);
  let [x,y]=point;
  const lead=shot?.actors?.find(a=>a.role==='hero')??shot?.actors?.[0];
  if(lead){x=lead.x;y=lead.y;}
  const tile=view.scale*TILE;
  let zoom=Math.max(w/canvas.width,h/canvas.height,Math.min(w/13,h/9)/tile);
  if(shot){
    const group=shot.actors.filter(a=>a.role||a.type==='beast'||a.type==='monster');
    if(group.length){
      const xs=group.map(a=>a.x),ys=group.map(a=>a.y);
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      x=(left+right)/2;y=(top+bottom)/2;
      zoom=Math.min(zoom,w/(right-left+4)/tile,h/(bottom-top+5)/tile);
    }
  }
  const width=canvas.width*zoom,height=canvas.height*zoom;
  function offset(size,total,center){
    return Math.round(total<size?(size-total)/2:Math.min(0,Math.max(size-total,size/2-center*zoom)));
  }
  const tx=offset(w,width,view.x+(x+.5)*tile),ty=offset(h,height,view.y+(y+.5)*tile);
  canvas.style.width=width+'px';canvas.style.height=height+'px';
  canvas.style.transform='translate3d('+tx+'px,'+ty+'px,0)';
  lastCamera={room,point,shot};
}
function fitCredits(){
  previousField=null;
  canvas.style.width='100%';canvas.style.height='100%';canvas.style.transform='none';
  canvas.style.objectFit='cover';
}
window.addEventListener('resize',()=>{
  if(!$('credits').hidden)fitCredits();
  else if(lastCamera)positionCamera(lastCamera.room,lastCamera.point,lastCamera.shot);
});
