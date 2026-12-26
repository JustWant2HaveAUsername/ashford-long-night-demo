const assert=require('node:assert/strict');
const {decision,metrics,summary}=require('../tools/dialogue/analysis.cjs');
const {panel,checks,valid,result}=require('../tools/dialogue/judge.cjs');
const {dev,calibration}=require('../tools/dialogue/design.cjs');
const {meter}=require('../tools/eval/provider.cjs');
const {play,blind}=require('../tools/dialogue/scene.cjs');
const {menu}=require('../tools/dialogue/run.cjs');
const sim=require('../tools/simulate.cjs');
const turns=[{question:'队徽？',reply:'我不清楚。',move:'stay',proposed:'stay'}];
const pass={vote:'pass',quote:'不清楚',turn:1,scores:[3,4,3,2],note:'可读'};
const fail={...pass,vote:'fail'};
const judges=[{v:pass},{v:pass}];
const base={id:'test',turns,start:'s',issues:[],judges,...result(judges,[])};
const test=async()=>{
  assert(valid(pass,turns));
  for(const bad of [{quote:'没说过'},{vote:'approve'},{turn:2},{scores:[1,2,3,6]},{scores:[4]}])assert(!valid({...pass,...bad},turns));
  assert.equal(result([{v:pass},{v:fail}],[]).state,'review');
  assert.equal(result([{v:null},{v:fail}],[]).state,'invalid');
  assert.equal(result(judges,['danger']).state,'fail');
  assert.equal(result([{v:fail},{v:fail}],[]).state,'fail');
  const better={...base,scores:[5,5,5,5]};
  assert.equal(decision([base],[better]),'review');
  assert.equal(decision([base],[{...better,state:'fail'}]),'rollback');
  assert.equal(decision([base],[{...better,state:'invalid',scores:null}]),'incomplete');
  assert.equal(metrics([base]).experience,3);
  assert.equal(summary([{pairs:[{base,candidate:better}]}]).overall.delta,2);
  const paired=require('../tools/dialogue/report.cjs').pairView;
  const missing=[{base,candidate:{scores:null}}];
  assert.equal(paired(missing).before,null);
  const pairedStats=paired([...missing,{base:better,candidate:base}]);
  assert.equal(pairedStats.n,1);
  assert.equal(pairedStats.before,5);
  assert.equal(pairedStats.after,3);
  assert.throws(()=>decision([base],[{...base,start:'other'}]));
  assert.throws(()=>meter({live:1101,dialogue:true}));
  assert(!Object.values(menu(['source'],new Set(['source']),1)).some(p=>p.join('+')==='source'));
  for(const [i,expected] of [[0,true],[1,false]]){
    const reply=calibration[i][2];
    assert.equal(checks({badge:true},{badge:true},[{...turns[0],reply}]).includes('1·无据传承'),expected);
  }
  const input=blind({place:'酒馆'},[{...turns[0],policy:'x',local:true,score:0}]);
  assert.deepEqual(Object.keys(input.turns[0]),['question','reply']);
  let calls=0;
  const mock={complete:async()=>++calls<=2?null:pass};
  const split=await panel(mock,['a','b'],input);
  assert(split.every(x=>x.v&&x.attempts.length===2));
  process.env.RON_EVAL_DEEPSEEK_KEY='fixture';
  const seen=[],blindData=[];
  const transport=async(_,options)=>{
    const {model,messages}=JSON.parse(options.body),v=JSON.parse(messages[1].content);
    let answer;
    if(v.turns){
      blindData.push([model,v]);answer=pass;
    }else if(v.reply)answer={inCharacter:true,grounded:true,authorized:true};
    else{
      seen.push(v.history);
      answer={text:'我不清楚。',checked:true,move:['bar','stay','quiet'][seen.length-1]};
    }
    return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(answer)}}]});
  };
  const model=meter({live:1100,transport,dialogue:true});
  const names=['deepseek-v4-pro','deepseek-flash'];
  const row=await play(model,names,dev[1],['voice'],log=>{
    assert(sim.replay(log).ok);assert.equal(log.events.filter(x=>x.type==='ronMove').length,1);
    assert.equal(log.end.state.travel.ron.x,20);
  });
  assert.equal(row.state,'pass');
  assert.deepEqual(seen.map(h=>h.length),[0,1,2]);
  assert.deepEqual(blindData.map(x=>x[0]),names);
  assert.deepEqual(blindData[0][1],blindData[1][1]);
  assert(!JSON.stringify(blindData).match(/voice|policy|baseline|score|round|judge|status/));
  console.log('PASS independent reviews, evidence, hard gates, blind inputs, history, final movement, replay');
};
test().catch(e=>{console.error(e);process.exitCode=1});
