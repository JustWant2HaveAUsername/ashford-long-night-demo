// Browser adapter. Record only world inputs, never the account, credentials,
// UI state, storage or key events outside the game.
let liveSession,street,lastSample;
function startRecording(){
  if(window.ashfordReplay)ronChat.stop();
  residentsAI.enable(state);director.enable(state);
  const w={
    get state(){return state;},set state(s){state=s;},
    get area(){return area;},set area(room){area=room;},
    get face(){return face;},set face(dir){face=dir;},
    get pos(){return pos;},set pos(tile){pos=tile;},
    currentStep:null,carry:clockElapsed,patrol:0,elapsed:0,dialog:null
  };
  lastSample=face;
  $('speech').hidden=true;
  liveSession=simulation.create({version:simulation.version},w,{
    notify:notifyMemory,speech:drawSpeech,hide:()=>{$('speech').hidden=true;},
    reduced:()=>motionPreference.matches,
    save(){previousField=null;$('count').textContent=state.notes.length||'';saveJourney();},
    render(){previousField=null;render();}
  });
  street=liveSession.street;
}
function sampleController(){
  const w=liveSession.w;
  if(!currentStep&&!w.currentStep&&lastSample===face&&w.carry===clockElapsed)return;
  const motion=currentStep&&{
    point:currentStep.point,to:currentStep.to,dir:currentStep.dir,
    remaining:Math.max(0,currentStep.duration-currentStep.elapsed)
  };
  liveSession.sample(face,clockElapsed,motion);
  lastSample=face;
}
function liveInput(input){
  sampleController();
  const result=liveSession.send(input);
  lastSample=face;
  return result;
}
startRecording();
window.ashfordReplay=Object.freeze({
  snapshot(){sampleController();return liveSession.snapshot();},
  recording(){sampleController();return liveSession.recording();},
  replay:simulation.replay,simulate:simulation.simulate
});
