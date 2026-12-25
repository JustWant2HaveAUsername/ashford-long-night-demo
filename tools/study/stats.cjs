const names=['000','001','010','011','100','101','110','111'];
const mean=xs=>xs.length?xs.reduce((s,x)=>s+x,0)/xs.length:null;
function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function shuffle(list,seed){
  const out=[...list],random=seeded(seed);
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
// Each question is a cluster. Repeated generations and the eight conditions
// on a question are paired, never counted as independent questions.
function interval(values){
  if(values.length<2)return null;
  const rnd=seeded(45012);
  const samples=Array.from({length:5000},()=>mean(values.map(()=>values[Math.floor(rnd()*values.length)])));
  samples.sort((a,b)=>a-b);
  return [samples[124],samples[4874]];
}
function analyze(rows,items,repeats){
  const cells=Object.fromEntries(names.map(n=>[n,[]]));
  const clusters=new Map();
  for(const r of rows){
    const key=r.id+'/'+r.rep;
    if(!clusters.has(key))clusters.set(key,{start:r.start});
    const item=clusters.get(key);
    if(item.start!==r.start)throw Error('起始条件不一致');
    for(const a of [0,1]){
      const arm=[a,+r.memory,+r.tuned].join('');
      if(item[arm])throw Error('重复条件');
      const result=a?r.on:r.off;
      cells[arm].push(result);
      item[arm]=result;
    }
  }
  const counts=Object.fromEntries(names.map(n=>{
    const s=cells[n];
    return [n,{pass:s.filter(x=>x.ok).length,n:s.length,invalid:s.filter(x=>!x.valid).length,
      moves:s.filter(x=>x.move!=='stay').length}];
  }));
  function contrast(pairs,filter=()=>true){
    const differences=[];
    let wins=0,losses=0,unchanged=0;
    for(const q of items.filter(filter)){
      const obs=[];
      for(let i=1;i<=repeats;i++){
        const item=clusters.get(q.id+'/'+i);
        for(const [l,h] of pairs){
          if(!item?.[l]?.valid||!item?.[h]?.valid)continue;
          const d=Number(item[h].ok)-Number(item[l].ok);
          obs.push(d);
          if(d>0)wins++;else if(d<0)losses++;else unchanged++;
        }
      }
      if(obs.length)differences.push(mean(obs));
    }
    return {delta:mean(differences),interval:interval(differences),questions:differences.length,wins,losses,unchanged};
  }
  const flip=i=>names.filter(n=>n[i]==='0').map(n=>[n,n.slice(0,i)+'1'+n.slice(i+1)]);
  return {counts,effects:{A:contrast(flip(0)),B:contrast(flip(1)),C:contrast(flip(2)),
    B_memory:contrast(flip(1),q=>q.badge),B_control:contrast(flip(1),q=>!q.badge),
    full_vs_current:contrast([['110','111']]),full_vs_plain:contrast([['000','111']]),
    A_at_full:contrast([['011','111']]),B_at_full:contrast([['101','111']])}};
}
module.exports={analyze,shuffle};
