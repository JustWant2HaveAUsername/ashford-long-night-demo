// Static surfaces are painted once per room. Paths and borders are in tile space.
// Reuse small native-size variants rather than redrawing a million blades per visit.
const grassPatches=[],pines=[];
function conifer(layers,x,y,n){
  if(relief.layer(layers,"pine"+((x+y+n)%4),x-32,y))return;
  const variant=n*3+(x+y)%3;
  pines[variant]??=surface(104,176,()=>paintPine(51,160,n,variant));
  scenery(layers,pines[variant],x-51,y-160,y);
}
function paintPine(x,y,n,variant){
  const r=rng(23+variant*107+y*71),h=105+r(41);
  at(x,y,()=>{
    ellipse(5,0,35,8,'#11162884');timber(-7,-67,15,69,'#52343a');
    for(let i=0;i<6;i++)stroke(i%2?'#69463f':'#281e30',2,0,-19,r(36)-18,r(5));
    for(let j=0;j<9;j++){
      const a=35-j*3,top=-h+Math.floor((8-j)*h/11);
      for(const s of [-1,1])for(let k=0;k<2;k++){
        const u=s*(a+r(10)-5),v=top+18+r(8);
        poly('#142031',0,top-5,u,v-5,u+4*s,v+3,u/2,v,-2*s,v+6);
        poly(n?'#1e3d43':'#1b3540',0,top-7,u,v-4,0,v+1);
        for(let l=0;l<14;l++){
          const dx=Math.round(u*r(99)/100),dy=top-4+Math.floor(Math.abs(dx/u)*20)+r(11);
          const c=(s<0?['#396358','#56765a','#668761']:['#22494a','#345b54','#284751'])[r(3)];
          stroke(c,2,dx,dy,dx+5*s,dy+2,dx+8*s,dy+6);box(dx,dy,3,1,s<0?'#a4a457':'#55806a');
        }
      }
    }
  });
}
function meadow(x,y,w,h,r){
  ink.save();ink.beginPath();ink.rect(x,y,w,h);ink.clip();
  for(let j=0;j<h;j+=128)for(let i=0;i<w;i+=128){
    const n=r(8);
    grassPatches[n]??=surface(128,128,()=>grassPatch(-16,-12,160,152,rng(5401+73*n)));
    ink.drawImage(grassPatches[n],x+i,y+j);
  }
  ink.restore();
}
function grassPatch(x,y,w,h,r){
  box(x,y,w,h,'#394f41');
  if(solidTerrain){
    for(let j=0;j<1200;j++){
      const u=x+r(w),v=y+r(h),t=r(4);
      box(u,v,3+r(10),2+r(5),['#4c67476b','#142b3669','#83975352','#1b4a4466'][t]);
      for(let i=0;i<4;i++)box(u+r(10),v+r(5),1+r(3),1,t%2?'#8aaf644a':'#0d253a76');
    }
  }
  if(relief.ready&&!solidTerrain){
    ink.save();ink.globalAlpha=.38;
    relief.stamp('lawn',x,y+256);ink.restore();
  }
  for(let j=0;j<w*h/85;j++){
    const a=x+r(w),b=y+r(h),c=['#2a4541','#526348','#475e45','#354e40'][r(4)];
    box(a,b,3+r(17),1+r(6),c);
    if(j%3)continue;
    for(let i=0;i<6;i++){
      const u=a+r(16),v=b+r(7),l=2+r(7),dx=r(7)-3;
      stroke('#203338',2,u,v,u+dx,v-l);linePixels(u,v-2,u+dx,v-l-1,['#809248','#627649','#99a565'][r(3)]);
      if(j%57===0){box(u+dx-1,v-l-3,3,2,j%2?'#f7c478':'#c096b0');box(u+dx,v-l-4,2,2,ivory);}
    }
  }
}
function roads(){
  const r=rng(909),routes=[
    [78,[17.45,-1],[17.45,8],[17.45,16],[17.45,23]],
    [44,[7.5,11.9],[7.5,12.6],[11.5,13],[16,12.7],[20,12.7],[23.6,14.55],[26.5,14.55],[26.5,13.7]],
    [36,[18,8.55],[26.5,8.55],[26.5,7.5]],
    [23,[5.5,5.8],[5.5,6.5],[11.5,6.5],[13.5,6.5],[17,8]],
    [24,[11.5,5.8],[11.5,13]],
    [23,[6.5,18.7],[6.5,19.56],[9.5,19.56],[9.5,16],[10.7,13]],
    [23,[9.5,19.56],[9.5,20.5],[13.5,20.5],[17.1,18.7]],
    [22,[11.5,19.7],[11.5,20.5]],
    [22,[18,17.5],[21.7,17.5],[22,20.5],[28.55,20.5],[30.5,19.5],[30.5,18.6]],
    [22,[21.7,17.5],[22.6,15],[24.7,14.5]], [21,[25.5,20.5],[25.5,19.8]],
    [30,[26.5,8.55],[31.5,8.65],[35.5,8.65],[40.5,8.8],[40.5,12.5],[45.5,12.5]],
    [23,[35.5,8.65],[35.5,7.8]],
    [26,[26.5,14.55],[27.5,14.55],[29,15.34],[33.5,15.15],[40.5,15],[45.5,15],[50.5,15.65],[50.5,14.7]],
    [24,[35.5,13.8],[35.5,15.1]], [24,[40.5,12.5],[40.5,19.5]],
    [27,[30.5,19.5],[37.5,19.5],[40.5,19.5],[42,20.5],[44.5,20.5],[44.5,19.8]],
    [22,[37.5,19.5],[37.5,18.7]],
    [45,[45.5,7.8],[45.5,15]]
  ];
  pave(routes,r);
  ink.save();
  ink.beginPath();ink.ellipse(1120,800,230,152,0,0,Math.PI*2);ink.clip();
  bricks(885,644,470,318,'#82716a',12);
  if(relief.ready&&!solidTerrain){
    ink.globalAlpha=.58;
    relief.field('flagstone',884,644,470,318);
  }
  ink.restore();
  plazaRings(r);
}
function pave(routes,r,block){
  // A shared mask keeps the paving continuous at junctions.
  ink.save();ink.lineJoin=ink.lineCap='round';
  for(const [delta,c] of [[11,'#202d36'],[9,'#6a6152'],[5,'#504445'],[2,'#917053']]){
    for(const [radius,...points] of routes){
      ink.beginPath();for(const [x,y] of points)ink.lineTo(x*64,y*64);
      ink.lineWidth=2*(radius+delta);ink.strokeStyle=c;ink.stroke();
    }
  }
  if(relief.ready){
    ink.save();
    ink.globalAlpha=block?.30:.76;
    // Staggered sandstone pavers, chipped edges and cool recessed joints.
    const paving=northImage('paving',256,256,()=>{
      const pick=rng(1902);
      box(0,0,256,256,'#554043');
      for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
        const x=i*32+j%2*16,y=j*16;
        const c=shade(['#927460','#9f8268','#876f61','#a38571'][pick(4)],pick(17)-8);
        rim(x+1,y+1,31,15,c,shade(c,29),shade(c,-21));
        for(let k=0;k<12;k++)box(x+2+pick(24),y+2+pick(11),1+pick(5),1,k%2?'#44262c32':'#ffedbf36');
        for(const a of [0,30])box(x+a,y+1,2,1+pick(3),'#57403c');
        if(solidTerrain){
          for(let k=0;k<42;k++){
            const a=x+2+pick(27),b=y+2+pick(11);
            box(a,b,1+pick(3),1,pick(2)?'#f6dfaa38':'#301d2c42');
          }
          for(const a of [1,29])for(const b of [1,13])box(x+a,y+b,2,2,'#593f3f');
        }
        if(!pick(4))stroke('#61433588',1,x+pick(4),y+5,x+6,y+7,x+5,y+10,x+11,y+12);
      }
    });
    ink.strokeStyle=ink.createPattern(paving,'repeat');
    for(const [radius,...points] of routes){
      ink.lineWidth=radius*1.85;ink.beginPath();
      for(const [x,y] of points)ink.lineTo(x*64,y*64);
      ink.stroke();
    }
    ink.restore();
  }
  for(const [radius,...points] of routes){
    for(let n=1;n<points.length;n++){
      const [x,y]=points[n-1],[X,Y]=points[n],l=Math.hypot(X-x,Y-y);
      if(block){
        const [left,top]=block;
        if(Math.min(x,X)>left+10||Math.max(x,X)<left-2||Math.min(y,Y)>top+10||Math.max(y,Y)<top-2)continue;
        r=rng(Math.round(31*x+97*y+413*Y+53*X));
      }
      for(let j=0;j<l*radius*2.9;j++){
        const f=r(1000)/1000,z=(r(201)-100)*radius/100;
        const a=Math.round(64*(x+(X-x)*f)+(Y-y)*z/l),b=Math.round(64*(y+(Y-y)*f)-(X-x)*z/l);
        const c=['#694e44','#c09669','#aa825b','#805f4e'][r(4)];
        if(j%11===0&&block)rim(a-5,b-3,9+r(13),5+r(5),shade('#96745b',r(28)-14),'#c4a07a','#684e42');
        else box(a,b,r(7)+1,r(2)+1,block?c:c+'66');
      }
    }
  }
  ink.restore();
}
function plazaRings(r){
  for(const radius of [83,215]){
    const n=radius===83?34:84;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n;
      const point=(angle,d)=>[Math.round(1120+d*Math.cos(angle)),Math.round(800+.65*d*Math.sin(angle))];
      const b=a+6.1/n;
      poly(shade('#b09476',r(22)-11),...point(a,radius),...point(b,radius),...point(b,radius+13),...point(a,radius+13));
      stroke('#56414a',1,...point(a,radius),...point(b,radius));
    }
  }
}
function townGround(layers){
  const r=rng(830);
  meadow(0,0,COLS*64,ROWS*64,r);roads();
  for(let i=0;i<COLS;i++)if(i<15||i>19)conifer(layers,i*64+27,65+r(35),i%2);
  for(let j=1;j<23;j++)for(const x of [21,COLS*64-25])conifer(layers,x,j*64+36,j%2);
  for(const [x,y] of woods){
    if(y===3&&[14,20].includes(x)){
      if(relief.layer(layers,"tower",x*64,(y+1)*64))continue;
      const tower=surface(80,135,()=>{
        bricks(8,12,64,119,'#676275',13);
        for(let i=0;i<4;i++)rim(8+16*i,0,12,15,iron);
        lamp(40,65);
      });
      scenery(layers,tower,x*64-8,y*64-70,(y+1)*64);
    }else conifer(layers,x*64+31,y*64+51,(x+y)%2);
  }
  // Low roadside planting, below the feet layer. It never occupies a walkable tile.
  const seed=rng(742);
  for(const [col,row,n] of [[4.4,12.3,6],[8.6,12.27,5],[4.3,14.06,9],[14,11.3,6],
    [20.1,11.15,6],[14.3,14.7,6],[20.3,14.96,4],[23.25,14.18,6],[27.94,14.21,7],
    [33.3,14.2,8],[35.8,14.18,7],[4,6.14,3],[24,8.23,4],[28.2,8.23,5]]){
    for(let i=0;i<n;i++){
      const x=Math.round(col*64)+i*14,y=Math.round(row*64)+seed(5);
      if(solidTerrain){layers.push({solid:'sprig',x,y,depth:row});continue;}
      ellipse(x,y,13,7,'#171d2dbb');
      for(let j=0;j<9;j++){
        const a=x+seed(20)-10,b=y-5-seed(10);
        poly(j%2?'#1c3c38':'#426544',x,y,a-3,b+1,a+2,b,a+4,b+4);
        linePixels(a,b,a+2,b+2,j%2?'#679966':'#9aa449');
        if(j%3===0){
          ellipse(a,b-2,3,3,i%2?'#a54048':'#b07938');
          box(a-2,b-4,4,2,i%2?'#f57665':'#ffcf74');box(a-1,b-3,2,1,ivory);
        }
      }
    }
  }
  for(const b of buildings){
    if(b.kind==='manor')manorCourt(b);
    const x=b.x*64-12,y=b.y*64-48,base=(b.y+b.h)*64;
    if(relief.layer(layers,'house'+buildings.indexOf(b),b.x*64,base)){
      box(b.x*64+4,base-29,b.w*64+10,34,'#150e205e');
      continue;
    }
    const image=surface(b.w*64+24,b.h*64+64,()=>{
      ink.translate(-x,-y);
      if(b.kind==='manor')manorExterior(b);
      else house(b);
    });
    scenery(layers,image,x,y,base);
  }
  for(const [x,y,w] of [[4,2,4],[24,2,6],[4,14,3],[24,15,4],[12,15,2],[29,9,1],[33,3,4],[35,9,4],[49,10,3],[48,17,2]]){
    at(x*64,y*64,()=>{
      for(let k=0;k<2;k++)for(let i=2;i<w*64;i+=15){
        const v=20+k*19+r(5);
        if(solidTerrain){layers.push({solid:k?'sprig':'fern',x:x*64+i,y:y*64+v,depth:y+1});continue;}
        ellipse(i,v+3,10,5,'#292634');
        for(let j=0;j<12;j++){
          const a=i-10+r(21),b=v-r(10);
          stroke(j%2?'#738945':'#46693d',3,i,v,a,b);box(a,b,3,1,'#bbc466');
        }
        if(r(3))ellipse(i+3,v-6,3,2,k?'#d47042':'#eab858');
      }
    });
  }
}
function carpet(x,y,w,h,c){
  at(x,y,()=>{
    box(-3,-3,w+6,h+6,'#291928');box(0,0,w,h,c);
    for(let i=1;i<h;i+=4)box(0,i,w,1,'#261d3433');
    for(let i=0;i<w;i+=5)for(const j of [-5,h])box(i,j,2,5,'#aa8a64');
    for(const d of [3,7,15]){
      const z=d===7?'#c88a50':'#925850';
      for(const j of [d,h-d])box(d,j,w-2*d,2,z);
      for(const i of [d,w-d])box(i,d,2,h-2*d,z);
    }
    for(let i=28;i<w-16;i+=24)for(const j of [11,h-10])poly('#e6aa6b',i-4,j,i,j-4,i+4,j,i,j+4);
    const reach=Math.min(2,Math.floor((w/2-30)/40))*40;
    for(let i=w/2-reach;i<=w/2+reach;i+=40)for(const d of [19,12,7]){
      const y=h/2;stroke(d===12?'#c59463':'#925554',2,i-d,y,i,y-d,i+d,y,i,y+d,i-d,y);
    }
  });
}
function roomGround(room){
  const [l,t,cols,rows]=bounds[room],w=cols*64,h=rows*64,r=rng(322+room.length);
  const grand=room==='manor'||room==='manorUp';
  const stone=room==='cellar'||room==='vault',yard=room==='backyard',up=room==='innUp';
  at(l*64,t*64,()=>{
    if(!solidTerrain)bricks(-19,-64,w+38,h+78,stone?'#404150':'#50404b');
    if(!solidTerrain)bricks(-9,-63,w+18,94,stone?'#494755':yard?'#767174':'#70515a',13);
    ink.save();ink.beginPath();ink.rect(0,0,w,h);ink.clip();
    if(grand){
      for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){
        const c=shade((x+y)%64?'#827381':'#625973',r(10)-5);
        rim(x,y,32,32,c,shade(c,16));box(x,y,3,3,gold);
        for(let i=0;i<3;i++)box(x+r(22),y+r(30),r(9),1,'#eadac928');
      }
      if(room==='manor'){
        carpet(w/2-91,68,182,h-68,'#872640');
        for(const x of [45,w-339])carpet(x,174,294,230,'#422d56');
      }else{
        carpet(54,73,284,261,'#762043');carpet(476,182,316,291,'#43274b');
      }
    }else if(stone&&relief.ready&&!solidTerrain)relief.field('flagstone',0,0,w,h);
    else if(stone)bricks(0,0,w,h,'#494957',17);
    else if(yard){
      meadow(0,0,w,h,r);bricks(120,166,646,298,'#796d65',18);
      bricks(197,464,58,h-464,'#78665c',16);
    }else{
      box(0,0,w,h,'#271c2a');
      if(relief.ready&&!solidTerrain)relief.field('floor',0,0,w,h);
      else for(let y=0;y<h;y+=16){
        for(let x=0;x<w;){
          const width=Math.min(w-x,64+r(116)),c=shade(room==='yard'?'#67494a':'#744b40',r(18)-9);
          timber(x,y,width+1,17,c);
          box(x,y,width+1,17,'#40202c38');
          for(const a of [x+4,x+width-6])for(const j of [4,11])box(a,y+j,2,2,'#392634');
          x+=width;
        }
      }
      const color=room==='tavern'?'#205053':room==='yard'?'#353852':up?'#643244':'#742f41';
      if(room==='warehouse'){for(const a of [402,486])box(a,35,6,h-40,'#331c2455');}
      else if(up)carpet(112,370,652,61,color);
      else if(room.startsWith('home'))carpet(173,282,272,117,color);
      else carpet(245,h-222,w-480,128,color);
    }
    ink.restore();
    if(solidTerrain){
      const edge=ink.createLinearGradient(0,0,0,h);
      for(const [k,c] of [[0,'#160e2399'],[.21,'#19162b20'],[.7,'#14122a0a'],[1,'#0f0e2166']])edge.addColorStop(k,c);
      box(0,0,w,h,edge);
      return;
    }
    for(let i=0;i<cols;i++){
      const x=i*64;
      if(relief.ready){
        const key=relief.wall(room,i);
        relief.stamp(key,x,6);
        if(key==='wallTorch')radiance(x+32,-24,120,'#ffaa4c66');
        continue;
      }
      const occupied=fixtures[room].some(f=>f.y===t&&l+i>=f.x&&l+i<f.x+f.w&&['shelf','keys','bottles','rack','fire','linen','partition'].includes(f.type));
      if(occupied)continue;
      if(!stone&&!yard){
        timber(x-4,-64,9,68,'#4f3135');
        if(up&&l+i>=22)continue;
        if(i%3===1){
          windowArt(x+32,-4,true);
          if(grand){
            rim(x+1,-63,62,5,'#aa6b38',ivory);
            for(const s of [-1,1]){
              const a=x+32+s*30;
              poly('#781d3d',a,-58,a-16*s,-58,a-5*s,-16,a-14*s,26,a,24);
              stroke('#ad4056',3,a-10*s,-57,a-4*s,-16,a-9*s,18);
              rim(a-(s>0?10:0),-18,11,5,'#b57c4b',ivory);
            }
          }
        }
      }
      if(i%3===0){lamp(x+32,-27);radiance(x+32,0,122,'#ff98203b');}
    }
    for(const a of [0,w-10])timber(a,0,10,h,'#452d37');
    for(let a=0;a<cols;a++){
      if(scenes[room].some(o=>o.type==='exit'&&o.y===t+rows-1&&o.x===l+a))continue;
      timber(a*64,h-5,65,14,'#58363b');
    }
    const glancing=ink.createLinearGradient(0,0,0,h);
    for(const [f,c] of [[0,'#0e0c2660'],[.38,'#17102b03'],[1,'#13112b55']])glancing.addColorStop(f,c);
    box(0,0,w,h,glancing);
    if(!yard){
      for(const o of fixtures[room]){
        if(o.type==='table'||o.type==='counter')radiance((o.x-l)*64+27,(o.y-t)*64,140,'#ff943124');
      }
      for(let j=0;j<2;j++){
        const a=j?w:0;
        const g=ink.createLinearGradient(a,0,a+(j?-1:1)*100,0);
        g.addColorStop(0,'#17102b62');g.addColorStop(1,'#120d2400');box(j?w-100:0,0,100,h,g);
      }
    }
    for(const o of scenes[room])if(o.type==='fire')radiance((o.x-l)*64+32,(o.y-t)*64+16,178,'#ff8c2890');
  });
}
function terrain(room,layers){
  if(room==='town')townGround(layers);
  else if(isWild(room))wildGround(room,layers);
  else if(tentSites[room])tentGround(room);
  else roomGround(room);
}
