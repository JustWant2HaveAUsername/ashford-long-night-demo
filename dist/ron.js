// The model can choose a named destination, never a script, arbitrary tile,
// quest flag or reward. Both live play and replay resolve the move locally.
const ronDecision=(()=>{
  const spots={tavern:{bar:[16,9],quiet:[20,12]},cellar:{stairs:[14,14],wall:[22,12]}};
  function target(w,move){
    const {area,state,pos}=w,a=travel.locate(state,'ron');
    const point=spots[area]?.[move];
    if(!Array.isArray(point)||!a||a.room!==area||state.phase>=2||a.job||a.step||a.paused||a.listening||a.leaving||
       state.clock.minute>=(area==='tavern'?1258:1438))return null;
    const avoid=(x,y)=>x===pos[0]&&y===pos[1]||travelReserved(state,area,x,y,'ron');
    const path=pathTo(area,[a.x,a.y],[point],state,avoid,['ron']);
    return path?.length?point:null;
  }
  function accept(w,c,event){
    if(w.dialog?.id!=='ron'||c.version!=='ron-1'||c.area!==w.area||c.minute!==w.state.clock.minute)return false;
    const a=travel.locate(w.state,'ron');
    if(!a||a.room!==w.area||Math.hypot(a.x-w.pos[0],a.y-w.pos[1])>1.5)return false;
    const {text,move}=c;
    if(typeof text!=='string'||!text.trim()||text.length>96||/[<>\u0000-\u001f]/.test(text)||
       !['stay','bar','quiet','stairs','wall'].includes(move))return false;
    // Earlier recordings aimed at the cloth tile and always resolved to stay.
    const allowed=move==='stay'||(move!=='wall'||c.spots===2)&&!!target(w,move);
    w.dialog.plan=allowed?move:'stay';
    event('ronReply',{version:c.version,model:c.model,review:c.review,attempt:c.attempt,
      text,proposed:move,decision:w.dialog.plan});
    return true;
  }
  function leave(w,event){
    const move=w.dialog?.plan;
    if(!move||move==='stay')return;
    const p=target(w,move);
    // A normal shift (priority 10) supersedes a casual movement.
    const token=p&&issueOrder(w,'ron',{x:p[0],y:p[1],priority:4},'dispatch');
    event('ronMove',{move,token:token||null,result:token?'accepted':'blocked'});
  }
  return {accept,leave};
})();
