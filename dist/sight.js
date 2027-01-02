// Test visibility against the individual mesh in its own model coordinates.
// A shared hierarchy bounds the closed parts. Only the intersected leaves
// need triangle tests, so turning the camera never reads back the GPU.
function sightMesh(vertices,indices,parts){
  function build(list){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const p of list)for(let i=0;i<3;i++){
      lo[i]=Math.min(lo[i],p.lo[i]);hi[i]=Math.max(hi[i],p.hi[i]);
    }
    if(list.length<=4)return {lo,hi,list};
    const spans=hi.map((v,i)=>v-lo[i]),k=spans.indexOf(Math.max(...spans));
    list.sort((a,b)=>(a.lo[k]+a.hi[k])-(b.lo[k]+b.hi[k]));
    const middle=list.length>>1;
    return {lo,hi,a:build(list.slice(0,middle)),b:build(list.slice(middle))};
  }
  const root=build(parts);
  function hit(box,x,y,z,dx,dy,dz){
    const {lo,hi}=box;
    const ax=(lo[0]-x)/dx,bx=(hi[0]-x)/dx,ay=(lo[1]-y)/dy,by=(hi[1]-y)/dy;
    const start=Math.max(0,Math.min(ax,bx),Math.min(ay,by),(lo[2]-z)/dz);
    const end=Math.min(1,Math.max(ax,bx),Math.max(ay,by),(hi[2]-z)/dz);
    if(start>end)return false;
    if(!box.list)return hit(box.a,x,y,z,dx,dy,dz)||hit(box.b,x,y,z,dx,dy,dz);
    for(const part of box.list)for(let j=part.first;j<part.end;j+=3){
      const a=indices[j]*7,b=indices[j+1]*7,c=indices[j+2]*7;
      const ax=vertices[a],ay=vertices[a+1],az=vertices[a+2];
      const ux=vertices[b]-ax,uy=vertices[b+1]-ay,uz=vertices[b+2]-az;
      const vx=vertices[c]-ax,vy=vertices[c+1]-ay,vz=vertices[c+2]-az;
      const px=dy*vz-dz*vy,py=dz*vx-dx*vz,pz=dx*vy-dy*vx;
      const det=ux*px+uy*py+uz*pz;
      if(Math.abs(det)<1e-8)continue;
      const rx=x-ax,ry=y-ay,rz=z-az;
      const u=(rx*px+ry*py+rz*pz)/det;
      if(u<0||u>1)continue;
      const qx=ry*uz-rz*uy,qy=rz*ux-rx*uz,qz=rx*uy-ry*ux;
      const v=(dx*qx+dy*qy+dz*qz)/det;
      if(v<0||v+u>1)continue;
      const t=(vx*qx+vy*qy+vz*qz)/det;
      if(t>0&&t<1)return true;
    }
    return false;
  }
  return (x,y,z,dx,dy,dz)=>hit(root,x,y,z,dx||1e-10,dy||1e-10,dz);
}

const canCoverHero=key=>/^(house\d+|warehouse|barn|outpost|tower|watch|gate|sealed|pavilion|tent|teal|pine\d+|simplePine|pear|crooked|wall|wallTorch|wallGlass|returnWall|fabric|fabricTeal|fabricBrown|partition-\d+-\d+)$/.test(key);

// Only the hero can trigger a reveal. Compute one decision for each instance,
// never for the frame as a whole or for every tree sharing its vertex buffer.
function heroSight(camera,hero,previous){
  const hidden=new Set(),footprints=[],blockers=[],[co,si]=camera.basis;
  const rays=[],[ex,ey,ez]=camera.eye;
  if(hero)for(const z of [12,32,52,72,90])for(const u of [0,-12,12]){
    const x=hero.x*64+32+u*co,y=(hero.y+1)*tileRise-25-u*si*groundScale;
    rays.push([x,y,z,ex-x,ey-y,ez-z]);
  }
  function cover(key,x,y,factor,model){
    if(!model.hit||!hero)return false;
    const id=key+'@'+x+','+y;
    const need=previous?.has(id)?6:8;
    let n=0;
    for(let i=0;i<rays.length&&n+rays.length-i>=need;i++){
      const [u,v,z,dx,dy,dz]=rays[i];
      if(model.hit(u-x,(y-v)/factor,z,dx,-dy/factor,dz)&&++n>=need){
        hidden.add(id);footprints.push({key,x,y});
        return true;
      }
    }
    if(!/pine|pear|crooked/i.test(key))blockers.push({key,x,y,factor,model});
    return false;
  }
  function blocked(o,u,v,z){
    for(const b of blockers){
      if(o.type==='facade'&&Math.abs(v-b.y)<1&&u>=b.x&&u<=b.x+2*b.model.dx)continue;
      if(b.model.hit(u-b.x,(b.y-v)/b.factor,z,ex-u,(v-ey)/b.factor,ez-z))return true;
    }
    return false;
  }
  return {hidden,footprints,cover,blocked};
}
