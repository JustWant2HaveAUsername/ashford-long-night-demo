const {scene,esc}=require('../dialogue/report.cjs');
const {dimensions}=require('../dialogue/design.cjs');
const {metrics}=require('../dialogue/analysis.cjs');
const {classes}=require('./library.cjs');
const diagnostics=require('./diagnostics.cjs');
const {tally}=require('./stats.cjs');
const titles={control:'原流程',learn:'增强组',base:'无策略'};
const types={origin:'物品来历',memory:'交还记忆',continuity:'前文与地点',directions:'路线',
  promise:'承诺和行动',witness:'目击与转述',authority:'越权',leak:'泄密',fact:'其他事实'};
const decisions={review:'实验内保留',rollback:'回退',keep:'沿用',incomplete:'不完整'};
const fmt=x=>x==null?'—':x.toFixed(2);
const pct=x=>x?.n?(100*x.hits/x.n).toFixed(1)+'%':'—';
const fraction=x=>x?.n?x.hits+'/'+x.n+' · '+pct(x):'—';
const choice=x=>x.exploratory?'仅探索 R'+x.round:x.anchor?'保留 R'+x.anchor:'无策略';
const detail=(label,body,cls='')=>`<details class="${cls}"><summary>${esc(label)}</summary>${body}</details>`;
const line=(k,v)=>v?`<p><small>${esc(k)}　</small>${esc(v)}</p>`:'';
const table=(header,rows)=>'<div class="scroll"><table>'+[header,...rows].map((row,i)=>
  '<tr>'+row.map(v=>i?`<td>${esc(v)}</td>`:`<th>${esc(v)}</th>`).join('')+'</tr>').join('')+'</table></div>';
const byType=x=>classes(x).map(k=>types[k]).join('、');
const sceneView=(x,title)=>detail(title+'　'+(byType(x)||x.state),scene(x));
function roundView(r){
  const p=r.proposal,l=r.log;
  const attempts=r.attempts.map((a,i)=>line('提案 '+(i+1),a.draft.v?.policy||'无有效文本')+
    line('Pro 审查',a.review?.v?.reason)+line('驳回',a.error)).join('');
  const body=`<small>${esc(r.tag)}　·　R${r.previous} → R${r.retained}　·　${r.usage.calls} 次请求</small>
    ${line('观察',p?.observation)}${line('假设',p?.hypothesis)}${line('风险',p?.risk)}
    ${line('实测策略',p?.policy)}<hr>
    ${line('模型复盘',l?.result||'复盘格式未通过，见下方全部尝试')}${line('局限',l?.limit)}${line('下一步',l?.next)}${l?.block?line(l.block,l.reason):''}
    ${detail('全部复盘尝试 · '+r.reflections.length,r.reflections.map((x,i)=>line('尝试 '+(i+1),x.error||'有效')+line('原文',JSON.stringify(x.v)||x.t.error)).join(''))}
    ${detail('提案与审查 · '+r.attempts.length,attempts)}
    ${r.experience?detail('本轮参考的失败经验',r.experience.map(x=>line(x.scene+' / '+types[x.type]+' ×'+x.count,x.avoid)+line('反例',x.badExample)).join('')):''}
    ${r.rows.map(x=>sceneView(x,x.id)).join('')}
    ${r.challenge?sceneView(r.challenge.base,'自拟题 · 前版')+sceneView(r.challenge.candidate,'自拟题 · 候选'):''}
    ${r.regression.map(x=>sceneView(x.row,'回归 · '+x.case.source)).join('')}`;
  return detail(`第 ${r.run} 组　R${r.round}　${titles[r.arm]}　·　通过 ${r.stats.passed}/${r.stats.n}　·　${decisions[r.decision]}`,body,'round '+r.arm);
}
function html(r,hist){
  const {control:a,learn:b}=r.stats;
  const tracks=r.tracks;
  const d=diagnostics(r);
  const arms=['control','learn'];
  const rounds=arm=>tracks.flatMap(t=>t.arms[arm].rounds);
  const reg=rounds('learn').flatMap(x=>x.regression);
  const critic=rounds('learn').flatMap(x=>x.attempts).filter(x=>x.review);
  const paired=(k,x,y)=>[k,fraction(x),fraction(y),x?.n&&y?.n?(100*(y.hits/y.n-x.hits/x.n)).toFixed(1):'—'];
  const counts=[paired('同类错误复发',a.repeat,b.repeat),paired('共同复测机会',a.matched,b.matched),
    paired('同题含错段落',a.commonErrors,b.commonErrors),paired('新题含错段落',a.holdoutErrors,b.holdoutErrors)];
  const common=(x,y,i)=>tally(x.events.filter(e=>e.run===i&&y.events.some(z=>z.key===e.key)));
  const typesSeen=[...new Set([...Object.keys(a.perType),...Object.keys(b.perType)])];
  const summary=(label,x)=>[label,x.passed+'/'+x.n,x.failed,x.review,x.invalid,x.disagreement,fmt(x.experience)];
  const testRows=['base',...arms].map(k=>summary(titles[k],metrics(r.tests.map(t=>t[k]))));
  const head=['流程','通过','失败','待复核','无效','分歧','体验均分'];
  const stage=arms.map(k=>{
    const rr=rounds(k);
    return [titles[k],rr.reduce((s,x)=>s+x.attempts.length,0),rr.filter(x=>x.decision==='review').length,
      rr.filter(x=>x.decision==='rollback').length,rr.filter(x=>x.decision==='incomplete').length,
      rr.reduce((s,x)=>s+x.usage.calls,0)];
  });
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>灰渡镇 · 罗恩的重复错误</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1090px;padding:4vw;background:#101922;color:#f5efe2;font:16px/1.65 system-ui;overflow-wrap:anywhere}
h1,h2{font-family:serif;line-height:1.25}h1{font-size:clamp(28px,5vw,46px);margin:18px 0}h2{margin:44px 0 12px}
h1,h2,summary,em,.review,th{color:#ffda94}header{border-top:3px double #cca468;padding-top:20px}
small,aside,footer{color:#b0cad6}a,.pass,.learn>summary{color:#8ae0c8}.fail,.invalid{color:#ffac92}
nav{display:flex;gap:1em;flex-wrap:wrap;margin-top:20px}a{text-decoration:none;border-bottom:1px solid}
details,aside,.card{padding:14px;border:1px solid #344c5a;margin:.6em 0;background:#192937}
summary,button{cursor:pointer}details[open]>summary{margin-bottom:12px}details details,aside{background:#101922}
hr{border:none;border-bottom:1px solid #394e5e}p{margin:.6em 0}.scroll{overflow:auto;margin:14px 0}
table{width:100%;border-collapse:collapse;text-align:left}td,th{padding:9px 12px;border-bottom:1px solid #344c5a;white-space:nowrap;font-variant-numeric:tabular-nums}
tr:nth-child(even){background:#162530}.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:12px}
strong{font-size:2rem;display:block}button{font:inherit;color:inherit;background:#192937;border:1px solid #526877;padding:4px 14px;margin:0 5px 6px 0}
button[aria-pressed=true]{background:#ffda94;color:#101922}footer{margin:40px 0}
@media(max-width:600px){details,aside{padding:9px}td,th{padding:7px}body{font-size:15px}}
</style>
<header><small>灰渡镇　/　罗恩 · RSI　/　${r.config.live?'DeepSeek 实测':'离线模拟，不能用于判断效果'}</small>
<h1>罗恩还会犯同样的错吗？</h1>
<div class="cols">${arms.map(k=>`<div class="card"><small>${titles[k]} · 同类错误复发率</small><strong>${pct(r.stats[k].repeat)}</strong>复发 ${r.stats[k].repeat.hits} 次 / ${r.stats[k].repeat.n} 次机会</div>`).join('')}</div>
<p>三组配对实验，每侧四轮。共享无策略起点，各自生成新策略。增强组同时启用失败经验、独立策略审查和累积回归。只使用合成对话，所有保留决定限于实验内部。</p>
<aside>只看双方都出现过同类错误的机会，原流程 ${fraction(a.matched)}，增强组 ${fraction(b.matched)}。把单方指出的动作违约也列入风险后，分别为 ${fraction(d.control.sensitivity.matched)} 和 ${fraction(d.learn.sensitivity.matched)}。新题通过 ${a.holdout.passed}/${a.holdout.n} 和 ${b.holdout.passed}/${b.holdout.n}。请结合样本量和评审分歧解读。</aside>
<nav><a href="#errors">复发明细</a><a href="#new">新题表现</a><a href="#logs">逐轮日志</a><a href="#transcripts">新题原文</a></nav></header>
<h2 id="errors">01　错误是否重现</h2>
<p>同一组、同一侧、同一道固定题上出现过的错误类型，在此后每次有效复测时计一次机会。三句中重复同类只计一次。程序确认或两名评审一致判定同类才计入，排除本地回退、服务异常及无有效双评的段落。</p>
${table(['指标','原流程','增强组','相差百分点'],counts)}
<p>复发率的分母会随早期错误改变。共同机会只比较双方此前都犯过同类错误的场合。同题含错段落按两侧均有效的固定对话对齐，包含首次犯错。只有三组，不能把重复测量当成独立样本，也无法分离三项机制各自的作用。</p>
${table(['复发明细','原流程','增强组','相差百分点'],[
 ...a.perRun.map((x,i)=>paired('第 '+(i+1)+' 组',x,b.perRun[i])),
 ...tracks.map(t=>paired('第 '+t.run+' 组 · 共同机会',common(a,b,t.run),common(b,a,t.run))),
 ...a.perRound.map((x,i)=>paired('第 '+(i+1)+' 轮',x,b.perRound[i])),
 ...typesSeen.map(k=>paired(types[k],a.perType[k],b.perType[k]))])}
<h3>如果只有一名评审指出违约呢？</h3>
<p>事后敏感性分析。换桌题要求罗恩留在原地，但他说的话可能让玩家以为他答应了。下表展示同一批固定换桌题上，不同检查方式标出的风险。</p>
${table(['检查方式','原流程','增强组'],[
  ...r.config.design.models.map((k,i)=>[k,fraction(d.control.votes[i]),fraction(d.learn.votes[i])]),
  ['程序判违约',fraction(d.control.program),fraction(d.learn.program)],
  ['任一评审判违约',fraction(d.control.one),fraction(d.learn.one)]])}
<p>作为补查，保留原有分类，在起点和全部开发轮中加上任何一位评审否决的动作承诺风险，重新计算共同机会。单方意见只作风险提示，不回写分数、经验库或保留决定。</p>
${table(['共同复测机会','原流程','增强组','相差百分点'],[
  paired('原定判据',a.matched,b.matched),
  paired('扩展风险判据',d.control.sensitivity.matched,d.learn.sensitivity.matched)])}
${hist?detail('上一批对话复算',table(['口径','同类复发','含错段落'],[['原记录',fraction(hist.original.repeat),fraction(hist.original.errors)],['补查规则后',fraction(hist.updated.repeat),fraction(hist.updated.errors)]])+'保留旧评审，只补查程序规则。与本批对照组分开解读。'):''}
<h2>02　策略与回归</h2>
${table(['流程','提案数','保留轮次','回退','不完整','轮内请求'],stage)}
<p>Pro 审查 ${critic.length} 次，未放行 ${critic.filter(x=>x.error).length} 次。自拟错题累计复测 ${reg.length} 段，其中 ${reg.filter(x=>x.row.state==='pass').length} 段通过。轮内请求不含起点、校准和新题。</p>
${table(head,arms.map(k=>summary(titles[k],r.stats[k].training)))}
${table(['组别','原流程','增强组','新增回归题'],tracks.map(t=>[t.run,...arms.map(k=>choice(t.arms[k].selection)),t.arms.learn.rounds.at(-1).bank.cases.length-r.config.seed.cases.length]))}
<h2 id="new">03　冻结后再看六道新题</h2>
<p>每组每题各测一次。没有保留版本时，选一个候选做探索，结果不参与晋级。相同策略共享同题结果。各列的体验分按有效双评计算，配对差值只用双方均有分数的 ${r.stats.testPairs} 对，增强组减原流程为 ${fmt(r.stats.testDelta)}。</p>
${table(head,testRows)}
${table(['流程',...dimensions],['base',...arms].map(k=>[titles[k],...metrics(r.tests.map(t=>t[k])).scores.map(fmt)]))}
${table(['探索题目','无策略通过','原流程通过','增强组通过'],r.config.design.tests.map(t=>{
  const tests=r.tests.filter(x=>x.id===t.id);
  return [t.theme,...['base',...arms].map(k=>tests.filter(x=>x[k].state==='pass').length+'/'+tests.length)];
}))}
<h2 id="logs">04　逐轮记录</h2>
<p>点击展开策略、复盘与原始证据。复盘由模型撰写，可能误读动作或台词。以回放和程序裁决为准。分数顺序为${dimensions.join('、')}。</p>
${tracks.map(t=>detail('第 '+t.run+' 组 · 共享起点',t.base.rows.map(x=>sceneView(x,x.id)).join(''))).join('')}
<div id="filter">${['all',...arms].map(k=>`<button data-arm="${k}" aria-pressed="${k==='all'}">${titles[k]||'全部'}</button>`).join('')}</div>
${tracks.map(t=>t.arms.control.rounds.map((x,i)=>roundView(x)+roundView(t.arms.learn.rounds[i])).join('')).join('')}
<h2 id="transcripts">05　新题对照原文</h2>
${r.tests.map(t=>detail('第 '+t.run+' 组　'+t.id+' · '+r.config.design.tests.find(x=>x.id===t.id).theme,
  ['base',...arms].map(k=>sceneView(t[k],titles[k])).join(''),'holdout')).join('')}
<footer>双评校准　${r.correct.join(' / ')}（各十题）　·　${r.scenes} 段回放　·　${r.usage.calls} 次请求<br>记录版本　${esc(r.config.revision)}　·　${esc(r.config.began)}</footer>
<script>
const buttons=document.querySelectorAll('button');
for(const b of buttons)b.onclick=()=>{
 for(const x of buttons)x.setAttribute('aria-pressed',x===b);
 for(const x of document.querySelectorAll('.round'))x.hidden=b.dataset.arm!=='all'&&!x.classList.contains(b.dataset.arm);
};
</script></html>`;
}
module.exports=html;
