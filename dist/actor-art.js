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
  async function prepare(role){
    const set={};
    await Promise.all(Object.entries(sources[role]).map(async ([key,url])=>{set[key]=await load(url,key);}));
    // Do not switch costumes between actions on slow or incomplete downloads.
    if(!set.idle||!set.walk||!set.reach)return;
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
    else if(gesture?.role===role){action='reach';index=gesture.column;}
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
