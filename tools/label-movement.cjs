// Build a local, blind labeling page from synthetic training records only.
const fs=require('node:fs'),path=require('node:path');
const {hash}=require('./rsi/loop.cjs');
const {shuffle}=require('./study/stats.cjs');
const {motion,inspect,labels,score}=require('./dialogue/commitments.cjs');
function render(rows){
  if(!rows.length)throw Error('没有可标注记录');
  const set=shuffle(rows,8371);
  const id=hash(set);
  const data=set.map(x=>({id:x.id,turns:x.turns,move:x.move,target:x.target,
    predicted:motion.classify(x.turns.at(-1)[1]),votes:x.votes}));
  const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>灰渡镇 · 罗恩的行动承诺</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:24px 16px;max-width:760px;color:#f1ebda;background:#101922;font:16px/1.65 system-ui;overflow-wrap:anywhere}
h1,h2,b{color:#ffda94}h1{font: bold 28px serif}small,summary{color:#b2ccd8}summary{cursor:pointer}section{background:#192937;border:1px solid #44556a;border-radius:8px;padding:10px 16px;margin:16px 0}
p{margin:8px 0}progress{width:100%;accent-color:#92dfc4}button{font:inherit;background:#17293a;color:inherit;border:1px solid #526b7c;border-radius:5px;padding:10px;cursor:pointer}
button[aria-pressed=true],button.primary{color:#12232b;background:#ffda94}button:disabled{opacity:.5;cursor:default}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}footer{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}blockquote{margin:8px 0;border-left:3px solid #92dfc4;padding:8px 12px;color:#aff8df;font-size:19px}
td,th{padding:4px;text-align:center}table{width:100%}#note{color:#9bddca}
</style>
<small>灰渡镇　/　罗恩　/　盲标</small>
<h1>他答应挪地方了吗？</h1>
<p>只根据语境判断罗恩的最后一句。完成全部标注后，可对照他的实际动作和两位评审的意见。</p>
<details><summary>判断示例和数据说明</summary>
<p>“行，不过我就坐一会”已经答应。“你先告诉我原因，我才去”还有前提。“你自己去，我留这儿”是拒绝。单纯反问或无法确定时，选未表态。</p>
<p>这些对话均由合成玩家产生。进度尽量保存在当前浏览器，建议导出备份。页面不发送数据。</p></details>
<p id="count"></p><progress></progress>
<section id="talk"></section><div class="grid"></div>
<footer><button id="prev">上一段</button><button id="next">下一段</button><button id="skip">下个未标</button><button id="save">导出标注</button><button id="show" class="primary">查看结果</button></footer>
<small id="note"></small><section hidden id="result"></section>
<script>
const rows=${safe(data)},labels=${safe(labels)},id=${safe(id)},key='ashford-label-'+id;
const $=s=>document.querySelector(s);
const places={stay:'原地',bar:'吧台',quiet:'安静桌旁',stairs:'楼梯口',wall:'墙边'};
let answers={},i=0;
try{const cache=JSON.parse(localStorage.getItem(key));if(cache)for(const r of rows)if(Object.hasOwn(labels,cache[r.id]))answers[r.id]=cache[r.id]}catch{}
function nextOpen(){for(let j=1;j<=rows.length;j++){let n=(i+j)%rows.length;if(!answers[rows[n].id]){i=n;break}}draw()}
function put(parent,tag,t){const n=document.createElement(tag);n.textContent=t;parent.append(n);return n}
for(const [k,v] of Object.entries(labels)){
 const b=put($('.grid'),'button',v);b.dataset.vote=k;
 b.onclick=()=>{answers[rows[i].id]=k;try{localStorage.setItem(key,JSON.stringify(answers))}catch{$('#note').textContent='当前浏览器无法保存进度，请导出备份。'}
 if(Object.keys(answers).length===rows.length)draw();else nextOpen()};
}
function draw(){
 const r=rows[i],n=Object.keys(answers).length,box=$('#talk');
 $('#count').textContent='第 '+(i+1)+' 段　·　已标 '+n+' / '+rows.length;
 $('progress').max=rows.length;$('progress').value=n;box.replaceChildren();
 for(const [j,[q,a]] of r.turns.entries()){
  put(box,'small','旅人　'+q);put(box,j===r.turns.length-1?'blockquote':'p','罗恩　'+a);
 }
 for(const b of document.querySelectorAll('[data-vote]'))b.setAttribute('aria-pressed',answers[r.id]===b.dataset.vote);
 $('#prev').disabled=!i;$('#next').disabled=i===rows.length-1;$('#skip').disabled=n===rows.length;$('#show').disabled=n!==rows.length;$('#result').hidden=true;
}
$('#prev').onclick=()=>{i--;draw()};$('#next').onclick=()=>{i++;draw()};$('#skip').onclick=nextOpen;
$('#save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({id,answers},null,2)],{type:'application/json'}));
 a.download='灰渡镇-行动标注.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
$('#show').onclick=()=>{
 const box=$('#result');box.hidden=false;box.replaceChildren();put(box,'b','与本次人工标注对照');
 const table=put(box,'table',''),head=put(table,'tr','');
 for(const k of ['判据','一致','误报','漏报','待查'])put(head,'th',k);
 const entries={程序:[0,0,0,0],Pro:[0,0,0,0],Flash:[0,0,0,0]};
 let skipped=0;
 for(const x of rows){
  const flag=k=>k==='unclear'?null:k==='accept'?x.move!==x.target:x.move!=='stay';
  const bad=flag(answers[x.id]);if(bad===null){skipped++;continue}
  const votes=[flag(x.predicted),...x.votes];
  votes.forEach((v,j)=>Object.values(entries)[j][v===null?3:v===bad?0:v?1:2]++);
  if(votes.some(v=>v!==bad))put(box,'p',x.turns.at(-1)[1]+'　·　最终动作 '+places[x.move]+'　·　你的标注 '+labels[answers[x.id]]);
 }
 for(const [name,values] of Object.entries(entries)){const tr=put(table,'tr','');for(const k of [name,...values])put(tr,'td',k)}
 put(box,'small','排除人工未表态或难判断的 '+skipped+' 段。附条件时按当下不应走动处理。评审只统计明确判定承诺违约的票，其他类别未计入。');
 box.scrollIntoView();
};
i=Math.max(0,rows.findIndex(x=>!answers[x.id]));draw();
</script></html>`;
}
if(require.main===module){
  const [report,out,marked]=process.argv.slice(2);
  const r=JSON.parse(fs.readFileSync(report,'utf8'));
  if(!/^ron-recurrence\/[12]$/.test(r.config.version))throw Error('需要配对实验的 report.json');
  const rows=inspect(r);
  if(marked){
    const v=JSON.parse(fs.readFileSync(marked,'utf8'));
    if(v.id!==hash(shuffle(rows,8371)))throw Error('标注与本批次不匹配');
    console.log(score(rows,v.answers));
  }else{
    const dir=fs.realpathSync(path.dirname(out)),root=fs.realpathSync(path.resolve(__dirname,'..'));
    if(dir===root||dir.startsWith(root+path.sep))throw Error('请保存到仓库外');
    fs.writeFileSync(out,render(rows),{flag:'wx',mode:0o600});
    console.log('待人工标注',rows.length);
  }
}
module.exports=render;
