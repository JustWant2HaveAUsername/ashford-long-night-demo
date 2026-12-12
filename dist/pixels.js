const canvas=document.getElementById('world');
const ink=canvas.getContext('2d');
ink.imageSmoothingEnabled=false;
const box=(x,y,w,h,c)=>{ink.fillStyle=c;ink.fillRect(x,y,w,h);};
function patches(x,y,points){for(const [dx,dy,w,h,c] of points)box(x+dx,y+dy,w,h,c);}
function tree(x,y,n=0){
  patches(x,y,[[6,12,5,6,'#493a32'],[3,14,11,3,'#304640'],[4,1,8,2,'#234738'],[1,3,14,10,'#234738'],[0,7,16,4,'#234738'],[3,2,9,8,'#416755'],[2,5,12,5,'#416755'],[5,3,6,3,n?'#678861':'#577b5a'],[4,10,9,2,'#305744']]);
}
function house(b){
  const {x:tx,y:ty,w:tw,h:th,door,kind,palette}=b;
  const x=tx*TILE,y=ty*TILE,w=tw*TILE,h=th*TILE;
  const [edge,roof,trim,wall]=palette;
  const front=y+h-18, doorX=door*TILE+3;
  box(x+4,y+7,w-2,h-3,'#455a45');
  box(x+2,front-3,w-4,22,edge);
  box(x+5,front,w-10,16,wall);
  for(let col=tx+1;col<tx+tw-1;col++){
    if(Math.abs(col-door)<1)continue;
    const wx=col*TILE+3;
    patches(wx,front,[[0,1,10,11,edge],[1,2,8,8,'#554e47'],[2,3,6,6,'#e8bf78'],[4,3,1,6,'#8d624b'],[1,10,8,2,trim]]);
  }
  if(kind==='yard'){
    box(x+2,y+10,w-4,h-29,wall);
    for(let i=8;i<h-21;i+=6)for(let j=4+(i%4)*2;j<w-7;j+=13)box(x+j,y+i,9,1,'#878f85');
    for(let i=0;i<w-8;i+=13)box(x+4+i,y+3,8,9,edge);
    box(x+3,y+11,w-6,5,edge);box(x+3,front-4,w-6,3,trim);
    box(doorX-11,y+19,30,5,'#687f86');
    box(doorX-4,y+20,16,3,'#c5c09c');
  }else{
    const gable=kind==='inn'?8:4;
    for(let i=0;i<gable;i++){
      const inset=(gable-i-1)*3;
      box(x+inset,y+i*2,w-inset*2,2,i%2?roof:trim);
    }
    box(x,y+gable*2,w,front-y-gable*2,roof);
    for(let i=y+gable*2+4;i<front;i+=5){
      box(x+1,i,w-2,1,edge);
      for(let j=x+6+i%7;j<x+w-4;j+=15)box(j,i,1,4,edge);
    }
    box(x,front-3,w,3,trim);
    if(kind==='inn')patches(x+13,y+10,[[0,-6,11,14,edge],[0,-7,11,2,wall],[3,-4,6,9,'#8d5449']]);
    if(kind==='tavern')patches(doorX-7,front-7,[[0,0,24,7,'#ddd0a1'],[0,0,4,7,roof],[8,0,4,7,roof],[16,0,4,7,roof],[0,6,24,2,edge]]);
  }
  patches(doorX,y+h-16,[[0,-2,10,17,edge],[2,0,6,14,'#795847'],[7,7,1,2,'#f0c283'],[-1,14,12,2,'#9d8b6c']]);
}
function person(x,y,coat,face='down',step=0,hero=false,role){
  const cycle=[0,1,0,-1], stride=cycle[step]??0, bob=Math.abs(stride);
  patches(x,y,[[2,13,12,3,'#343d3b']]);
  const side=face==='left'||face==='right';
  if(side){
    const direction=face==='right'?1:-1;
    patches(x,y,[[5-stride*direction,11,3,4,'#252a36'],[8+stride*direction*2,12,3,3,'#303441']]);
  }else{
    patches(x,y,[[4,11,3,4+stride,'#212630'],[9,11,3,4-stride,'#303441']]);
  }
  patches(x,y-bob,[[3,6,10,7,'#243039'],[4,7,8,5,coat],[2,8+stride,2,4,coat],[12,8-stride,2,4,coat],[5,2,6,2,'#362c31'],[4,3,8,4,'#362c31'],[5,4,6,4,face==='up'?'#574038':'#e4ae7b']]);
  if(face!=='up')box(x+(face==='left'?5:face==='right'?10:6),y+5-bob,face==='down'?4:1,1,'#513b3f');
  if(hero)patches(x,y-bob,[[4,2,8,2,'#8b534d'],[5,1,6,2,'#b06754'],[3,7,10,2,'#b97750'],[10,10,3,4,'#805a45']]);
  const model=cast[role];
  if(model)outfit(x,y-bob,model);
}
function outfit(x,y,{shape,trim,hair}){
  box(x+4,y+2,8,2,hair);
  switch(shape){
    case 'hat': patches(x,y,[[3,0,10,4,'#493746'],[1,3,14,2,trim],[3,8,9,1,trim],[7,9,2,4,trim]]);break;
    case 'hood':patches(x,y,[[4,0,8,3,hair],[3,2,2,6,hair],[11,2,2,6,hair],[4,7,2,4,trim],[11,7,2,4,trim]]);break;
    case 'helm':patches(x,y,[[4,0,8,3,trim],[3,2,10,2,trim],[4,4,2,3,hair],[10,4,2,3,hair],[4,8,8,2,trim]]);break;
    case 'sword':patches(x,y,[[3,7,3,2,trim],[10,7,3,2,trim],[9,8,1,5,'#d5c697'],[10,12,4,1,'#877251'],[12,11,1,5,'#b3bdb7']]);break;
    case 'spear':patches(x,y,[[4,8,8,2,trim],[13,1,1,14,'#866549'],[12,0,3,3,trim]]);break;
    case 'apron':patches(x,y,[[5,7,6,5,trim],[8,8,3,2,'#a89073'],[3,2,10,2,hair]]);break;
    case 'wrap':patches(x,y,[[3,2,10,2,trim],[4,10,7,1,trim]]);break;
    case 'cap':patches(x,y,[[4,1,9,3,hair],[8,3,6,1,trim],[5,7,6,2,trim]]);break;
  }
}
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
  if(shape==='sword'){rect(9,36,6,3,model.trim);rect(26,34,6,3,model.trim);}
}
function horse(x,y,frame){
  const stride=[0,2,0,-2][frame]??0;
  patches(x,y,[[1,18,22,3,'#3d473c'],[2,8,15,8,'#69483b'],[4,8,13,4,'#a17151'],[15,5,4,8,'#81573e'],[17,3,5,6,'#9e6d49'],[18,2,2,3,'#513b34'],[21,6,2,3,'#533d32'],[1,10,3,7,'#523a34'],[4+stride,14,3,6,'#624439'],[13-stride,14,3,6,'#624439'],[8,9,4,7,'#a98b52']]);
  person(x+4,y-4,cast.hero.coat,'right',0,true,'hero');
}

function prop(o){
  const x=Math.round(o.x*TILE),y=Math.round(o.y*TILE);
  switch(o.type){
    case 'npc':person(x,y,cast[o.role??o.id]?.coat??o.coat,o.face,o.frame,false,o.role??o.id);break;
    case 'horse':horse(x,y,o.frame);break;
    case 'monster':patches(x,y,[[1,13,14,3,'#40443c'],[2,7,11,6,'#675858'],[1,5,8,6,'#9b7b75'],[1,3,2,4,'#423946'],[6,2,2,5,'#423946'],[2,8,2,1,'#d39455'],[10,11,2,4,'#786260'],[5,11,2,4,'#786260']]);break;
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
    case 'window':patches(x,y,[[1,2,14,12,'#5e4038'],[2,3,12,9,'#638581'],[7,3,1,10,'#9e7358'],[2,7,12,1,'#9e7358'],[1,12,14,2,'#c49d74']]);break;
    case 'bed':patches(x,y,[[2,1,12,14,'#684638'],[3,2,10,4,'#eeeece'],[3,6,10,7,'#7d8a66'],[3,7,10,1,'#b4b486'],[3,14,2,2,'#513b32'],[11,14,2,2,'#513b32']]);break;
    case 'fire':patches(x,y,[[0,0,16,15,'#625451'],[2,2,12,10,'#3e3334'],[4,8,8,3,'#bd5740'],[6,5,4,6,'#ec8d49'],[7,8,3,3,'#f6ce71'],[1,12,14,2,'#a28c78']]);break;
    case 'markedLamp':patches(x,y,[[3,12,10,2,'#735143'],[4,5,8,7,'#d19866'],[5,3,6,2,'#77523f'],[7,6,2,1,'#563c33'],[6,7,1,1,'#563c33'],[9,7,1,1,'#563c33'],[5,8,6,1,'#563c33']]);break;
    case 'book':patches(x,y,[[0,7,16,7,'#65483b'],[1,6,14,5,'#b2885e'],[3,5,10,4,'#675744'],[4,4,8,4,'#e2c996'],[7,4,1,4,'#9a795d']]);break;
    case 'cage':patches(x,y,[[0,1,16,14,'#613e32'],[1,2,14,10,'#3d302e'],[5,8,7,4,'#b2aa91'],[6,6,4,4,'#d2c9ab'],[1,1,2,14,'#b98861'],[6,1,1,14,'#a27754'],[10,1,1,14,'#a27754'],[13,1,2,14,'#b98861'],[1,12,14,2,'#ad8059']]);break;
    case 'beast':patches(x,y,[[0,10,17,5,'#40434d'],[0,2,15,9,'#a8b4af'],[-3,5,10,7,'#dde0c5'],[-2,1,3,6,'#a8b4af'],[4,1,2,6,'#cad4c1'],[-1,7,2,1,'#a14b42'],[7,10,3,5,'#adbeb1'],[12,8,3,6,'#adbeb1'],[14,3,5,4,'#788e8e']]);break;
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
  if(area==='town')return {scale:1,x:0,y:0};
  const [l,t,w,h]=bounds[area];
  const scale=2;
  return {scale,x:(canvas.width-w*TILE*scale)/2-l*TILE*scale,y:(canvas.height-h*TILE*scale)/2-t*TILE*scale};
}
function terrain(area){
  if(area==='town'){
    for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
      const seed=(x*83+y*47+x*y*3)%37,a=x*TILE,b=y*TILE;
      const trail=(x>=15&&x<=19&&y>=2)||(y>=12&&y<=14&&x>=3&&x<=31)||(y>=8&&y<=9&&x>=14&&x<=29)||(y===6&&x>=4&&x<=15)||(y===19&&x>=4&&x<=31);
      const plaza=x>=13&&x<=21&&y>=10&&y<=14;
      if(plaza){
        box(a,b,16,16,seed%2?'#aca091':'#b4a798');box(a,b+15,16,1,'#8c857b');box(a+(y%2)*8,b,1,15,'#93897e');
      }else if(trail){
        box(a,b,16,16,seed%3===0?'#b5a181':'#bca888');
        box(a+seed%11,b+seed%13,3,1,'#a89277');box(a+12,b+3,1,1,'#e0c7a1');
      }else{
        box(a,b,16,16,seed%2===0?'#718e66':'#698660');
        box(a+seed%12,b+seed%9,2,2,'#537753');box(a+seed%9,b+13,3,1,'#87a274');
        if(seed%10===0)box(a+4,b+8,2,2,'#d5bd7a');
      }
    }
    for(let x=0;x<COLS;x++)if(x<15||x>19)tree(x*16,(x%3)*5-4,x%2);
    for(let y=1;y<ROWS;y++){tree(0,y*16,y%2);tree((COLS-1)*16,y*16,(y+1)%2);}
    for(const [x,y] of woods)tree(x*16,y*16,(x+y)%2);
    for(const b of buildings)house(b);
    for(const x of [14,20]){
      box(x*16,3*16,13,15,'#667476');box(x*16,3*16,13,3,'#a8a99a');
      box(x*16+1,3*16+10,11,2,'#48585b');
    }
  }else{
    const [l,t,w,h]=bounds[area], yard=area==='backyard', stone=area==='cellar';
    box(l*16-3,t*16-8,w*16+6,h*16+10,stone?'#565656':yard?'#5c5442':'#634c42');
    box(l*16,t*16-5,w*16,5,stone?'#757774':yard?'#9e9168':'#b39771');
    const colors=yard?['#758460','#7f8b68','#71815f']:stone?['#77756b','#807c71','#807d73']:['#9e7658','#a77f5f','#a17b5d'];
    for(let y=t;y<t+h;y++)for(let x=l;x<l+w;x++){
      box(x*16,y*16,16,16,colors[(x*7+y)%3]);
      if(!yard)box(x*16,y*16+15,16,1,stone?'#696960':'#785b49');
      box(x*16+((y%2)*8),y*16+3,6,1,yard?'#8e9970':stone?'#969083':'#b58d69');
    }
    if(!yard&&!stone){
      const ry=t+h-3, rx=l+4;
      box(rx*16,ry*16,5*16,2*16,'#815550');
      box(rx*16+3,ry*16+3,5*16-6,2*16-6,'#a36654');
      box(rx*16+6,ry*16+6,5*16-12,2*16-12,'#90604e');
    }
    if(yard){
      for(let x=l;x<l+w;x++)box(x*16,t*16-8,3,8,'#b8a078');
    }
  }
}
function highlight(o){
  const x=o.x*TILE-1,y=o.y*TILE-1,c='#ffe1a2',edge='#423429';
  for(const [a,b,dx,dy] of [[x,y,1,1],[x+17,y,-1,1],[x,y+17,1,-1],[x+17,y+17,-1,-1]]){
    box(a-1,b-1,3,3,edge);
    box(Math.min(a,a+dx*3),b,4,1,c);
    box(a,Math.min(b,b+dy*3),1,4,c);
  }
}
function drawWorld(area,state,pos,face,step,target,shot){
  const height=area==='town'?ROWS*TILE:416;
  if(canvas.height!==height)canvas.height=height;
  ink.setTransform(1,0,0,1,0,0);
  box(0,0,canvas.width,canvas.height,area==='cellar'?'#252824':'#30352b');
  const view=viewFor(area);
  ink.setTransform(view.scale,0,0,view.scale,view.x,view.y);
  terrain(area);
  const actors=activeObjects(area,state).filter(o=>!shot?.hide?.includes(o.id));
  const hero={x:pos[0],y:pos[1],hero:true};
  const layers=[...(fixtures[area]??[]),...actors,...(shot?.actors??[]),...(shot?.hideHero?[]:[hero])].sort((a,b)=>a.y-b.y);
  for(const o of layers){
    if(o.hero)person(Math.round(o.x*16),Math.round(o.y*16),'#5a745f',face,step,true,'hero');
    else if(o.w)drawFixture(o);
    else prop(o);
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
  if(target)highlight(target);
  ink.setTransform(1,0,0,1,0,0);
}
