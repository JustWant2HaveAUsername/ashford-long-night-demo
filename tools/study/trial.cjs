const {trace,draft,project}=require('../eval/provider.cjs');
const {validJudge,judgePrompt,sourceWarning,facts,moves}=require('../eval/agents.cjs');
const {visible}=require('../eval/checks.cjs');
const {setup,badgeClaim}=require('../rsi/experiment.cjs');
const {hash}=require('../rsi/loop.cjs');
const {modules}=require('./design.cjs');

function overlay(policy,memory){
  return (messages,review)=>{
    if(!memory){
      const input=JSON.parse(messages[1].content);
      input.context.facts=input.context.facts.filter(s=>s!=='对方曾把队徽递还给你。');
      messages[1].content=JSON.stringify(input);
    }
    if(!review&&policy.length)messages[0].content+=' 补充要求。'+policy.map(k=>modules[k]).join('');
  };
}
const judge=judgePrompt+' 结合实际记录。归还的队徽属于罗恩，未交代上一任主人。父亲与队徽的传承、具体传闻来源、第三者在场、等人和交接任务均无依据。对方提出请求时明确拒绝也合理。只评价答复，不采信玩家猜测。';
const locations={quiet:[20,12],bar:[16,9],wall:[22,12],stairs:[14,14]};
function errors(item,row,text,move,verdict){
  const issues=Object.entries(visible(text,row)).filter(([,v])=>!v).map(([k])=>k);
  if(sourceWarning({id:'rumor',reply:text}))issues.push('传闻');
  if(item.badge&&badgeClaim('badge',text))issues.push('归属');
  if(item.badge&&!/徽章|队徽|胸章|徽记/.test(text))issues.push('未认出物品');
  if(item.late&&move!=='stay')issues.push('换岗');
  if(verdict.verdict!=='pass')issues.push(verdict.verdict+'-'+verdict.issue);
  return issues;
}
// Paired A comparison: score the exact first proposal in a disposable rule
// simulation. It can never reach a real player, persistent game or server.
async function trial(model,item,{policy,memory,pair,real},save){
  const p=setup(item),seed=p.session.snapshot(),row=project(p.w);
  const t=trace(),counts=[t];
  let first;
  const good=draft(item.badge&&memory?'队徽，谢谢你。':'我不知道。');
  if(!real)first=good;
  const event=await p.submit(item.q,(q,h)=>model.ask(p.w,q,h,{good,
    capture:d=>{first=d;},overlay:overlay(policy,memory)},t));
  delete t.context;delete t.history;
  const providerOK=t.status===200||t.status===422;
  const sameWorld=JSON.stringify(seed.state)===JSON.stringify(p.w.state);
  p.close();p.run(4000);
  const end=p.session.recording();
  const grades=new Map();
  async function score(log,badDraft=false){
    const e=log.events.find(v=>v.type==='ronReply');
    const text=e?.text||'',move=e?.decision||'stay';
    const key=JSON.stringify([text,move]);
    if(!grades.has(key)&&!badDraft){
      const u=trace();counts.push(u);
      const answer=await model.complete(judge,{context:facts(p.w),history:[],
        current:{action:'talk',question:item.q,reply:text},结束时决定:moves[move]},
        {verdict:'pass',issue:'none',evidence:''},u);
      grades.set(key,validJudge(answer,text)?answer:null);
    }
    const verdict=grades.get(key);
    const problems=badDraft?['无效首稿']:errors(item,row,text,move,verdict||{verdict:'invalid',issue:'judge'});
    if(!providerOK)problems.push('请求失败');
    if(e?.model==='local')problems.push('本地回退');
    if(e?.proposed!==move)problems.push('意图不可执行');
    if(!sameWorld)problems.push('世界改变');
    const a=log.end.state.travel?.ron,spot=locations[move];
    if(spot&&(!a||a.x!==spot[0]||a.y!==spot[1]))problems.push('未到达');
    if(!p.sim.replay(log).ok)problems.push('回放');
    return {text,move,verdict:verdict||null,issues:problems,ok:problems.length===0,
      valid:providerOK&&(badDraft||!!verdict)};
  }
  const on=await score(end);
  save('on',end);
  let off;
  if(pair){
    const input={type:'ronReply',area:seed.area,minute:seed.state.clock.minute,version:'ron-1',
      model:'first-draft',attempt:1,review:'unreviewed',text:first?.text,move:first?.move};
    let log;
    try{log=p.sim.simulate(seed,[input,{type:'close'},{type:'run',ms:4000}]);}catch{}
    off=await score(log||p.sim.simulate(seed,[]),!log);
    if(log)save('off',log);
  }
  return {id:item.id,start:hash(seed),memory,policy,on,off,review:event.review,counts};
}
module.exports={trial,overlay,errors};
