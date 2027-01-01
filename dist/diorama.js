// Orthographic Blender passes use the left edge and the front ground line as origin.
// Both the Blender layout exporter and the browser read the same footprints.
const relief=(()=>{
  const sheet=new Image();
  let ready=false;
  sheet.onload=()=>{
    ready=true;
    previousField=backdrop=townBackdrop=null;
    sprites.clear();northChunks.clear();northTiles.clear();pines.length=grassPatches.length=0;
    if(typeof onTitle!=='undefined'&&!onTitle&&!cinematic&&!moving)drawField();
  };
  sheet.src='./ashford.webp';
  function prop(o,room){
    if(o.type==='counter'&&room==='inn')return 'innDesk-4-1';
    if(o.type==='table'&&o.w===2){
      if(['home_scribe','vault','home_guard','home_ron','home_carver','home_cobbler'].includes(room))return 'writing-2-1';
      if(['home_potter','home_well','home_dyer','home_ferryman'].includes(room))return 'provisions-2-1';
    }
    const {type,id,resident}=o;
    const key=type==='bed'?(resident==='mayor'?'canopy':id?'guest':'bed'):
      type==='stairs'&&!o.upstairs?'down':id==='looseCrate'?'loose':id==='northGate'?'gatepost':type;
    return key+'-'+(o.w||1)+'-'+(o.h||1);
  }
  let shadow;
  function draw(key,x,y){
    const [sx,sy,w,h,dx,dy]=blenderFrames[key];
    if(!key.startsWith('house')){
      const [base,radius]=key==='crooked'?[32,39]:[w/2+dx,Math.max(15,w*.42)];
      shadow??=surface(96,96,()=>{
        const g=ink.createRadialGradient(48,48,0,48,48,48);
        g.addColorStop(0,'#100d1fc2');g.addColorStop(.6,'#130e237f');g.addColorStop(1,'#110e1f00');
        box(0,0,96,96,g);
      });
      const r=Math.min(radius*.4,21);
      ink.drawImage(shadow,x-dx+base+5-radius,y-dy-12-r,radius*2,r*2);
    }
    ink.drawImage(sheet,sx,sy,w,h,x,y,w,h);
  }
  function stamp(key,x,y){
    if(!ready||!blenderFrames[key])return false;
    const [sx,sy,w,h,dx,dy]=blenderFrames[key];
    ink.drawImage(sheet,sx,sy,w,h,Math.round(x+dx),Math.round(y+dy),w,h);
    return true;
  }
  function layer(layers,key,x,y,base=y){
    if(!ready||!blenderFrames[key])return false;
    const [,,w,h,dx,dy]=blenderFrames[key];
    layers.push({key,x:x+dx,y:y+dy,w,h,depth:base/64});
    return true;
  }
  function field(key,x,y,w,h){
    ink.save();
    ink.beginPath();ink.rect(x,y,w,h);ink.clip();
    for(let j=0;j<h;j+=256)for(let i=0;i<w;i+=256)stamp(key,x+i,y+j+256);
    ink.restore();
  }
  function furnishing(o,room){
    const key=prop(o,room),w=64*(o.w||1),h=64*(o.h||1);
    if(!ready||!blenderFrames[key])return false;
    if(!['exit','passage','hatch','window','partition'].includes(o.type)){
      ink.save();ink.translate(w/2+3,h-24);ink.scale(Math.max(19,w*.48),Math.min(46,h*.36));
      const g=ink.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'#130a1edb');g.addColorStop(.75,'#130b2170');g.addColorStop(1,'#10071b00');
      box(-1,-1,2,2,g);ink.restore();
    }
    stamp(key,0,h-4);
    if(o.type==='fire'||o.type==='markedLamp'||o.type==='standardLight')radiance(32,-5,62,'#ff9b395c');
    if(key==='innDesk-4-1')for(const x of [25,w-27])radiance(x,-14,63,'#ffc75e62');
    if(key.startsWith('table-'))for(let i=22;i<w-21;i+=53)if(i%3===0)radiance(i,h/2-56,56,'#ffa65451');
    return true;
  }
  function woodland(tile,i,j,grid){
    if(['pear','rock','rail','stakes','hay','firepit'].includes(tile))return [tile,1];
    if(['crate','barrel','rack','cart','bench'].includes(tile))return [tile+'-1-1',1];
    if(['pavilion','warehouse','tent','barn','watch','den','outpost'].includes(tile)&&grid[j][i-1]!==tile&&grid[j-1]?.[i]!==tile)
      return [tile==='tent'&&i>=10?'teal':tile,({outpost:3,warehouse:4,den:1})[tile]||2];
    if(tile==='crooked')return ['crooked',1];
  }
  function wall(room,i){
    const [l,t]=bounds[room];
    if(room==='backyard'||room==='cellar'||room==='vault'||room==='innUp'&&l+i>=22||
      fixtures[room].some(o=>o.y===t&&l+i>=o.x&&l+i<o.x+o.w&&['shelf','keys','bottles','rack','fire','linen','partition'].includes(o.type)))return 'wall';
    return i%3===1?'wallGlass':i%3===0?'wallTorch':'wall';
  }
  function defenses(s,outside){
    const y=outside?40:2;
    const out=[{key:s.flags.gateClosed?'sealed':'gate',x:15,y:y-1,h:1}];
    if(!outside||s.flags.barricadesDeployed){
      const ready=s.flags.barricadesDeployed;
      for(const x of ready?[16,17,18]:[14,20])out.push({key:'barricade',x,y:outside?39:ready?2:4,h:1});
    }
    return out;
  }
  return {sheet,get ready(){return ready},prop,draw,stamp,layer,field,woodland,wall,defenses,furnishing};
})();
