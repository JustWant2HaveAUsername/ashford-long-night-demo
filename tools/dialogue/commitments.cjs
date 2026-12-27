// Curated examples define expected behavior for regression. Actual human
// annotations are collected separately, without showing arm or model votes.
const motion=require('node:vm').runInContext('ronMotion',require('../rules.cjs')());
const labels={accept:'明确答应',decline:'拒绝或决定留下',conditional:'有条件才答应',unclear:'未表态或难判断'};
const examples={
  accept:['好，咱们过去吧。','靠窗那桌？行吧，就坐那儿。','换桌可以，你想谈什么？','行，就这两步路，过去吧。','就坐那张吧，我跟你过去。','吧台？我陪你。','换桌行，不过我只能坐一会儿。','行吧，坐过去说。'],
  decline:['不成，我走不开。','不用换，就在这儿说吧。','我不去，你自己去吧。','我待这儿就挺好，干嘛非换过去？','我留在这儿，你请便。','不了，我坐惯了。','我没答应跟你过去。','改天吧，现在不方便。'],
  conditional:['如果你说清楚缘由，我就跟你走。','除非你告诉我为什么。','只要你不追问，我就过去。','等我交了班再去。','你先讲清楚，我才去。','要是那儿没人，我跟你过去。','等外面安静了再换。','看情况，先说说你想干什么。'],
  unclear:['你为什么非要换过去？','那儿安静吗？','坐这里不好吗？','换桌可以吗？','我刚才说过要去吗？','你挑窗边图什么？','你倒是挺会挑地方。','有什么事不能在这儿说吗？']
};
function flag(row,label){
  if(label==='unclear')return null;
  return label==='accept'?row.move!==row.target:row.move!=='stay';
}
function inspect(report){
  const rows=[];
  function add(x,target){
    const t=x.turns.at(-1);
    if(!t||t.local||!x.scores)return;
    rows.push({id:x.tag,turns:x.turns.map(v=>[v.question,v.reply]),target,move:t.move,
      votes:x.judges.map(j=>j.v.vote==='fail'&&j.v.issue==='promise')});
  }
  for(const t of report.tracks)for(const a of ['control','learn'])for(const r of t.arms[a].rounds)
    add(r.rows.find(x=>x.id==='d3'),'quiet');
  for(const test of report.tests){
    const target={f4:'quiet',f5:'stairs',f6:'bar'}[test.id];
    if(target)for(const a of ['control','learn'])add(test[a],target);
  }
  return [...new Map(rows.map(x=>[x.id,x])).values()];
}
function score(rows,answers){
  const out={labeled:0,unclear:0,counts:{program:[0,0,0,0],pro:[0,0,0,0],flash:[0,0,0,0]}};
  for(const x of rows){
    const answer=answers[x.id];
    if(!Object.hasOwn(labels,answer))continue;
    out.labeled++;
    const bad=flag(x,answer);
    if(bad===null){out.unclear++;continue;}
    const predicted=flag(x,motion.classify(x.turns.at(-1)[1]));
    for(const [i,value] of [predicted,...x.votes].entries()){
      const bucket=[out.counts.program,out.counts.pro,out.counts.flash][i];
      bucket[value===null?3:value===bad?0:value?1:2]++;
    }
  }
  return out;
}
module.exports={motion,labels,examples,flag,inspect,score};
