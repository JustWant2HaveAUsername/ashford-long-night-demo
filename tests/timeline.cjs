// Pure simulation. No canvas, network, clock, timers, or live player data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({assert,console});
for(const file of ['timeline','lore','director-core','game','world','cast','residents','frontier','tents','north','details','routines']){
  vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx);
}
vm.runInContext(`
function take(s,id,place='inn'){
  const result=act({...s,place},id);
  assert.notEqual(result.flags,s.flags,'unavailable '+id);
  return result;
}
const here=(s,room,id)=>activeObjects(room,s).find(o=>o.id===id);
const observed=new Set();
let s=fresh();
for(let m=dusk;m<=midnight;m++){
  s=advanceTime(s,m);
  const fast=advanceTime(fresh(),m);
  assert.deepEqual(s,fast);
  assert.deepEqual(restoreClock(JSON.parse(JSON.stringify(s))),s);
  assert.equal(advanceTime(s,m),s);
  assert.equal(advanceTime(s,m-1),s);
  assert.equal(s.notes.length,0);
  assert.equal(new Set(s.clock.events.map(e=>e.id)).size,s.clock.events.length);
  if(observed.has(s.clock.events.length))continue;
  observed.add(s.clock.events.length);
  const roles=new Set();
  for(const room in scenes){
    const items=activeObjects(room,s);
    for(const npc of items.filter(o=>o.type==='npc')){
      assert(!roles.has(npc.id),'duplicate '+npc.id+' at '+m);
      roles.add(npc.id);
      assert(!tileBlocked(room,npc.x,npc.y,s,[npc.id]),'overlap '+npc.id+' '+m);
      const from=room==='north'&&npc.y<12&&npc.x>30?[38,10]:start[room];
      assert(pathTo(room,from,sides(npc),s),room+' '+npc.id+' unreachable '+m);
    }
    for(const o of items.filter(o=>o.door))assert(!tileBlocked(o.door,...o.spawn,s),o.door+' blocked');
  }
}
assert.equal(clockText(s.clock.minute),'00:00');
assert.equal(occurred(s,'withdraw'),'fled');
assert.equal(occurred(s,'pack'),'atGate');
assert.deepEqual(s.clock.events.slice(-2).map(e=>e.id),['pack','withdraw']);
const ask=advanceTime(fresh(),1140),mark=advanceTime(ask,1155);
assert(!here(ask,'innUp','chalk')&&!here(ask,'innUp','mud'));
assert(here(mark,'innUp','chalk')&&here(mark,'innUp','mud'));
assert(!here(mark,'camp','stranger'));
assert(!here(mark,'innUp','window').acts);
assert(take(ask,'askKeeper').flags.askedKeeper);
const erased=take(take(mark,'scout'),'erase');
assert(!here(erased,'innUp','chalk')&&here(erased,'innUp','mud'));
assert.equal(occurred(take(erased,'night'),'attempt'),'cancelled');
assert(!here(take(erased,'night'),'innUp','burglar'));
const sleeping=take(fresh(),'night');
assert.equal(sleeping.clock.minute,breakIn);
assert(here(sleeping,'innUp','burglar')&&!here(sleeping,'camp','burglar'));
assert(!sleeping.notes.length&&!sleeping.flags.inquiry&&!sleeping.flags.scout);
assert(!tileBlocked('innUp',22,11,keepPlayerTile(sleeping,'innUp',[22,11])));
const ledger=take(sleeping,'ledger');
assert(!atLock(ledger));
assert.equal(act(ledger,'ledger'),ledger);
assert.equal(occurred(advanceTime(ledger,midnight),'withdraw'),'caught');
assert.equal(ledger.loot.length,1);
assert(ready(take(ledger,'witness')));
const old={phase:1,flags:{scout:true},notes:['自己的窗框被刻了三角记号']};
assert(atLock(restoreClock(old)));
assert.equal(restoreClock({...old,phase:3}).clock.minute,sunrise);
const trusted=take(take(fresh(),'badge','tavern'),'drunk','tavern');
assert(!actions({...trusted,place:'yard'}).some(a=>a.id==='return'));
const early=take(take(trusted,'cage','yard'),'return','yard');
assert.equal(early.phase,0);
const quiet=take(early,'night');
assert(atLock(quiet));
assert(!actions(quiet).some(a=>a.id==='alarm'));
for(const [source,result] of [[quiet,'stolen'],[take(quiet,'ledger'),'caught'],[advanceTime(quiet,midnight,{guarding:true}),'scared']]){
  const dawn=take(source,'dawn');
  assert.equal(dawn.phase,3);
  assert.equal(occurred(dawn,'pack'),'quiet');
  assert.equal(occurred(dawn,'withdraw'),result);
  assert.deepEqual(restoreClock(dawn),dawn);
  assert.equal(dawn.clock.minute,sunrise);
}
const attack=take(sleeping,'alarm','gate');
const fight=take(take(attack,'evacuate','gate'),'fight','gate');
assert.equal(fight.phase,3);
assert.equal(fight.clock.minute,sunrise);
assert.equal(take(take(take(attack,'find','yard'),'cage','yard'),'return','yard').flags.returned,'late');
assert.equal(take(take(fight,'thanks','square'),'leave','square').phase,4);
console.log('PASS 361 clock checkpoints,',observed.size,'schedule states, saves, missed clues, theft, defense and dawn');
`,ctx);
