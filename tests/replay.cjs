const assert=require('node:assert/strict');
const sim=require('../tools/simulate.cjs');
const json=x=>JSON.parse(JSON.stringify(x));
const run=ms=>({type:'run',ms}),wait=until=>({type:'wait',until}),move=dir=>({type:'move',dir});
const inspect=id=>({type:'interact',id}),choose=action=>({type:'choose',action});
const seed=(area,pos)=>({...sim.startPoint(),area,pos});
const has=(log,type)=>log.events.some(e=>e.type===type);
function check(initial,actions){
  const original=JSON.stringify(initial);
  const log=json(sim.simulate(initial,actions));
  assert.equal(JSON.stringify(initial),original);
  const r=sim.replay(log);
  assert(r.complete&&r.ok&&r.eventsMatch&&r.stateMatch);
  assert.deepEqual(json(r.snapshot),log.end);
  return log;
}
// Rewind to the middle of a sentence, then fork without changing the recording.
const saved=check(seed('inn',[15,10]),[wait(1140),run(1000)]);
const cursor=saved.events.find(e=>e.type==='speech').at;
const partial=sim.replay(saved,cursor);
assert(partial.ok&&!partial.complete&&partial.snapshot.state.street.heard[0]);
assert(!partial.snapshot.state.flags.inquiry);
const quiet=check(saved.end,[run(7200)]);
const loud=check(saved.end,[move('right'),run(7200)]);
assert(quiet.end.state.flags.inquiry&&quiet.end.state.notes.length===1&&has(quiet,'knowledge'));
assert(loud.end.state.flags.scoutGone&&!loud.end.state.flags.inquiry);
assert(has(loud,'listening')&&has(loud,'flee')&&loud.events.some(e=>e.sense?.heard));
const foot=loud.events.find(e=>e.type==='step').at;
const fork=sim.replay(loud,foot).snapshot;
assert.equal(fork.field.footsteps,550);
assert.deepEqual(check(fork,[run(7200)]).end,loud.end);
const alert=sim.replay(loud,loud.events.find(e=>e.type==='listening').at).snapshot;
assert(alert.state.suspicion.ms>=380&&alert.state.travel.stranger.listening);
assert(has(check(alert,[run(3200)]),'flee'));
const far=check(seed('inn',[14,12]),[wait(1140),run(7000)]);
assert(far.events.some(e=>e.type==='speech'&&e.clarity===1&&e.text.startsWith('……')));
assert.equal(far.end.state.memories[far.end.state.notes[0]].lines.length,1);
const voices=check(seed('inn',[15,10]),[
  {type:'converse',lines:[{id:'witness',text:'第一句。'},{id:'keeper',text:'第二句。'}]},run(800)]);
assert.equal(voices.end.field.chat.elapsed,800);
assert(check(voices.end,[run(2400)]).events.some(e=>e.text==='第二句。'));
// Mid-route snapshot must include unconsumed A* tiles and an interrupted job.
const errand=check(seed('town',[13,12]),[
  {type:'order',id:'villager',request:{room:'inn',x:12,y:14}},run(110),
  {type:'order',mode:'interrupt',id:'villager',request:{room:'town',x:17,y:16,priority:80}},run(400)]);
assert(errand.end.state.travel.villager.stack.length&&errand.end.routes.villager);
const continuation=check(errand.end,[{type:'control',id:'villager',op:'cancel',token:'move-2'},run(7000)]);
assert(has(continuation,'crossing')&&continuation.end.state.travel.villager.room==='inn');
const dialog=check(seed('tavern',[16,13]),[inspect('ron')]);
const choice=check(dialog.end,[choose('badge')]);
assert(has(choice,'ties')&&choice.end.state.social.ties['ron>hero'].debt===1);
assert.throws(()=>sim.simulate(dialog.end,[choose('fight')]));
assert.throws(()=>sim.simulate(sim.startPoint(),[inspect('ron')]));
const end=check(seed('town',[15,4]),[
  wait(1440),inspect('bell'),choose('alarm'),move('left'),move('down'),inspect('refugee'),choose('evacuate'),
  move('right'),move('up'),inspect('beast'),choose('fight'),move('upLeft'),move('left'),move('up'),
  inspect('villager'),choose('thanks'),...Array(4).fill(move('downRight')),move('down'),inspect('road'),choose('leave')]);
assert(end.end.state.phase===4&&has(end,'ending')&&has(end,'blocked')&&end.end.state.loot.length);
assert(!sim.replay({...end,end:quiet.end}).stateMatch);
const wrong=json(saved);
wrong.events.at(-1).text='changed';
assert.equal(sim.replay(wrong).firstMismatch,wrong.events.at(-1).at);
assert.throws(()=>sim.replay({...end,version:'unsupported'}));
assert.throws(()=>sim.replay(end,-1));
const start=performance.now();
const night=sim.simulate(undefined,[run(720000)]);
const duration=performance.now()-start;
assert.equal(night.end.state.clock.minute,1440);
assert(sim.replay(night).ok);
console.log('PASS isolated replay, seek, branches, speech, footsteps, alert, routes, choices, finale, drift checks');
console.log('18:00 to 00:00 in',Math.round(duration),'ms;',night.inputs.length,'inputs,',night.events.length,'events');
