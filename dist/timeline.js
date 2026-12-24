// World minutes since midnight of the arrival day. No browser or wall clock here.
// The authored queue is immutable. A save stores committed outcomes, never timers.
const timeline=(()=>{
const dusk=18*60, breakIn=23*60+30, midnight=24*60, sunrise=30*60;
const newClock=()=>({minute:dusk,events:[]});
function clockText(minute){
  return [Math.floor(minute/60)%24,minute%60].map(n=>String(n).padStart(2,'0')).join(':');
}
const occurred=(s,id)=>s.clock?.events.find(e=>e.id===id)?.result;
const markedDoor=s=>occurred(s,'mark')==='chalk'&&!s.flags.erased;
const atLock=s=>s.phase===1&&occurred(s,'attempt')==='picking'&&!s.flags.ledger&&!s.flags.burglarFled&&!occurred(s,'withdraw');
const timeQueue=[
  [18,25,'scoutLeaves'],
  [18,40,'farmHome'],
  [18,58,'toCounter'],
  [19,0,'inquiry',(s,c)=>s.flags.raid||s.flags.scoutGone||c.absent?'absent':'answered'],
  [19,13,'toMark'],
  [19,15,'mark',(s,c)=>!c.absent&&!s.flags.scoutGone&&occurred(s,'inquiry')==='answered'?'chalk':'cancelled'],
  [19,40,'weaverHome'],
  [19,55,'scoutBack'],
  [20,10,'mayorHome'],
  [20,30,'carpenterHome'],
  [21,0,'ronLeaves'],
  [21,13,'toCellar'],
  [21,15,'ronArrives'],
  [21,30,'patientUp'],
  [22,45,'burglarLeaves'],
  [23,27,'toLock'],
  [23,30,'attempt',(s,c)=>c.absent||s.flags.burglarFled||s.flags.raid||s.flags.ledger||!markedDoor(s)?'cancelled':'picking'],
  // Same-minute events are resolved in declaration order. The pack's arrival
  // determines whether the burglar has time to get inside.
  [24,0,'pack',s=>s.flags.returned==='early'?'quiet':'atGate'],
  [24,0,'withdraw',(s,context)=>{
    if(s.flags.ledger)return 'caught';
    if(s.flags.burglarFled)return 'scared';
    if(!atLock(s))return 'cancelled';
    if(occurred(s,'pack')==='atGate')return 'fled';
    return context.guarding?'scared':'stolen';
  }]
].map(([hour,min,id,resolve])=>({at:hour*60+min,id,resolve}));
function advanceTime(s,target,context={}){
  if(s.phase>=2||!Number.isInteger(target)||target<=s.clock.minute)return s;
  const minute=Math.min(midnight,target);
  const clock={minute,events:s.clock.events.slice()};
  const next={...s,clock};
  for(const event of timeQueue){
    if(event.at<=s.clock.minute||event.at>minute||occurred(next,event.id))continue;
    if(event.id==='attempt')next.phase=1;
    const result=event.resolve?.(next,context)??'done';
    clock.events.push({at:event.at,id:event.id,result});
  }
  return next;
}
// Legacy notes about the old window stay in the journal. Rebuild only facts
// that must already be true at the restored phase, without playing old scenes.
function restoreClock(s){
  const min=[s.flags.scout?1155:dusk,breakIn,midnight,sunrise,sunrise][s.phase];
  const max=[breakIn-1,midnight,midnight,sunrise,sunrise][s.phase];
  const minute=Number.isInteger(s.clock?.minute)?Math.max(min,Math.min(max,s.clock.minute)):min;
  const base=advanceTime({...s,phase:0,clock:newClock()},minute);
  const prior=Array.isArray(s.clock?.events)?s.clock.events:[];
  const events=base.clock.events.map(e=>{
    if(!s.clock&&s.phase>=3&&e.id==='withdraw')return {...e,result:'legacy'};
    const saved=prior.find(item=>item?.id===e.id&&item.at===e.at);
    return saved&&typeof saved.result==='string'?{...e,result:saved.result}:e;
  });
  return {...s,clock:{minute,events}};
}
function finishNight(s){
  const resolved=advanceTime(s,midnight);
  return {...resolved,phase:3,place:'square',clock:{...resolved.clock,minute:sunrise}};
}
return Object.freeze({dusk,breakIn,midnight,sunrise,newClock,advanceTime,restoreClock,clockText,finishNight,occurred,markedDoor,atLock});
})();
if(typeof module!=='undefined')module.exports=timeline;
