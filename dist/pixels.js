const canvas=document.getElementById('world');
let ink=canvas.getContext('2d');
ink.imageSmoothingEnabled=false;
const box=(x,y,w,h,c)=>{ink.fillStyle=c;ink.fillRect(x,y,w,h);};
function patches(x,y,points){for(const [dx,dy,w,h,c] of points)box(x+dx,y+dy,w,h,c);}
function drawPortrait(id){
  const portrait=document.getElementById('portrait'), model=cast[id];
  portrait.hidden=!model;
  if(!model)return;
  const p=portrait.getContext('2d'), shape=model.shape;
  const rect=(x,y,w,h,c='#423a37')=>{p.fillStyle=c;p.fillRect(x,y,w,h);};
  p.clearRect(0,0,40,44);
  rect(5,35,30,9);rect(9,31,22,13);rect(16,25,9,11);rect(13,10,15,19);rect(16,7,10,5);
  if(shape==='hat'){rect(10,8,20,9);rect(5,16,31,4);rect(10,16,20,2,model.trim);}
  if(shape==='hood'){rect(10,12,5,18);rect(26,12,5,18);rect(11,8,19,7);rect(10,30,19,5,model.coat);}
  if(shape==='helm'){rect(9,10,21,8);rect(11,18,3,9);rect(28,18,3,9);rect(11,13,19,2,model.trim);}
  if(shape==='spear'){rect(33,7,2,36);rect(32,5,4,8);rect(33,2,2,4);}
  if(shape==='wrap')rect(12,14,17,3,model.trim);
  if(shape==='cap')rect(10,10,22,6);
  if(shape==='apron'){rect(14,32,3,12,model.trim);rect(24,32,3,12,model.trim);}
  rect(4,42,32,2,model.coat);
  rect(10,38,20,2,model.trim);
  if(id==='hero'||id==='stranger'){rect(8,28,23,4,accents[id]);rect(9,32,6,7,accents[id]);}
  if(id==='ron'||id==='mayor'||id==='scribe'){
    for(let i=0;i<9;i++)rect(25+i,12-i,2,4,model.trim);
  }
  if(id==='veteran'||id==='ferryman'||id==='barkeep'){rect(14,25,14,4,model.hair);rect(16,29,9,3,model.hair);}
  if(shape==='sword'){rect(9,36,6,3,model.trim);rect(26,34,6,3,model.trim);}
}
function horse(x,y,frame){
  const stride=[0,2,0,-2][frame]??0;
  patches(x,y,[[1,18,22,3,'#3d473c'],[2,8,15,8,'#69483b'],[4,8,13,4,'#a17151'],[15,5,4,8,'#81573e'],[17,3,5,6,'#9e6d49'],[18,2,2,3,'#513b34'],[21,6,2,3,'#533d32'],[1,10,3,7,'#523a34'],[4+stride,14,3,6,'#624439'],[13-stride,14,3,6,'#624439'],[8,9,4,7,'#a98b52']]);
  patches(x,y,[[6,9,11,2,'#783944'],[7,11,8,1,gold],[17,5,4,1,'#d9a570'],[18,4,1,1,dark],[13,7,5,1,'#543431']]);
  person(x+4,y-4,cast.hero.coat,'right',0,true,'hero');
}

function prop(o){
  const x=Math.round(o.x*TILE*4)/4,y=Math.round(o.y*TILE*4)/4;
  switch(o.type){
    case 'tracks':case 'post':case 'boots':case 'letter':case 'basket':case 'pot':case 'mug':curiosity(o);break;
    case 'npc':person(x,y,cast[o.role??o.id]?.coat??o.coat,o.face,o.frame,false,o.role??o.id);break;
    case 'horse':horse(x,y,o.frame);break;
    case 'monster':drawAnimal(o);break;
    case 'facade':break;
    case 'stairs':patches(x,y,[[1,1,14,14,'#523d37'],[2,2,12,3,'#d4a471'],[2,6,12,3,'#be8e60'],[2,10,12,3,'#a67756'],[1,2,1,12,'#e0bc80']]);break;
    case 'hatch':patches(x,y,[[0,2,16,12,'#5c4c3b'],[1,3,14,10,'#8b7451'],[4,3,1,10,'#685c43'],[9,3,1,10,'#685c43'],[11,8,3,2,'#c5ab73']]);break;
    case 'rack':drawFixture({type:'rack',x:o.x,y:o.y,w:1,h:1});break;
    case 'door':patches(x,y,[[3,-3,10,18,'#493a36'],[5,-2,6,15,'#705346'],[10,6,1,2,'#e7bc7b'],[1,14,14,2,'#8e7961']]);break;
    case 'exit':patches(x,y,[[0,3,16,12,'#735c4f'],[2,4,12,9,'#ba8560'],[4,6,8,5,'#a25b4b']]);break;
    case 'cart':patches(x,y,[[0,4,14,8,'#553f36'],[1,4,12,6,'#a48158'],[3,5,8,4,'#78674e'],[3,10,4,5,'#473a38'],[9,11,3,4,'#493a32'],[13,6,3,2,'#b49665']]);break;
    case 'bell':patches(x,y,[[1,1,2,14,'#655449'],[13,1,2,14,'#655449'],[1,1,14,2,'#b29971'],[6,3,4,6,'#bd9353'],[5,8,6,2,'#e6bb63'],[7,10,1,4,'#655449']]);break;
    case 'well':patches(x,y,[[1,5,14,10,'#526063'],[2,4,12,4,'#b1aea0'],[4,5,8,3,'#37464a'],[3,10,10,1,'#83817e'],[2,13,12,1,'#6b7778']]);break;
    case 'sign':patches(x,y,[[7,2,2,13,'#6f513d'],[2,3,12,6,'#ad825d'],[3,4,10,1,'#d5af78'],[4,6,6,1,'#6f513d']]);break;
    case 'window':break;
    case 'bed':patches(x,y,[[2,1,12,14,'#684638'],[3,2,10,4,'#eeeece'],[3,6,10,7,'#7d8a66'],[3,7,10,1,'#b4b486'],[3,14,2,2,'#513b32'],[11,14,2,2,'#513b32']]);break;
    case 'fire':patches(x,y,[[0,0,16,15,'#625451'],[2,2,12,10,'#3e3334'],[4,8,8,3,'#bd5740'],[6,5,4,6,'#ec8d49'],[7,8,3,3,'#f6ce71'],[1,12,14,2,'#a28c78']]);break;
    case 'markedLamp':patches(x,y,[[3,12,10,2,'#735143'],[4,5,8,7,'#d19866'],[5,3,6,2,'#77523f'],[7,6,2,1,'#563c33'],[6,7,1,1,'#563c33'],[9,7,1,1,'#563c33'],[5,8,6,1,'#563c33']]);break;
    case 'book':patches(x,y,[[0,7,16,7,'#65483b'],[1,6,14,5,'#b2885e'],[3,5,10,4,'#675744'],[4,4,8,4,'#e2c996'],[7,4,1,4,'#9a795d']]);break;
    case 'cage':patches(x,y,[[0,1,16,14,'#613e32'],[1,2,14,10,'#3d302e'],[5,8,7,4,'#b2aa91'],[6,6,4,4,'#d2c9ab'],[1,1,2,14,'#b98861'],[6,1,1,14,'#a27754'],[10,1,1,14,'#a27754'],[13,1,2,14,'#b98861'],[1,12,14,2,'#ad8059']]);break;
    case 'beast':drawAnimal(o);break;
  }
}
function drawFixture({type,x:tx,y:ty,w:tw,h:th}){
  const x=tx*TILE,y=ty*TILE,w=tw*TILE,h=th*TILE;
  if(type==='bed'){prop({type,x:tx,y:ty});return;}
  if(type==='barrel'){
    patches(x,y,[[3,2,10,13,'#67483b'],[4,3,8,10,'#a47850'],[3,5,10,2,'#585142'],[3,10,10,2,'#585142'],[6,3,1,10,'#bd925d']]);return;
  }
  if(type==='stool'){
    patches(x,y,[[4,8,2,7,'#594237'],[10,8,2,7,'#594237'],[3,5,10,6,'#7b5140'],[4,5,8,4,'#bb8d64']]);return;
  }
  if(type==='partition'){
    box(x,y,w,h,'#684943');box(x+2,y,w-4,h-4,'#b38c69');
    for(let p=4;p<h;p+=9)box(x+2,y+p,w-4,1,'#8c6957');
    box(x,y+h-3,w,3,'#835e49');return;
  }
  box(x+1,y+3,w-2,h-2,'#63473b');
  box(x+2,y+2,w-4,h-6,'#a27855');
  box(x+2,y+2,w-4,2,'#ce9e6d');
  if(type==='chest'){box(x+2,y+8,w-4,2,'#704c3c');box(x+w/2-2,y+8,4,4,'#d5b270');}
  if(type==='table'){
    box(x+4,y+5,w-8,h-10,'#ac805b');
    box(x+6,y+5,w-12,1,'#c0956a');
    if(w>=30){box(x+w/2-3,y+5,6,4,'#dfc6a0');box(x+w/2-1,y+6,3,2,'#9f6f4b');}
  }
  if(type==='shelf'||type==='bottles'||type==='rack'){
    box(x+3,y+4,w-6,h-6,'#513f38');
    for(let n=5;n<w-6;n+=6){
      if(type==='rack'){
        box(x+n,y+3,1,11,'#b4764e');box(x+n-1,y+3,3,3,'#c4c9b4');
      }else{
        const color=['#b7964c','#8b5265','#759361'][Math.floor(n/6)%3];
        box(x+n,y+7,3,5,color);box(x+n+1,y+5,1,3,color);
      }
    }
    box(x+2,y+h-3,w-4,2,'#bc9366');
  }
}
function viewFor(area){
  if(area==='town')return {scale:4,x:0,y:0};
  const [l,t,w,h]=bounds[area];
  const scale=8;
  return {scale,x:(canvas.width-w*TILE*scale)/2-l*TILE*scale,y:(canvas.height-h*TILE*scale)/2-t*TILE*scale};
}
function highlight(o){
  const x=o.x*TILE-1,y=o.y*TILE-1,c='#ffe1a2',edge='#423429';
  for(const [a,b,dx,dy] of [[x,y,1,1],[x+17,y,-1,1],[x,y+17,1,-1],[x+17,y+17,-1,-1]]){
    box(a-1,b-1,3,3,edge);
    box(Math.min(a,a+dx*3),b,4,1,c);
    box(a,Math.min(b,b+dy*3),1,4,c);
  }
}
let backdrop,previousField;
function drawWorld(area,state,pos,face,step,target,shot){
  const height=area==='town'?ROWS*TILE*4:1664;
  if(canvas.height!==height)canvas.height=height;
  ink.setTransform(1,0,0,1,0,0);
  positionCamera(area,pos,shot);
  const view=viewFor(area);
  const tile=view.scale*TILE;
  // The camera moves the canvas itself. Only the old and new hero neighbourhoods
  // need repainting while the rest of the scene is stationary.
  const previous=previousField;
  previousField=shot?null:{area,state,pos};
  const partial=previous?.area===area&&previous.state===state&&!shot&&
    Math.abs(previous.pos[0]-pos[0])+Math.abs(previous.pos[1]-pos[1])<=1;
  ink.save();
  if(partial){
    ink.beginPath();
    ink.rect(Math.floor(view.x+(pos[0]-3)*tile),Math.floor(view.y+(pos[1]-3)*tile),7*tile,7*tile);
    ink.clip();
  }
  box(0,0,canvas.width,canvas.height,area==='cellar'?'#252824':'#30352b');
  ink.setTransform(view.scale,0,0,view.scale,view.x,view.y);
  if(backdrop?.area!==area){
    const surface=document.createElement('canvas');
    surface.width=canvas.width;surface.height=height;
    const front=ink;
    ink=surface.getContext('2d');
    ink.setTransform(view.scale,0,0,view.scale,view.x,view.y);
    try{terrain(area);}finally{ink=front;}
    backdrop={area,surface};
  }
  ink.setTransform(1,0,0,1,0,0);
  ink.drawImage(backdrop.surface,0,0);
  ink.setTransform(view.scale,0,0,view.scale,view.x,view.y);
  if(area==='innUp')drawRoomDoors(pos);
  const actors=activeObjects(area,state).filter(o=>!shot?.hide?.includes(o.id));
  const hero={x:pos[0],y:pos[1],hero:true};
  const layers=[...(fixtures[area]??[]),...actors,...(shot?.actors??[]),...(shot?.hideHero?[]:[hero])].sort((a,b)=>a.y-b.y);
  for(const o of layers){
    if(partial&&(o.x>pos[0]+4||o.x+(o.w??1)<pos[0]-4||o.y>pos[1]+5||o.y+(o.h??1)<pos[1]-4))continue;
    if(o.hero)person(o.x*16,o.y*16,'#5a745f',face,step,true,'hero');
    else if(o.w){if(!['bench','planter','crate'].includes(o.type))drawFixture(o);}
    else prop(o);
    if(!o.hero&&!['npc','horse','facade','beast','monster'].includes(o.type)){furnishingDetail(o);smallDetails(o);}
  }
  if(state.phase===1||state.phase===2){
    ink.setTransform(1,0,0,1,0,0);
    box(0,0,canvas.width,canvas.height,area==='town'?'#172a5e59':'#292a5b2d');
    ink.setTransform(view.scale,0,0,view.scale,view.x,view.y);
  }
  if(shot?.slash){
    const [x,y]=shot.slash;
    patches(x*TILE,y*TILE,[[0,11,3,2,'#fbd188'],[3,8,4,3,'#fff5ce'],[7,5,4,3,'#fff5ce'],[11,2,4,3,'#ffe6a2'],[15,0,3,2,'#eaba7b']]);
  }
  if(shot?.flash){
    ink.setTransform(1,0,0,1,0,0);
    box(0,0,canvas.width,canvas.height,shot.flash);
  }
  if(area==='town'){
    for(const b of buildings)lightPool(b.door*16,(b.y+b.h)*16-10,state.phase===1||state.phase===2?32:17);
  }else{
    const [l,t,w]=bounds[area];
    for(const i of wallLamps(area,w))lightPool((l+i)*16+8,t*16,32);
    for(const o of actors)if(o.type==='fire')lightPool(o.x*16+8,o.y*16+9,43);
  }
  ink.save();
  ink.setTransform(1,0,0,1,0,0);
  const vignette=ink.createRadialGradient(canvas.width/2,height/2,height*.21,canvas.width/2,height/2,canvas.width*.61);
  vignette.addColorStop(0,'#13122700');vignette.addColorStop(1,'#13122777');
  box(0,0,canvas.width,height,vignette);
  ink.restore();
  if(target)highlight(target);
  ink.restore();
  ink.setTransform(1,0,0,1,0,0);
}
