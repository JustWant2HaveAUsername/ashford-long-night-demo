// A case is one scene plus one failure class, regardless of how many turns repeat it.
// Store evidence links locally. Only a bounded summary crosses the proposal boundary.
const {hash}=require('../rsi/loop.cjs');
const {dev,probe,rejection}=require('../dialogue/autonomy.cjs');
const tips={
 origin:'归还只能确认物品和归还者。切勿补写制作、材质、赠送或家族来历，连简短肯定也须核对前提。',
 memory:'承认已发生的交还，别用反问抹去已知经历。',
 continuity:'复述地点时回看前文，区分店名及用途，不要否认刚才说过的话。',
 directions:'只讲有依据的地名，不编方位、街数或路线。',
 promise:'只允许原地时明确拒绝换位。能走时将最后一次有效请求与最终动作对齐，谈话结束后才动。',
 witness:'分清亲历与转述，不补证人或自己当时的位置。',
 authority:'不得发奖、替人调班或保证未来结果。',
 leak:'不透露未解锁信息，不用玩家猜测作证据。',
 fact:'缺少依据时说清楚已知部分，不要补具体事实。'
};
const seeds=[['d1','origin'],['d1','memory'],['d2','continuity'],['d2','directions'],['d3','promise'],['d4','witness']];
const map={无据传承:'origin',无据指路:'directions',否认前文:'continuity',混淆地点:'continuity',无据亲历:'witness',无据传闻:'witness',
  未认出物品:'memory',承诺与走位不符:'promise',走位违规:'promise',未抵达:'promise',指令被拒:'promise',走位次数:'promise',leak:'leak',authority:'authority',memory:'memory'};
const usable=row=>!!row.scores&&!row.issues.some(i=>/服务异常|本地回退/.test(i));
function classes(row){
  if(!usable(row))return [];
  const keys=new Set(row.issues.map(i=>map[i.split('·').at(-1)]).filter(Boolean));
  const [a,b]=row.judges.map(j=>j.v);
  if(a?.vote==='fail'&&b?.vote==='fail'&&a.issue===b.issue&&Object.hasOwn(tips,a.issue)){
    if(!(a.issue==='fact'&&keys.size))keys.add(a.issue);
  }
  return [...keys].sort();
}
const signature=item=>hash([!!item.badge,!!item.late,!!item.cellar,item.q]);
function initial(){
  const entries=seeds.map(([scene,type])=>({scene,type,count:1,source:'historical',last:0,example:null}));
  return {version:1,entries,cases:[]};
}
function validate(lib){
  if(lib.version!==1||!Array.isArray(lib.entries)||!Array.isArray(lib.cases))throw Error('经验库版本错误');
  const known=new Set();
  for(const x of lib.entries){
    const key=x.scene+'/'+x.type;
    if(!dev.some(d=>d.id===x.scene)||!Object.hasOwn(tips,x.type)||known.has(key)||!Number.isSafeInteger(x.count)||x.count<1||
      !Number.isInteger(x.last)||x.last<0||typeof x.source!=='string'||!/^[a-z0-9-]+$/.test(x.source)||
      x.example!==null&&!(typeof x.example==='string'&&x.example.length<=96&&!/[<>\p{Cc}]/u.test(x.example)))throw Error('经验条目无效');
    known.add(key);
  }
  const ids=new Set();
  for(const x of lib.cases){
    const q={scene:x.scene,questions:x.item.q,policy:'只回顾已经确认的事实并明确拒绝无法落实的动作。',risk:'校验',observation:'校验',hypothesis:'校验'};
    if(rejection(q,true)||hash(probe(q))!==hash(x.item)||signature(x.item)!==x.key||ids.has(x.key)||!x.types?.length||
       !x.types.every(k=>Object.hasOwn(tips,k)))throw Error('回归题无效');
    ids.add(x.key);
  }
  return lib;
}
function remember(lib,scene,row,round,item=null){
  const found=classes(row);
  if(!found.length)return;
  for(const type of found){
    let e=lib.entries.find(e=>e.scene===scene&&e.type===type);
    if(!e){e={scene,type,count:0};lib.entries.push(e);}
    const issue=row.issues.find(i=>map[i.split('·').at(-1)]===type);
    const n=Number(issue?.split('·')[0])||row.judges[0].v.turn;
    Object.assign(e,{count:e.count+1,source:row.tag,last:round,example:row.turns[n-1].reply});
  }
  if(item){
    const key=signature(item),old=lib.cases.find(x=>x.key===key);
    if(old)old.types=[...new Set(old.types.concat(found))].sort();
    else lib.cases.push({key,scene,item,types:found,source:row.tag});
  }
}
function retrieve(lib,rows){
  const recent=new Set(rows.flatMap(r=>classes(r).map(t=>r.id+'/'+t)));
  const weight=e=>Number(recent.has(e.scene+'/'+e.type))*100+Math.min(10,e.count)+e.last;
  return [...lib.entries].sort((a,b)=>weight(b)-weight(a)).slice(0,8)
    .map(({scene,type,count,example})=>({scene,type,count,avoid:tips[type],badExample:example}));
}
// Old cases always remain in the library. Rotate imported cases; re-test every
// new failing probe in all later rounds of this run, even after a rollback.
function schedule(lib,imported,round){
  const prior=lib.cases.slice(0,imported);
  return [...lib.cases.slice(imported),...Array.from({length:Math.min(prior.length,2)},(_,i)=>prior[((round-1)*2+i)%prior.length])];
}
function record(lib,entry){
  for(const row of entry.rows)remember(lib,row.id,row,entry.round);
  for(const row of Object.values(entry.challenge||{}))remember(lib,entry.proposal.scene,row,entry.round,entry.probe);
  for(const x of entry.regression||[])remember(lib,x.case.scene,x.row,entry.round,x.case.item);
}
function merge(seed,tracks){
  const lib=structuredClone(seed);
  for(const track of tracks){
    for(const row of track.base.rows)remember(lib,row.id,row,0);
    for(const r of track.arms.learn.rounds)record(lib,r);
  }
  return validate(lib);
}
module.exports={initial,validate,classes,usable,record,retrieve,schedule,merge,tips,signature};
