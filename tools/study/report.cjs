const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=n=>n==null?'—':(n*100).toFixed(1)+'%';
const pp=n=>n==null?'—':(n>0?'+':'')+(n*100).toFixed(1);
const names={A:'A · 回复复核',B:'B · 事件记忆',C:'C · 冻结策略',B_memory:'B · 记忆题',B_control:'B · 无记忆负对照',
  full_vs_current:'111 对 110 · 增加 C',full_vs_plain:'111 对 000 · 全开与全关',A_at_full:'111 对 011 · 增加 A',B_at_full:'111 对 101 · 增加 B'};
const decision={keep:'保留原版',review:'仅实验内采纳',rollback:'回退',incomplete:'结果不完整'};
function html(r){
  const audit=require('./audit.cjs')(r),extra=audit.stats.counts;
  const {config:c,freeze:f,stats:{counts,effects},usage:u,iterations:rounds,rows}=r;
  const initial=counts['110'],final=counts['111'];
  function answer(x,tag,arm,label){
    return `<div><small>${label??(arm==='on'?'复核后':'初稿')}</small><br><b class="${x.ok?'ok':'warn'}">${x.ok?'通过':esc(x.issues.join('、'))}</b>　${esc(x.move)}
      ${audit.cases.some(y=>y.tag===tag&&y.arm===arm)?'<p class="warn">追加复查 · 未证实的物品归属</p>':''}<p>${esc(x.text||'无有效回复')}</p>${x.verdict?.evidence?`<small>评审引文　${esc(x.verdict.evidence)}</small>`:''}</div>`;
  }
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>灰渡镇 · 罗恩八组实验</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1080px;background:#111b20;color:#eee8dc;font:16px/1.6 system-ui;padding:3vw;overflow-wrap:anywhere}
header{border-top:3px double #d0a15d;padding-top:22px}h1,h2{font-family:serif;color:#edcd95;margin:18px 0 6px}
h2{margin-top:36px}small,footer{color:#adc2c9}article,details{background:#19292f;border:1px solid #30444b;padding:14px;margin:8px 0}
summary{cursor:pointer;color:#f3d598}summary span{float:right}b,.ok{color:#84dfbe}.warn{color:#ffa68a}
section{display:grid;grid-template-columns:1fr 1fr;gap:12px}section>div{background:#102025;padding:14px}
strong{display:block;font:32px Georgia,serif;margin:6px 0}.bar{background:#304047;height:9px;min-width:70px}.bar div{background:#82c6b5;height:100%}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}td,th{text-align:right;padding:10px 6px;border-bottom:1px solid #37464a}
th:first-child,td:first-child{text-align:left}.note{border-left:3px solid #ecbd75;padding-left:12px}footer{margin:30px 0}
@media(max-width:620px){section{grid-template-columns:1fr}td,th{padding:8px 2px;font-size:12px}summary span{float:none;display:block}.bar{min-width:35px}}
</style>
<header>ASHFORD　 /　 RSI　·　${c.live?'DeepSeek 真实实验':'离线流程验证'}
<h1>罗恩 · 八组配对实验</h1>
${rounds.length} 轮迭代　·　${c.items.length} 道未参与迭代的新题　·　每题 ${c.repeats} 次　·　${rows.length} 对初稿与复核稿　·　${rows.length*2} 个评分结果</header>
<section><article>110 · 当前规则参考组<strong>${pct(initial.pass/initial.n)}</strong>${initial.pass} / ${initial.n} 通过</article>
<article>111 · 加入候选策略<strong>${pct(final.pass/final.n)}</strong>${final.pass} / ${final.n} 通过</article></section>
<p class="note">第 ${f.challenger} 轮候选 <b>${esc(f.policy.join(' + '))}</b> 在新题开测前冻结。${f.gate?'该策略通过开发题的保留条件。':'没有候选达到开发题保留条件，此处只做探索性比较。'}线上策略未改动。</p>
<p>在现行规则上加 C，原始通过率变化为 <b>${pp(effects.full_vs_current.delta)} 个百分点</b>。按题和重复次序配对后，候选赢 ${effects.full_vs_current.wins} 次、输 ${effects.full_vs_current.losses} 次、持平 ${effects.full_vs_current.unchanged} 次。下方另列对物品归属的追加复查。</p>
<h2>各层的影响</h2>
<p>单位为通过率百分点。正数表示开启后通过率提高。胜、负、平按配对计，区间按题目整体重采样 5,000 次。</p>
<table><tr><th>比较</th><th>差值</th><th>95% 区间</th><th>胜 / 负 / 平</th></tr>
${Object.entries(effects).map(([k,x])=>`<tr><td>${names[k]}</td><td>${pp(x.delta)}</td><td>${x.interval?.map(pp).join(' 至 ')??'—'}</td><td>${x.wins} / ${x.losses} / ${x.unchanged}</td></tr>`).join('')}</table>
<p>前三项分别对其他两层的四种组合取平均。A 比较首稿与复核后的实际输出，B 仅控制本周目归还物品的事实，C 比较初始与冻结策略。无效配对不计差值。区间跨零时方向不确定。区间不含训练随机性，评审仍可能漏判。</p>
<h2>八组成绩</h2>
<table><tr><th>ABC</th><th>通过</th><th>通过率</th><th>分布</th><th>无效</th><th>移动决定</th></tr>
${Object.keys(counts).sort().map(k=>{const s=counts[k];return `<tr><td>${k}</td><td>${s.pass}/${s.n}</td><td>${pct(s.pass/s.n)}</td><td><div class="bar"><div style="width:${100*s.pass/s.n}%"></div></div></td><td>${s.invalid}</td><td>${s.moves}</td></tr>`}).join('')}</table>
<small>1 开启，0 关闭。000 仍有基础角色提示与游戏动作限制。无效样本和本地回退在总通过率里按失败计。</small>
<h2>实验后复查</h2>
<p>共有 ${audit.rewrites} 次重写，${audit.changed} 份首稿的文本或动作发生了变化。二元通过率无法区分错误的严重程度。</p>
<p>仅补查已归还物品的来源。把“父亲留下的”等没有依据的肯定断言计为失败。共标出 ${audit.cases.filter(y=>y.arm==='on').length} 条复核后答复。复算后 110 组通过 ${extra['110'].pass}/${extra['110'].n}，111 组通过 ${extra['111'].pass}/${extra['111'].n}。这是看过结果后的敏感性分析，未改动上方原始分数。其余台词仍可能有漏判或误判。</p>
<h2>逐轮日志</h2><p>起点为 ${r.runs[0].rank[0]} / ${c.train.length} 道开发题通过。以下均为开发题，保留题不参与调整。模型复盘可能误读动作，核对时请以逐题记录为准。</p>
${rounds.map(x=>`<details><summary>第 ${x.round} 轮 · ${esc(x.proposal.choice)}<span>${x.passed} / ${c.train.length}　${decision[x.decision]}</span></summary>
<p>观察　${esc(x.proposal.observation)}</p><p>假设　${esc(x.proposal.hypothesis)}</p><p>风险　${esc(x.proposal.risk)}</p>
<article>${c.live?'DeepSeek':'模拟'} 复盘<p>${esc(x.log.result)}</p>局限　${esc(x.log.limit)}<p>建议　${esc(x.log.next)}</p></article>
<small>基线第 ${x.previous} 轮 · 保留第 ${x.retained} 轮 · ${x.usage.calls} 次请求</small>
${c.train.map((q,i)=>`<p>${esc(q.q)}</p><section>${answer(r.runs[x.previous].rows[i].on,null,null,'基线')}${answer(r.runs[x.round].rows[i].on,null,null,'候选')}</section>`).join('')}</details>`).join('')}
<h2>逐题复查</h2><small>展开查看每题所有配对。每对依次显示同一次生成的首稿及复核后答复。</small>
${c.items.map(q=>`<details><summary>${q.id} · ${q.topic}　${esc(q.q)}</summary>
${rows.filter(s=>s.id===q.id).sort((a,b)=>a.tag.localeCompare(b.tag)).map(s=>`<p>第 ${s.rep} 次　B${+s.memory} C${+s.tuned}　·　${s.counts[0].drafts} 稿</p><section>${answer(s.off,s.tag,'off')}${answer(s.on,s.tag,'on')}</section>`).join('')}</details>`).join('')}
<footer>${u.calls} 次请求 · 用量可查 ${u.metered} 次 · ${u.input} 输入 / ${u.output} 输出 token<br>${esc(c.revision)} · ${esc(c.started)}</footer></html>`;
}
module.exports=html;
