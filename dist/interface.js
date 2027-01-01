// Resize events can fire while the offline edition is still loading.
const $=id=>document.getElementById(id);
// The title and the field guide share the game's pixel palette.
let coverFrame=0;
function landscape(t){
  const sky=$('dusk'), ctx=sky.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);
  t*=movementRate;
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
  // Keep the fort and its rocky spur in one distant layer.
  const castleX=218-Math.round(6*Math.sin(t/18000));
  for(let x=-56;x<123;x++){
    const top=159+Math.floor(Math.max(0,Math.abs(x-33)-34)*.62+2*Math.sin(x*.26));
    rect(castleX+x,top,1,213-top,'#483448');
    if(x%5===0)rect(castleX+x,top+4,2,8+random(17),'#3f3044');
  }
  for(const [x,y,w] of [[0,143,16],[15,151,47],[23,120,14],[39,137,10],[57,132,15]]){
    const left=castleX+x;
    rect(left,y,w,167-y,'#493044');rect(left,y,2,167-y,'#593748');
    rect(left+w-2,y,2,167-y,'#945064');
    for(let j=y+8;j<165;j+=6){
      rect(left+2,j,w-4,1,'#3c2b42');rect(left+w-4,j,4,1,'#be7468');
      if(w<20)rect(left+4,j-3,2,3,'#2c2335');
    }
    if(w<20){
      for(let j=0;j<w;j++)rect(left+Math.floor((w-j)/2),y-w*2+2*j,j+1,2,'#38293d');
      const tip=left+Math.floor(w/2);
      rect(tip,y-w*2-7,1,10,'#332438');
      for(let i=1;i<12;i++)rect(tip+i,y-w*2-7+Math.sin(i*.54+t*.004),1,5-i*.3,'#872f42');
      for(let i=1;i<w;i++)rect(tip+Math.floor(i/2),y-w*2+i*2,1,2,'#c56a56');
      rect(left-1,y,w+2,2,'#2c2335');
    }else for(let j=0;j<w;j+=6)rect(left+j,y-3,3,4,'#493044');
    for(let j=0;j<w-3;j+=6)rect(left+j+2,y+5,2,4,'#ffbc67');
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
  for(let i=0;i<6;i++)pine(510-i*111-Math.floor(t*.034)%111,216,76+Math.round(Math.sin(i)*31),'#232234');
  ctx.setTransform(1,0,0,1,0,0);
  ride(ctx,t);
  ctx.setTransform(2,0,0,2,0,0);
  for(let i=0;i<560;i++){
    const x=(random(512)+512-Math.floor(t*.12)%512)%512;
    rect(x,251+random(26),random(4)+1,random(12)+1,'#181a27');
  }
  rect(0,270,480,30,'#181a27');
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
  freezeGame();$('pause').showModal();$('resume').focus();
}
function freezeGame(){
  ronChat.cancel();
  stopInput();sound.duck(true);pauseStart=performance.now();
}
function resumeGame(){
  if($('pause').open)$('pause').close();
  if(pauseStart!==null)pausedTime+=performance.now()-pauseStart;
  pauseStart=null;
  sound.duck(!$('sceneDialog').hidden);
}
let lastCamera=null;
function positionCamera(room,point,shot){
  const w=window.innerWidth,h=window.innerHeight;
  const view=viewFor(room);
  let [x,y]=point;
  const lead=shot?.focus??shot?.actors?.find(a=>a.role==='hero')??shot?.actors?.[0];
  if(lead&&shot.hideHero){x=lead.x;y=lead.y;}
  const tile=view.scale*TILE,rise=tile*groundScale;
  let zoom=Math.max(w/canvas.width,h/canvas.height,Math.min(w/13,h/9)/tile);
  if(room==='north')zoom=Math.max(zoom,w/((northWindow-4)*tile),h/((northWindow-4)*rise));
  if(tentSites[room]){
    // Include the high ridge and the exit. On narrow screens follow the player
    // only on the axis that cannot fit, with room for the mobile controls.
    const [l,t,cols,rows]=bounds[room];
    // Use whole CSS pixels per tile so the canvas and the DOM markers round alike.
    const size=Math.max(1,Math.min(Math.ceil(zoom*tile),Math.floor(h/(rows+3.5))));
    zoom=size/tile;
    const center=l+(cols-1)/2,pan=Math.max(0,(cols+1.5-w/size)/2);
    x=Math.max(center-pan,Math.min(center+pan,x));
    y=t+(rows-1)/2-.95;
    if(w<h){
      const clearance=Math.max(44,Math.min(62,h*.07))*3+64;
      y=Math.max(y,point[1]+.5-(h/2-clearance)/(size*groundScale));
    }else if(w<760){
      // Keep the actor clear of the directional pad even on short landscape phones.
      x=Math.min(x,point[0]+(w/2-Math.min(w*.37,202))/size);
    }
  }
  if(shot?.hideHero){
    const group=shot.actors.filter(a=>a.role||a.type==='beast'||a.type==='monster');
    if(group.length){
      const xs=group.map(a=>a.x),ys=group.map(a=>a.y);
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      x=(left+right)/2;y=(top+bottom)/2;
      zoom=Math.min(zoom,w/(right-left+4)/tile,h/(bottom-top+5)/tile);
    }
  }
  // Bring the eaves into frame on approach, then ease back to normal follow.
  if((room==='town'||room==='north')&&!shot){
    let lift=0;
    for(const b of room==='town'?buildings:[{x:36,y:2,w:7,h:4},{x:19,y:10,w:5,h:3}]){
      const dy=y-b.y-b.h;
      if(dy < -4 || dy >= 5)continue;
      const approach=Math.min(1,(dy+4)/4,(5-dy)/4,Math.max(0,(b.w/2+2-Math.abs(x-b.x-(b.w-1)/2))/2));
      const headroom=Math.min(2.35,h/(rise*zoom)*.26,Math.max(0,b.h+1.55-h/(rise*zoom)/2));
      lift=Math.max(lift,headroom*approach*approach*(3-2*approach));
    }
    y-=lift;
  }
  const width=canvas.width*zoom,height=canvas.height*zoom;
  function offset(size,total,center){
    return Math.round(total<size?(size-total)/2:Math.min(0,Math.max(size-total,size/2-center*zoom)));
  }
  const tx=offset(w,width,view.x+(x+.5)*tile),ty=offset(h,height,view.y+(y+.5)*rise);
  canvas.style.width=width+'px';canvas.style.height=height+'px';
  canvas.style.transform='translate3d('+tx+'px,'+ty+'px,0)';
  const overlay=$('glints');
  overlay.style.width=canvas.style.width;overlay.style.height=canvas.style.height;
  overlay.style.transform=canvas.style.transform;
  lastCamera={room,point,shot,tx,ty,rise:rise*zoom,tile:tile*zoom,left:tx+view.x*zoom,top:ty+view.y*zoom};
}
function fitCredits(){
  stage.hide();
  $('glints').hidden=true;
  previousField=null;
  canvas.style.width='100%';canvas.style.height='100%';canvas.style.transform='none';
  canvas.style.objectFit='fill';
}
window.addEventListener('resize',()=>{
  if(!$('credits').hidden)fitCredits();
  else if(stage.visible)stage.refresh();
  else if(lastCamera)positionCamera(lastCamera.room,lastCamera.point,lastCamera.shot);
});
