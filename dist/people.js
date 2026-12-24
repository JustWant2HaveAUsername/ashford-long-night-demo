let gesture=null;
// Palette and costume choices match the portrait sheet. The origin is between the boots.
// coat, hair, mantle/apron, ornament, length in percent
const wardrobe={
  hero:    ['#70413a','#913e28','#326255','#cf4226',103],
  mayor:   ['#872939','#c8b6a8','#632035','#edb54e',100],
  ron:     ['#3a5173','#4c3029','#29364e','#e2b771',103],
  guard:   ['#9a3532','#594140','#e9d3a3','#b39059',102],
  veteran: ['#694638','#b3a69c','#4b6035','#b9996d',101],
  hunter:  ['#35415d','#7c4832','#946654','#e4b374',98],
  witness: ['#83513d','#83452f','#684346','#b8432f',96],
  keeper:  ['#4f653b','#623727','#ead4ad','#bb8656',94],
  barkeep: ['#814932','#452924','#d9b683','#f5daa7',104],
  patron:  ['#bf7729','#aa5128','#6d3925','#ce8a4d',101],
  villager:['#bc936e','#683c2b','#a63e2a','#f3ba70',94],
  refugee: ['#9a765c','#432e2d','#604237','#cd9561',96],
  gardener:['#73385f','#57302b','#9e4777','#f0ac54',96],
  stranger:['#36283e','#322232','#49384f','#ad805d',103],
  chief:   ['#852638','#817578','#75223a','#edb954',108],
  burglar: ['#344567','#d19b56','#253052','#be7e46',99],
  tracker: ['#68432d','#b34f22','#596934','#e2ad60',98],
  sentry:  ['#604233','#352329','#a96725','#e2a437',109],
  clerk:   ['#6d344c','#54372d','#591f3f','#d6a958',96],
  medic:   ['#296064','#332631','#d4ba92','#ebcd9e',96],
  potter:  ['#bb926e','#633528','#ad532f','#e3a460',98],
  scribe:  ['#603251','#a06935','#722737','#edbd81',97],
  dyer:    ['#733c5a','#d7c9b3','#cfaa88','#8d2d4a',89],
  cobbler: ['#a38065','#5a3d34','#613728','#cf915d',94],
  ferryman:['#395565','#b7aca0','#354758','#d29858',99],
  carver:  ['#645137','#5b3927','#69703c','#d19653',95]
};
function person(x,y,coat,face='down',step=0,hero=false,role,armReach=0){
  if(!wardrobe[role])role='hero';
  const [cloth,hair,cape,accent,height]=wardrobe[role];
  const is=(...ids)=>ids.includes(role);
  const [vx,vy]=directions[face]??directions.down;
  const back=vy<0,side=!vy,diagonal=!!(vx&&vy);
  // Paint a three-quarter pose facing right, then mirror the completed
  // figure for the left views. The near arm and leg swap sides on a rear view.
  const near=back?1:-1,turn=diagonal?near:0;
  const heavy=is('chief','sentry','mayor','barkeep','cobbler','guard'),skirt=is('medic','dyer','gardener','keeper','villager');
  const apron=is('medic','keeper','dyer','barkeep','patron','potter','cobbler');
  const military=is('guard','hunter','ron'),cloak=is('chief','tracker','hero','stranger','veteran','mayor','carver','refugee','witness','villager');
  const reach=gesture?.role===role?gesture.amount:gesture?.reply===role?gesture.response:armReach;
  const stride=[0,7,12,8,0,-7,-12,-8][step%8],rise=Math.abs(stride)>>2;
  const shadow=shade(cloth,-34),hi=shade(cloth,45),skin=is('sentry')?'#af6644':'#e9a270',flesh=is('sentry')?'#72362e':'#a45642';
  const width=(side?8:diagonal?9:11)+(heavy?2:0);
  const locks=shade(hair,-34),hairLight=shade(hair,49);
  // Legs follow opposing arcs. Each boot remains planted through its support phase.
  function leg(s){
    const swing=s*stride;
    const hip=side?0:diagonal?s*near*4:s*5;
    const knee=hip+(side?Math.round(swing*.48)+2:diagonal?Math.round(swing*.34)+2:s);
    const foot=side?swing+s*3:diagonal?s*near*5+Math.round(swing*.71):s*7;
    const sole=side?-Math.max(0,swing-4):diagonal?
      s*2-2+Math.round(vy*swing*.32)-Math.max(0,-swing-8):Math.round(swing/3)-1;
    const far=(side||diagonal)&&s<0,k=-23-rise-(far?2:0);
    poly(dark,hip-6,-50,hip+6,-50,knee+5,k,foot+4,sole-3,foot-5,sole,knee-5,k);
    poly(far?'#282337':'#464055',hip-4,-49,hip+4,-48,knee+3,k,knee-4,k);
    if(!far)poly('#76647a',hip-4,-43,hip,-33,knee-2,k,knee-3,k-2);
    stroke(far?'#41252b':'#6c3931',6,knee-3,k,foot-3,sole-7);
    stroke(far?'#65433a':'#be7349',1,knee-3,k+2,foot-3,sole-6);
    rim(knee-5,k-1,10,5,far?'#54313a':'#8b4d38',far?'#99533a':gold);
    for(let j=0;j<3;j++)box(Math.round(.4*knee+.6*foot)-3,sole-8-j*3,5,1,'#321f2c');
    const toe=foot+(side?10:diagonal?8:s>0?7:4);
    poly(dark,foot-5,sole-6,foot+3,sole-6,toe,sole-3,toe,sole+1,foot-(s<0&&!vx?8:5),sole+1);
    stroke(far?'#513039':'#935038',2,foot-3,sole-5,foot+2,sole-5,toe-3,sole-3);
    box(foot-2,sole-5,4,1,'#e2a367');
  }
  function mantle(){
    const length=is('hero','stranger','mayor','chief')?56:is('villager','refugee')?28:41;
    const offset=side?-9-Math.round(stride/3):diagonal?-7-Math.round(stride/4):Math.round(stride/4),d=length-76;
    if(diagonal){
      const end=offset-16;
      poly(dark,-11,-78,9,-76,8,d-3,offset+10,d+3,offset-5,d,end-4,d+3,end,d-12,-15,-55);
      poly(shade(cape,-25),-9,-76,7,-75,6,d-4,offset+10,d+1,offset-4,d-3,end-1,d+1,end+3,d-12);
      for(const a of [-13,-5,3,9]){
        const x=a+offset;
        poly(cape,Math.floor(a*.61),-72,x-4,d-3,x+4,d-6);
        stroke(shade(cape,42),1,Math.floor(a*.65),-66,x-2,d-6);
      }
      stroke(accent,2,end,d-3,offset-6,d-6,offset+8,d-2,6,d-7);
      return;
    }
    poly(dark,-12,-78,11,-79,14,-60,offset+19,d-1,offset+7,d+4,offset-6,d+1,offset-21,d+6,-15,-53);
    poly(shade(cape,-24),-10,-77,10,-76,offset+17,d-2,offset+6,d+1,offset-4,d-2,offset-19,d+3);
    for(const a of [-13,-4,6,13]){
      poly(cape,Math.round(a*.62),-71,offset+a-4,d,offset+a+4,d-2);
      stroke(shade(cape,34),1,Math.round(a*.8),-59,offset+a-3,d-3);
    }
    stroke(accent,1,offset-18,d,offset-5,d-5,offset+6,d-2,offset+16,d-5);
  }
  function arm(s){
    const active=reach&&s>0,shoulder=side?0:diagonal?s*near*width:s*width;
    const swing=diagonal?s*(near*3-Math.round(stride*.68)):side?-s*stride:s*4;
    const reachX=diagonal?23-shoulder:side?28:5;
    const end=shoulder+(active?Math.round(reach*reachX):swing);
    const joint=shoulder+Math.round((end-shoulder)/2)+(side?-3:diagonal?s*near*2:s*3);
    const y=-44+(active?-Math.round(reach*(diagonal?(back?30:7):side?21:back?30:-6)):
      diagonal?s*3-Math.round(vy*s*stride*.35):Math.round(s*stride*.4));
    const mid=-59+(active?Math.round((y+44)*.43):0);
    const sleeve=apron&&!skirt?'#d0a378':is('hunter','scribe')?'#cfaf8c':cloth;
    const armColor=vx&&s<0?shade(sleeve,-31):sleeve;
    stroke(dark,9,shoulder-4,-78,joint-4,mid-4,end-4,y-5);
    stroke(armColor,7,shoulder-3,-76,joint-3,mid-3);
    stroke(shade(armColor,43),2,shoulder-3,-74,joint-3,mid-3);
    stroke(apron?skin:'#56313a',5,joint-2,mid-2,end-2,y-5);
    stroke(apron?'#ffca8e':'#a56340',1,joint-2,mid,end-2,y-5);
    rim(joint-4,mid-2,9,4,shade(sleeve,-19),hi);
    rim(end-4,y-6,8,4,apron?'#c1784f':'#7e4641',accent);
    ellipse(end,y,3,4,dark);ellipse(end,y-1,2,3,skin);box(end-2,y-2,2,3,'#ffd494');box(end+1,y,2,2,flesh);
    if(military||is('hero','carver','sentry','chief')){
      const c=military||is('sentry')?'#677396':'#87523e';
      at(shoulder,-75,()=>{
        poly(dark,-7,6,-6,-2,-2,-6,5,-5,9,4,5,9);
        poly(c,-6,4,-4,-2,0,-5,5,-3,7,4,4,7);
        stroke(shade(c,67),2,-5,2,-2,-3,2,-4);
        stroke(gold,1,-6,5,4,7,7,4);box(-3,-1,2,2,ivory);box(3,2,2,2,accent);
      });
    }
  }
  function head(){
    if(is('keeper','villager','veteran','gardener','dyer')){
      ellipse(-7,-84,5,6,locks);ellipse(-7,-85,4,4,hair);
      if(is('gardener','veteran'))for(let i=0;i<6;i++){
        ellipse(-10+i%2,-81+3*i,3,3,locks);box(-12+i%2,-82+3*i,3,2,hairLight);
      }
    }
    ellipse(0,-87,8,10,dark);ellipse(0,-88,7,8,locks);
    if(!back){
      poly(flesh,-6,-90,5,-92,7,-83,3,-78,-1,-78,-6,-82);
      poly(skin,-5,-89,5,-90,6,-84,3,-79,0,-79,-4,-82);
      if(side){
        poly('#ffcb96',4,-88,9,-83,4,-82);box(-4,-85,3,4,skin);
      }
      if(diagonal){
        poly(locks,-8,-89,-1,-88,-3,-80,-7,-82);
        box(-5,-85,3,4,flesh);box(-4,-85,2,2,skin);
        poly('#ffcb96',4,-86,8,-82,4,-82);
      }
      for(const i of side?[3]:diagonal?[-1,4]:[-4,2]){
        box(i,-86,3,1,locks);box(i,-84,3,1,ivory);box(i+1,-85,2,2,dark);
        if(is('scribe','clerk')){ellipse(i+1,-84,3,3,gold);ellipse(i+1,-84,2,2,'#745353');box(i,-85,2,1,ivory);}
      }
      box(side?5:diagonal?3:0,-83,1,2,'#ffd699');box(side?4:diagonal?2:0,-81,3,1,'#9a4532');
      if(is('chief','sentry','mayor','barkeep','patron','ferryman','veteran','cobbler','witness')){
        const cx=side?3:diagonal?2:0;
        poly(locks,cx-7,-84,cx,-80,cx+6,-83,cx+4,-77,cx,-75,cx-6,-78);
        stroke(hair,2,cx-5,-81,cx,-82,cx+4,-81);box(cx-3,-79,4,2,hairLight);
      }
    }
    if(!is('sentry','barkeep','cobbler')){
      for(let i=-7;i<=5;i+=3){
        const a=Math.floor(Math.abs(i)*.48),length=back?12:Math.abs(i)>5?10:6;
        poly(hair,i,-94+a,i+4,-96+a,i+5,-91+a,i+1,-94+a+length,i+1,-89+a,i-1,-87+a);
        stroke(hairLight,1,i,-92+a,i+2,-95+a,i+3,-95+a);
      }
    }else{
      ellipse(0,-91,6,5,skin);box(-3,-95,5,2,shade(skin,40));
    }
    if(diagonal&&back){
      // A thin cheek and ear show past the swept hair on the far edge.
      poly(flesh,4,-89,7,-87,8,-83,6,-80,3,-81);
      box(5,-85,2,3,skin);stroke(hairLight,1,-6,-88,-1,-84,1,-86);
      if(!is('sentry','barkeep','cobbler'))poly(hair,-7,-89,-4,-84,3,-87,2,-81,-4,-80);
    }
    if(role==='guard'){
      ellipse(0,-91,9,9,dark);ellipse(0,-90,8,8,'#6e7080');
      box(-11,-90,23,4,dark);box(-10,-90,21,1,gold);box(-2,-99,2,9,'#e5bd88');box(-6,-95,3,3,'#e7e5dd');
      if(!back)box(diagonal?-1:-4,-86,10,4,dark);
      for(const a of diagonal?[-7,8]:[-9,6])rim(a,-87,4,11,iron);
      if(diagonal)stroke(gold,1,-5,-97,-1,-94,1,-91);
    }
    if(is('mayor','scribe','ferryman','clerk')){
      ellipse(-2,-94,11,6,dark);ellipse(-2,-95,10,5,cape);
      stroke(shade(cape,46),2,-11,-95,-4,-99,4,-99);stroke(accent,2,-9,-89,7,-92);
      if(is('mayor','scribe')){
        poly('#cf905f',-5,-91,-18,-94,-23,-89,-19,-99,-11,-99);
        stroke(ivory,2,-21,-93,-17,-98,-11,-97,-6,-93);ellipse(-6,-92,2,2,gold);
      }
    }
    if(is('stranger','carver','dyer')){
      const c=role==='dyer'?accent:cape;
      poly(dark,-12,-78,-11,-94,0,-101,10,-94,12,-79,6,-82,4,-91,-5,-88,-6,-78);
      poly(c,-11,-80,-10,-93,0,-99,9,-94,10,-81,6,-87,4,-93,-7,-87,-7,-79);
      stroke(shade(c,49),2,-9,-92,-1,-98,5,-96);
      if(back){
        poly(c,-8,-90,8,-93,diagonal?4:9,-79,0,-74,-8,-80);
        if(diagonal)stroke(shade(c,35),1,-8,-92,-6,-83,0,-77);
      }
      else if(role==='stranger')box(-5,-88,11,5,'#2414289c');
    }
    if(is('clerk')&&!back)stroke(locks,2,side?1:-4,-81,side?5:1,-82,side?8:5,-81);
    if(is('medic')){
      poly('#867160',-11,-76,-10,-92,-4,-98,6,-97,10,-91,7,-88,4,-93,-5,-90,-6,-76);
      poly(ivory,-12,-80,-9,-93,0,-98,7,-96,9,-90,4,-94,-7,-89,-7,-81);
      if(back)poly(cape,-9,-92,7,-93,7,-82,-8,-72,-11,-81);
      stroke('#b3987f',2,-11,-81,-7,-93,3,-96);
    }
    if(is('tracker')){
      ellipse(-9,-93,4,4,hair);box(-12,-92,5,2,gold);
      const flick=Math.round(stride/4);
      poly(locks,-12,-94,-7,-91,-10,-80,-13+flick,-67,-17+flick,-76,-15,-86);
      stroke(hair,4,-12,-90,-15,-81,-15+flick,-73);
      stroke(hairLight,1,-12,-89,-15,-81,-14+flick,-74);
    }
    if(is('burglar')&&!back)rim(-7,-84,3,5,gold,ivory);
    if(is('chief')&&!back)stroke('#783e33',1,-3,-88,-5,-82);
    if(role==='witness'){stroke('#dbb78f',4,-8,-89,5,-92);box(-4,-90,4,3,'#a02930');}
  }
  at(Math.round(x*4)+32,Math.round(y*4)+58,()=>{
    ellipse(1,-1,20,5,'#100f23a1');
    if(vx<0)ink.scale(-1,1);
    // Scale around the planted feet so shorter villagers keep the same ground contact.
    ink.scale(1,height/100);
    if(cloak&&!back)at(0,-rise,mantle);
    leg(-1);leg(1);ink.translate(0,-rise);
    if(vx)at(0,diagonal?-3:0,()=>arm(-1));
    const hem=skirt?-7:role==='mayor'?-17:-38;
    poly(dark,-width,-78,0,-83,width,-78,width-1,-59,width+5,hem,0,hem+2,-width-5,hem,-width+1,-59);
    poly(shadow,-width+1,-76,width-1,-76,width-3,-59,width+3,hem-2,-width-3,hem-2,-width+3,-59);
    poly(cloth,-width+2,-76,width-4,-74,4,-58,7,hem-3,-width,hem-2,-6,-59);
    for(const a of [-7,-2,4])poly(hi,a,-54,a-4,hem-3,a-2,hem-3);
    stroke(accent,1,-width-2,hem-4,2,hem-3,width+2,hem-5);
    box(-3,-83,7,9,flesh);
    if(diagonal){
      // The centre seam and buckle follow the turned ribcage, while the
      // shoulder nearest the viewer comes forward over the strap.
      poly(shadow,turn*width,-76,turn*2,-73,turn*4,-56,turn*(width+2),hem-3);
      stroke(hi,1,-turn*(width-2),-72,-turn*(width-4),-60,-turn*(width+1),hem-5);
    }
    ink.save();
    if(diagonal){ink.translate(-turn*4,0);ink.scale(.8,1);}
    if(apron&&!back){
      const c=cape;
      poly(c,-8,-73,8,-73,7,-57,12,hem-4,-11,hem-4,-7,-57);
      stroke(shade(c,44),2,-9,-76,-5,-60,-9,hem-7);box(-5,-49,12,7,shade(c,-26));box(-5,-49,12,1,gold);
      if(is('patron','cobbler'))for(const x of [-4,1,5])rim(x,-56,3,11,'#a9602e',ivory);
    }else{
      stroke(shadow,3,0,-72,0,-40);stroke(accent,1,-1,-72,-1,-40);
      for(let i=-71;i<-58;i+=4)box(2,i,2,2,gold);
    }
    if(is('hero','hunter','ron','veteran','witness','chief','tracker','sentry','burglar','medic')){
      stroke('#341e2b',5,-width,-78,6,-58);stroke('#b27648',2,-width,-77,8,-56);
      if(role==='ron')stroke(gold,2,-7,-71,0,-64,8,-71);
    }
    ink.restore();
    rim(1-width,-57,width*2-1,6,'#442431','#b26b42');
    if(!back){rim(-2-turn*4,-57,6,6,'#a65e39',ivory);box(-turn*4,-55,3,2,dark);}
    if(is('chief','hero','ron','hunter','guard','veteran')){
      stroke(dark,5,-9,-54,-18,-18);stroke('#83453c',2,-8,-54,-17,-18);
      stroke(gold,2,-16,-20,-13,-19);stroke(gold,2,-13,-55,-2,-52);stroke('#c3c6d0',3,-8,-55,-6,-66);
    }
    if(is('medic','burglar','clerk')){
      rim(-13,-55,10,13,'#6e392f',gold);rim(-12,-53,8,5,'#ab7045');
      if(is('medic'))for(const x of [-6,0]){
        rim(x,-65,5,9,x?'#50ae93':'#bf9153',ivory);box(x+1,-67,3,3,ivory);
      }
      if(is('burglar')){
        stroke(dark,5,7,-59,15,-36);stroke(iron,3,8,-59,16,-37);stroke(gold,2,4,-54,15,-58);
        stroke('#754439',3,width-2,-76,-6,-57);
      }
    }
    if(!vx)arm(-1);
    if(cloak&&back)mantle();
    if(cloak){
      stroke(shade(cape,-26),6,-14,-77,-3,-72,9,-78);
      stroke(shade(cape,40),2,-13,-76,0,-72,11,-77);
    }
    if(is('chief')){
      for(let i=-15;i<16;i+=3){
        const y=-75-Math.round(i*i/28);
        ellipse(i,y,4,5,'#2d222c');box(i-1,y-4,2,3,'#746065');
        if(!back)box(i,y+7,3,2,gold);
      }
      if(!back)rim(-11,-77,6,6,'#cd9142',ivory);
    }
    if(is('tracker')){
      at(back?4:-16,0,()=>{
        for(const x of [-3,1,5]){
          stroke('#c59b63',1,x,-91,x+5,-67);stroke('#ddd5b7',2,x-2,-94,x+1,-88);
        }
        stroke(dark,10,-4,-77,4,-52);stroke('#99512f',7,-2,-76,6,-53);
        stroke(gold,2,-3,-73,5,-75);
      });
    }
    if(is('burglar','sentry')){
      const color=is('sentry')?accent:cape;
      stroke(shade(color,-35),8,-14,-81,-2,-76,6,-82);
      stroke(color,5,-13,-80,0,-75,9,-81);stroke(shade(color,48),1,-13,-79,0,-74,10,-80);
    }
    if(role==='mayor'&&!back)for(let i=-9;i<=9;i+=3)ellipse(i-turn*3,-64-Math.round(i*i/8),1,2,gold);
    if(is('hero','witness','veteran','stranger')){
      if(vx||back)poly(accent,-8,-80,-19,-73,-29,-64+rise,-21,-65,-23,-60+rise,-9,-68);
      stroke(shade(accent,-45),6,-9,-81,1,-76,6,-81);stroke(accent,3,-9,-80,2,-76,9,-80);
      ellipse(-8,-76,3,3,dark);ellipse(-8,-77,2,2,gold);box(-9,-78,2,1,ivory);
    }
    if(is('ferryman','witness'))for(let j=0;j<4;j++)stroke(j%2?'#a36a47':'#e1ae6d',2,-14+j,-41,-17+j,-71,-9+j,-79,0,-75);
    at(0,diagonal?2:0,()=>arm(1));
    if(courtMembers[role]&&!back)stroke(gold,1,3,-66,6,-71,9,-66,3,-66);
    if(is('tracker')&&!reach){
      stroke(dark,3,15,-74,24,-64,26,-45,22,-30,14,-19);
      stroke('#dc9852',1,16,-73,25,-63,27,-44,23,-29,15,-18);
      stroke('#e4c795',1,15,-72,14,-20);
    }
    if(is('veteran','hunter','guard','sentry')&&!reach){
      const x=side?8:diagonal?near*15:19;
      stroke(dark,3,x,-94,x-3,-3);stroke('#cb8c4c',1,x,-93,x-2,-5);
      poly('#7997b0',x-4,-89,x+1,-107,x+5,-89,x,-85);stroke(ivory,1,x+1,-105,x-3,-90,x,-87);
      box(x-2,-86,6,3,gold);
    }
    at(side?3:diagonal?2:0,0,head);
  });
}

function drawAnimal(o){
  const giant=o.type==='beast',c=giant?'#a0b3ce':'#905460',low=giant?'#495675':'#4e3046';
  const phase=[0,3,6,3,0,-3,-6,-3][o.frame||0];
  const [vx,vy]=directions[o.face]??directions.down;
  const diagonal=vx&&vy,away=diagonal<0;
  at(Math.round(o.x*64)+32,Math.round(o.y*64)+56,()=>{
    if(giant)ink.scale(1.65,1.65);else ink.translate(0,-11);
    if(vx<0)ink.scale(-1,1);
    ellipse(0,-2,29,6,'#100d2277');
    const tail=-46-diagonal*14;
    poly(low,-19,-25,-36,-30,-49,tail,-35,tail+5,-18,-32);
    stroke(c,2,-45,tail+3,-34,-33,-20,-31);
    for(const x of [-22,-12,11,21]){
      const dx=phase*(Math.abs(x)>16?1:-1);
      const depth=diagonal*Math.sign(x)*6;
      ink.save();ink.translate(0,depth);
      stroke(dark,7,x-4,-29,x-7,-19,x+dx-3,-6);
      stroke(c,4,x-2,-29,x-5,-17,x+dx-2,-6);
      ellipse(x+dx,-4,5,3,low);box(x+dx,-5,5,2,ivory);ink.restore();
    }
    ink.translate(0,-Math.floor(Math.abs(phase)/3));
    poly(dark,-31,-31,-22,-42,-1,-42,9,-50,24,-45,31,-24,20,-12,-24,-13);
    poly(low,-29,-32,-20,-41,12,-40,23,-16,-19,-19);
    for(let i=0;i<6;i++){
      const x=-24+i*7,y=-39-i;
      poly(c,x-8,y-6,x+8,y,x+12,y+14,x+7,y+10,x+8,y+20,x-4,y+7,x+3,y+9);
      stroke(shade(c,50),1,x-7,y-5,x+6,y+2,x+9,y+9);
    }
    at(diagonal?19:16,-32+diagonal*9,()=>{
      for(const s of [-1,1]){
        poly(dark,s*3,-10,s*19,-24,s*15,-3,s*20,6,s*10,6,s*8,15,0,12);
        poly(c,s*4,-8,s*16,-20,s*12,-3,s*17,4,s*8,2,s*6,11,0,14,0,-12);
        poly(low,s*7,-9,s*15,-17,s*11,-7);
        if(giant){
          stroke(dark,4,s*7,-9,s*15,-24,s*18,-39);
          stroke(gold,2,s*8,-11,s*16,-24,s*19,-39);stroke(ivory,2,s*15,-23,s*24,-33);
        }
        if(away)continue;
        stroke(dark,4,s*9-2,-4,s*3-2,-1);stroke('#ff4c23',2,s*8-1,-3,s*4-1,-1);box(s*6,-2,2,2,ivory);
      }
      if(away){
        poly(low,-14,-4,-1,-12,10,-8,12,5,3,17,-2,12,-11,16,-8,7,-17,9);
        stroke(c,2,-11,-4,-2,-8,7,-4,10,1);
        stroke(c,2,-14,3,-8,2,-6,9,0,4,4,11);return;
      }
      poly(low,-5,1,0,-6,5,1,8,11,0,17,-8,11);
      ellipse(0,8,5,3,dark);box(-2,6,4,1,iron);box(-4,11,2,5,ivory);box(3,11,2,5,ivory);
    });
  });
}
