// Region, lip centre and visible eye centres in the source sheet. Coordinates
// stay in the artwork's native space so animation never scales the whole face.
const faces={
  hero:    [0,0,275,272,184,115,168,78,198,80],
  mayor:   [282,0,269,273,479,116,452,78,484,80],
  ron:     [566,0,271,273,742,117,730,78,757,80],
  guard:   [846,0,276,273,1025,118,1009,82,1038,81],
  veteran: [0,280,269,270,189,385,178,347,205,350],
  hunter:  [282,280,265,270,459,385,445,349,471,349],
  witness: [554,280,281,270,757,396,741,357,769,360],
  keeper:  [850,280,272,270,1023,386,1008,352,1036,353],
  barkeep: [0,555,273,280,178,642,152,609,185,606],
  patron:  [282,555,270,280,464,649,446,615,477,616],
  villager:[565,555,270,280,742,661,723,625,755,625],
  refugee: [846,555,276,280,1037,663,1018,624,1049,625],
  gardener:[0,841,275,271,190,945,174,908,205,912],
  stranger:[284,841,269,271,466,949,457,912,484,915],
  potter:  [560,841,276,271,746,947,732,908,761,913],
  scribe:  [844,841,278,271,1030,954,1014,917,1048,920],
  dyer:    [0,1119,275,277,200,1230,181,1195,211,1196],
  cobbler: [282,1119,268,277,461,1215,441,1174,473,1179],
  ferryman:[560,1119,271,277,757,1222,742,1180,770,1186],
  carver:  [842,1119,280,277,1034,1219,1018,1183,1050,1182]
};
// A separate atlas keeps existing crops stable. Eye centres follow the art,
// including the narrower far eye. Leave the clerk's spectacle rims intact.
const courtFaces={
  chief:  [0,0,280,280,185,106,164,68,197,74],
  burglar:[280,0,280,280,461,106,447,71,478,78],
  tracker:[560,0,280,280,758,112,742,76,772,81],
  sentry: [0,280,280,280,188,366,164,328,198,334],
  clerk:  [280,280,280,280,463,388,452,349,486,359],
  medic:  [560,280,280,280,751,384,734,347,766,352]
};
Object.assign(faces,courtFaces);
const courtSheet=new Image();
courtSheet.src='./court.webp';
const portraitSheet=new Image();
portraitSheet.src='./portraits.webp';
let portraitLoop=0,memoryLoop=0;
function paintBust(surface,id,opening,blink,bob){
  const sheet=courtFaces[id]?courtSheet:portraitSheet;
  const [left,top,width,height,mx,my,ex,ey,fx,fy]=faces[id];
  const p=surface.getContext('2d');
  p.clearRect(0,0,256,256);
  if(!sheet.naturalWidth)return;
  p.save();
  p.imageSmoothingEnabled=false;
  const scale=252/Math.max(width,height);
  const crop=(x,y,w,h)=>p.drawImage(sheet,x,y,w,h,x,y,w,h);
  p.translate(Math.round((256-width*scale)/2),Math.round(256-height*scale)+bob);
  p.scale(scale,scale);p.translate(-left,-top);
  crop(left,top,width,height);
  if(opening){
    const gap=opening+1;
    const width=opening===1?6:8;
    for(let i=-width;i<=width;i++){
      const d=Math.abs(i)/width;
      const height=Math.max(1,Math.round(gap*(1-d*d)));
      const y=my+Math.round(d);
      p.drawImage(sheet,mx+i,my+1,1,3,mx+i,y+height,1,3);
      p.fillStyle='#4a2122';p.fillRect(mx+i,y,1,height);
      if(height>=3&&d<.65){p.fillStyle='#ca9d83';p.fillRect(mx+i,y,1,1);}
      if(height===4){p.fillStyle='#a2544a';p.fillRect(mx+i,y+3,1,1);}
    }
  }
  if(blink&&id!=='stranger'&&id!=='clerk'){
    for(const [x,y] of [[ex,ey],[fx,fy]]){
      p.drawImage(sheet,x-6,y+4,12,2,x-6,y-2,12,6);
      p.fillStyle='#4b2b27';p.fillRect(x-6,y+1,12,1);p.fillRect(x-4,y+2,8,1);
    }
  }
  p.restore();
}
function drawPortrait(role,other=role==='hero'?'mayor':'hero',recall=false){
  cancelAnimationFrame(recall?memoryLoop:portraitLoop);
  const strip=$(recall?'memoryCast':'portraits');
  strip.hidden=!faces[role];
  if(strip.hidden)return;
  const left=role==='hero'||role==='stranger'&&other==='keeper'||role==='hunter'&&other==='guard';
  const pair=left?[role,other]:[other,role];
  const surfaces=recall?[$('memoryLeft'),$('memoryRight')]:[$('portraitLeft'),$('portraitRight')];
  surfaces.forEach((surface,i)=>{
    surface.hidden=!faces[pair[i]];
    surface.className=pair[i]===role?'talking':'listening';
  });
  const clock=recall?()=>performance.now():gameNow;
  const start=clock();
  function schedule(){
    if(recall)memoryLoop=requestAnimationFrame(update);
    else portraitLoop=requestAnimationFrame(update);
  }
  const sheets=pair.filter(id=>faces[id]).map(id=>courtFaces[id]?courtSheet:portraitSheet);
  let last=-1;
  function update(){
    if(recall ? !memory : $('sceneDialog').hidden||onTitle)return;
    const age=motionPreference.matches?0:clock()-start;
    const tick=Math.floor(age/92);
    const loaded=sheets.every(sheet=>sheet.complete);
    if(tick!==last||!loaded){
      last=loaded?tick:-1;
      surfaces.forEach((surface,i)=>{
        if(surface.hidden)return;
        const speaking=pair[i]===role&&(recall?memory.job:writing)?.speaking;
        const mouth=speaking?[0,2,1,3,1,0,1,2,0,0,2,1,0][tick%13]:0;
        paintBust(surface,pair[i],mouth,(tick+13*i)%43===29,speaking?Math.round(Math.sin(tick*.55)+1):0);
      });
    }
    if(!motionPreference.matches||!loaded)schedule();
  }
  schedule();
}
