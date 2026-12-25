const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const status={review:'进入人工复查',keep:'保留原策略',rollback:'回退',incomplete:'未完成'};
module.exports=function html({config,iterations,measures,incomplete,retained,usage},audit=[]){
  const samples=new Map(measures.map(s=>[s.name,s]));
  function cell(s){
    const note=audit.find(v=>v.name===s?.name);
    return s?`<p>${esc(s.reply)}</p>${note?`<p class="bad">追加复查　${esc(note.note)}</p>`:''}<small>${esc(s.move)} · ${s.ron.drafts} 稿 · ${s.ron.ms} ms</small>
      <div class="${s.issues.length?'bad':'good'}">${esc(s.issues.join('，')||'通过')}</div>`:'未测';
  }
  const model=config.mode==='live'?'DeepSeek':'模拟';
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>灰渡镇 · 罗恩策略实验</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1020px;background:#10191d;color:#eee8d7;font:16px/1.65 system-ui;padding:4vw;overflow-wrap:anywhere}
header{border-top:3px double #b59a67;padding-top:20px}h1,h2{font-family:serif;margin:12px 0;color:#dbb87b}small,footer{color:#b6c6c7}
article,details{background:#19272c;border:1px solid #34444a;padding:16px;margin:12px 0}summary{cursor:pointer}b,.good{color:#88dcbd}.bad{color:#ffa397}
section{display:grid;grid-template-columns:1fr 1fr;gap:12px}section>div{background:#122025;padding:12px} @media(max-width:520px){section{grid-template-columns:1fr}}
</style><header>ASHFORD / RSI　·　${model} 实验记录<h1>罗恩 · 逐轮策略对照</h1>
${iterations.length} 轮 · ${usage.calls} 次真实请求 · 输入 ${usage.input} / 输出 ${usage.output} token
<p>${incomplete?'实验不完整。':''}实验结束保留 ${esc(retained)}。仅供人工复查，线上版本未变。每轮最后一道是新保留题，复盘只看到开发题及程序决定。每题每个版本只有一次观测。</p></header>
${audit.length?`<article><b>实验后追加复查</b><p>下列问题没有计入原始分数。原始提案、日志和判定保持不变。</p>${audit.map(a=>`<p>${esc(a.name)}　${esc(a.note)}</p>`).join('')}</article>`:''}
<details><summary>展开策略清单</summary>${Object.entries(config.catalog).map(([key,v])=>`<p><b>${esc(key)}</b>　${esc(v)}</p>`).join('')}</details>
${iterations.map(r=>`<article><h2>第 ${r.round} 轮 · ${status[r.decision]}</h2>
<p>${esc(r.previous)} → ${esc(r.candidate)}　·　${r.usage.calls} 次请求　·　实际保留 ${esc(r.retained)}</p>
<h3>${model} 提案</h3>
<p>${esc(r.proposal?.observation??'未收到有效提案')}</p><p>预期　${esc(r.proposal?.hypothesis??'—')}</p><p>风险　${esc(r.proposal?.risk??'—')}</p>
<h3>程序实测</h3><p>改善项　${esc(r.fixed.join('，')||'无')}<br>新增失败　${esc(r.regressed.join('，')||'无')}</p>
${r.baseline.map((name,i)=>`<details ${audit.some(a=>a.name===r.trial[i]||a.name===name)?'open':''}><summary>${i<config.dev.length?'开发':'保留'} · ${esc(samples.get(name).question)}</summary>
<section><div><b>基线</b>${cell(samples.get(name))}</div><div><b>候选</b>${cell(samples.get(r.trial[i]))}</div></section></details>`).join('')}
<h3>${model} 复盘</h3><p>${esc(r.log?.result??'未收到有效复盘')}</p>
<p>局限　${esc(r.log?.limit??'—')}</p><p>下轮建议　${esc(r.log?.next??'—')}</p>
<small>回退版本　${esc(r.rollbackTo)}　·　${esc(r.ended)}</small></article>`).join('')}
<footer>${esc(config.format)} · ${esc(config.revision)} · ${esc(config.started)}</footer></html>`;
};
