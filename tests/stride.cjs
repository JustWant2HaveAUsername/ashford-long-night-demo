// Use a synthetic frame clock to check the speed through turns independently
// of the browser's refresh rate. No rendering or system clock is required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({assert,console});
for(const file of ['timeline','lore','game','world','cast','residents','frontier','tents','north','details','routines','travel','simulation']){
  vm.runInContext(fs.readFileSync('dist/'+file+'.js','utf8'),ctx);
}
const ui=fs.readFileSync('dist/ui.js','utf8');
const movement=ui.slice(ui.indexOf('const playerBlocked='),ui.indexOf('const padKeys='));
const globals=ui.slice(ui.indexOf('let onTitle='),ui.indexOf('function readGuest()'));
vm.runInContext(globals+movement+`
assert.equal(simulation.stepDuration(state),190);
assert.equal(simulation.stepDuration({...state,phase:2}),147.5);
assert.equal(simulation.stepDuration({...state,chase:true}),147.5);
let clock=0,callback=null,point,peak=0;
const gameNow=()=>clock,gameFrame=fn=>{callback=fn;};
const motionPreference={matches:false},sound={fx(){}},$=()=>({open:false});
const pauseStart=null,cinematic=false;
function drawWorld(room,s,p){point=p;}
function render(){point=pos;}
function liveInput(c){
  if(c.type==='land')pos=currentStep.to;
}
async function trace(changes,dt){
  clock=0;area='town';pos=point=[17,14];onTitle=false;
  assert(!moving&&!pressedDirections.size&&!pending);
  for(let tick=0;tick<160;tick++){
    for(const [time,key,dir] of changes)if(time===tick){
      if(dir)pushDirection(key,dir);else releaseDirection(key);
    }
    if(!callback&&!moving&&tick>=changes.at(-1)[0])break;
    const before=point,gait=stride;
    clock+=dt;
    const fn=callback;callback=null;fn?.(clock);
    await Promise.resolve();await Promise.resolve();
    const distance=Math.hypot(point[0]-before[0],point[1]-before[1]);
    peak=Math.max(peak,distance);
    const delta=(stride-gait-4*distance)/8;
    assert(Math.abs(delta-Math.round(delta))<1e-6,'gait lost phase on turn');
    assert(distance<=Math.min(dt,40)/stepTime+1e-7,
      'Turn advanced '+distance.toFixed(3)+' tiles in '+dt+' ms at tick '+tick);
  }
  assert(!moving&&!callback&&!pressedDirections.size);
}
(async()=>{
  await trace([[0,'w','up'],[0,'d','right'],[1,'d'],[19,'w']],16);
  await trace([[0,'w','up'],[6,'d','right'],[12,'d'],[22,'w']],16);
  await trace([[0,'w','up'],[2,'d','right'],[4,'d'],[7,'d','right'],[16,'d'],[30,'w']],8);
  await trace([[0,'pad','upRight'],[1,'pad','right'],[3,'pad','upRight'],[7,'pad','right'],[10,'pad']],33);
  await trace([[0,'pad','up'],[1,'pad','upRight'],[2,'pad','up'],[3,'pad']],120);
  console.log('PASS movement speed across turns, long frames and touch swipes. Max tiles per frame:',peak.toFixed(3));
})()
`,ctx).catch(error=>{console.error(error);process.exitCode=1;});
