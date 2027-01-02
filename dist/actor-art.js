// Screen-facing rows, shared by the perspective billboards and the flat map.
// The simulation owns distance and time. A zero walking frame is a footfall,
// not the same pose as a character standing still.
const actorArt=(()=>{
  const counts={idle:4,walk:8,run:8,reach:5};
  const sources={hero:{idle:'./hero-idle.png',walk:'./hero-walk.png',run:'./hero-run.png',reach:'./hero-reach.png'}};
  const sheets=new Map();
  let idle=0;
  function load(src,action){
    return new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>{
        if(image.naturalWidth===128*counts[action]&&image.naturalHeight===1280)resolve(image);
        else image.onerror();
      };
      image.onerror=()=>{console.warn('Invalid map sprite:',action);resolve(null);};
      image.src=src;
    });
  }
  // Optional corrections for sheets with similar contact silhouettes. Bake
  // once at source resolution so Canvas and WebGL show identical feet.
  function walkingSheet(image,profile){
    if(!profile)return image;
    const sheet=document.createElement('canvas');
    sheet.width=image.width;sheet.height=image.height;
    const ctx=sheet.getContext('2d');
    ctx.drawImage(image,0,0);
    for(const [row,side] of profile.entries()){
      if(!side)continue;
      for(let i=0;i<8;i++){
        const x=i*128,y=row*160;
        // Some early side views put the opposite arm on the last wide
        // contact. Keep both poses, but put that one half a cycle from 0.
        if(Math.abs(side)===2&&(i===4||i===7)){
          ctx.clearRect(x,y,128,160);
          ctx.drawImage(image,(11-i)*128,y,128,160,x,y,128,160);
        }
        const near=Math.sign(side)*[1,.78,0,-.62,-1,-.78,0,.62][i];
        if(!near)continue;
        ctx.save();
        ctx.globalCompositeOperation='source-atop';
        for(const sign of [-1,1]){
          const light=sign*near>0;
          const shade=ctx.createLinearGradient(x+64,y+109,x+64,y+133);
          const tint=light?'237,190,133':'6,9,27';
          shade.addColorStop(0,'rgba('+tint+',0)');
          shade.addColorStop(1,'rgba('+tint+','+(light?.095:.42)*Math.abs(near)+')');
          ctx.fillStyle=shade;
          ctx.fillRect(x+64+sign*2,y+109,sign*33,37);
        }
        ctx.restore();
      }
    }
    return sheet;
  }
  // Screen side of the near boot on first contact. 0 keeps the original, ±2 also swaps wide contacts.
  const walkProfiles={hero:[2,1,0,-1,-2,1,0,-1]};
  async function prepare(role){
    const set={};
    await Promise.all(Object.entries(sources[role]).map(async ([key,url])=>{set[key]=await load(url,key);}));
    // Do not switch costumes between actions on slow or incomplete downloads.
    if(!set.idle||!set.walk||!set.reach)return;
    set.walk=walkingSheet(set.walk,walkProfiles[role]);
    set.run??=set.walk;
    sheets.set(role,set);
    if(typeof onTitle!=='undefined'&&!onTitle&&!cinematic&&!moving&&!reaching)drawField();
  }
  for(const role in sources)void prepare(role);
  function frame(o){
    const role=o.role??o.id,images=sheets.get(role);
    if(!images)return null;
    let action=o.action||'idle',index=o.frame||0;
    if(motionPreference.matches){action='idle';index=0;}
    else if(gesture?.role===role||gesture?.reply===role){action='reach';index=gesture.column;}
    else if(action==='idle')index=idle;
    const row=compass.indexOf(o.face||'down');
    return {image:images[action],rect:[128*(index%counts[action]),160*row,128,160,-32,-144]};
  }
  // Sample at the existing clock tick, never run a second animation loop.
  function breathe(now){
    if(!sheets.has('hero')||motionPreference.matches)return;
    const next=Math.floor(now*3/1000)%4;
    if(idle===next)return;
    idle=next;
    drawField();
  }
  return {frame,breathe,ready:role=>sheets.has(role)};
})();
