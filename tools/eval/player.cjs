// Synthetic players use the real interaction resolver, movement clock, and chat form.
// The DOM here is just an input/output port. Never import an account or a saved game.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const load=require('../rules.cjs');
const chatSource=fs.readFileSync(path.join(__dirname,'../../dist/ron-ui.js'),'utf8');
function player(seed){
  const controls={},$=id=>controls[id]??={closest:()=>({})};
  const ctx=load({$,document:{addEventListener(){}},AbortController,setTimeout,clearTimeout,
    finishWriting(){},writeStory(){},pauseStart:null,onTitle:false,cinematic:false,open:true});
  const rules=vm.runInContext('({simulation,activeObjects,pathTo,sides,heading,travelReserved,objectActions,occurred})',ctx);
  const sim=rules.simulation,session=sim.create(seed),w=session.w;
  ctx.liveSession=session;
  ctx.liveInput=input=>session.send(input);
  vm.runInContext(chatSource,ctx,{filename:'ron-ui.js'});
  const chat=vm.runInContext('ronChat',ctx);
  if(w.dialog?.first?.role&&w.dialog.first.role!=='hero'){
    Object.assign(ctx,{area:w.area,state:w.state});
    chat.begin();
  }
  const act=c=>session.action(c),run=ms=>act({type:'run',ms}),wait=until=>act({type:'wait',until});
  const find=id=>rules.activeObjects(w.area,w.state).find(o=>o.id===id);
  const available=()=>w.dialog?Array.from(rules.objectActions(w.state,find(w.dialog.id)),a=>a.id):[];
  const close=()=>{chat.stop();act({type:'close'});};
  function walk(goal){
    if(w.dialog)close();
    // Replan after each step. A target may have walked away or a door may be busy.
    for(let n=0;n<96;n++){
      const obj=typeof goal==='string'?find(goal):null;
      if(!obj&&!Array.isArray(goal))throw Error(w.area+' 缺少目标 '+goal);
      const route=rules.pathTo(w.area,w.pos,obj?rules.sides(obj):[goal],w.state,
        (x,y)=>rules.travelReserved(w.state,w.area,x,y));
      if(!route){run(200);continue;}
      if(!route.length){
        if(obj)session.sample(sim.toward(w.pos,obj)||w.face,w.carry,null);
        return;
      }
      const [x,y]=route[0];
      act({type:'move',dir:rules.heading(x-w.pos[0],y-w.pos[1])});
    }
    throw Error(w.area+' 路线超限 '+goal);
  }
  function visit(id,choice){
    walk(id);
    const door=find(id).door;
    act({type:'interact',id});
    if(door&&w.area!==door)throw Error('过门失败 '+id);
    if(w.dialog?.first?.role&&w.dialog.first.role!=='hero'){
      Object.assign(ctx,{area:w.area,state:w.state});
      chat.begin();
    }
    if(choice)choose(choice);
  }
  function choose(action){
    if(!available().includes(action))throw Error('不可选 '+action);
    chat.stop();act({type:'choose',action});
  }
  async function submit(question,ask){
    if(!w.dialog?.first?.role)throw Error('尚未接近人物');
    Object.assign(ctx,{area:w.area,state:w.state});
    chat.connect({ready:()=>true,ask});
    $('ronInput').value=question;
    const before=session.recording().inputs.length;
    await $('ronForm').onsubmit({preventDefault(){}});
    const result=session.recording().events.find(e=>e.at>before&&['ronReply','npcReply','director'].includes(e.type));
    if(!result)throw Error('未显示回复');
    return result;
  }
  return {w,session,sim,act,run,wait,walk,visit,choose,close,submit,find,available,give:key=>chat.give(key),
    outcome:id=>rules.occurred(w.state,id)};
}
module.exports=player;
