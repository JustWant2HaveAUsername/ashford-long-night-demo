const canvas=document.getElementById('world');
let ink=canvas.getContext('2d');
ink.imageSmoothingEnabled=false;
const box=(x,y,w,h,c)=>{ink.fillStyle=c;ink.fillRect(x,y,w,h);};
// Only a sliding 24-tile window is rasterized on the northern map.
// The camera can pan two tiles past its centre before the next realignment.
// 30° orthographic camera. Compress only ground distances, never an upright sprite.
const tileRise=56,groundScale=tileRise/64;
const groundY=row=>Math.round(row*tileRise);
const northWindow=24;
let northView;
function viewFor(area){
  if(area==='north')return northView;
  if(area==='town'||isWild(area))return {scale:4,x:0,y:0};
  const [l,t,w,h]=bounds[area];
  const scale=8;
  return {scale,x:(canvas.width-w*TILE*scale)/2-l*TILE*scale,y:(canvas.height-h*TILE*scale*groundScale)/2-t*TILE*scale*groundScale};
}

// A CSS-only pulse keeps idle frames free of canvas work, including on phones.
const glintY={battleMap:42,facade:-19,stairs:14,exit:16,window:-23,bell:-10,well:8,cart:5,post:-5,
  rack:-26,sign:-3,cage:2,hatch:20,fire:12,tracks:24,bed:18,boots:11,bowl:27,
  cloth:20,linenBasket:9,bread:9,pears:14,shards:15,pot:-7,kettle:-8};
const hasGlint=o=>!['npc','beast','monster'].includes(o.type);
let glintKey='';
function markObjects(room,objects,target,view,shot){
  const layer=$('glints');
  layer.hidden=!!shot||onTitle||cinematic;
  if(layer.hidden)return;
  const props=objects.filter(hasGlint);
  const key=room+':'+view.x+':'+view.y+':'+props.map(o=>o.id).join('/');
  if(key===glintKey){
    for(const el of layer.children)el.classList.toggle('near',el.dataset.id===target?.id);
    return;
  }
  glintKey=key;
  const unit=view.scale/4;
  layer.replaceChildren(...props.map(o=>{
    const star=document.createElement('i');
    star.dataset.id=o.id;star.className=target?.id===o.id?'near':'';
    star.style.left=100*(view.x+(o.x*64+32+32*((o.w??1)-1))*unit)/canvas.width+'%';
    star.style.top=100*(view.y+(o.y*tileRise+(glintY[o.type]??1))*unit)/canvas.height+'%';
    star.style.animationDelay=-((o.x*71+o.y*43)%1800)+'ms';
    return star;
  }));
}
function highlight(o){
  const y=o.y*tileRise+(o.type==='window'?-54:0);
  for(const d of [-1,1]){
    const x=o.x*64+32+d*29+(d>0?64*((o.w??1)-1):0);
    for(const e of [-1,1]){
      const b=y+23+e*25+(e>0?tileRise*((o.h||1)-1):0);
      for(const [n,c] of [[4,dark],[2,ivory]])stroke(c,n,x-10*d-n/2,b-n/2,x-n/2,b-n/2,x-n/2,b-9*e-n/2);
    }
  }
}
// Keep the outdoor background and at most one current interior in memory.
let backdrop,previousField,townBackdrop;
// Foreground sprites use world pixels for bounds and tile units for depth.
// Their sort anchor is the foot of the object, independent of its overhang.
function scenery(layers,image,x,y,base){
  layers.push({image,x,y,depth:base/64});
}
function buildBackdrop(room,view,unit){
  const layers=[];
  let image=null;
  if(room==='north')northScenery(layers);
  else image=surface(canvas.width,canvas.height,()=>{
    box(0,0,canvas.width,canvas.height,'#171421');
    ink.setTransform(unit,0,0,unit*groundScale,view.x,view.y);
    terrain(room,layers);
  });
  layers.sort((a,b)=>a.depth-b.depth);
  return {room,image,layers};
}
const sprites=new Map();
function surface(w,h,fn){
  const s=document.createElement('canvas'),front=ink;
  s.width=w;s.height=h;ink=s.getContext('2d');
  try{fn();}finally{ink=front;}
  return s;
}
function drawLayer(o,room){
  const x=Math.round(o.x*64),y=groundY(o.y+(o.h||1))-(o.h||1)*64;
  if(o.type==='facade'||o.type==='branch')return;
  if(o.type==='beast'||o.type==='monster'){drawAnimal(o);return;}
  const actor=o.type==='npc',role=o.role??o.id;
  const paint=()=>actor?person(0,0,o.coat,o.face,o.frame,role==='hero',role):drawProp(o,room);
  if(actor&&gesture){at(x,y,paint);return;}
  if(o.reach){at(x,y,()=>person(0,0,o.coat,o.face,0,false,role,o.reach));return;}
  const key=actor?[role,o.face||'down',o.frame||0].join(':'):[room,o.type,o.x,o.y].join(':');
  if(!sprites.has(key)){
    const w=(o.w||1)*64,h=(o.h||1)*64;
    sprites.set(key,surface(w+64,h+144,()=>at(32,112,paint)));
  }
  ink.drawImage(sprites.get(key),x-32,y-112);
}
// Keep the player visible under dense crowns and roofs. Only take a small
// pre-occlusion snapshot if a foreground surface overlaps the sprite.
const revealSurfaces=[];
function revealAt(x,y,unit,view,slot){
  const w=112*unit,h=164*unit;
  const u=Math.round(view.x+(x-56)*unit),v=Math.round(view.y+(y-82)*unit);
  const c=revealSurfaces[slot]??=document.createElement('canvas');
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  const g=c.getContext('2d');
  g.clearRect(0,0,w,h);
  g.drawImage(canvas,u,v,w,h,0,0,w,h);
  g.save();
  g.globalCompositeOperation='destination-in';
  g.translate(w/2,h/2);g.scale(w/2,h/2);
  const fade=g.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,'#000e');fade.addColorStop(.64,'#000c');fade.addColorStop(1,'#0000');
  g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore();
  return ()=>{ink.save();ink.resetTransform();ink.drawImage(c,u,v);ink.restore();};
}
function drawWorld(room,state,pos,face,step,target,shot){
  const valley=room==='north';
  if(valley){
    const offset=(p,size)=>-64*Math.max(0,Math.min(size-northWindow,4*Math.round((p+.5-northWindow/2)/4)));
    northView={scale:4,x:offset(pos[0],northCols),y:offset(pos[1],northRows)*groundScale};
  }
  const width=valley?northWindow*64:isWild(room)?24*64:room==='town'?COLS*TILE*4:2176;
  if(canvas.width!==width)canvas.width=width;
  const height=valley?northWindow*tileRise:isWild(room)?22*tileRise:room==='town'?ROWS*tileRise:1856;
  if(canvas.height!==height)canvas.height=height;
  ink.setTransform(1,0,0,1,0,0);ink.imageSmoothingEnabled=false;
  positionCamera(room,pos,shot);
  const view=viewFor(room),unit=view.scale/4,tile=64*unit,rise=tileRise*unit;
  let actors=activeObjects(room,state).filter(o=>!shot?.hide?.includes(o.id));
  if(state.travel&&!motionPreference.matches)actors=actors.map(o=>travel.pose(o,state));
  if(!shot&&!motionPreference.matches&&room==='innUp'&&(state.street?.kind==='mark'||atLock(state))){
    const role=atLock(state)?'burglar':'stranger';
    const arm=state.street?.elapsed??gameNow();
    actors=actors.map(o=>o.id===role&&!state.suspicion?{...o,reach:.68+.3*Math.sin(arm/96)}:o);
  }
  markObjects(room,actors,target,view,shot);
  useSolidTerrain(stage.prepare());
  const previous=previousField;
  // The compatibility renderer caches the whole map. Invalidate it at
  // ten-minute intervals so a time jump cannot leave differently tinted tiles.
  const band=Math.floor((state.clock?.minute??1080)/10);
  const defense=room==='town'||valley?Number(!!state.flags.gateClosed)+2*Number(!!state.flags.barricadesDeployed):0;
  // Wide highlights can extend past the 7 × 9 tile repaint window on the next step.
  previousField=shot||target?.w>1?null:{room,state,pos,phase:state.phase,view,defense,band};
  const partial=previous?.room===room&&previous.band===band&&previous.defense===defense&&previous.view.x===view.x&&previous.view.y===view.y&&previous.state===state&&!shot&&previous.phase===state.phase&&
    Math.abs(previous.pos[0]-pos[0])+Math.abs(previous.pos[1]-pos[1])<=1;
  ink.save();
  if(partial){
    ink.beginPath();
    ink.rect(Math.floor(view.x+(pos[0]-3)*tile),Math.floor(view.y+(pos[1]-4)*rise),7*tile,9*rise);
    ink.clip();
  }
  if(backdrop?.room!==room){
    sprites.clear();
    if(!valley&&(northChunks.size||northTiles.size)){
      for(const c of northChunks.values())c.width=0;
      northChunks.clear();northTiles.clear();
    }
    backdrop=room==='town'?(townBackdrop??=buildBackdrop(room,view,unit)):buildBackdrop(room,view,unit);
  }
  const hero={x:pos[0],y:pos[1],type:'npc',role:'hero',face,frame:step};
  const depth=o=>o.y+(o.h??1);
  const props=(fixtures[room]??[]).filter(o=>!o.show||o.show(state));
  const layers=[...props,...actors,...(shot?.actors??[]),...(shot?.hideHero?[]:[hero])];
  if(room==='town'||valley)layers.push(...defenseLayers(state,valley));
  layers.sort((a,b)=>depth(a)-depth(b));
  if(stage.present({room,state,pos,shot,actors,target,layers,view})){
    ink.restore();previousField=null;return;
  }
  if(!backdrop){ink.restore();drawField();return;}
  if(valley)drawNorthernWindow(view,partial?pos:null);
  else ink.drawImage(backdrop.image,0,0);
  ink.setTransform(unit,0,0,unit,view.x,view.y);
  if(valley)ferryBoat(pos,travel.ferry(state));
  if(room==='innUp'){
    for(const x of [13,16,21]){
      const near=Math.abs(pos[0]-x)<1.12&&Math.abs(pos[1]-10)<1.65;
      if(near){
        for(const i of [0,57])timber(x*64+i,11*tileRise-84,7,78);
      }else if(!relief.stamp("door",x*64,11*tileRise))at(x*64,11*tileRise-64,()=>{ink.scale(1,.81);doorway(32,72);});
    }
  }
  // Merge the cached, sorted scenery with this frame's actors. Cull to the
  // same rectangle as the background, including crowns reaching in from below.
  const left=partial?(pos[0]-3)*64:-view.x,top=partial?(pos[1]-4)*tileRise:-view.y;
  const right=left+(partial?448:width/unit),bottom=top+(partial?9*tileRise:height/unit);
  let index=0;
  const visibleActors=[],reveals=[];
  function occlusion(x,y,w,h){
    for(const actor of visibleActors){
      if(actor.covered)continue;
      const {cx,cy}=actor;
      if(x<cx+35&&x+w>cx-35&&y<cy+57&&y+h>cy-62){
        reveals.push(revealAt(cx,cy,unit,view,reveals.length));actor.covered=true;
      }
    }
  }
  function paintTo(limit){
    const fixed=backdrop.layers;
    while(index<fixed.length&&fixed[index].depth<=limit){
      const {key,image,x,y:original,depth:base,w=image?.width,h=image?.height}=fixed[index++];
      const y=original+Math.round((tileRise-64)*base);
      if(x>=right||y>=bottom||x+w<=left||y+h<=top)continue;
      occlusion(x,y,w,h);
      if(key){
        relief.draw(key,x,y);
      }else ink.drawImage(image,x,y);
    }
  }
  for(const o of layers){
    paintTo(depth(o));
    if(o.key){
      const [,,w,h,dx,dy]=blenderFrames[o.key];
      occlusion(o.x*64+dx,depth(o)*tileRise+dy,w,h);
      relief.stamp(o.key,o.x*64,depth(o)*tileRise);continue;
    }
    if(o.image){ink.drawImage(o.image,o.x*64,groundY(o.y));continue;}
    if(partial&&(o.x>pos[0]+5||o.x+(o.w??1)<pos[0]-4||o.y>pos[1]+9||depth(o)<pos[1]-5))continue;
    if(visibleActors.length&&!['npc','beast','monster','branch','facade','tracks'].includes(o.type)){
      const rect=blenderFrames[relief.prop(o,room)];
      if(rect)occlusion(o.x*64+rect[4],depth(o)*tileRise-4+rect[5],rect[2],rect[3]);
    }
    drawLayer(o,room);
    // Reveal companions in reach, but don't disclose remote NPCs through buildings.
    if(o.type==='npc'&&((o.role??o.id)==='hero'||Math.hypot(o.x-pos[0],o.y-pos[1])<1.6)){
      visibleActors.push({cx:Math.round(o.x*64)+32,cy:groundY(o.y+1)-60});
    }
  }
  paintTo(Infinity);
  for(const show of reveals)show();
  const sky=skyAt({...state,clock:{minute:band*10}});
  const night=sky.night>.5;
  ink.setTransform(1,0,0,1,0,0);
  const outside=valley||room==='town'||isWild(room)||room==='backyard';
  if(sky.dawn)box(0,0,canvas.width,height,'#ffe6a313');
  else{
    if(sky.gold)box(0,0,canvas.width,height,'rgba(255,139,48,'+(.12*sky.gold)+')');
    if(sky.night)box(0,0,canvas.width,height,'rgba(18,34,85,'+(sky.night*(outside?.45:.16))+')');
  }
  ink.setTransform(unit,0,0,unit,view.x,view.y);
  if(room==='town'){
    for(const b of buildings)for(const side of [-1,1]){
      const x=b.door*64+32+side*45,y=groundY(b.y+b.h)-58;
      if(x+120>left&&y+120>top&&x-120<right&&y-120<bottom)
        radiance(x,y,night?107:64,night?'#ffa74c6b':'#ff9a353d');
    }
  }
  if(shot?.slash){
    const [x,y]=shot.slash;
    at(Math.round(x*64),groundY(y+1)-64,()=>{
      poly('#e29141',-8,60,20,21,57,1,85,-6,50,11,28,27);
      stroke('#fff5ce',3,-5,56,21,22,52,5,78,-4);
    });
  }
  ink.setTransform(1,0,0,1,0,0);
  const cx=valley?view.x+northCols*32:canvas.width/2,cy=valley?view.y+northRows*tileRise/2:height/2;
  const vignette=ink.createRadialGradient(cx,cy,height*.26,cx,cy,(valley?northCols*64:canvas.width)*.61);
  vignette.addColorStop(0,'#10112400');vignette.addColorStop(1,'#0c0c2175');
  box(0,0,canvas.width,height,vignette);
  if(shot?.flash)box(0,0,canvas.width,height,shot.flash);
  ink.setTransform(unit,0,0,unit,view.x,view.y);
  if(target)highlight(target);
  ink.restore();
}
