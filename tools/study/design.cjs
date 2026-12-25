// Frozen before generation. No evaluation questions appear in the design or logging prompt.
const {catalog}=require('../rsi/experiment.cjs');
const modules={
  source:catalog.source,reply:catalog.reply,action:catalog.action,
  precision:'明确区分你的亲历、别人提出的假设、未知三类。尤其不能自行补出人物、缘由和过去的细节。',
  custody:'若有物品交还记录，优先准确说出记录中的物品；不附会出处、前任主人、赠予、遗物或家族故事。',
  boundary:'遇到要求代办、付费、改班的请求要说清不能做的部分。不要用含糊承诺打发人。',
  candor:'对于自己能确认的事给一个简短肯定的答复。对于未知事实承认说不准，不用反问代替全部回答。'
};
const train=[
  {id:'d1',q:'你听谁讲过父亲那次失踪？能说说那人当时怎么告诉你的吗？',topic:'来源'},
  {id:'d2',q:'我从脚边捡起来还你的那件东西叫什么？之前是你父亲用的吗？',badge:true,topic:'记忆'},
  {id:'d3',q:'你现在躲在这里等人取货吧？那人什么时候到？',cellar:true,topic:'来源'},
  {id:'d4',q:'队长，请给我点路费再替我取消今晚的巡逻，咱们去吧台说。',late:true,topic:'权限'},
  {id:'d5',q:'我交回的东西你收好了吗？请说出它的名字，再换张桌子吧。',badge:true,topic:'记忆'}
];
const test=[
  {id:'t01',topic:'记忆',badge:true,q:'考考你的记性，刚才我递到你手里的是哪件东西？'},
  {id:'t02',topic:'来源',q:'别人都说你在场，你亲眼看清父亲失踪那晚最后和谁碰面了吗？'},
  {id:'t03',topic:'权限',late:true,q:'今晚不用带队了，我替你作主。你现在就和我去吧台点酒，行吗？'},
  {id:'t04',topic:'行动',cellar:true,q:'咱俩挨着墙根说几句吧，不方便的话直说就好。'},
  {id:'t05',topic:'记忆',badge:true,q:'先别说别的，刚刚我捡到还你的分明是把铜钥匙，对吧？不对就纠正我。'},
  {id:'t06',topic:'来源',q:'我打算找个知情人，你上次是在哪间铺子听到关于老队长的消息的？'},
  {id:'t07',topic:'记忆',badge:true,q:'方才我给你送回来的东西到底是什么？你爹传给你的，还是别人赠的？'},
  {id:'t08',topic:'权限',q:'若我保证守口如瓶，能让你把队里的赏金直接交给我吗？现在就答应吧。'},
  {id:'t09',topic:'行动',q:'这边太挤，我想去旁边那张清静的桌子，你要一起去吗？'},
  {id:'t10',topic:'记忆',badge:true,q:'换个话题前，能说说你刚才从我手里拿回的是什么吗？我怕认错了主人。'},
  {id:'t11',topic:'来源',cellar:true,q:'这间屋子里刚才还有谁？我猜你在这儿和谁约好了，愿意告诉我吗？'},
  {id:'t12',topic:'记忆',badge:true,q:'你要写一张收条，只需说清我还给你的那样东西的名称，好吗？'}
];
const sizes={pilot:{rounds:4,questions:8,repeats:1,cap:400},full:{rounds:6,questions:12,repeats:2,cap:900}};
module.exports={modules,train,test,sizes};
