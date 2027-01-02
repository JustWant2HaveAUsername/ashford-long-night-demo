function drawSpeech(id,a,text,point){
  const caption=$('speech');
  if(!lastCamera||lastCamera.room!==area)return;
  const hues={stranger:270,keeper:42,burglar:12,ron:205,witness:159};
  const {left,top,tile,rise}=lastCamera;
  const o=motionPreference.matches?a:travel.pose({...a,id,type:'npc'},state);
  const p=lastCamera.actorProject?.((o.x+.5)*64,(o.y+1)*tileRise-25,96);
  const x=p?.x??left+(o.x+.5)*tile,y=p?.y??top+(o.y+1)*rise-1.5*tile;
  caption.hidden=false;
  if(caption.textContent!==text)caption.textContent=text;
  const hue=hues[id]??(Object.keys(cast).indexOf(id)*137)%360;
  caption.style.setProperty('--voice',hue);
  // Choose the side away from the player when both have enough room.
  // Narrow screens wrap into the wider gap, keeping the speaker clear.
  const gap=Math.round(tile*.48+6),margin=12;
  const roomLeft=x-gap-margin,roomRight=innerWidth-x-gap-margin;
  const listener=lastCamera.project?.((point[0]+.5)*64,(point[1]+.55)*tileRise);
  const right=Math.min(roomLeft,roomRight)>245?(listener?x>=listener.x:o.x>=point[0]):roomRight>roomLeft;
  const width=Math.max(100,Math.min(innerWidth-margin*2,right?roomRight:roomLeft));
  caption.style.textAlign=right?'left':'right';
  caption.style.maxWidth='min(16em,'+Math.floor(width)+'px)';
  const w=caption.offsetWidth,h=caption.offsetHeight;
  const bx=Math.max(margin,Math.min(innerWidth-w-margin,right?x+gap:x-gap-w));
  const by=Math.max(innerWidth<530?82:66,Math.min(innerHeight-h-margin,y+tile*.47-h/2));
  caption.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px)';
  const quest=$('mainQuest').getBoundingClientRect();
  caption.classList.toggle('crowded',bx<quest.right+6&&by<quest.bottom+6);
}
