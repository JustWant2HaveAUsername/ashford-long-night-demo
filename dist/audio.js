// Public-domain score reductions. No external recordings or network calls.
// J.S. Bach, BWV 846, prelude, opening 11 measures (BGA XIV, Kroll, 1866).
// Each five-note voicing follows the prelude's repeated eight-note figure.
const prelude=[
  [48,52,55,60,64],[48,50,57,62,65],[47,50,55,62,65],[48,52,55,60,64],
  [48,52,57,64,69],[48,50,54,57,62],[47,50,55,62,67],[47,48,52,55,60],
  [45,48,52,55,60],[38,45,50,54,60],[43,47,50,55,59]
];
// Beethoven, Op. 27 No. 2, I, opening triplets (Cappi, 1802).
// Subdivisions are quarter-note beats, with octave bass on each change.
const moonlight=[
  [4,37,56,61,64],[4,35,56,61,64],[2,33,57,61,64],[2,30,57,62,66],
  [2,32,56,61,64],[2,32,56,60,63]
];
const musicRate=22050;
function scoreLoop(scene){
  const rate=musicRate, day=scene==='day', crisis=scene==='attack';
  const beat=60/(day?57:crisis?88:48);
  const length=Math.round((day?44:16)*beat*rate);
  const data=new Float32Array(length);
  const voices=new Map();
  // A small wavetable avoids per-sample trigonometry on phones.
  const wave=Float32Array.from({length:8192},(_,i)=>Math.sin(i*Math.PI/4096));
  const sine=cycles=>wave[(cycles*8192)&8191];
  const transientDecay=Math.exp(-7/rate);
  function note(pitch,when,level,bass=false){
    const key=pitch+':'+bass;
    if(!voices.has(key)){
      const f=440*2**((pitch-69)/12);
      const duration=bass?beat*3.6:day?1.95:1.65;
      const voice=new Float32Array(Math.floor(duration*rate));
      const decay=bass?1.05:day?2.7:2.1;
      const release=Math.exp(-decay/rate);
      const rise=bass ? .07 : day ? .009 : .026;
      let sustain=1, hammer=1;
      for(let i=0;i<voice.length;i++){
        const t=i/rate, cycles=f*t;
        const envelope=Math.min(1,t/rise,(duration-t)*8)*sustain;
        const body=sine(cycles)+.28*sine(2.001*cycles)+.11*sine(3.003*cycles);
        const transient=hammer*(.16*sine(cycles*4.006)+.07*sine(cycles*6.01));
        const bow=(crisis ? .28 : .1)*sine(cycles*.998)*sine(t*.796);
        voice[i]=envelope*(body+transient+bow);
        sustain*=release;
        hammer*=transientDecay;
      }
      voices.set(key,voice);
    }
    const voice=voices.get(key), offset=Math.round(when*rate);
    for(let i=0;i<voice.length;i++)data[(i+offset)%length]+=voice[i]*level;
  }
  if(day){
    const pattern=[0,1,2,3,4,2,3,4];
    prelude.forEach((bar,m)=>{
      for(let i=0;i<16;i++){
        const degree=pattern[i%8];
        note(bar[degree],(m*4+i/4)*beat,degree===0 ? .105:degree===4 ? .115:.086,degree===0);
      }
    });
  }else{
    let at=0;
    for(const [beats,root,...notes] of moonlight){
      note(root,at*beat,.125,true);
      note(root+12,at*beat,.07,true);
      for(let i=0;i<beats*3;i++)note(notes[i%3],(at+i/3)*beat,i%3===2 ? .13:.105);
      at+=beats;
    }
  }
  // Wrap releases and short room reflections over the loop boundary.
  const dry=data.slice();
  for(const [time,gain] of [[.113,.16],[.217,.085],[.353,.04]]){
    const shift=Math.round(rate*time);
    for(let i=0;i<length;i++)data[(i+shift)%length]+=gain*dry[i];
  }
  return data;
}

const sound=(()=>{
  let ctx,musicBus,effectBus,track,noise,scene='day',ducked=false;
  const cache=new Map(), levels={music:45,effects:65};
  try{
    const saved=JSON.parse(localStorage.getItem('ashford-sound-v1'));
    for(const channel in levels)if(Number.isFinite(saved?.[channel]))levels[channel]=Math.max(0,Math.min(100,saved[channel]));
  }catch{}
  // Render the three short loops off the main thread. A self-contained worker
  // also works in the downloadable file without fetch or a local server.
  const samples=new Map();
  let worker;
  function prepare(){
    if(!window.Worker||!window.Blob)return;
    const code='const musicRate='+musicRate+',prelude='+JSON.stringify(prelude)+
      ',moonlight='+JSON.stringify(moonlight)+';'+scoreLoop.toString()+
      'onmessage=e=>{const scene=e.data,data=scoreLoop(scene);postMessage({scene,data},[data.buffer]);}';
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    function stop(){
      worker?.terminate();
      worker=null;
      URL.revokeObjectURL(url);
    }
    try{
      worker=new Worker(url);
      worker.onmessage=({data:result})=>{
        samples.set(result.scene,result.data);
        if(samples.size+cache.size===3)stop();
        if(result.scene===scene)play();
      };
      worker.onerror=()=>{stop();play();};
      for(const name of ['day','night','attack'])worker.postMessage(name);
    }catch{stop();}
  }
  prepare();
  function mix(){
    if(!ctx)return;
    const quiet=ducked ? .46:1;
    musicBus.gain.setTargetAtTime(levels.music*.009*quiet,ctx.currentTime,.06);
    effectBus.gain.setTargetAtTime(levels.effects*.009,ctx.currentTime,.015);
  }
  function play(){
    if(!ctx||!levels.music)return;
    if(track?.scene===scene)return;
    if(!cache.has(scene)){
      if(worker&&!samples.has(scene))return;
      const data=samples.get(scene)??scoreLoop(scene);
      const buffer=ctx.createBuffer(1,data.length,musicRate);
      buffer.getChannelData(0).set(data);
      cache.set(scene,buffer);
      samples.delete(scene);
    }
    const now=ctx.currentTime;
    if(track){
      track.gain.gain.cancelScheduledValues(now);
      track.gain.gain.setTargetAtTime(0,now,.16);
      track.source.stop(now+.95);
    }
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=cache.get(scene);source.loop=true;
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+.75);
    source.connect(gain).connect(musicBus);source.start(now);
    track={scene,source,gain};
  }
  function unlock(){
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      try{ctx=new Audio();}catch{return;}
      musicBus=ctx.createGain();effectBus=ctx.createGain();
      musicBus.gain.value=0;effectBus.gain.value=0;
      musicBus.connect(ctx.destination);effectBus.connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      mix();play();
    }
    if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{});
  }
  function sync(phase){
    scene=phase===2?'attack':phase===1?'night':'day';
    play();
  }
  function set(channel,value){
    levels[channel]=Number(value);
    try{localStorage.setItem('ashford-sound-v1',JSON.stringify(levels));}catch{}
    mix();play();
  }
  // One-shot envelopes, swept resonances and filtered noise for foley.
  function burst(wave,from,to,duration,volume,delay=0,attack=.004,q=1){
    const start=ctx.currentTime+delay;
    const envelope=ctx.createGain();
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(volume,start+attack);
    envelope.gain.exponentialRampToValueAtTime(.00001,start+duration);
    envelope.connect(effectBus);
    const hiss=wave==='noise';
    const source=hiss?ctx.createBufferSource():ctx.createOscillator();
    const sweep=hiss?ctx.createBiquadFilter():source;
    if(hiss){
      source.buffer=noise;source.loop=true;
      sweep.type='bandpass';sweep.Q.value=q;source.connect(sweep);
    }else source.type=wave;
    sweep.frequency.setValueAtTime(from,start);
    sweep.frequency.exponentialRampToValueAtTime(to,start+duration);
    sweep.connect(envelope);
    if(hiss)source.start(start,Math.random());else source.start(start);
    source.stop(start+duration+.01);
    source.onended=()=>{source.disconnect();sweep.disconnect();envelope.disconnect();};
  }
  let lastPen=-1,lastStep=-1;
  function fx(name,material){
    if(!ctx||!levels.effects||ctx.state==='closed'||document.hidden)return;
    const vary=.92+Math.random()*.16;
    switch(name){
      case 'pen':{
        if(ctx.currentTime-lastPen<.068)return;
        lastPen=ctx.currentTime;
        const grain=1350+Math.random()*1200;
        burst('noise',grain,grain*1.72,.088,.15,0,.018,1.6);
        burst('noise',4400,2100,.052,.052,.03,.009,1.3);
        break;
      }
      case 'step':{
        if(ctx.currentTime-lastStep<.18)return;
        lastStep=ctx.currentTime;
        const earth=material==='town'||material==='north'||isWild(material)||tentSites[material]||material==='backyard',stone=material==='cellar';
        burst('sine',(earth?98:stone?175:142)*vary,55,.115,.125);
        burst('noise',earth?850:stone?1900:480,200,.145,.135,.007,.007);
        if(earth)burst('noise',2800,1200,.085,.046,.026);
        break;
      }
      case 'flap':
        burst('noise',480,1850,.27,.19,0,.06);
        burst('noise',1400,225,.24,.21,.12,.035);
        burst('sine',116,62,.09,.065,.29);
        break;
      case 'door':
        burst('noise',1200,310,.13,.33);
        burst('triangle',213*vary,88,.43,.07,.035,.045);
        burst('noise',420,190,.41,.19,.04,.05,7);
        burst('sine',104,44,.18,.23,.26);
        burst('noise',490,140,.19,.27,.26);
        break;
      case 'touch':
        burst('noise',1250,640,.085,.14);
        burst('sine',330,130,.075,.08);break;
      case 'discovery':
        // One brass clasp snapping shut against the covers of the journal.
        burst('noise',2900,730,.095,.13,0,.006);
        burst('sine',235,92,.115,.12);
        for(const [hz,level,tail] of [[1320,.079,.74],[2871,.036,.42],[4620,.016,.21]])
          burst('sine',hz,hz*.995,tail,level,.025,.003);
        break;
      case 'page':
        burst('noise',450,2800,.32,.18,0,.06);
        burst('noise',2600,530,.21,.13,.075,.035);break;
      case 'bell':
        for(const delay of [0,.8])for(const [f,a] of [[258,.13],[403,.067],[622,.049],[1047,.024],[1473,.012]])
          burst('sine',f,f*.997,2.65,a,delay,.006);
        break;
      case 'roar':
        burst('noise',260,76,1.7,.54,0,.19,2);
        burst('sawtooth',82*vary,32,1.26,.093,0,.22);
        burst('triangle',127,43,1.48,.15,.095,.21);
        burst('noise',980,215,1.14,.18,.2,.12,2);break;
      case 'growl':
        burst('noise',160,81,.86,.36,0,.13,2);
        burst('sawtooth',61*vary,37,.82,.045,0,.1);break;
      case 'cub':
        burst('noise',880,520,.26,.13,0,.04,5);
        burst('sine',570,290,.31,.044,0,.08);break;
      case 'slash':
        burst('noise',690,5000,.26,.3,0,.05);
        burst('noise',3800,950,.24,.24,.06);
        burst('sine',1230*vary,910,.23,.043,.1);break;
      case 'impact':
        burst('sine',130,35,.35,.34);
        burst('noise',520,78,.4,.36);break;
      case 'hoof':
        burst('noise',570,205,.12,.17);
        burst('triangle',166*vary,65,.13,.088);
        burst('noise',990,320,.08,.13,.077);break;
    }
  }
  document.addEventListener('pointerdown',unlock,true);
  document.addEventListener('keydown',unlock,true);
  document.addEventListener('touchend',unlock,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return;
    if(document.hidden)ctx.suspend().catch(()=>{});else unlock();
  });
  return {fx,sync,levels,set,duck(value){ducked=value;mix();}};
})();
