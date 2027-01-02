// The simulation owns positions and headings. The view only converts input
// at the controller boundary and headings at the sprite boundary.
const orbit=(()=>{
  const key='ashford-view-v1',dial=$('cameraDial'),panel=$('cameraControls');
  let target=1;
  try{
    const saved=localStorage.getItem(key);
    if(/^[0-7]$/.test(saved))target=Number(saved);
  }catch{}
  let angle=target,animation=0,drag;
  const wrap=n=>(n%8+8)%8;
  function rotate(dir,steps){
    const i=compass.indexOf(dir);
    return i<0?dir:compass[wrap(i+steps)];
  }
  function enabled(){
    return stage.visible&&solidTerrain&&!onTitle&&!cinematic&&!open&&!reaching&&
      pauseStart===null&&state.phase!==4&&!document.querySelector('dialog[open]');
  }
  function paint(){
    dial.style.setProperty('--bearing',angle*45+'deg');
    const north=['上','右上','右','右下','下','左下','左','左上'][wrap(Math.round(angle))];
    dial.title='北在屏幕'+north+'方 · 点击朝北 (0)';
    dial.setAttribute('aria-label',dial.title);
  }
  function redraw(){
    paint();
    if(onTitle||cinematic||open||!stage.visible||reaching)return;
    if(currentStep&&!motionPreference.matches)drawWorld(area,state,currentStep.point,face,Math.floor(stride),null);
    else drawField();
  }
  function turn(delta){
    if(!enabled()||!delta)return;
    const before=heldDirection(),from=angle;
    target+=delta;
    try{localStorage.setItem(key,String(wrap(target)));}catch{}
    // A step already in flight lands once, then a held key follows the new view.
    if(before&&(!pending||pending.repeat))updateMovement(before,false);
    cancelAnimationFrame(animation);
    const start=performance.now(),duration=motionPreference.matches?0:Math.min(320,160*Math.abs(target-from));
    function tick(now){
      const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1;
      if(t>=1||!enabled()){
        angle=target=wrap(target);animation=0;redraw();return;
      }
      angle=from+(target-from)*t*t*(3-2*t);
      redraw();
      animation=requestAnimationFrame(tick);
    }
    tick(start);
  }
  function reset(){turn((12-wrap(target))%8-4);}
  $('rotateLeft').onclick=()=>turn(-1);
  $('rotateRight').onclick=()=>turn(1);
  dial.onclick=reset;
  const surface=document.querySelector('.screen');
  surface.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0||!enabled()||e.target.closest('button,input,.scene-dialog'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const distance=Math.min(112,Math.max(56,innerWidth*.095));
    if(Math.abs(dx)<distance||Math.abs(dx)<Math.abs(dy))return;
    const n=Math.trunc(dx/distance);
    drag.x+=n*distance;drag.y=e.clientY;
    turn(n);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    surface.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
  }
  window.addEventListener('blur',()=>{drag=null;});
  paint();
  return {
    turn,reset,
    get angle(){return angle;},
    get settled(){return !animation;},
    world(dir){return solidTerrain&&stage.visible?rotate(dir,-target):dir;},
    screen(dir,steps=angle){return rotate(dir,Math.round(steps));},
    show(active){if(panel.hidden===active)panel.hidden=!active;}
  };
})();
