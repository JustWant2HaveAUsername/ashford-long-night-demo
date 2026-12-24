// Map data, collision footprints, routes and story choreography use the same globals as the browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=(code)=>vm.runInContext(code,ctx);
const ctx=vm.createContext({assert,console});
for(const file of ['timeline','lore','game','world','cast','residents','frontier','tents','north','details','routines','people','cutscenes']){
  run(fs.readFileSync('dist/'+file+'.js','utf8'));
}
run(`
assert.deepEqual(Object.keys(wardrobe).sort(),Object.keys(cast).sort());
const homes=new Map();
for(const room in scenes){
  const doors=scenes[room].filter(o=>o.door);
  for(const o of doors){
    const back=scenes[o.door].find(d=>d.door===room);
    assert(back,room+' missing return from '+o.door);
    if(o.type==='facade')assert.deepEqual(back.spawn,[o.x,o.y+1]);
  }
  for(const bed of [...(fixtures[room]||[]),...scenes[room]].filter(o=>['bed','fieldCot','furBed'].includes(o.type)&&o.resident)){
    assert(!homes.has(bed.resident),bed.resident+' duplicate residence');
    homes.set(bed.resident,room);
  }
}
assert.deepEqual([...homes.keys()].sort(),Object.keys(cast).sort());
assert.equal(homes.get('villager'),homes.get('refugee'));
assert.equal(homes.get('dyer'),homes.get('gardener'));
assert.equal(homes.get('hunter'),homes.get('veteran'));
assert.equal(homes.get('mayor'),'manorUp');
assert.equal(Object.keys(courtMembers).length,7);
for(const [id,[room,x,y]] of Object.entries(courtMembers)){
  assert(tentSites[homes.get(id)],id+' has no place in camp');
  assert(!tileBlocked(room,x,y,fresh(),[id]),id+' on terrain');
  assert(!activeObjects(room,{...fresh(),flags:{raid:true}}).some(o=>o.id===id));
}
assert.equal(encounterLines.scout[0][0],'stranger');
assert.equal(encounterLines.ledger[0][0],'burglar');
assert.equal(northGrid[3][4],'den');
assert.equal(northGrid.flat().filter(k=>k==='outpost').length,15);
for(const route of Object.values(forestRoutes)){
  route.forEach(([x,y],i)=>{
    const [a,b]=route[(i+1)%route.length];
    assert.equal(Math.abs(a-x)+Math.abs(b-y),1);
    assert(!northBlocked(x,y));
  });
}
for(const [x,y] of forestRoutes.tracker)for(const [u,v] of forestRoutes.sentry){
  const s={...fresh(),npcs:{0:{north:{tracker:{x,y},sentry:{x:u,y:v}}}}};
  assert(pathTo('north',[17,17],[[4,4]],s),'blocked den at '+[x,y,u,v]);
}
const cases=[[0,{}],[1,{}],[2,{}],[2,{evacuated:true}],[3,{fought:true,evacuated:true}],[3,{kept:true,fought:true}],[3,{returned:'early',deposed:true}]];
for(const name of compass){
  const [dx,dy]=directions[name];
  assert.equal(heading(dx,dy),name);
  const s=fresh(),target=[14+dx,14+dy];
  assert.deepEqual(pathTo('town',[14,14],[target],s),[target]);
  if(!dx||!dy)continue;
  for(const obstacle of [[14+dx,14],[14,14+dy]]){
    const path=pathTo('town',[14,14],[target],s,obstacle);
    assert.equal(path.length,2);
    assert(!path.some(([x,y])=>x===obstacle[0]&&y===obstacle[1]));
  }
}
assert(!canStep(11,11,-1,1,(x,y)=>tileBlocked('town',x,y,fresh())));
assert.deepEqual(pathTo('town',[11,11],[[10,12]],fresh()),[[11,12],[10,12]]);
for(const flag of ['gateClosed','barricadesDeployed']){
  const s=fresh();s.flags[flag]=true;
  for(const x of [16,17,18]){
    assert(tileBlocked('town',x,1,s));
    assert(!gateCrossing('town',[x,1],'up',s));
    assert(!gateCrossing('north',[x,38],'down',s));
  }
  assert.equal(tileBlocked('town',17,2,s),flag==='barricadesDeployed');
  assert(!activeObjects('north',s).some(o=>o.id==='townGate'));
  assert(!activeObjects('town',s).some(o=>o.id==='northGate'));
}
assert(!activeObjects('north',fresh()).some(o=>o.id==='crookedTree'));
cases.push([0,{treeClue:true,warehouseHatch:true}]);
let reached=0, portals=0;
for(const [phase,flags] of cases){
 const s={...fresh(),phase,flags};
 const present=new Set();
 for(const room in scenes){
   const items=activeObjects(room,s),used=new Map();
   const reserve=(x,y,id)=>{
     const tile=x+','+y;
     assert(!used.has(tile),room+' '+tile+' '+id+' overlaps '+used.get(tile));used.set(tile,id);
   };
   const solid=room==='town'?[...buildings,...woods.map(([x,y])=>({x,y,w:1,h:1,type:'tree'}))]:fixtures[room];
   for(const f of solid)for(let j=0;j<f.h;j++)for(let i=0;i<f.w;i++)reserve(f.x+i,f.y+j,f.type??f.name);
   assert(!tileBlocked(room,...start[room],s),room+' spawn');
   const queue=[start[room]],seen=new Set([start[room].join()]);
   for(const [x,y] of queue){
    const steps=sides({x,y});
    for(const gate of items.filter(o=>o.door===room&&Math.abs(x-o.x)+Math.abs(y-o.y)===1))steps.push(gate.spawn);
    for(const tile of steps){
     if(!seen.has(tile.join())&&!tileBlocked(room,...tile,s)){seen.add(tile.join());queue.push(tile);}
    }
   }
   if(tentSites[room]){
     const [l,t,w,h]=bounds[room];
     for(let x=l;x<l+w;x++)for(let y=t;y<t+h;y++){
       if(!tileBlocked(room,x,y,s))assert(seen.has([x,y].join()),room+' isolated '+[x,y]);
     }
     for(const o of items)for(let j=0;j<(o.h||1);j++)for(let i=0;i<(o.w||1);i++){
       assert(tileBlocked(room,o.x+i,o.y+j,s),room+' passable furniture '+o.name);
     }
   }
   if(room==='north'){
     for(const goal of [[4,4],[21,13],[7,7],[21,7],[26,15],[38,23],[9,33],[25,30],[38,10],[39,6],[34,6]]){
       assert(seen.has(goal.join()),'north unreachable '+goal);
     }
     for(let y=1;y<northRows-1;y++)for(let x=1;x<northCols-1;x++){
       if(!tileBlocked(room,x,y,s))assert(seen.has([x,y].join()),'isolated clearing '+[x,y]);
     }
     for(let y=12;y<22;y++)assert.equal(northGrid[y][38],'water');
     assert(!pathTo(room,start.north,[[34,6]],s),'ridge bypass');
     assert(pathTo(room,[38,10],[[34,6]],s),'landing blocked');
     assert(pathTo(room,start.north,[[7,7]],s).some(([x,y])=>x>=16&&x<=18&&y===20),'bridge bypass');
     for(let x=1;x<northCols-1;x++)for(let y=riverTop(x);y<riverBottom(x);y++){
       if(northGrid[y][x]==='water')assert(tileBlocked(room,x,y,s),'river '+x+','+y);
     }
   }
   for(const bed of (fixtures[room]||[]).filter(o=>o.resident)){
     assert(sides(bed).some(t=>seen.has(t.join())),bed.resident+' bed unreachable');
   }
   for(const o of items){
     if(o.type==='npc'){
       const role=o.role??o.id;
       assert(!present.has(role),role+' in two places');present.add(role);
     }
     if(o.type!=='facade')for(let j=0;j<(o.h||1);j++)for(let i=0;i<(o.w||1);i++)reserve(o.x+i,o.y+j,o.id);
     const label=room+' '+phase+' '+o.name;
     assert(sides(o).some(t=>seen.has(t.join())),label+' unreachable');
     if(o.type==='tracks')assert(!tileBlocked(room,o.x,o.y,s));
     if(o.door){
       const dest=o.spawn;
       assert(!tileBlocked(o.door,...dest,s),label+' blocked arrival');
       if(o.door!==room)assert(pathTo(o.door,dest,[o.door==='north'&&dest[1]<12?[38,10]:start[o.door]],s),label+' isolated arrival');
       else assert(seen.has(dest.join()),label+' ferry');
       portals++;
     }
     reached++;
   }
   if(room==='town'){
     for(const b of buildings){
       const entry=items.find(o=>o.name===b.name);assert.equal(b.door,entry.x);
       assert.equal(entry.y,b.y+b.h-1);assert(seen.has([entry.x,entry.y+1].join()),b.name);
     }
     for(let y=1;y<=20;y++)if(y!==12&&phase!==2)assert(!tileBlocked('town',17,y,s),'main road '+y);
   }
 }
 assert.equal(activeObjects(homes.get('refugee'),s).some(o=>o.id==='refugee'),phase===3&&!!flags.evacuated);
}
console.log('PASS',Object.keys(scenes).length,'maps,',cases.length,'states,',reached,'interaction checks,',portals,'door checks');
`);
run(`
let state=fresh(),pos=[17,4],motionPreference={matches:true};
const sound={fx(){},sync(){}},$=()=>({});
frameShot=()=>{};line=async()=>{};sceneWait=async()=>{};
(async()=>{
 for(const [sequence,phase,where] of [[opening,0],[strangerAtInn,0],[strangerEscapes,1],[attackOnTown,1,[16,3]],[rescueOpening,2,[17,7]],[eliteDuel,2,[17,7]]]){
   state={...fresh(),phase,flags:{evacuated:sequence===eliteDuel}};pos=where||[12,15];
   await sequence();
   state.flags.gateClosed=state.flags.barricadesDeployed=true;
   await sequence();
   assert(state.flags.gateClosed&&state.flags.barricadesDeployed);
 }
 console.log('PASS scripted paths');
})()
`).catch(err=>{console.error(err);process.exitCode=1;});
