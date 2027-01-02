const streetPosts=[[3.54,12.44],[11.25,12.05],[9.79,14.82],[15.62,10.23],[19.48,10.23],
    [15.36,15.32],[20.72,15.31],[22.48,14.44],[30.65,14.39],
    [33.36,8.12],[39.56,13.66],[44.39,9.74],[46.61,9.74],[13.9,19.7],[22.14,19.9],[32.4,18.6],[48.3,18.7]];
// Perspective stage. X and Y are the unzoomed 64 × 56 ground coordinates,
// Z is the height above the floor in projected artwork pixels.
const stage=(()=>{
  const screen=$('stage');
  let renderer,unavailable=false;
  function hide(){orbit.show(false);glintKey='';screen.hidden=true;$('brackets').hidden=true;canvas.style.opacity='';}
  function refresh(){
    if(!onTitle&&$('credits').hidden){
      if(cinematic&&shot)frameShot();
      else if(!cinematic)drawField();
    }
  }
  screen.addEventListener('webglcontextlost',e=>{
    e.preventDefault();renderer=null;unavailable=true;useSolidTerrain(false);hide();previousField=null;refresh();
  });
  screen.addEventListener('webglcontextrestored',()=>{unavailable=false;refresh()});
  function prepare(){
    if(unavailable||!relief.ready||typeof solids==='undefined')return false;
    try{renderer??=createStage(screen);return true;}
    catch(error){console.warn('3D unavailable',error);unavailable=true;return false;}
  }
  function present(scene){
    if(!solidTerrain)return false;
    try{
      renderer(scene);
      screen.hidden=false;canvas.style.opacity='0';orbit.show(!scene.shot?.hideHero);
      return true;
    }catch(error){
      console.warn('Switching to the canvas map',error);
      unavailable=true;useSolidTerrain(false);hide();glintKey='';previousField=null;
      return false;
    }
  }
  return {prepare,present,hide,refresh,get visible(){return !screen.hidden}};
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
  const textures=new Map(),targets=[],meshes=createMeshes(g),depth=g.createRenderbuffer();
  let split;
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
      if(scale===1){
        g.bindRenderbuffer(g.RENDERBUFFER,depth);
        g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH24_STENCIL8,width,height);
        g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_STENCIL_ATTACHMENT,g.RENDERBUFFER,depth);
      }
      if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('scene buffer');
      targets.push({fb,id,width,height});
    }
  }
  function target(t){
    g.bindFramebuffer(g.FRAMEBUFFER,t?.fb??null);g.viewport(0,0,t?.width??screen.width,t?.height??screen.height);
  }
  let tick=0,vertices=new Float32Array(60*1024),length=0,batches=[];
  const white=[1,1,1,1],unitTexture=surface(1,1,()=>box(0,0,1,1,"#fff"));
  // Mode IDs shared with optics.fragment: floor 0, tracks 1, shadow 2,
  // light pool 3, actor 4, effects 6, meshes 7, projected silhouettes 8.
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
  // Revealed buildings keep their collision footprint legible on the ground.
  function foundation({key,x,y}){
    const lot=key.startsWith('house')?buildings[Number(key.slice(5))]:null;
    const size=lot?[lot.w,lot.h]:({warehouse:[7,4],barn:[3,2],outpost:[5,3],tent:[3,2],teal:[3,2],pavilion:[5,2]})[key];
    if(!size)return;
    const w=size[0]*64,h=size[1]*tileRise;
    function strip(u,v,a,b,tint){
      quad(unitTexture,2,tint,[0,0,1,1],[u,v,0],[u+a,v,0],[u+a,v+b,0],[u,v+b,0]);
    }
    strip(x,y-h,w,h,[.065,.05,.09,.46]);
    const rim=[.83,.65,.43,.56];
    for(const u of [x+2,x+w-5])strip(u,y-h+2,3,h-4,rim);
    for(const v of [y-h+2,y-5])strip(x+5,v,w-10,3,rim);
  }
  function pool(x,y,z,rx,ry,color,basis=null){
    const point=(s,t)=>basis?[x+s*rx*basis[0],y-s*rx*basis[1]*groundScale,z-t*ry]:[x+s*rx,y+t*ry,z];
    quad(unitTexture,3,color,[0,0,unitTexture.width,unitTexture.height],point(-1,-1),point(1,-1),point(1,1),point(-1,1),color[0]>.5);
  }
  function render(camera,sky,inside,lamps,flash){
    const {x,y,zoom,width,height,focus,project,distance}=camera;
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3686400/(width*height)));
    resize(Math.round(width*ratio),Math.round(height*ratio));
    target(targets[0]);
    g.clearColor(.062,.052,.098,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);
    scene.use();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer);
    g.bufferData(g.ARRAY_BUFFER,vertices.subarray(0,length),g.STREAM_DRAW);
    g.uniform4f(scene.at('camera'),x,y,zoom,2/height);
    g.uniform4fv(scene.at('basis'),camera.basis);
    g.uniform3f(scene.at('lens'),inside?.25:sky.cast*.69,1/distance,2/width);
    g.uniform3fv(scene.at('sun'),sky.sun);
    g.uniform3fv(scene.at('mist'),sky.mist);
    const weather=[sky.gold,sky.night,+inside,sky.lamps];
    g.uniform4fv(scene.at('weather'),weather);
    g.uniform1i(scene.at('count'),lamps.length);
    if(lamps.length)g.uniform3fv(scene.at('lamps[0]'),lamps.flat());
    g.enable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
    for(let i=0;i<batches.length;i++){
      // Opaque ground hides foundations below the waterline. Pools and
      // silhouettes are decals and must not overwrite that depth.
      if(i<split&&vertices[batches[i].start*10+9]!==0)g.disable(g.DEPTH_TEST);
      if(i===split){g.disable(g.DEPTH_TEST);meshes.draw(scene);g.bindVertexArray(vao);}
      const {image,start,add}=batches[i];
      g.blendFunc(g.SRC_ALPHA,add?g.ONE:g.ONE_MINUS_SRC_ALPHA);
      g.bindTexture(g.TEXTURE_2D,texture(image));
      g.drawArrays(g.TRIANGLES,start,(batches[i+1]?.start??length/10)-start);
    }
    batches=[];length=0;
    g.disable(g.BLEND);g.bindVertexArray(null);g.depthMask(true);g.disable(g.DEPTH_TEST);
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
      if(entry.used===tick||image===unitTexture||image===townBackdrop?.image)continue;
      if(!image.width||image.width>1024||tick-entry.used>24||textures.size>96){
        textures.delete(image);g.deleteTexture(entry.id);
      }
    }
    tick++;
  }
  const approach=surface(320,512,()=>{
    meadow(0,0,320,512,rng(1449));
    for(let i=0;i<512;i+=10){
      const w=76+Math.round(13*Math.sin(i/60));
      bricks(160-w,i,w*2,10,'#826d62',10,i+96);
    }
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
  let previousSight;
  return function draw({room,state,pos,shot,actors,target:selection,layers,view}){
    const outdoor=room==='town'||room==='north'||isWild(room);
    const inside=!outdoor&&room!=='backyard';
    const camera=stageCamera(room,pos,shot,outdoor),sky=skyAt(state);
    const {project,x:cx,y:cy,width,height}=camera;
    const items=[],lights=[],models=[];
    const hero=layers.find(o=>o.type==='npc'&&(o.role??o.id)==='hero');
    const sight=heroSight(camera,hero,previousSight?.room===room?previousSight.hidden:null);
    camera.sight=sight;
    previousSight={room,hidden:sight.hidden};
    lastCamera.hiddenMeshes=sight.hidden;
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
    function add(key,x,y,dx=0,dy=0,image=null,mode=1,obj=null,crop=null){
      if(key){
        if(meshes.add(camera,key,x,y))models.push({key,x,y});
        return;
      }
      const rect=crop??[0,0,image.width,image.height,dx,dy];
      const [,,w,h,l,t]=rect;
      const p=project(x+l+w/2,y,-t);
      const margin=220*p.scale;
      if(p.x+(w*.5)*p.scale<-margin||p.x-w*.5*p.scale>width+margin||p.y>height+margin||p.y+h*p.scale<-margin)return;
      items.push({image:image||unitTexture,key,x,y,rect,mode,obj});
    }
    if(room==='north'){
      drawNorthernWindow(view,null,(image,x,y)=>floor(image,x,y,512,8*tileRise));
      distantValley(camera,floor);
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
      const pine=(i,j)=>{
        if(Math.abs(i*64-cx)>1860||Math.abs(j*tileRise-cy)>1580)return;
        add('pine'+((i*47+j*19)&3),i*64+((i*19+j*31)&15),j*tileRise+((i*11+j*19)&23));
      };
      if(cy<1500)for(let j=-22;j<=0;j++)for(let i=-16;i<cols+12;i++){
        if(room==='town'&&i>=16&&i<=18&&j>=-8)continue;
        pine(i,j);
      }
      if(cy>rows*tileRise-1500){
        if(room==='north'||room==='town')floor(approach,15*64,rows*tileRise,320,512);
        for(let j=rows+1;j<=rows+22;j++)for(let i=-15;i<cols+15;i++){
          if((room==='town'||room==='north')&&i>=16&&i<=18&&j<=rows+9)continue;
          pine(i,j);
        }
      }
      if(cx<1600||cx>cols*64-1600){
        for(let j=1;j<=rows;j++)for(let i=1;i<=15;i++){
          if(cx<1600)pine(-i,j);
          if(cx>cols*64-1600)pine(cols+i-1,j);
        }
      }
    }
    stageSolids(room,add);
    for(const l of backdrop.layers){
      if(l.solid)add(l.solid,l.x,l.y*groundScale);
      else if(l.key){
        const rect=blenderFrames[l.key];
        add(l.key,l.x-rect[4],(l.y-rect[5])*groundScale);
      }
    }
    if(room==='north'&&cy>650&&cy<1640){
      for(const a of [16.16,18.84])for(const b of [18,21,24])addLight(a*64,b*tileRise,17,.52,71);
    }
    if(room==='town'){
      for(const [a,b] of streetPosts){
        addLight(a*64,b*tileRise,97,1.18,116);
      }
      for(const [i,b] of buildings.entries()){
        const x=b.door*64+32,y=(b.y+b.h)*tileRise;
        if(sight.hidden.has('house'+i+'@'+b.x*64+','+y))continue;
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
        if(key==='wallTorch'&&!sight.hidden.has(key+'@'+(l+i)*64+','+t*tileRise))addLight((l+i+.5)*64,t*tileRise,35,.92,85);
      }
    }
    for(const o of layers){
      const x=o.x*64;let y=(o.y+(o.h||1))*tileRise;
      if(o.key){
        add(o.key,x,y);
        if((o.key==='gate'||o.key==='sealed')&&!sight.hidden.has(o.key+'@'+x+','+y))for(const a of [32,288])addLight(x+a,y,48);
        continue;
      }
      if(o.type==='facade'||o.type==='branch')continue;
      const npc=o.type==='npc',living=npc||o.type==='beast'||o.type==='monster';
      if(living)y-=25;
      if(o.image)throw Error('Unmodelled layer in '+room);
      const key=relief.prop(o,room);
      const lit=['standardLight','fire','markedLamp','window'].includes(o.type);
      if(!living&&o.type!=='tracks'){
        if(!solids[key])throw Error('Missing mesh '+key);
        add(key,x,y-4);
      }
      else{
        const p=project(x+32,y,0);
        if(p.x<-250||p.x>width+250||p.y<-200||p.y>height+400)continue;
        const pose=living?{...o,face:orbit.screen(o.face||'down',camera.turns)}:o;
        const atlas=npc&&actorArt.frame(pose);
        if(atlas)add(null,x,y,0,0,atlas.image,4,o,atlas.rect);
        else{
          const image=sprite(pose,room);
          add(null,x,y,((o.w||1)*64-image.width)/2,-image.height+32,image,living?4:1,o);
        }
      }
      if(lit)addLight(x+32,y,o.type==='fire'?27:81,o.type==='fire'?1.7:.95,104);
      if(o.type==='counter'&&room==='inn')for(const i of [25,229])addLight(x+i,y,78,.85,65);
    }
    for(const {key,x,y} of models){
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
    const [co,si]=camera.basis;
    for(const footprint of sight.footprints)foundation(footprint);
    // A projected silhouette falls on the paving, then a short contact shadow pins the feet.
    for(const {image,x,y,rect,key,mode,obj} of items){
      if(['tracks','exit','window','passage','partition'].includes(obj?.type)||key==='door')continue;
      const [,,w,h,l,t]=rect;
      const actor=mode===4;
      const a=x+l,b=a+w;
      const shadow=inside?.22:sky.cast*(actor?.72:.54);
      const mid=(a+b)*.5;
      const cast=(X,H)=>[mid+(X-mid)*co+H*shadow,y-(X-mid)*si*groundScale+H*(inside?.11:.31),0];
      quad(image,2,[.034,.024,.102,inside?.26:.42-night*.16],rect,cast(a,-t),cast(b,-t),cast(b,-t-h),cast(a,-t-h));
      pool((a+b)*.5,y+Math.min(-6,t+h-4),0,actor?43:w*.74,actor?15:Math.min(45,w*.38),[.03,.02,.07,.69]);
    }
    for(const l of lights)pool(l.x,l.y+10,0,l.r*1.4,l.r*.96,[1,.51,.17,.13*l.strength*ambientLamp]);
    // Put luminous air at the depth of its source so nearer roofs, trees
    // and actors occlude it. A distant lamp must never shine through a roof.
    for(const light of lights)items.push({light,y:light.y+.05});
    split=batches.length;
    batches.push({image:unitTexture,add:false,start:length/10});
    const depth=o=>(o.light?.x??o.x+32)*si+o.y/groundScale*co;
    items.sort((a,b)=>depth(a)-depth(b));
    for(const {image,x,y,rect,key,mode,light} of items){
      if(light){
        const {x,y,z,strength,r}=light,a=ambientLamp*strength;
        pool(x,y,z,r,r,[1,.49,.14,.17*a],camera.basis);
        pool(x,y,z,r*.36,r*.36,[1,.59,.2,.29*a],camera.basis);
        if(strength>.7)pool(x,y,z,10,13,[1,.88,.42,.42*a],camera.basis);
        continue;
      }
      const [,,w,h,l,t]=rect;
      const center=x+l+w/2;
      if(mode===4){
        const point=(u,z)=>camera.billboard(center,y,u,z);
        quad(image,mode,white,rect,point(-w/2,-t),point(w/2,-t),point(w/2,-t-h),point(-w/2,-t-h));
      }else{
        quad(image,mode,white,rect,[x+l,y+t,1],[x+l+w,y+t,1],[x+l+w,y+t+h,1],[x+l,y+t+h,1]);
      }
    }
    if(shot?.slash){
      const x=shot.slash[0]*64+44,y=(shot.slash[1]+.55)*tileRise;
      const point=(u,z)=>[x+u*co,y-u*si*groundScale,z];
      quad(arc,6,white,[0,0,112,80],point(-56,74),point(56,74),point(56,-6),point(-56,-6));
    }
    const sources=lights.sort((a,b)=>a.dist/a.strength-b.dist/b.strength).slice(0,12).map(l=>[l.x,l.y,l.strength]);
    render(camera,sky,inside,sources,shot?.flash);
    placeGlints(camera,actors,selection,shot);
  };
}
// Shared projection for the shader, speech, highlights and accessibility markers.
function stageCamera(room,pos,shot,outdoor){
  const width=innerWidth,height=innerHeight;
  const {tile,left,top}=lastCamera;
  // Equal physical tile edges keep every 45-degree stop aligned with the grid.
  // Story shots have authored staging and never change the player's bearing.
  const turns=shot?.hideHero?(outdoor?24:15)/45:orbit.angle;
  const pitch=(outdoor?31:38)*Math.PI/180,yaw=turns*Math.PI/4;
  const basis=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch)];
  const [co,si,cp,sp]=basis;
  const distance=Math.max(width*1.08,height*(outdoor?2:2.5));
  const zoom=Math.max(tile/64*(outdoor?.88:.92),height/(outdoor?1040:980),shot?.hideHero?0:width/1200);
  let x=(width/2-left)*64/tile,y=(height/2-top)*64/tile;
  if(!shot?.hideHero){
    const lift=height*(width<height?.042:outdoor?.133:.094)/zoom/sp;
    x=(pos[0]+.5)*64-lift*si;
    y=(pos[1]+1)*tileRise-25-lift*co*groundScale;
  }
  const project=(u,v,z=0)=>{
    const dx=u-x,dy=(v-y)/groundScale,f=dx*si+dy*co;
    const w=Math.max(.1,1-(f*cp+z*sp)*zoom/distance),scale=zoom/w;
    return {x:width/2+(dx*co-dy*si)*scale,y:height/2+(f*sp-z*cp)*scale,scale,depth:.9-.34/w};
  };
  // Sprite pixels span camera right/up at constant foot depth. World geometry
  // stays pitched; labels and occlusion rays use this same local basis.
  const billboard=(cx,cy,u,z)=>[cx+u*co-z*sp*si,cy-(u*si+z*sp*co)*groundScale,z*cp];
  const actorProject=(cx,cy,z=0)=>project(...billboard(cx,cy,0,z));
  const focus=shot?.hideHero?{x:width/2,y:height/2}:actorProject((pos[0]+.5)*64,(pos[1]+1)*tileRise-25,58);
  lastCamera.project=project;
  lastCamera.actorProject=actorProject;
  const range=distance/zoom;
  const eye=[x+range*cp*si,y+range*cp*co*groundScale,range*sp];
  return {x,y,zoom,pitch,basis,eye,turns,width,height,focus,project,actorProject,billboard,distance};
}
function markerHeight(o){
  if(['exit','passage','tracks','hatch'].includes(o.type))return 13;
  return (o.h||1)*tileRise-(glintY[o.type]??1);
}
function markerBase(o){
  return (o.y+(o.h||1))*tileRise-(['facade','branch'].includes(o.type)?0:o.type==='npc'?25:o.type==='window'?47:19);
}
function placeGlints({project,actorProject,focus,sight,basis},actors,target,shot){
  const group=$('glints'),brackets=$('brackets');
  brackets.hidden=!target||!!shot||onTitle||cinematic;
  const center=o=>(o.x+(o.w??1)/2)*64;
  const base=markerBase;
  const {tx,ty}=lastCamera;
  if(!brackets.hidden){
    const p=(target.type==='npc'?actorProject:project)(center(target),base(target),target.type==='npc'?52:target.type==='window'?84:target.type==='facade'?77:target.type==='battleMap'?33:['exit','passage','hatch','tracks'].includes(target.type)?7:54);
    const [co,si,,sp]=basis,w0=64*(target.w||1),d0=64*(target.h||1);
    const w=(Math.max(64,Math.abs(co)*w0+Math.abs(si)*d0)-6)*p.scale;
    const h=(target.type==='npc'?110:52+sp*(Math.abs(si)*(w0-64)+Math.abs(co)*(d0-64)))*p.scale;
    brackets.style.cssText='width:'+w+'px;height:'+h+'px;transform:translate('+(p.x-w/2)+'px,'+(p.y-h/2)+'px)';
  }
  if(group.hidden)return;
  const props=actors.filter(hasGlint);
  for(let i=0;i<props.length;i++){
    const o=props[i],el=group.children[i];
    const elevation=markerHeight(o);
    const p=project(center(o),base(o),elevation);
    const above=p.y<focus.y-innerHeight*.48;
    // Omit the same revealed structures for nearby clues in the DOM layer.
    const blocked=!above&&p.x>=0&&p.x<innerWidth&&p.y<innerHeight&&
      sight.blocked(o,center(o),base(o),elevation);
    el.style.visibility=(above||blocked)&&o.id!==target?.id?'hidden':'';
    el.style.left=(p.x-tx)+'px';el.style.top=(p.y-ty)+'px';
  }
}
