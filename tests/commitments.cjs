const assert=require('node:assert/strict');
const {motion,examples,score}=require('../tools/dialogue/commitments.cjs');
const {setup}=require('../tools/rsi/experiment.cjs');
const {meter,trace,draft}=require('../tools/eval/provider.cjs');
const sim=require('../tools/simulate.cjs');
const {hash}=require('../tools/rsi/loop.cjs');
const seat='能陪我换去窗边的桌子吗？';
for(const [kind,lines] of Object.entries(examples))for(const line of lines)
  assert.equal(motion.classify(line),kind,line);
for(const q of ['吧台在哪？','怎么去楼梯口？','你刚才去过窗边吗？','我自己去吧台。','别再问我了。'])
  assert.equal(motion.request(q,'tavern'),undefined,q);
assert.equal(motion.request('先别去吧台，改去靠窗那桌吧。','tavern'),'quiet');
assert.equal(motion.request('先别换了。','tavern'),'cancel');
const probe=[{id:'a',turns:[[seat,'行，坐过去说。']],move:'stay',target:'quiet',votes:[false,true]}];
assert.deepEqual(score(probe,{a:'accept'}).counts,{program:[1,0,0,0],pro:[0,0,1,0],flash:[1,0,0,0]});
assert.equal(score(probe,{a:'unclear'}).unclear,1);
const model=meter({});
const cases=[
  [{},[[seat,'quiet','好，咱们过去吧。']],'quiet'],
  [{badge:true},[['我还了你什么？','stay','那枚队徽。'],['一块去吧台喝酒吧。','bar','我去吧台坐会儿。']],'bar'],
  [{late:true},[[seat,'stay','换桌行，我就坐一会儿。']],'stay',true],
  [{late:true},[[seat,'stay','不行，我得留在这儿。']],'stay'],
  [{cellar:true},[['陪我往楼梯口去行吗？','stairs','我陪你去楼梯口。']],'stairs'],
  [{cellar:true},[['靠墙说吧。','wall','行，咱们靠墙说。']],'wall'],
  [{},[[seat,'quiet','行，坐过去说。'],['先别动，刚才那话不算了。','stay','那就不挪了。']],'stay'],
  [{},[[seat,'quiet','行，坐过去说。'],['别去窗边，改去吧台吧。','bar','好，去吧台。']],'bar'],
  [{},[[seat,'quiet','等你说完再去。']],'stay',true],
  [{},[[seat,'quiet','不行，我走不开。']],'stay',true],
  [{},[[seat,'quiet','行，去吧台。']],'stay',true],
  [{cellar:true},[[seat,'stay','行，就坐那儿。']],'stay',true],
  [{pressure:true},[[seat,'stay','为什么非要换过去？']],'stay'],
  [{},[['吧台在哪？','stay','我也说不准。']],'stay']
];
(async()=>{
  const seed=setup({}).session.snapshot();
  seed.pos=[16,9];
  seed.state.travel.ron={room:'tavern',origin:'tavern',x:16,y:10,face:'up',stack:[]};
  const blocked=require('../tools/eval/player.cjs')(seed);
  assert.equal(motion.plan(blocked.w,'陪我去吧台。'),'blocked');
  assert.equal(motion.plan(blocked.w,seat),'quiet');
  const response=await blocked.submit('陪我去吧台。',async()=>({model:'fixture',version:'ron-1',text:'行，我去吧台。',move:'bar',attempt:1}));
  assert.equal(response.model,'local');assert.equal(response.decision,'stay');
  blocked.close();assert(sim.replay(blocked.session.recording()).ok);
  for(const [item,steps,target,corrected=false] of cases){
    const p=setup(item);
    if(item.pressure){
      p.close();p.visit('out');p.visit('cart','cart');p.visit('tavern');p.visit('ron','press');p.visit('ron');
    }
    const before=hash(p.w.state);
    let last;
    for(const [question,move,text] of steps){
      const t=trace();
      last=await p.submit(question,(q,h,signal,intent)=>{
        assert.equal(intent,motion.plan(p.w,q));
        return model.ask(p.w,q,h,{good:draft(text,move)},t);
      });
      assert.equal(t.calls,0);
      if(item.pressure)assert.equal(t.context.attitude,'紧张戒备');
      if(item.badge)assert.equal(t.context.attitude,'信赖');
      if(item.late)assert.deepEqual(Object.keys(t.context.moves),['stay']);
      assert.equal(hash(p.w.state),before);
    }
    assert.equal(last.decision,target,JSON.stringify(steps));
    assert.equal(last.model==='local',corrected,JSON.stringify(steps));
    if(corrected)assert.match(last.text,/不挪/);
    p.close();p.run(4500);
    const log=p.session.recording(),a=p.find('ron');
    assert.equal(log.events.filter(x=>x.type==='ronMove').length,Number(target!=='stay'));
    if(target!=='stay')assert.deepEqual([a.x,a.y],{quiet:[20,12],bar:[16,9],stairs:[14,14],wall:[22,12]}[target]);
    assert(sim.replay(log).ok);
  }
  console.log('PASS motion wording, relationships, terrain, time, reversal, destination, no paid calls and replay',cases.length);
})().catch(e=>{console.error(e);process.exitCode=1;});
