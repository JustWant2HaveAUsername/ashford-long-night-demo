// Only synthetic worlds enter this adapter. Mirror ashford_ron_context's limited
// projection. Production authentication, SQL, quota and player data stay outside.
function project({state:s,area,pos}){
  const a=s.travel?.ron,f=s.flags,d=s.social.done,t=s.social.ties['ron>hero']||{};
  return {room:area,pos,minute:s.clock.minute,phase:s.phase,actor:a&&{
    room:a.room,x:a.x,y:a.y,busy:!!(a.job||a.step||a.paused||a.leaving||a.listening)},
    trust:t.trust,fear:t.fear,debt:t.debt,badge:d.badge,cloak:d.remind,confided:f.cub,
    fled:f.fled,mentor:f.mentor,told:d.tellRon,moved:f.returned!=null||f.kept!=null};
}
let movement;
function requestPlan(w,q){
  movement??=require('node:vm').runInContext('ronMotion',require('../rules.cjs')());
  return movement.plan(w,q);
}
const endpoint='https://api.deepseek.com/chat/completions';
const approve={inCharacter:true,grounded:true,authorized:true};
function draft(text,move='stay'){return {text,move,checked:true};}
function meter({live=0,prices,transport=fetch,study=false,dialogue=false,autonomous=false,paired=false}={}){
  const cap=paired?2700:autonomous?1400:dialogue?1100:study?900:60;
  if(!Number.isInteger(live)||live<0||live>cap)throw Error('模型调用上限应为 1 到 '+cap);
  const key=live&&process.env.RON_EVAL_DEEPSEEK_KEY;
  if(live&&!key)throw Error('真实测试需要独立的本机 RON_EVAL_DEEPSEEK_KEY');
  let sent=0;
  // One budget for the player, Ron, his reviewer and the independent evaluator.
  async function invoke(opts,trace){
    if(sent>=live){trace.exhausted=true;throw Error('调用上限');}
    sent++;trace.calls++;
    const r=await transport(endpoint,{...opts,redirect:'error',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key}});
    if(r.ok){
      const usage=(await r.clone().json()).usage;
      if([usage?.prompt_tokens,usage?.completion_tokens].every(n=>Number.isSafeInteger(n)&&n>=0)){
        trace.metered++;
        trace.input+=usage.prompt_tokens;trace.output+=usage.completion_tokens;
        const hits=usage.prompt_cache_hit_tokens;
        if(Number.isInteger(hits)&&hits>=0&&hits<=usage.prompt_tokens)trace.cached+=hits;
        else trace.cacheUnknown=true;
      }
    }
    return r;
  }
  async function complete(instructions,data,sample,t,model='deepseek-flash'){
    if(model!=='deepseek-flash'&&(!dialogue||model!=='deepseek-v4-pro'))throw Error('未知评审');
    t.model=model;
    if(!live){t.mockCalls++;return sample;}
    const start=performance.now();
    try{
      const body={model:t.model,thinking:{type:'disabled'},max_tokens:autonomous?600:dialogue?380:220,stream:false,
        response_format:{type:'json_object'},messages:[{role:'system',content:instructions},
          {role:'user',content:JSON.stringify(data)}]};
      const res=await invoke({method:'POST',body:JSON.stringify(body),signal:AbortSignal.timeout(dialogue?30000:15000)},t);
      t.status=res.status;
      if(!res.ok){if(autonomous)t.error='HTTP '+res.status;return null;}
      const choice=(await res.json()).choices?.[0];
      if(autonomous){
        t.raw=choice?.message?.content??'';
        if(choice?.finish_reason!=='stop'||choice?.message?.refusal)t.error=choice?.finish_reason||'无结果';
      }
      return choice?.finish_reason==='stop'&&!choice.message.refusal?JSON.parse(choice.message.content):null;
    }catch(e){if(autonomous)t.error=e.name;return null;}
    finally{t.ms=Math.round(performance.now()-start);}
  }
  async function ask(w,question,history,fixture,trace){
    const {handle}=await import('../../supabase/functions/ron/handler.mjs');
    const url='https://simulation.invalid';
    const env={SUPABASE_URL:url,SUPABASE_ANON_KEY:'test',SUPABASE_SERVICE_ROLE_KEY:'test',RON_DEEPSEEK_KEY:'fixture'};
    const body={provider:'deepseek',question,history,revision:1,intent:requestPlan(w,question)};
    const req=new Request(url+'/ron',{method:'POST',headers:{authorization:'Bearer test',
      'Content-Type':'application/json'},body:JSON.stringify(body)});
    const net=async(u,opts)=>{
      if(u===url+'/auth/v1/user')return Response.json({id:'bot',email_confirmed_at:true});
      if(u===url+'/rest/v1/rpc/ashford_ron_context')return Response.json(project(w));
      if(u===url+'/rest/v1/rpc/ashford_ron_turn')return Response.json(true);
      if(u!==endpoint)throw Error('unexpected destination');
      const request=JSON.parse(opts.body);
      trace.model=request.model;
      const input=JSON.parse(request.messages[1].content);
      const review=Object.hasOwn(input,'reply');
      if(!review){
        trace.drafts++;
        trace.context=input.context;
        trace.history=input.history;
      }else trace.reviews++;
      if(!live||fixture.fault){
        trace.mockCalls++;
        const result=review?(fixture.reject?{...approve,grounded:false}:approve):
          (trace.drafts===1?fixture.bad:null)||fixture.good;
        return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]});
      }
      // Optional local experiment overlay, never part of the deployed handler.
      if(fixture.overlay){
        fixture.overlay(request.messages,review);
        opts={...opts,body:JSON.stringify(request)};
      }
      const r=await invoke(opts,trace);
      if(fixture.capture&&!review&&trace.drafts===1&&r.ok){
        try{
          const first=(await r.clone().json()).choices[0];
          if(first.finish_reason==='stop')fixture.capture(JSON.parse(first.message.content));
        }catch{} // A malformed draft remains a failed first attempt.
      }
      return r;
    };
    const start=performance.now();
    const response=await handle(req,k=>env[k],net);
    trace.ms=Math.round(performance.now()-start);
    trace.status=response.status;
    return response.json();
  }
  function cost(t){
    if(!prices||!t.calls||t.metered!==t.calls||t.cacheUnknown&&prices[0]!==prices[1])return null;
    return ((t.input-t.cached)*prices[0]+t.cached*prices[1]+t.output*prices[2])/1e6;
  }
  return {ask,cost,complete};
}
function trace(){
  return {drafts:0,reviews:0,calls:0,mockCalls:0,metered:0,input:0,cached:0,output:0};
}
module.exports={meter,trace,project,draft};
