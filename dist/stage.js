// Perspective stage. X and Y are the unzoomed 64 × 56 ground coordinates,
// Z is the height above the floor in projected artwork pixels.
const stage=(()=>{
  const screen=$('stage');
  let renderer,unavailable=false;
  function hide(){glintKey='';screen.hidden=true;$('brackets').hidden=true;canvas.style.opacity='';}
  function refresh(){
    if(!onTitle&&$('credits').hidden){
      if(cinematic&&shot)frameShot();
      else if(!cinematic)drawField();
    }
  }
  screen.addEventListener('webglcontextlost',e=>{
    e.preventDefault();renderer=null;unavailable=true;hide();previousField=null;refresh();
  });
  screen.addEventListener('webglcontextrestored',()=>{unavailable=false;refresh()});
  function present(scene){
    if(unavailable||!relief.ready)return false;
    try{
      renderer??=createStage(screen);
      renderer(scene);
      screen.hidden=false;canvas.style.opacity='0';
      return true;
    }catch(error){
      console.warn('Switching to the canvas map',error);
      unavailable=true;hide();glintKey='';previousField=null;
      return false;
    }
  }
  return {present,hide,refresh,get visible(){return !screen.hidden}};
})();

function createStage(screen){
  const g=screen.getContext('webgl2',{antialias:false,alpha:false,depth:false,premultipliedAlpha:false});
  if(!g||g.getParameter(g.MAX_TEXTURE_SIZE)<4096)throw Error('WebGL 2 textures unavailable');
  function program(vertex,fragment){
    const p=g.createProgram();
    for(const [kind,code] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
      const shader=g.createShader(kind);
      g.shaderSource(shader,code);g.compileShader(shader);
      if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
      g.attachShader(p,shader);g.deleteShader(shader);
    }
    g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
    const locations={};
    return {use:()=>g.useProgram(p),at:name=>locations[name]??=g.getUniformLocation(p,name)};
  }
  const scene=program(optics.vertex,optics.fragment),blur=program(optics.screen,optics.soften),
    grade=program(optics.screen,optics.finish);
  const buffer=g.createBuffer(),vao=g.createVertexArray();
  g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);
  let offset=0;
  for(const [i,n] of [3,2,4,1].entries()){
    g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,40,offset);offset+=4*n;
  }
  g.bindVertexArray(null);
  const textures=new Map(),targets=[];
  function allocate(){
    const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    for(const mode of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,mode,g.LINEAR);
    for(const side of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,side,g.CLAMP_TO_EDGE);
    return t;
  }
  function texture(image){
    let entry=textures.get(image);
    if(!entry){
      entry={id:allocate()};
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);
      textures.set(image,entry);
    }
    entry.used=tick;
    return entry.id;
  }
  function resize(w,h){
    if(screen.width===w&&screen.height===h&&targets.length)return;
    screen.width=w;screen.height=h;
    for(const t of targets){g.deleteFramebuffer(t.fb);g.deleteTexture(t.id);}
    targets.length=0;
    for(const scale of [1,3,3]){
      const id=allocate(),fb=g.createFramebuffer(),width=Math.ceil(w/scale),height=Math.ceil(h/scale);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,width,height,0,g.RGBA,g.UNSIGNED_BYTE,null);
      g.bindFramebuffer(g.FRAMEBUFFER,fb);
      g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,id,0);
      if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('scene buffer');
      targets.push({fb,id,width,height});
    }
  }
  function target(t){
    g.bindFramebuffer(g.FRAMEBUFFER,t?.fb??null);g.viewport(0,0,t?.width??screen.width,t?.height??screen.height);
  }
  let tick=0,vertices=new Float32Array(60*1024),length=0,batches=[];
  const white=[1,1,1,1],atlas=relief.sheet;
  // Mode IDs shared with optics.fragment: floor 0, opaque scenery 1,
  // shadow 2, light pool 3, actor 4, luminous fixture 5, effects 6.
  // Submit the ground and depth-sorted scenery as consecutive texture batches.
  function quad(image,mode,tint,rect,a,b,c,d,add=false){
    const [x,y,w,h]=rect;
    const u=x/image.width,v=y/image.height,U=(x+w)/image.width,V=(y+h)/image.height;
    const prev=batches.at(-1);
    if(!prev||prev.image!==image||prev.add!==add)batches.push({image,add,start:length/10});
    if(length+60>vertices.length){
      const next=new Float32Array(vertices.length*2);next.set(vertices);vertices=next;
    }
    function vertex(p,s,t){
      vertices[length++]=p[0];vertices[length++]=p[1];vertices[length++]=p[2];
      vertices[length++]=s;vertices[length++]=t;
      for(let j=0;j<4;j++)vertices[length++]=tint[j];
      vertices[length++]=mode;
    }
    vertex(a,u,v);vertex(b,U,v);vertex(c,U,V);vertex(a,u,v);vertex(c,U,V);vertex(d,u,V);
  }
  function floor(image,x,y,w,h){
    quad(image,0,white,[0,0,image.width,image.height],[x,y,0],[x+w,y,0],[x+w,y+h,0],[x,y+h,0]);
  }
  function pool(x,y,z,rx,ry,color,vertical=false){
    const point=(s,t)=>vertical?[x+s*rx,y,z-t*ry]:[x+s*rx,y+t*ry,z];
    quad(atlas,3,color,[0,0,atlas.width,atlas.height],point(-1,-1),point(1,-1),point(1,1),point(-1,1),color[0]>.5);
  }
  function render(camera,sky,inside,lamps,people,flash){
    const {x,y,zoom,pitch,width,height,focus,project,distance}=camera;
    const ratio=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1600000/(width*height)));
    resize(Math.round(width*ratio),Math.round(height*ratio));
    target(targets[0]);
    g.clearColor(.062,.052,.098,1);g.clear(g.COLOR_BUFFER_BIT);
    scene.use();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);
    g.bufferData(g.ARRAY_BUFFER,vertices.subarray(0,length),g.STREAM_DRAW);
    g.uniform4f(scene.at('camera'),x,y,zoom,2/height);
    g.uniform3f(scene.at('lens'),pitch,1/distance,2/width);
    g.uniform3fv(scene.at('sun'),sky.sun);
    g.uniform3fv(scene.at('mist'),sky.mist);
    const weather=[sky.gold,sky.night,+inside,sky.lamps];
    g.uniform4fv(scene.at('weather'),weather);
    g.uniform1i(scene.at('count'),lamps.length);
    if(lamps.length)g.uniform3fv(scene.at('lamps[0]'),lamps.flat());
    const cuts=new Float32Array(16);
    people.slice(0,4).forEach(({x,y},i)=>{
      const p=project(x,y,57);
      cuts.set([p.x*ratio,(height-p.y)*ratio,y,p.scale*ratio*74],4*i);
    });
    g.uniform4fv(scene.at('subject[0]'),cuts);
    g.enable(g.BLEND);
    for(let i=0;i<batches.length;i++){
      const {image,start,add}=batches[i];
      g.blendFunc(g.SRC_ALPHA,add?g.ONE:g.ONE_MINUS_SRC_ALPHA);
      g.bindTexture(g.TEXTURE_2D,texture(image));
      g.drawArrays(g.TRIANGLES,start,(batches[i+1]?.start??length/10)-start);
    }
    batches=[];length=0;
    g.disable(g.BLEND);g.bindVertexArray(null);
    blur.use();
    for(let i=0;i<2;i++){
      target(targets[i+1]);g.bindTexture(g.TEXTURE_2D,targets[i].id);
      g.uniform2f(blur.at('stepUV'),i?0:2.7/screen.width,i?2.7/screen.height:0);
      g.drawArrays(g.TRIANGLES,0,3);
    }
    target(null);grade.use();
    g.bindTexture(g.TEXTURE_2D,targets[0].id);
    g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,targets[2].id);g.activeTexture(g.TEXTURE0);
    g.uniform1i(grade.at('soft'),1);
    g.uniform2f(grade.at('focus'),focus.x/width,1-focus.y/height);
    g.uniform1f(grade.at('origin'),x/1740);
    g.uniform4fv(grade.at('weather'),weather);g.uniform3fv(grade.at('mist'),sky.mist);
    g.uniform4fv(grade.at('flash'),flash?flash.slice(1).match(/../g).map(c=>parseInt(c,16)/255):[0,0,0,0]);
    g.drawArrays(g.TRIANGLES,0,3);
    for(const [image,entry] of textures){
      if(entry.used===tick||image===atlas||image===townBackdrop?.image)continue;
      if(!image.width||image.width>1024||tick-entry.used>24||textures.size>96){
        textures.delete(image);g.deleteTexture(entry.id);
      }
    }
    tick++;
  }
  const lightPost=surface(56,126,()=>{
    ellipse(28,118,12,5,dark);rim(20,104,16,15,'#494258');
    timber(24,29,8,79,'#402a35');
    for(const y of [31,37,88,101,112])rim(21,y,14,4,'#bb7445',gold,'#432936');
    lamp(28,21);rim(26,1,4,8,'#9b6642',ivory,dark);
  });
  const approach=surface(320,512,()=>{
    meadow(0,0,320,512,rng(1449));
    for(let i=0;i<512;i+=10){
      const w=76+Math.round(13*Math.sin(i/60));
      bricks(160-w,i,w*2,10,'#826d62',10,i+96);
    }
  });
  const side=surface(160,128,()=>{
    bricks(0,0,160,128,'#705865',10);
    for(let x=0;x<=150;x+=30)timber(x,0,10,128,'#502d35');
    for(let y=0;y<122;y+=54)timber(0,y,160,9);
  });
  const arc=surface(112,80,()=>{
    at(12,10,()=>{
      poly('#e29141',-8,60,20,21,57,1,85,-6,50,11,28,27);
      stroke('#fff5ce',3,-5,56,21,22,52,5,78,-4);
    });
  });
  function sprite(o,room){
    const actor=o.type==='npc',animal=o.type==='beast'||o.type==='monster';
    const role=o.role??o.id;
    const key=actor||animal?[animal?o.type:role,o.face||'down',o.frame||0].join(':'):[room,o.type,o.x,o.y].join(':');
    const dynamic=actor&&(gesture?.role===role||gesture?.reply===role||o.reach);
    const w=(o.w||1)*64,h=(o.h||1)*64;
    if(!dynamic&&sprites.has(key))return sprites.get(key);
    const pad=animal?68:32;
    const image=surface(w+pad*2,h+144,()=>at(pad,112,()=>{
      if(actor)person(0,0,o.coat,o.face,o.frame,role==='hero',role,o.reach);
      else if(animal)at(0,8,()=>drawAnimal({...o,x:0,y:0}));
      else drawProp(o,room);
    }));
    if(!dynamic)sprites.set(key,image);
    return image;
  }
  const posts=[[3.54,12.44],[11.25,12.05],[9.79,14.82],[15.62,10.23],[19.48,10.23],
    [15.36,15.32],[20.72,15.31],[22.48,14.44],[30.65,14.39],
    [33.36,8.12],[39.56,13.66],[44.39,9.74],[46.61,9.74],[13.9,19.7],[22.14,19.9],[32.4,18.6],[48.3,18.7]];
  return function draw({room,state,pos,shot,actors,target:selection,layers,view}){
    const outdoor=room==='town'||room==='north'||isWild(room);
    const inside=!outdoor&&room!=='backyard';
    const camera=stageCamera(room,pos,shot,outdoor),sky=skyAt(state);
    const {project,x:cx,y:cy,width,height}=camera;
    const items=[],people=[],lights=[];
    const field=$('drift');
    if(!field.childElementCount){
      const roll=rng(882);
      for(let i=0;i<38;i++){
        const mote=document.createElement('i');
        mote.style.cssText='left:'+roll(100)+'%;top:'+roll(100)+'%;animation-delay:-'+roll(70)+'s;animation-duration:'+(9+roll(12))+'s';
        field.append(mote);
      }
    }
    field.hidden=!outdoor||motionPreference.matches;
    field.classList.toggle('cool',sky.night>.48);
    field.style.transform='translate('+(-cx*.035)+'px,'+(-cy*.037)+'px)';
    const addLight=(x,y,z,strength=1,r=72)=>{
      const p=project(x,y,z);
      if(p.x<-245||p.x>width+245||p.y<-245||p.y>height+245)return;
      lights.push({x,y,z,strength,r,dist:Math.hypot(x-cx,y-cy)});
    };
    function add(key,x,y,dx=0,dy=0,image=null,mode=1,obj=null){
      const rect=key?blenderFrames[key]:[0,0,image.width,image.height,dx,dy];
      const [,,w,h,l,t]=rect;
      const p=project(x+l+w/2,y,-t);
      const margin=220*p.scale;
      if(p.x+(w*.5)*p.scale<-margin||p.x-w*.5*p.scale>width+margin||p.y>height+margin||p.y+h*p.scale<-margin)return;
      items.push({image:image||atlas,key,x,y,rect,mode,obj});
    }
    if(room==='north'){
      drawNorthernWindow(view,null,(image,x,y)=>floor(image,x,y,512,8*tileRise));
      const ferry=travel.ferry(state);
      const quay=ferry!=null?groundY(ferry):pos[0]>=33&&pos[1]<=11?12*tileRise+78:22*tileRise-79;
      add('boat',36*64,quay+14);
    }else{
      const unit=view.scale/4;
      floor(backdrop.image,-view.x/unit,-view.y/unit,backdrop.image.width/unit,backdrop.image.height/unit);
    }
    // Continue the treeline into the distance when the camera reaches the perimeter.
    if(outdoor){
      const cols=room==='north'?northCols:room==='town'?COLS:24;
      const rows=room==='north'?northRows:room==='town'?ROWS:22;
      if(room==='town'&&cy<900)floor(approach,15*64,-512,320,512);
      const pine=(i,j)=>add('pine'+((i*47+j*19)&3),i*64+((i*19+j*31)&15),j*tileRise);
      if(cy<900)for(let j=-8;j<=0;j++)for(let i=-3;i<cols+3;i++){
        if(room==='town'&&i>=16&&i<=18)continue;
        pine(i,j);
      }
      if(cy>rows*tileRise-600){
        if(room==='north'||room==='town')floor(approach,15*64,rows*tileRise,320,512);
        for(let j=rows+1;j<=rows+9;j++)for(let i=0;i<cols;i++){
          if((room==='town'||room==='north')&&i>=16&&i<=18)continue;
          pine(i,j);
        }
      }
      for(let j=1;j<=rows+1;j++)for(const i of [-3,-2,-1,cols,cols+1,cols+2])pine(i,j);
    }
    for(const l of backdrop.layers){
      const base=l.depth*tileRise,rect=blenderFrames[l.key];
      const y=l.y-l.depth*64;
      if(rect)add(l.key,l.x-rect[4],base+y-rect[5],0,0,null,/^house|^tower|^watch|^tent|^teal|^pavilion|^warehouse|^outpost|^firepit/.test(l.key)?5:1);
      else add(null,l.x,base,0,y,l.image);
    }
    if(room==='north'&&cy>650&&cy<1640){
      for(const a of [16.16,18.84])for(const b of [18,21,24])addLight(a*64,b*tileRise,17,.52,71);
    }
    if(room==='town'){
      for(const [a,b] of posts){
        add(null,a*64,b*tileRise,-28,-118,lightPost,5);
        addLight(a*64,b*tileRise,97,1.18,116);
      }
      for(const b of buildings){
        const x=b.door*64+32,y=(b.y+b.h)*tileRise;
        addLight(x-38,y,58,.85,76);
        if(!b.kind||['manor','home_patron','home_well'].includes(b.kind))addLight(x+38,y,58,.85,76);
        for(let i=0;i<b.w;i++){
          const col=b.x+i;
          if(col===b.door||col===b.door+1||b.kind==='yard'&&(!i||i===b.w-1))continue;
          addLight(col*64+32,y,55,.37,63);
        }
      }
    }
    if(room==='innUp')for(const a of [13,16,21]){
      if(Math.abs(pos[0]-a)<1.12&&Math.abs(pos[1]-10)<1.65)continue;
      add('door',a*64,11*tileRise);
    }
    if(inside&&!tentSites[room]){
      const [l,t,w]=bounds[room];
      for(let i=0;i<w;i++){
        const key=relief.wall(room,i);
        if(key==='wallTorch')addLight((l+i+.5)*64,t*tileRise,35,.92,85);
      }
    }
    for(const o of layers){
      const x=o.x*64,y=(o.y+(o.h||1))*tileRise;
      if(o.key){
        add(o.key,x,y,0,0,null,5);
        if(o.key==='gate'||o.key==='sealed')for(const a of [32,288])addLight(x+a,y,48);
        continue;
      }
      if(o.type==='facade'||o.type==='branch')continue;
      const npc=o.type==='npc',living=npc||o.type==='beast'||o.type==='monster';
      if(npc&&((o.role??o.id)==='hero'||Math.hypot(o.x-pos[0],o.y-pos[1])<1.6))people.push({x:x+32,y});
      if(o.image){add(null,x,y,0,-o.image.height,o.image);continue;}
      const key=relief.prop(o,room);
      const lit=['standardLight','fire','markedLamp','window'].includes(o.type);
      if(!living&&blenderFrames[key])add(key,x,y-4,0,0,null,lit?5:1,o);
      else{
        const p=project(x+32,y,0);
        if(p.x<-250||p.x>width+250||p.y<-200||p.y>height+400)continue;
        const image=sprite(o,room);
        add(null,x,y,((o.w||1)*64-image.width)/2,-image.height+32,image,living?4:1,o);
      }
      if(lit)addLight(x+32,y,o.type==='fire'?27:81,o.type==='fire'?1.7:.95,104);
      if(o.type==='counter'&&room==='inn')for(const i of [25,229])addLight(x+i,y,78,.85,65);
    }
    for(const {key,x,y} of items){
      if(key==='tower')addLight(x+32,y,42,.8);
      if(key==='firepit')addLight(x+32,y,29,2,132);
      if(key==='watch')addLight(x+64,y,89);
      if(key==='outpost')addLight(x+122,y,58,.72);
      if(key==='tent'||key==='pavilion'||key==='teal'){
        const big=key==='pavilion';
        for(const s of [-1,1])addLight(x+(big?160:96)+s*(big?125:63),y,44);
      }
    }
    const ambientLamp=inside?.7:sky.lamps;
    sky.lamps=ambientLamp;
    const night=sky.night;
    // A projected silhouette falls on the paving, then a short contact shadow pins the feet.
    for(const {image,x,y,rect,key,mode,obj} of items){
      if(['tracks','exit','window','passage','partition'].includes(obj?.type)||key==='door')continue;
      const [,,w,h,l,t]=rect;
      const actor=mode===4,house=key?.startsWith('house');
      const a=x+l,b=a+w;
      const shadow=inside?.22:sky.cast*(actor?.72:.54);
      const cast=(X,H)=>[X+H*shadow,y+H*(inside?.11:house?.15:.31),0];
      quad(image,2,[.034,.024,.102,inside?.26:.42-night*.16],rect,cast(a,-t),cast(b,-t),cast(b,-t-h),cast(a,-t-h));
      pool((a+b)*.5,y+Math.min(-6,t+h-4),0,actor?43:w*.74,actor?15:Math.min(45,w*.38),[.03,.02,.07,.69]);
    }
    for(const l of lights)pool(l.x,l.y+10,0,l.r*1.4,l.r*.96,[1,.51,.17,.13*l.strength*ambientLamp]);
    // Put luminous air at the depth of its source so nearer roofs, trees
    // and actors occlude it. A distant lamp must never shine through a roof.
    for(const light of lights)items.push({light,y:light.y+.05});
    items.sort((a,b)=>a.y-b.y);
    for(const {image,x,y,rect,key,mode,light} of items){
      if(light){
        const {x,y,z,strength,r}=light,a=ambientLamp*strength;
        pool(x,y,z,r,r,[1,.49,.14,.17*a],true);
        pool(x,y,z,r*.36,r*.36,[1,.59,.2,.29*a],true);
        if(strength>.7)pool(x,y,z,10,13,[1,.88,.42,.42*a],true);
        continue;
      }
      const [u,v,w,h,l,t]=rect;
      const a=x+l,b=a+w,top=-t,bottom=-t-h;
      const house=key?.startsWith('house')?buildings[Number(key.slice(5))]:null;
      if(house||['barn','warehouse','outpost'].includes(key)){
        const e=({inn:190,manor:211,yard:167,tavern:132})[house?.kind]||119;
        const run=(top-e)*.93,back=y-run;
        const edge=cx<x?x+4:x+(house?house.w*64:w-20)-4;
        if(cx<x||cx>b){
          quad(side,1,[.64,.66,.78,1],[0,0,160,128],[edge,back,e],[edge,y,e],[edge,y,0],[edge,back,0]);
        }
        // The upper plane recedes into the lot. Its front edge shares exactly
        // the same two coordinates as the timber wall, including during pans.
        const peak=top-run*.53;
        quad(image,mode,white,[u,v,w,top-e],[a,back,peak],[b,back,peak],[b,y,e],[a,y,e]);
        quad(image,mode,white,[u,v+top-e,w,e-bottom],[a,y,e],[b,y,e],[b,y,bottom],[a,y,bottom]);
      }else quad(image,mode,white,rect,[a,y,top],[b,y,top],[b,y,bottom],[a,y,bottom]);
    }
    if(shot?.slash){
      const x=shot.slash[0]*64-12,y=(shot.slash[1]+1)*tileRise;
      quad(arc,6,white,[0,0,112,80],[x,y,74],[x+112,y,74],[x+112,y,-6],[x,y,-6]);
    }
    const sources=lights.sort((a,b)=>a.dist/a.strength-b.dist/b.strength).slice(0,12).map(l=>[l.x,l.y,l.strength]);
    render(camera,sky,inside,sources,people,shot?.flash);
    placeGlints(camera,actors,selection,shot);
  };
}
// Shared projection for the shader, speech, highlights and accessibility markers.
function stageCamera(room,pos,shot,outdoor){
  const width=innerWidth,height=innerHeight;
  const {tile,left,top}=lastCamera;
  const pitch=outdoor?.78:.93;
  const distance=height*(outdoor?2.85:5.5);
  let zoom=tile/64*(outdoor?.92:1);
  if(outdoor&&!shot?.hideHero){
    if(room==='town'&&width>height){
      const manor=buildings.find(b=>b.kind==='manor');
      const approach=Math.max(0,1-Math.abs(pos[1]-manor.y-manor.h)/4)*Math.max(0,1-Math.abs(pos[0]-manor.door)/7);
      zoom*=1-.105*approach;
    }
    zoom=Math.max(zoom,height/(19*tileRise*pitch),width/(19*64));
  }
  let x=(width/2-left)*64/tile,y=(height/2-top)*64/tile;
  if(outdoor&&!shot?.hideHero){
    const cols=room==='town'?COLS:room==='north'?northCols:24;
    const rows=room==='town'?ROWS:room==='north'?northRows:22;
    const w=width/(2*zoom)*1.14,h=height/(2*zoom*pitch);
    const lift=Math.max(0,(pos[1]+.5)*tileRise-y);
    x=Math.max(w,Math.min(cols*64-w,(pos[0]+.5)*64));
    y=Math.max(.77*h,Math.min(rows*tileRise-h*.86,(pos[1]+.5)*tileRise-Math.max(lift*1.28,h*.25)));
    // At a map edge let the distant trees give way to darkness before losing the hero.
    y=Math.min(y,(pos[1]+.5)*tileRise+h*.27);
    y=Math.max(y,(pos[1]+1)*tileRise-h*(width<height?.32:.47));
    x=Math.max((pos[0]+.5)*64-width*.36/zoom,Math.min(x,(pos[0]+.5)*64+width*.36/zoom));
  }
  const project=(u,v,z=0)=>{
    const dy=(v-y)*pitch,scale=zoom/Math.max(.24,1-dy*zoom/distance);
    return {x:width/2+(u-x)*scale,y:height/2+(dy-z)*scale,scale};
  };
  const focus=shot?.hideHero?{x:width/2,y:height/2}:project((pos[0]+.5)*64,(pos[1]+1)*tileRise,58);
  lastCamera.project=project;
  return {x,y,zoom,pitch,width,height,focus,project,distance};
}
function placeGlints({project,focus},actors,target,shot){
  const group=$('glints'),brackets=$('brackets');
  brackets.hidden=!target||!!shot||onTitle||cinematic;
  const center=o=>(o.x+(o.w??1)/2)*64;
  const base=o=>(o.y+(o.h||1))*tileRise;
  const {tx,ty}=lastCamera;
  if(!brackets.hidden){
    const p=project(center(target),base(target),target.type==='npc'?52:target.type==='window'?84:target.type==='facade'?77:target.type==='battleMap'?33:54);
    const w=(64*(target.w||1)-6)*p.scale,h=(target.type==='npc'?97:52)*p.scale;
    brackets.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate('+(p.x-w/2)+'px,'+(p.y-h/2)+'px)';
  }
  if(group.hidden)return;
  const props=actors.filter(hasGlint);
  for(let i=0;i<props.length;i++){
    const o=props[i],el=group.children[i];
    const elevation=(o.h||1)*tileRise-(glintY[o.type]??1);
    const p=project(center(o),base(o),elevation);
    const above=p.y<focus.y-innerHeight*.48;
    el.style.visibility=above&&o.id!==target?.id?'hidden':'';
    el.style.left=(p.x-tx)+'px';el.style.top=(p.y-ty)+'px';
  }
}
