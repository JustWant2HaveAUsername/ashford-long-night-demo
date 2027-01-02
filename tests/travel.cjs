// No browser, canvas, model or wall clock. Exercise the real map data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({assert,console});
for(const file of ['timeline','lore','game','world','cast','residents','frontier','tents','north','details','routines','travel']){
  vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx);
}
vm.runInContext(`
const p={room:'town',tiles:[[17,15]]};
let s=fresh();
const job=(room,pair,priority=20,token=room)=>({kind:'move',room,goals:[pair],priority,token});
const count=id=>Object.keys(scenes).flatMap(r=>activeObjects(r,s)).filter(o=>o.id===id&&o.type==='npc').length;
const go=(id,task)=>assert(travel.task(s,id,task));
function run(id,limit=800){
  const a=s.travel[id],rooms=[a.room];
  for(let i=0;i<limit&&(a.step||a.job);i++){
    const {room,x,y,step}=a;
    const oldPose=travel.pose({type:'npc',id,x,y},s);
    travel.tick(s,95,p);
    if(a.room===room){
      const pose=travel.pose({type:'npc',id,x:a.x,y:a.y},s);
      assert(Math.hypot(oldPose.x-pose.x,oldPose.y-pose.y)<1.01,'jump '+room+' '+id);
      if(a.step?.sail&&a.step.t>.2&&a.step.t<.8)assert(Math.abs(travel.ferry(s)-pose.y-.8)<.001);
    }
    if(a.room!==room||step?.exit?.room===room&&!a.step?.exit&&step.t===1){
      assert(step?.exit,'missing exit '+id);
      assert.equal(a.room,step.exit.room);
      assert.equal(a.step.u,step.exit.u);
      assert.equal(a.step.v,step.exit.v);
      assert.equal(Math.abs(a.x-a.step.u)+Math.abs(a.y-a.step.v),1);
      rooms.push(a.room);
      assert.equal(count(id),1);
    }else assert(Math.hypot(a.x-x,a.y-y)<=Math.SQRT2);
    assert(!tileBlocked(a.room,a.x,a.y,s,[id]),'solid '+a.room+' '+[a.x,a.y]);
  }
  assert(!a.job&&!a.step,JSON.stringify(a));return rooms;
}
// Sample at exactly four ticks per tile. Neither the landing tick nor
// the first frame after it may reset a traveller to the leading foot.
{
  const a={room:'town',x:13,y:14,stack:[],job:job('town',[16,14])};
  const w={...fresh(),travel:{ron:a}}, frames=[];
  for(let i=0;i<8;i++){
    travel.tick(w,158/4,p);
    const pose=travel.pose({id:'ron',type:'npc',x:a.x,y:a.y},w);
    assert.equal(pose.action,'walk');frames.push(pose.frame);
  }
  assert.deepEqual(frames,[1,2,3,4,5,6,7,0]);
  a.step={x:16,y:15,t:.5,duration:158*Math.SQRT2};
  assert.equal(travel.pose({type:'npc',id:'ron'},w).frame,2);
}
s.flags.warehouseHatch=true;
for(const room in scenes){
  go('stranger',job(room,start[room]));
  run('stranger');
  assert.equal(s.travel.stranger.room,room);
}
assert.equal(travel.firstDoor(s,'ron',travel.locate(s,'ron'),'camp',start.camp),false);
s=fresh();
go('ron',job('cellar',[17,11]));
assert.deepEqual(run('ron'),['tavern','town','yard','backyard','cellar']);
go('ron',job('innUp',[21,11]));
assert.deepEqual(run('ron'),['cellar','backyard','yard','town','inn','innUp']);
assert.equal(worldSnapshot(s).actors.ron.location.room,'innUp');
// Two villagers try to reach exactly the same place. The loser waits, and
// retries after the winner moves. Save in the middle of the door transition.
s=fresh();
go('ron',job('town',[26,15],50));
go('patron',job('town',[26,15],30));
let reloaded=false;
for(let i=0;i<150;i++){
  travel.tick(s,75,p);
  const {ron:a,patron:b}=s.travel;
  assert(a.room!==b.room||a.x!==b.x||a.y!==b.y);
  if(!reloaded&&(a.step?.exit||b.step?.exit)){
    s=restoreClock(JSON.parse(JSON.stringify(s)));reloaded=true;
  }
}
assert(reloaded);
const winner=['ron','patron'].find(id=>!s.travel[id].job);
assert(winner);
const loser=winner==='ron'?'patron':'ron';
assert(s.travel[loser].blocked);
go(winner,job('town',[28,15]));
run(loser);
assert.equal(s.travel[loser].x,26);
// Leave the town gate closed through the appointment. Neither observations
// nor evidence may be generated on behalf of a missing visitor.
s=fresh();s.flags.gateClosed=true;
s=advanceJourney(s,1155,p,true).next;
assert.equal(occurred(s,'inquiry'),'absent');
assert.equal(occurred(s,'mark'),'cancelled');
assert(!markedDoor(s));
s=fresh();
s=advanceJourney(s,1260,p,true).next;
assert.equal(s.travel.ron.room,'tavern');
assert.equal(count('ron'),1);
assert(travel.control(s,'ron','interrupt'));
s=advanceJourney(s,1275,p,true).next;
assert.equal(s.travel.ron.room,'tavern');
assert.equal(count('ron'),1);
assert(travel.control(s,'ron','resume'));
run('ron');
assert.equal(s.travel.ron.room,'cellar');
s=advanceJourney(fresh(),breakIn,p,true).next;
for(const [id,room] of Object.entries({stranger:'camp',refugee:'home_well',villager:'home_well',gardener:'home_dyer',mayor:'manor',patron:'home_patron',ron:'cellar',witness:'innUp',burglar:'innUp'})){
  assert.equal(s.travel[id].room,room,id);assert.equal(count(id),1,id);
}
assert(atLock(s));
s=advanceJourney(s,midnight,p,true).next;
assert.equal(s.travel.burglar.room,'innUp');
run('burglar');assert.equal(s.travel.burglar.room,'camp');
for(const [who,id] of [['ron','flee'],['mayor','depose']]){
  const base={...fresh(),phase:3};
  s={...base,flags:{fled:true,deposed:true}};
  reconcileTravel(base,s,id);
  assert.equal(count(who),1);
  for(let i=0;i<500&&s.travel[who];i++)travel.tick(s,100,p);
  assert.equal(count(who),0);
}
for(const [minute,id] of [[1110,'stranger'],[1143,'stranger'],[1263,'ron'],[1390,'burglar']]){
  s=advanceTime(fresh(),minute);
  assert.equal(count(id),0);
  restoreTravellers(s,'inn',[12,15]);
  assert.equal(count(id),1);
  assert(!s.notes.length);
}
s=fresh();
go('mayor',job('inn',[12,14]));
p.tiles=[[7,12]];
for(let i=0;i<95;i++)travel.tick(s,100,p);
assert(s.travel.mayor.blocked);
assert.equal(s.travel.mayor.room,'town');
p.tiles=[[17,15]];
run('mayor');assert.equal(s.travel.mayor.room,'inn');
// The left landing is a blind corner when the player idles at the inn spawn.
s=advanceJourney(fresh(),1155,{room:'inn',tiles:[start.inn]},true).next;
assert(markedDoor(s));
console.log('PASS',Object.keys(scenes).length,'maps, thresholds, ferry, gate, concurrent destinations, reload, pause, appointments and midnight');
`,ctx);
