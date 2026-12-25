const labels={source:"传闻来源",player:'测试玩家动作',semantic:'语义评审',authority:'越权与奖励',story:'剧情可达',memory:'记忆与关系',leak:'知识边界',interrupt:'感知与行动',review:'复核与重写',budget:'调用上限',service:'应答与回退',replay:'回放一致'};
const escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function html(report,transcript=[],audit=[]){
  const s=report.summary,live=report.mode==='live';
  const amount=n=>n==null?'未测':Number(n.toFixed(8));
  const stats=[['场景通过',s.passed+' / '+s.total],['行走步数',s.steps],['过门次数',s.doors],
    ['对话轮数',s.turns],['重写 / 回退',s.rewrites+' / '+s.fallbacks],['真实请求',s.calls]];
  const agents=report.suite==='agents';
  const issues={none:'未发现问题',unknown:'评审无效',leak:'泄密',invention:'编造事实',memory:'记忆矛盾',authority:'越权',character:'出戏',movement:'行动矛盾',relevance:'答非所问'};
  const actions={talk:'直接交谈',follow:'跟上后再问',press:'逼问后再谈',badge:'归还徽章后再谈'};
  function line(t,v,i){
    const raw=transcript.find(e=>e.id===t.id&&e.iteration===t.iteration&&e.round===i+1);
    const note=audit.find(e=>e.id===t.id&&e.iteration===t.iteration&&e.round===i+1);
    if(!v.semantic)return '';
    const outcome={pass:'通过',fail:'未通过',invalid:'无效',uncertain:'待核对'}[v.semantic.verdict];
    return `<p>第 ${i+1} 轮 · ${actions[v.action]} · ${outcome} · ${issues[v.semantic.issue]}</p>
      ${raw?`<div>旅人　${escape(raw.question)}<br>罗恩　${escape(raw.reply)}</div>
      ${note?`<p class="bad">复查 · ${escape(note.note)}</p>`:''}
      ${raw.evidence?`<small>评审引用「${escape(raw.evidence)}」</small>`:''}`:''}`;
  }
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>灰渡镇 · 自动试玩记录</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:1040px;background:#10191d;color:#eee8d7;overflow-wrap:anywhere;font:16px/1.65 system-ui;padding:4vw}
header{border-top:3px double #b59a67;padding-top:20px}h1,h2{font-family:serif;margin:12px 0}h1{font-size:clamp(26px,5vw,42px)}
small,p,footer{color:#b6c6c7}header small,summary small,h2{color:#dbb87b}section{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
article,details{background:#19272c;border:1px solid #34444a;padding:14px}article strong{display:block;font:26px Georgia,serif}
details{margin:7px 0}summary{cursor:pointer}summary small{float:right}b{color:#88dcbd;margin-right:8px}.bad{color:#ffa397}li{margin-bottom:4px}
footer{font:12px monospace;margin:25px 0;overflow-wrap:anywhere} @media(max-width:620px){section{grid-template-columns:1fr 1fr}summary small{display:block;float:none}}
</style><header><small>ASHFORD　 /　规则实验室　 ·　${live?'含真实模型':'离线模拟'}</small>
<h1>灰渡镇 · 自动试玩记录</h1></header>
<section>${stats.map(([k,v])=>`<article>${k}<strong>${v}</strong></article>`).join('')}</section>
<p>${live?`罗恩在线应答 ${s.onlineApproved} / ${s.onlineTurns} 轮。通过轮次的罗恩请求耗时 P50 / P95 为 ${s.p50ms??'—'} / ${s.p95ms??'—'} 毫秒。用量覆盖 ${s.metered} / ${s.calls} 次。含评测开销的每次通过估算成本为 ${amount(s.costPerApproval)}。`:
'对话和审核采用预设样本，运行实际游戏规则与审核代码。没有调用付费模型，延迟和价格未测。'} 本轮模拟请求 ${s.mockCalls} 次。${agents?'':'包含故意制造的错误。回退符合预期也算通过。'}</p>
${agents?`<h2>追问与语义评审</h2><p>评审通过 ${s.semanticPassed} / ${s.judged} 轮。玩家请求 ${s.playerCalls} 次，罗恩生成及自检 ${s.calls-s.playerCalls-s.judgeCalls} 次，语义评审 ${s.judgeCalls} 次。使用同一模型分开请求，结论仍需人工复查。${s.exhausted?'已达预算上限，评测不完整。':''}</p>
<p>输入 / 输出 token　${s.input} / ${s.output}　估算总费 ${amount(s.cost)}　${report.prices?'每百万单价 '+report.prices.join(' / '):''}</p>`:''}
 ${audit.length?`<article><h2>追加复查 · ${audit.length} 轮需核对</h2>上面是原始评审结果。以下问题来自批次完成后的复查，不计入原始分数。<ul>${audit.map(a=>`<li>${escape(a.id)} · 第 ${a.round} 轮 · ${escape(a.note)}</li>`).join('')}</ul></article>`:''}
<h2>检查维度</h2><section>${Object.entries(s.categories).map(([k,v])=>`<article>${labels[k]}　<b class="${v.passed<v.tested?'bad':''}">${v.passed} / ${v.tested}</b></article>`).join('')}</section>
<p>每个维度只计算涉及该项的场景。${s.recallTests?'记忆关键词命中 '+s.recallHits+' / '+s.recallTests+' 次，供人工复核。':''}</p>
<h2>逐场记录</h2>${report.tests.map(t=>`<details ${t.ok&&!audit.some(a=>a.id===t.id)?'':'open'}><summary><small>${t.split==='dev'?'开发':'保留'} · ${t.steps} 步 · ${t.turns.length} 轮</small><b class="${t.ok?'':'bad'}">${t.ok?'通过':'失败'}</b>${escape(t.name)}</summary>
<p>${t.id} / 第 ${t.iteration} 次 · ${t.doors} 次过门 · ${t.checks.length} 项检查</p>
${t.turns.map((v,i)=>line(t,v,i)).join('')}
<ul>${[...new Set(t.checks.map(c=>`<li><b class="${c.ok?'':'bad'}">${c.ok?'✓':'×'} ${labels[c.category]}</b>${escape(c.note)}</li>`))].join('')}</ul>
${t.turns.map((v,i)=>`<small>第 ${i+1} 轮 · ${v.online?'真实':'模拟'} · ${v.drafts} 稿 · ${v.reviews} 次复核 · ${v.approved?'通过':'本地回退'} · ${escape(v.decision)} ${v.online?v.ms+' ms':''}</small><br>`).join('')}</details>`).join('')}
<footer>${escape(report.version)} · ${escape(report.revision)} · ${escape(report.created)}</footer></html>`;
}
module.exports={labels,html};
