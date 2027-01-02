// Closed parts are pairs of rings in Blender local space. Decode only on first use.
// Each model owns one vertex/index buffer, shared by every instance on every map.
function createMeshes(g){
  const cache=new Map(),groups=new Map();
  function upload(key){
    const bytes=Uint8Array.from(atob(solids[key]),c=>c.charCodeAt(0)),data=new DataView(bytes.buffer);
    const vertices=[],indices=[],parts=canCoverHero(key)?[]:null;
    let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity,high=0;
    for(let i=0;i<bytes.length;){
      const n=bytes[i++],material=bytes[i++],red=bytes[i++]/255,green=bytes[i++]/255,blue=bytes[i++]/255;
      const a=vertices.length/7,first=indices.length;
      for(let j=0;j<2*n;j++,i+=6){
        const x=data.getInt16(i,true)/32,y=data.getInt16(i+2,true)/32,z=data.getInt16(i+4,true)/32;
        vertices.push(x,y,z,red,green,blue,material);
        left=Math.min(left,x);right=Math.max(right,x);front=Math.min(front,y);back=Math.max(back,y);high=Math.max(high,z);
      }
      for(let j=1;j<n-1;j++)indices.push(a,a+j+1,a+j,a+n,a+n+j,a+n+j+1);
      for(let j=0;j<n;j++){
        const p=a+j,q=a+(j+1)%n;
        indices.push(p,q,q+n,p,q+n,p+n);
      }
      if(parts){
        const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
        for(let j=a*7;j<vertices.length;j+=7)for(let k=0;k<3;k++){
          lo[k]=Math.min(lo[k],vertices[j+k]);hi[k]=Math.max(hi[k],vertices[j+k]);
        }
        parts.push({lo,hi,first,end:indices.length});
      }
    }
    const vao=g.createVertexArray();g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
    const points=new Float32Array(vertices),faces=new Uint32Array(indices);
    g.bufferData(g.ARRAY_BUFFER,points,g.STATIC_DRAW);
    g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,28,0);
    g.enableVertexAttribArray(2);g.vertexAttribPointer(2,4,g.FLOAT,false,28,12);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER,faces,g.STATIC_DRAW);
    const offsets=g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER,offsets);
    g.enableVertexAttribArray(4);g.vertexAttribPointer(4,3,g.FLOAT,false,12,0);g.vertexAttribDivisor(4,1);
    const model={vao,offsets,count:indices.length,dx:(left+right)/2,dy:(front+back)/2,
      z:high*.5,radius:.5*Math.hypot(right-left,(back-front)*.74,high)};
    if(parts)model.hit=sightMesh(points,faces,parts);
    cache.set(key,model);
    return model;
  }
  function add(camera,key,x,y){
    const {width,height,project}=camera;
    const instanceKey=key;
    if(/^pine\d/.test(key)&&Math.hypot(x-camera.x,(y-camera.y)/groundScale)>570)key='simplePine';
    const m=cache.get(key)||upload(key);
    const factor=['wheat','greens','dock','bridge'].includes(key)?.4375:.5;
    const p=project(x+m.dx,y-m.dy*factor,m.z);
    const margin=(m.radius*1.36+48)*p.scale;
    if(p.x<-margin||p.x>width+margin||p.y<-margin||p.y>height+margin)return;
    if(camera.sight.cover(instanceKey,x,y,factor,m))return;
    if(!groups.has(m))groups.set(m,[]);
    groups.get(m).push(x,y,factor);
    return true;
  }
  function draw(scene){
    g.enable(g.STENCIL_TEST);g.stencilFunc(g.EQUAL,0,255);g.stencilOp(g.KEEP,g.KEEP,g.INCR);
    g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
    // Stencil prevents hundreds of overlapping roof tiles from darkening a single shadow.
    for(const pass of [2,1]){
      if(pass===1){g.disable(g.STENCIL_TEST);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);}
      g.uniform1f(scene.at('passID'),pass);
      for(const [m,positions] of groups){
        g.bindVertexArray(m.vao);
        if(pass===2){
          g.bindBuffer(g.ARRAY_BUFFER,m.offsets);
          g.bufferData(g.ARRAY_BUFFER,new Float32Array(positions),g.STREAM_DRAW);
        }
        g.drawElementsInstanced(g.TRIANGLES,m.count,g.UNSIGNED_INT,0,positions.length/3);
      }
    }
    groups.clear();g.uniform1f(scene.at('passID'),0);g.enable(g.BLEND);g.depthMask(false);
  }
  return {add,draw};
}
let solidTerrain=false;
function useSolidTerrain(on){
  if(solidTerrain===on)return;
  solidTerrain=on;
  previousField=backdrop=townBackdrop=null;
  northChunks.clear();northTiles.clear();grassPatches.length=0;
}
// These were previously stamped directly into the ground. The editable project
// and the live scene use exactly the same map-space anchors.
function stageSolids(room,add){
  if(room==='north'){
    add('bridge',16*64,24*56);
    add('washout',1642,990*groundScale);
    for(const x of [137,183])for(const row of [22.55,17.16])add('ferryLine',36*64+x,row*56);
    for(const row of [12,24])add('dock',36*64,row*56);
    northGrid.forEach((row,j)=>row.forEach((tile,i)=>{
      if(tile==='wheat'||tile==='greens')add(tile,i*64,(j+1)*56);
    }));
  }else if(room==='town'){
    const manor=buildings.find(b=>b.kind==='manor');
    for(const sign of [-1,1])add('flowerBed',manor.door*64+32+sign*178,(manor.y+manor.h)*56+86*groundScale);
    for(const [a,b] of streetPosts)add('lantern',a*64,b*56);
  }else if(!isWild(room)){
    const [l,t,w,h]=bounds[room];
    const fabric=room==='chiefTentRoom'?'fabric':room==='medicTent'?'fabricTeal':'fabricBrown';
    for(let i=0;i<w;i++){
      add(tentSites[room]?fabric:relief.wall(room,i),(l+i)*64,t*56);
      if(!scenes[room].some(o=>o.type==='exit'&&o.x===l+i))add('sill',(l+i)*64,(t+h)*56+6);
    }
    for(let i=1;i<=h;i++)for(const x of [l*64-11,(l+w)*64])add('returnWall',x,(t+i)*56);
  }
}
