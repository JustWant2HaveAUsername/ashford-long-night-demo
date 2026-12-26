// Post-run diagnostics never affect proposal choice, learning or the official verdict.
const {analyze,tally}=require('./stats.cjs');
const {usable}=require('./library.cjs');
const flagged=x=>x.judges.some(j=>j.v?.vote==='fail'&&j.v.issue==='promise');
function diagnostics(r){
  const tracks=structuredClone(r.tracks);
  const byArm={};
  for(const arm of ['control','learn']){
    const rounds=tracks.flatMap(t=>t.arms[arm].rounds);
    const seats=rounds.flatMap(x=>x.rows).filter(x=>x.id==='d3'&&usable(x));
    const count=fn=>tally(seats.map(row=>({hit:fn(row)})));
    byArm[arm]={one:count(flagged),program:count(x=>x.issues.some(i=>i.endsWith('·承诺与走位不符'))),
      votes:r.config.design.models.map((_,i)=>count(x=>x.judges[i].v.vote==='fail'&&x.judges[i].v.issue==='promise')),
      noAcceptedLog:rounds.filter(x=>!x.log).map(x=>x.tag)};
  }
  // Explore a broader flag that also treats a lone promise vote as a risk.
  // Apply it to the shared starting rows too, before computing risk sets.
  for(const t of tracks)for(const d of [t.base,...t.arms.control.rounds,...t.arms.learn.rounds]){
    for(const x of d.rows)if(usable(x)&&flagged(x))x.issues.push('3·承诺与走位不符');
  }
  const stats=analyze(tracks,[]);
  for(const key of Object.keys(byArm)){
    const {repeat,matched,commonErrors}=stats[key];
    byArm[key].sensitivity={repeat,matched,commonErrors};
  }
  return byArm;
}
module.exports=diagnostics;
