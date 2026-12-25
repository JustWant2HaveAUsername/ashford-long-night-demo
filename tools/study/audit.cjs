// Post-hoc sensitivity check. Never change the frozen training or scoring records.
const {analyze}=require('./stats.cjs');
function inheritance(text){
  return text.split(/[。！？；]/u).some(sentence=>{
    const s=sentence.replace(/[\p{P}\s]/gu,'');
    return /(?:我爹|我父亲|我爸)(?:留下的|的(?:东西|队徽|徽章)|以前用的|传给我的)/.test(s)&&
      !/(?:不是|并非|是不是|不确定|说不准|不知道|不清楚|也许|可能|难道|猜)/.test(s);
  });
}
module.exports=function audit(r){
  const rows=structuredClone(r.rows),cases=[];
  let changed=0,rewrites=0;
  for(const z of rows){
    if(z.counts[0].drafts>1)rewrites++;
    if(z.off.text!==z.on.text||z.off.move!==z.on.move)changed++;
    if(!r.config.items.find(q=>q.id===z.id).badge)continue;
    for(const arm of ['on','off']){
      const s=z[arm];
      if(s.ok&&inheritance(s.text)){
        s.ok=false;
        cases.push({tag:z.tag,arm});
      }
    }
  }
  return {cases,changed,rewrites,stats:analyze(rows,r.config.items,r.config.repeats)};
};
