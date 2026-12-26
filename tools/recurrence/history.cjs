const {opportunities,tally}=require('./stats.cjs');
const {dev}=require('../dialogue/autonomy.cjs');
const {recheck}=require('../dialogue/audit.cjs');
const {result}=require('../dialogue/judge.cjs');
const {hash}=require('../rsi/loop.cjs');
function history(report){
  if(report.config.version!=='ron-dialogue/2'||hash(dev)!==hash(report.config.dev))throw Error('历史题库不同');
  function score(rescore){
    const training=structuredClone(report.training);
    const tracks=training.map(t=>{
      if(rescore)for(const r of t.rounds)for(const row of r.rows){
        row.issues=recheck(dev.find(d=>d.id===row.id),row.turns,row.issues);
        Object.assign(row,result(row.judges,row.issues));
      }
      return opportunities(t.rounds[0],t.rounds.slice(1),t.run);
    });
    return {repeat:tally(tracks.flatMap(t=>t.events)),perRun:tracks.map(t=>tally(t.events)),
      errors:tally(tracks.flatMap(t=>t.fixed).filter(x=>x.usable).map(x=>({hit:x.now.length})))};
  }
  return {revision:report.config.revision,original:score(false),updated:score(true)};
}
module.exports=history;
