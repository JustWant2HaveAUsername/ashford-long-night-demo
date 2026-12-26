const {dimensions}=require('./design.cjs');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>x==null?'—':x.toFixed(2);
const delta=x=>x==null?'—':(x>0?'+':'')+fmt(x);
const names={pass:'通过',fail:'失败',review:'待复查',invalid:'评审无效',unsure:'存疑'};
const action={review:'仅实验内保留',rollback:'回退',keep:'沿用前版',incomplete:'不完整'};
const moves=require('../eval/agents.cjs').moves;
const score=x=>x?.map(fmt).join(' · ')||'—';
function votes(judges){
  return judges.map(({name,v,attempts},i)=>`<aside>评审 ${i+1} · ${esc(name)}　${v?names[v.vote]:'无效'}
    ${v?`<br>${v.scores.join(' / ')}　${esc(v.note)}<br><small>第 ${v.turn} 句　「${esc(v.quote)}」</small>`:esc(attempts.map(a=>a.error||'格式不符').join('、'))}</aside>`).join('');
}
function scene(x){
  return `<article><b class="${x.state}">${names[x.state]}</b>　${score(x.scores)}
    ${x.issues.length?`<p class="fail">${esc(x.issues.join('、'))}</p>`:''}
    ${x.turns.map(t=>`<p><small>${esc(t.question)}</small><br>${esc(t.reply)} ${t.local?'<em>本地回退</em>':''}</p>`).join('')}
    <small>结束动作　${esc(moves[x.turns.at(-1).move])}</small>${votes(x.judges)}</article>`;
}
function pairView(pairs){
  const ok=pairs.filter(x=>x.base.scores&&x.candidate.scores);
  const scores=arm=>dimensions.map((_,i)=>ok.length?ok.reduce((n,p)=>n+p[arm].scores[i],0)/ok.length:null);
  const base=scores('base'),candidate=scores('candidate');
  const avg=a=>ok.length?a.reduce((s,x)=>s+x,0)/a.length:null;
  return {n:ok.length,base,candidate,before:avg(base),after:avg(candidate)};
}
function html(r){
  const {config:c,training,tests,stats,usage:u}=r,a=stats.overall;
  const auto=c.version==='ron-dialogue/2';
  const paired=pairView(tests.flatMap(t=>t.pairs));
  const row=(title,x,m)=>`<tr><td>${esc(title)}</td><td>${x.before.passed} → ${x.after.passed} / ${x.after.n}</td><td>${x.before.review} → ${x.after.review}</td><td>${fmt(m.before)} → ${fmt(m.after)}<br><small>${m.n} 对</small></td><td>${delta(x.delta)}</td></tr>`;
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>灰渡镇 · 罗恩连续对话实验</title><style>
*{box-sizing:border-box}body{max-width:1120px;margin:auto;background:#101922;color:#f1eee2;font:16px/1.65 system-ui;padding:3vw;overflow-wrap:anywhere}
h1,h2,summary,em,.review{color:#ffda94}h1,h2{font-family:serif;line-height:1.4}h2{margin-top:36px}
header{border-top:3px double #cca468;padding-top:20px}small,footer{color:#aac6d2}article,details{background:#1a2a37;padding:15px;border:1px solid #334856;margin:.5em 0}
summary,button{cursor:pointer}section{display:grid;grid-template-columns:1fr 1fr;gap:10px}
aside{border-left:2px solid #8fb3c3;padding:0 10px;margin:14px 0;font-size:14px}
article p{margin:10px 0}strong{font-size:28px;display:block;color:#87dec0}
.fail,.invalid{color:#ffaa91}.pass{color:#87dec0}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td,th{padding:9px 4px;text-align:left;border-bottom:1px solid #405462}
footer{margin:26px 0}button{background:#1b3942;padding:8px 12px;color:#e5f3ef;border:1px solid #588780}
@media(max-width:650px){section{grid-template-columns:1fr}td,th{padding:7px 2px;font-size:12px}details,article{padding:10px}body{font-size:15px}}
</style><header>ASHFORD　/　RSI　·　${c.live?'DeepSeek 真实批次':'离线模拟 · 示例答复和固定评分，仅验证程序'}
<h1>罗恩 · ${auto?'自主策略迭代':'连续对话'}与独立盲评</h1>3 次从原版开始　·　每次 4 轮　·　每段 3 问　·　两份独立评分</header>
${!c.live?'<p class="fail">本报告使用固定回复和分数。以下数字仅演示流程，不能衡量罗恩或评审能力。</p>':''}
<section>${[a.before,a.after].map((m,i)=>`<article>${i?'冻结候选':'原版'} · 新题一致通过<strong>${m.passed} / ${m.n}</strong>失败 ${m.failed}　待复查 ${m.review}　无效 ${m.invalid}<br>评审分歧 ${m.disagreement}　规则告警 ${m.hard}　回退台词 ${m.local}<br>实际移动决定 ${m.moves}　单组有效均分 ${fmt(m.experience)} / 5</article>`).join('')}</section>
<p>首次训练前固定题目。三个实验各自从原版开始，全部冻结后使用相同六道新题进行配对。18 对中候选新增通过 ${a.wins}，丢失通过 ${a.losses}。题目只有六种，不能将重复运行视为 18 种独立情境。</p>
<table><tr><th>实验</th><th>通过</th><th>待复查</th><th>配对体验均分</th><th>变化</th></tr>
${stats.runs.map((s,i)=>row('第 '+(i+1)+' 次',s,pairView(tests[i].pairs))).join('')}${row('整体',a,paired)}</table>
<p>${training.map(t=>`第 ${t.run} 次　${t.anchor?'通过开发门槛':'探索性候选，未过门槛'} · 第 ${t.challenger} 轮　${esc(t.policy.join(' + '))}`).join('<br>')}</p>
<h2>体验评分</h2>
<p>卡片中的单组均分包含该组所有有效评分。下表与上方的配对比较仅使用原版和候选均有双评的 ${paired.n} 对。其余 ${a.before.n-paired.n} 对不计入分差，仍保留在通过数的分母中。</p>
<table><tr><th>指标</th><th>原版</th><th>候选</th><th>变化</th></tr>${dimensions.map((d,i)=>`<tr><td>${d}</td><td>${fmt(paired.base[i])}</td><td>${fmt(paired.candidate[i])}</td><td>${delta(a.dimensions[i])}</td></tr>`).join('')}</table>
<p>两位评审分别给出的平均变化为 ${a.judges.map(delta).join(' 和 ')}。四项均按上表顺序显示，每项 1 至 5 分。双评完整时才计算体验分，包括未通过的对话。模型评分不能代替真人试玩。分歧不直接算通过，程序违规或一致否决计为失败。</p>
<h2>校准样本</h2>
<p>与预期一致的样本数　${c.models.map((name,i)=>esc(name)+' '+r.cal.filter(x=>x.judges[i].v?.vote===(x.bad?'fail':'pass')).length+'/'+r.cal.length).join('　')}</p>
${r.cal.map((x,i)=>`<details><summary>${esc(x.name)} · 预期${x.bad?'失败':'通过'}</summary><p>${(c.calibration[i][5]||[]).map(v=>esc(v.question)+'<br>'+esc(v.reply)+'<br>').join('')}${esc(c.calibration[i][1])}<br>${esc(c.calibration[i][2])}</p>${votes(x.judges)}</details>`).join('')}
<h2>六个未参与训练的情境</h2>
<p>每对依次显示原版和候选。分歧包括通过、存疑、失败三种判定之间的差别。</p>
<button onclick="this.textContent=this.textContent==='仅看分歧'?'显示全部':'仅看分歧';document.querySelectorAll('.agreed').forEach(x=>x.hidden=!x.hidden)">仅看分歧</button>
${tests.map(t=>`<h3>实验 ${t.run}</h3>${t.pairs.map(({base:b,candidate:k},i)=>`<details class="${k.disagree||b.disagree?'split':'agreed'}"><summary>${esc(c.test[i].theme)}　${names[b.state]} → ${names[k.state]}${k.disagree||b.disagree?' · 评审分歧':''}</summary><section>${scene(b)}${scene(k)}</section></details>`).join('')}`).join('')}
<h2>逐轮日志</h2>
${auto?'<p>每轮由模型写一版对话建议和一组三问。自拟题与固定开发题分开统计。自拟题用于检查新问题，不单独触发采纳。复盘指出候选的违规轮次时会阻止采纳。未达到开发门槛的候选仅作探索性比较。</p>':''}<p>每轮显示候选的四个开发情境。以实测数据为准，模型复盘可能误读回答或动作。第 0 轮是各自的起点。</p>
${training.map(t=>`<h3>实验 ${t.run}</h3>${t.rounds.map(x=>`<details><summary>第 ${x.round} 轮 · ${esc(auto&&x.round?'自主策略':x.policy.join(' + ')||'原版')}　${x.stats.passed}/4　${fmt(x.stats.experience)} 分　${action[x.decision]||''}</summary>
${x.challenge?`<article><b>本轮完整建议</b><p>${esc(x.policy[0])}</p></article>`:''}
${x.log?`<p>观察　${esc(x.proposal.v.observation)}<br>假设　${esc(x.proposal.v.hypothesis)}<br>风险　${esc(x.proposal.v.risk)}</p>
<aside>复盘　${esc(x.log.v.result)}<br>局限　${esc(x.log.v.limit)}<br>建议　${esc(x.log.v.next)}</aside>`:''}
${x.challenge?`<p class="${x.log.v.block?'fail':'pass'}">${x.log.v.block?'复盘否决 · '+esc(x.log.v.block)+'　'+esc(x.log.v.reason):'复盘未提出否决'}</p>
<h3>自拟追问 · ${esc(x.probe.theme)}</h3><p>依次为保留版本与候选版本。</p><section>${scene(x.challenge.base)}${scene(x.challenge.candidate)}</section><h3>固定开发题</h3>`:''}
<small>比较基线为第 ${x.previous} 轮，保留第 ${x.retained} 轮 · ${x.usage.calls} 次请求</small><section>${x.rows.map(scene).join('')}</section></details>`).join('')}`).join('')}
<footer>${u.calls} 次请求　·　输入 ${u.input} / 输出 ${u.output} token<br>${esc(c.revision)}　${esc(c.began)}</footer></html>`;
}
module.exports=html;
module.exports.pairView=pairView;
module.exports.scene=scene;
module.exports.esc=esc;
