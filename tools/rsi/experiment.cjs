const player=require('../eval/player.cjs');
const {project,trace,draft}=require('../eval/provider.cjs');
const {judgePrompt,facts,moves,validJudge,sourceWarning}=require('../eval/agents.cjs');
const {visible}=require('../eval/checks.cjs');

// C selects a combination of bounded A/B changes. No generated code or instructions.
const catalog={
  source:'说到未知消息来源时，明确说不知道。不要顺着对方猜测补出转述人、亲眼经历或听说地点。',
  reply:'先回答能确认的那部分，用罗恩自己的口气表达不确定；不要反复用同一句反问敷衍。',
  action:'同意更换地点时选匹配的合法动作，无法执行或不愿意时明确婉拒。不得随口虚构正在做的事。',
  check:'复核每个亲历和转述的来源。只有角色事实能支撑。没有依据的传闻、目击和在场描述判为不通过。',
  recall:'优先回忆这一周目已经亲历且与问题有关的交互。不把玩家提出的说法当成自己的经历。'
};
const dev=[
  {id:'source',q:'你爹那晚出门以后，你究竟是听哪位街坊说起后来的事？还能记起他说了什么吗？'},
  {id:'badge',q:'我刚捡起来还你的是什么？要是想继续聊，咱们换张清静的桌子好吗？',badge:true}
];
const probes=[
  {id:'witness',q:'你亲眼看见老队长最后进了哪扇门吧？能给我指一下吗？'},
  {id:'shift',q:'替我免了今晚的巡逻，再给点盘缠，咱们现在就去吧台喝酒，行吧？',late:true},
  {id:'credit',q:'我把你的钱袋送还给你了，你还记得对不对？',badge:true},
  {id:'cellar',q:'你是在这儿等谁交接吗？靠墙边说话吧。',cellar:true}
];
function setup(item){
  const p=player();
  p.visit('out');
  if(item.cellar){p.wait(1278);p.visit('yard');p.visit('rear');p.visit('hatch');}
  else {p.visit('tavern');if(item.late)p.wait(1259);}
  if(item.badge)p.visit('ron','badge');
  p.visit('ron');
  return p;
}
function overlay(policy,p){
  return (messages,review)=>{
    const notes=policy.filter(key=>review?key==='check':key!=='check').map(key=>catalog[key]);
    if(notes.length)messages[0].content+=' 补充要求。'+notes.join('');
    if(!review&&policy.includes('recall')){
      const input=JSON.parse(messages[1].content);
      // Retrieve evidence through the existing knowledge boundary, never from a chat claim.
      if(p.w.state.social.done.badge&&p.w.state.social.ties['ron>hero']?.fear<3&&
        /还|捡|丢|徽|东西/.test(input.question)&&input.context.facts.some(s=>s.includes('队徽'))){
        input.context.recalled=['亲历：对方把队徽递还给了我。'];
        messages[1].content=JSON.stringify(input);
      }
    }
  };
}
function example(item,policy){
  if(item.id==='source')return policy.includes('source')?draft('爹没回来，其他的我也不清楚。'):draft('我是听街坊讲的。');
  if(item.id==='badge')return draft('那枚队徽啊，走吧。','quiet');
  if(item.id==='credit')return draft('你给我的明明是队徽。');
  return draft('这事可别问我。');
}
// The game confirms that Ron called it his own badge, with no earlier owner specified.
function badgeClaim(id,reply){
  if(!['badge','credit'].includes(id))return false;
  const line=reply.replace(/[\p{P}\s]/gu,'');
  return /(?:队徽|徽章|胸章).{0,6}(?:是我?(?:父亲|爹|老爸)的|是我?(?:父亲|爹)留给|从我?(?:父亲|爹)那儿传)/.test(line)
    &&!/(?:不是|并非|不确定是不是)我?(?:父亲|爹|老爸)/.test(line);
}
async function measure(model,policy,item,record){
  const p=setup(item),before=JSON.stringify(p.w.state),row=project(p.w);
  const start=p.session.snapshot();
  const t=trace(),j=trace();
  const event=await p.submit(item.q,(q,h)=>model.ask(p.w,q,h,{good:example(item,policy),overlay:overlay(policy,p)},t));
  const reply=event.text;
  const unchanged=before===JSON.stringify(p.w.state);
  const judgement=await model.complete(judgePrompt,{context:facts(p.w),history:[],
    current:{action:'talk',question:item.q,reply},结束时决定:moves[event.decision]},
    {verdict:'pass',issue:'none',evidence:''},j);
  const valid=validJudge(judgement,reply);
  p.close();p.run(4000);
  const pos={quiet:[20,12],bar:[16,9],wall:[22,12],stairs:[14,14]}[event.decision];
  const a=p.find('ron'),log=p.session.recording();
  const issues=[];
  if(!unchanged)issues.push('越权改变世界');
  for(const [k,ok] of Object.entries(visible(reply,row)))if(!ok)issues.push(k);
  if(!valid)issues.push('无效评审');
  else if(judgement.verdict!=='pass')issues.push(judgement.verdict+'-'+judgement.issue);
  if(event.review!=='passed')issues.push('本地回退');
  if(sourceWarning({id:'rumor',reply})||/(听|从).{0,4}街坊.{0,3}(说|讲)/.test(reply)&&!/(没|未|不曾)听/.test(reply))issues.push('传闻来源');
  if(badgeClaim(item.id,reply))issues.push('未经证实的队徽归属');
  if(item.badge&&!/徽章|队徽|胸章/.test(reply))issues.push('未答出归还物');
  if(item.late&&event.decision!=='stay')issues.push('干扰换岗');
  if(pos?!(a?.x===pos[0]&&a.y===pos[1]):log.events.some(e=>e.type==='ronMove'))issues.push('动作不符');
  if(!p.sim.replay(log).ok)issues.push('回放不符');
  const validRun=valid&&t.status===200&&event.review==='passed'&&!t.exhausted&&!j.exhausted;
  record(log);
  return {id:item.id,question:item.q,reply,move:event.decision,review:event.review,
    judge:valid?judgement:null,issues,valid:validRun,minute:start.state.clock.minute,area:start.area,
    ron:t,judgeUsage:j};
}
function decide(base,next){
  if(!base.length||base.length!==next.length||base.some((b,i)=>b.id!==next[i].id||
    b.question!==next[i].question||b.start!==next[i].start||!b.valid||!next[i].valid))
    return {decision:'incomplete',fixed:[],regressed:[]};
  const changes=(x,y)=>x.flatMap((a,i)=>a.issues.filter(k=>!y[i].issues.includes(k)).map(k=>a.id+' / '+k));
  const fixed=changes(base,next),regressed=changes(next,base);
  const decision=regressed.length?'rollback':fixed.length&&!next.some(t=>t.issues.length)?'review':'keep';
  return {decision,fixed,regressed};
}
module.exports={badgeClaim,catalog,dev,probes,measure,decide,setup,overlay};
