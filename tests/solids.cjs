// Check the packed Blender geometry itself, without depending on browser rendering.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const meshes=vm.runInNewContext(fs.readFileSync('dist/solids.js','utf8')+'\nsolids');
const frames=vm.runInNewContext(fs.readFileSync('dist/frames.js','utf8')+'\nblenderFrames');
for(const name in frames)if(!['lawn','flagstone','floor'].includes(name))assert(meshes[name],name);
let parts=0,triangles=0;
for(const [key,encoded] of Object.entries(meshes)){
  const data=Buffer.from(encoded,'base64');
  let low=[Infinity,Infinity,Infinity],high=low.map(v=>-v),count=0;
  for(let i=0;i<data.length;){
    const n=data[i],material=data[i+1];
    assert(n>=3&&material<=4&&i+5+12*n<=data.length,key);
    i+=5;
    const ring=[];
    for(let j=0;j<2*n;j++){
      const p=[0,1,2].map(k=>data.readInt16LE(i+k*2)/32);
      i+=6;ring.push(p);
      p.forEach((v,k)=>{low[k]=Math.min(low[k],v);high[k]=Math.max(high[k],v);});
    }
    assert.equal(new Set(ring.map(String)).size,n*2,key+' coincident corners');
    const [a,b,c]=[1,n-1,n].map(j=>ring[j].map((v,k)=>v-ring[0][k]));
    const volume=c.reduce((v,z,j)=>v+z*(a[(j+1)%3]*b[(j+2)%3]-a[(j+2)%3]*b[(j+1)%3]),0);
    assert(volume>0,key+' reversed or flat part '+count);
    count++;parts++;triangles+=4*n-4;
  }
  const [w,d,h]=high.map((v,k)=>v-low[k]);
  assert(w>0&&d>0&&h>0,key);
  if(key.startsWith('house'))assert(count>200&&d>260&&h>150,key+' incomplete building');
}
console.log('PASS',Object.keys(meshes).length,'models,',parts,'closed parts,',triangles,'triangles');
