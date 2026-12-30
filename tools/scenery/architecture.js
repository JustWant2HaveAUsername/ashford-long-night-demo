// Pixel paintings in the 30° front projection. Origins are taken from the
// Blender packing pass, in pixels relative to each model's front left foot.
function architecture(buildings){
  const paint={},oak='#693e38',umber='#412638',inkBlue='#211b30',amber='#f7b756';
  const pair=[-1,1];
  function beam(x,y,u,v,c=oak,n=6){
    stroke(dark,n+2,x-1,y-1,u-1,v-1);
    stroke(c,n,x,y,u,v);stroke(shade(c,46),1,x+1,y,u+1,v);
    stroke('#331b315e',1,x+n-2,y+n-2,u+n-2,v+n-2);
  }
  function stud(x,y){
    box(x-2,y-1,5,4,inkBlue);box(x-1,y-2,3,5,'#995836');box(x-1,y-1,3,2,gold);box(x-1,y-1,1,1,ivory);
  }
  function cornice(x,y,w,c=oak){
    timber(x,y,w,10,c);
    for(let a=x+4;a<x+w-6;a+=12){
      box(a,y+3,5,4,shade(c,-29));box(a,y+6,5,1,shade(c,32));box(a,y+3,1,3,shade(c,-43));
    }
    box(x+1,y+1,w-2,1,'#efc793a0');
  }
  // Each scale has an inset, a split highlight and a chipped bottom edge.
  function roof(x,y,w,h,c,r,hip=26){
    const edge=shade(c,-56);
    poly(edge,x+hip,y,x+w-hip,y,x+w,y+h,x,y+h);
    for(let j=0;j<h-2;j+=6){
      const inset=Math.round(hip*(1-j/h)),end=x+w-inset;
      const light=14-Math.floor(j*31/h);
      for(let a=x+inset;a<end;){
        const n=Math.min(end-a,a===x+inset&&j%12?5:10);
        const tone=shade(c,light+r(18)-11-Math.round(10*(a-x)/w));
        if(n>2){
          box(a,y+j,n-1,5,tone);box(a+1,y+j+5,n-3,1,shade(tone,12));
          box(a,y+j,n-1,1,shade(tone,-18));box(a+1,y+j+1,1,3,shade(tone,19));
          box(a+2,y+j+4,Math.min(n-2,2+r(4)),1,shade(tone,r(25)+19));
          if(n>6&&r(7)===0)box(a+5,y+j+2,2,1,shade(tone,-23));
        }
        a+=n;
      }
    }
    for(const s of pair){
      const a=s<0?x:x+w-5;
      beam(a+s*-hip,y-2,a,y+h-5,shade(c,-22),5);
    }
    timber(x+hip-5,y-6,w-2*hip+10,8,shade(c,9));
    for(let i=x+hip;i<x+w-hip;i+=14){
      box(i,y-5,2,6,edge);box(i+2,y-5,1,4,shade(c,53));box(i+3,y-5,6,1,'#fff2bd65');
    }
    box(x+2,y+h,w-4,7,'#150d24a0');
    cornice(x,y+h-3,w);
  }
  function gable(x,y,l,h,c){
    at(x,y,()=>{
      poly('#211a2d',-l,0,0,-h,l,0);
      for(let a=-l+5;a<l-5;a+=7){
        const z=Math.round(h*(1-(Math.abs(a+3)+3)/l));
        if(z>4)timber(a,-z,8,z,c);
      }
      for(const s of pair){
        beam(-3,-h-2,s*l-3,-3,oak,8);
        stroke('#d59458',2,0,-h,s*l,0);
        stroke('#ffdc91',1,0,-h-1,s*l,-1);
        stud(s*(l-3),2);
      }
      timber(-l,0,l*2,7,umber);
      poly(gold,0,-h-9,4,-h-2,0,-h+4,-4,-h-2);
    });
  }
  function dormer(x,y,c,cold){
    poly('#1e132862',x-30,y,x,y-58,x+50,y-7,x+26,y+5);
    timber(x-23,y-33,46,36,umber);
    for(let i=-14;i<=14;i+=7){
      rim(x+i-3,y-28,7,26,cold?'#7cabbf':'#d98946',dark,dark);
      box(x+i-2,y-25,3,16,cold?'#bce0dc':'#ffd378');
    }
    for(const j of [-21,-11])box(x-17,y+j,34,2,umber);
    gable(x,y-34,30,24,shade(c,-14));
    for(const s of pair)timber(x+s*19-3,y-31,6,34);
    timber(x-26,y-3,52,7);stud(x,y-44);
  }
  function hearth(x,y,r){
    bricks(x-12,y,25,44,'#886060',8,r(300));
    box(x+3,y,10,45,'#1d182e65');
    rim(x-16,y-3,33,9,'#915543');
    rim(x-14,y-9,29,7,'#67444a');box(x-11,y-8,22,4,inkBlue);
    poly('#2418306e',x-12,y+44,x+13,y+44,x+28,y+58,x,y+55);
  }
  function flowerBox(x,y,r){
    rim(x-22,y,45,9,umber);box(x-20,y+1,41,1,'#c3875b');
    for(let i=0;i<30;i++){
      const a=x+r(41)-20,b=y-r(6);
      ellipse(a,b,3,3,r(2)?'#315144':'#526435');box(a-1,b-2,3,1,'#a6b75a');
    }
    for(let i=0;i<9;i++){
      const a=x+r(37)-18,b=y-r(7)-2;
      ellipse(a,b,2,2,'#8d2843');box(a-2,b-1,4,2,i%3?'#f27571':'#ffd390');box(a,b-2,1,2,ivory);
    }
  }
  function light(x,y,cold,shutters=true){
    windowArt(x,y,cold);
    for(const s of pair){
      stroke('#deb17d',1,x,y-57,x+18*s,y-41);
      if(!shutters)continue;
      const a=x+(s<0?-26:19);
      timber(a,y-40,8,37,'#724035');
      for(let j=-36;j<-6;j+=6)box(a+1,y+j,6,2,'#3c2530');
      for(let j of [-35,-13])box(a+1,y+j,5,1,iron);
    }
  }
  function standard(x,y,col,wheat=false){
    at(x,y,()=>{
      poly(inkBlue,-19,-3,19,-3,19,79,0,96,-19,79);
      for(let i=-16;i<=16;i++){
        const h=91-Math.abs(i);
        box(i,0,1,h,shade(col,Math.round(12*Math.cos(i*.46))));
        if(Math.abs(i)===14)box(i,0,1,h,gold);
      }
      for(const s of pair)stroke(gold,1,s*15,72,0,85,0,80,s*15,69);
      timber(-22,-5,45,6);stud(-19,-2);stud(19,-2);
      if(wheat)sheaf(0,38);
      else{
        poly(gold,0,17,13,45,6,39,0,59,-6,39,-13,45);
        poly('#263856',0,24,5,37,0,49,-5,37);
        box(-1,33,3,9,ivory);
      }
    });
  }
  function sign(x,y,kind){
    at(x,y,()=>{
      timber(-30,-35,60,6);
      for(const a of [-16,16])for(let j=-30;j<-16;j+=4)rim(a-1,j,4,5,'#746575',gold,dark);
      rim(-24,-18,49,37,'#a56239',gold,dark);
      const col=kind==='inn'?'#70223c':kind==='tavern'?'#14413f':'#263455';
      rim(-22,-16,45,33,col,gold,umber);
      for(const s of pair)for(const d of pair)stud(s*20,d*13);
      if(kind==='inn'){
        box(-14,1,28,5,ivory);box(-14,-10,3,20,gold);box(11,-6,3,16,gold);
        rim(-9,-5,8,6,ivory);rim(-1,-3,12,5,'#dc6056');
      }else if(kind==='tavern'){
        ellipse(10,1,7,7,ivory);ellipse(10,1,4,4,col);
        rim(-10,-7,19,18,'#c3682b');
        for(let i=-7;i<7;i+=5)box(i,-6,2,14,amber);
        for(let i=0;i<4;i++)ellipse(-8+i*5,-8,4,3,ivory);
        box(-11,8,21,2,gold);
      }else if(kind==='home_guard'||kind==='home_ron'){
        poly(gold,-11,-10,11,-10,9,5,0,12,-9,5);
        poly(col,-8,-7,8,-7,7,4,0,9,-7,4);
        box(-5,-4,10,4,ivory);box(-2,-2,4,7,ivory);
      }else for(const s of pair){
        stroke(ivory,3,s*-11,-12,s*6,6);stroke(gold,2,s*-1,8,s*10,-1);stroke('#bd8048',3,s*6,6,s*10,10);
      }
    });
  }
  function turret(x,r){
    at(x,0,()=>{
      bricks(-54,-240,108,239,'#aa8880',11,r(400));
      for(const [a,w,c] of [[-54,7,'#34244591'],[-47,14,'#34244547'],[-30,20,'#ffe5ae33'],[16,14,'#39173747'],[30,15,'#29193773'],[45,9,'#211538bc']])box(a,-240,w,239,c);
      for(const j of [-239,-130,-21]){
        cornice(-58,j,116,'#956342');rim(-56,j+9,112,4,gold);
      }
      for(const j of [-153,-46])for(const a of [-29,27])light(a,j,false,false);
      roof(-63,-338,126,96,'#6d3854',r,59);
      rim(-2,-373,5,37,'#bf823e');stud(0,-374);
      poly('#a92d46',2,-371,41,-365,33,-360,46,-351,2,-355);
      stroke(amber,1,2,-371,40,-365);box(10,-368,3,12,gold);
    });
  }
  function crest(x,y,inn){
    at(x,y,()=>{
      for(const [rad,c] of [[28,inkBlue],[26,'#b5713e'],[24,gold],[22,inn?'#edd498':'#4d2726']])ellipse(0,0,rad,rad,c);
      if(inn){
        // Raven in profile, with a steel-blue folded wing.
        poly(inkBlue,-18,14,-10,4,-11,-5,-6,-11,2,-10,5,-16,12,-16,15,-11,22,-8,13,-7,
          11,4,6,10,1,11,4,16,8,16,8,18,1,18,-3,11,-8,10,-13,16);
        poly('#48507b',-16,11,-8,-5,0,-7,3,-3,-4,5);
        stroke('#899abe',1,-9,-3,-3,-7,0,-7);
        box(9,-13,2,2,ivory);
      }else{
        for(let i=-3;i<=3;i++){
          const h=19-i*i;
          rim(i*5-2,-h,5,h*2,i%2?'#925033':'#b7773f');
        }
        for(const a of [-10,10])rim(a-2,-13,5,26,iron);
        ellipse(0,7,5,5,inkBlue);ellipse(0,7,3,3,gold);box(-2,7,5,7,'#bd7642');
      }
    });
  }
  function dial(x,y){
    for(const [rad,c] of [[37,inkBlue],[35,'#9b5435'],[33,gold],[31,'#4d3340'],[28,'#f7d799'],[26,'#28223a'],[19,'#403352']])ellipse(x,y,rad,rad,c);
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30;
      const dot=(r,n,c)=>box(x+Math.round(Math.cos(a)*r)-1,y+Math.round(Math.sin(a)*r)-1,n,n,c);
      dot(24,1,'#d19365');
      if(!(i%5)){dot(23,3,gold);dot(21,2,ivory);dot(32,2,'#865033');}
    }
    stroke(ivory,2,x-10,y-9,x,y,x+13,y-15);ellipse(x,y,3,3,gold);stud(x,y);
  }
  function tower(x,y,w,h,r){
    bricks(x+4,y,w-8,h,'#716877',10,r(500));
    for(const s of [x+5,x+w-14])bricks(s,y,10,h,'#928182',11,r(800));
    box(x+w-21,y,16,h,'#201e3454');
    for(const j of [y,y+h-16])cornice(x,j,w,'#66576a');
    for(let a=x+1;a<x+w-13;a+=19)rim(a,y-19,14,20,'#807587');
    for(let a=x+2;a<x+w-11;a+=13)rim(a,y+9,9,9,'#686076');
    arch(x+(w>>1),y+25,5,24,inkBlue);
  }
  function lodge(b,seed){
    const {kind,palette:[edge,c,,plaster]}=b;
    const inn=kind==='inn',pub=kind==='tavern',grand=kind==='manor',fort=kind==='yard',store=kind==='warehouse',
      barn=kind==='barn',post=kind==='outpost',tall=grand||inn,stone=grand||fort||kind==='barracks';
    const r=rng(4621+seed*177);
    const w=b.w*64,d=(b.door-b.x)*64+32;
    const e=grand?-211:inn?-190:fort?-167:pub?-132:-119;
    const ridge=barn?-184:-b.h*56-21;
    const board=kind&&kind!=='home_well'&&kind!=='home_patron'&&!grand&&!store&&!barn;
    bricks(4,e,w-8,-e,stone?'#847786':'#716070',10,r(310));
    if(!stone){
      for(let a=7;a<w-8;a+=8){
        const col=shade(plaster,r(8)-10);
        if(store||barn||post)timber(a,e,9,-e-22,shade(oak,r(20)));
        else{
          box(a,e,8,-e-22,col);
          for(let k=0;k<24;k++)box(a+r(7),e+r(-e-25),r(3)+1,1+r(2),k%3?'#79432f36':'#ffeac766');
        }
      }
    }
    for(let i=0;i<=w;i+=64){
      const a=Math.max(8,Math.min(w-9,i));
      timber(a-5,e,11,-e-19,stone?'#584355':umber);
      for(const s of pair){
        if(a<16&&s<0||a>w-16&&s>0)continue;
        beam(a-2,e+33,a+26*s-2,e+8,stone?'#695669':'#784239',5);
      }
      stud(a,e+34);
    }
    cornice(4,-29,w-8,stone?'#655366':oak);
    if(tall)cornice(2,-114,w-4);
    for(let x=32;x<w;x+=64){
      const column=grand&&[128,192].includes(Math.abs(x-d));
      if(tall&&x!==d&&!column)light(x,-122,grand&&x%3===1);
      if(column)continue;
      if(x===d||board&&x===d+64||barn||store&&Math.abs(x-d)<100)continue;
      if(store||post||fort){
        arch(x,-98,12,65,dark);arch(x,-91,8,52,'#e39a5c');
        for(let f=-6;f<=6;f+=6)box(x+f,-84,2,47,dark);
        timber(x-16,-40,32,6);
      }else{
        light(x,-34,(x+seed)%5===0);
        if(!stone&&(seed+x)%3!==1)flowerBox(x,-30,r);
      }
    }
    for(const a of [10,w-10])for(let i=0;i<3;i++)vine(a+(a===10?1:-1)*r(9),e+7,36+r(55),r);
    for(let i=0;i<4;i++)box(4,e+i*7,w-8,7,['#160e27b0','#28153578','#3016314f','#29183326'][i]);
    for(let a=16;a<w-9;a+=32){
      rim(a-4,e+3,9,15,'#493043');box(a-3,e+6,5,8,'#926048');box(a-3,e+12,5,1,'#cc9463');
    }
    if(!barn&&!fort&&!grand)hearth(seed%2?54:w-53,ridge-19,r);
    roof(-6,ridge,w+12,e-ridge,c,r,Math.min(42,Math.floor((e-ridge)*.33)));
    if(tall||pub||b.h===4||fort||post){
      const xs=grand?[178,w-178]:fort?[115,w-115]:w>=384?[90,w-90]:[w/2];
      for(const x of xs)dormer(x,e-15,edge,fort||post);
    }
    if(store||barn){
      for(const s of pair){
        const x=s<0?d-60:d;
        for(let i=0;i<60;i+=10)timber(x+i,-97,11,97,s<0?'#8e5135':'#743b32');
        for(const j of [-90,-18])timber(x,j,60,9,umber);
        beam(x+2,-83,x+50,-24);beam(x+50,-83,x+2,-24);
        ellipse(d+s*9,-48,5,6,gold);ellipse(d+s*9,-47,3,4,inkBlue);
      }
      gable(d,-102,73,59,edge);
      if(store)sheaf(d,-124);else stud(d,-132);
    }else{
      doorway(d,0);
      if(tall||fort||pub||post||kind==='barracks'){
        gable(d,-104,51,42,edge);stud(d,-120);
        for(const s of pair)timber(d+s*36-4,-99,9,95,umber);
      }
      if(board)sign(d+68,-55,kind);
      lamp(d-38,-58);
      if(!board)lamp(d+38,-58);
    }
    // Trades are legible even without map labels.
    if(b.h===3&&!post){
      if(seed===4||seed===7||seed===12)dormer(d,e-11,edge,seed===4);
      if(seed===5){
        timber(20,-106,111,5);
        for(let i=0;i<3;i++){
          const x=24+i*35,col=['#3d7583','#933855','#a85b40'][i];
          for(let a=0;a<30;a++)box(x+a,-103,1,56+i*5,shade(col,Math.round(15*Math.sin(a*.5))));
          for(const j of [49,52])box(x,-103+j+i*5,30,1,gold);
        }
      }
      if(seed===3||seed===6||seed===8){
        gable(d,-109,42,44,edge);
        ellipse(d,-122,10,10,dark);ellipse(d,-122,7,7,'#f4ba56');
        box(d-1,-131,3,19,umber);box(d-9,-123,18,2,umber);
      }
    }
    if(pub){
      for(const a of [6,w-112]){
        for(let i=0;i<106;i+=13){
          const tint=i%2?'#236563':'#e9bb83';
          box(a+i,-107,13,25,tint);box(a+i,-107,13,4,shade(tint,-34));
          ellipse(a+i+6,-83,6,6,shade(tint,-18));box(a+i,-84,13,2,shade(tint,23));
        }
      }
    }
    if(inn||pub){
      gable(d,e-24,63,56,edge);
      crest(d,e-33,inn);
    }
    if(fort){
      for(const x of [0,w-76]){
        tower(x,-203,76,203,r);
        standard(x+38,-138,'#285575');
      }
      gable(d,e-28,66,68,edge);standard(d,e-66,'#274669');
    }
    if(grand){
      for(const s of pair){
        turret(d+s*292,r);standard(d+s*190,-193,'#972541',true);
        const a=d+s*125;
        rim(a-9,e,19,-e,'#c59b74');box(a-5,e+11,2,-e-26,ivory);
        for(const j of [e+4,-17])cornice(a-14,j,28,'#ad713b');
      }
      gable(d,-196,92,106,'#624256');dial(d,-222);
      sheaf(d,-128);
      for(const s of pair){
        const x=d+s*125;
        for(let j=0;j<6;j++)box(x-8+3*j,e+15,2,-e-32,j<3?'#ffdfa1':'#896352');
        for(const y of [e+9,-24]){rim(x-13,y,27,6,'#daa255');stud(x,y+3);}
      }
    }
    // Break up the plane with a cool shadow from the verge and warm spill from the windows.
    ink.save();ink.globalCompositeOperation='source-atop';
    for(let j=0;j<6;j++){
      box(w-10-j*6,ridge-9,6,10-ridge,'#261531'+(78-12*j).toString(16));
      box(0,-6-j*3,w,3,'#160f27'+(86-13*j).toString(16));
    }
    for(let x=32;x<w;x+=64)if(x!==d&&!(board&&x===d+64)&&!store&&!barn)
      radiance(x,-51,46,'#ffa0241f');
    ink.restore();
  }
  buildings.forEach((b,i)=>paint['house'+i]=()=>lodge(b,i));
  for(const [kind,w,h,c] of [['warehouse',7,4,'#485678'],['outpost',5,3,'#44616d'],['barn',3,2,'#995040']])
    paint[kind]=()=>lodge({kind,w,h,x:0,door:(w-1)/2,palette:[shade(c,-29),c,gold,'#d9a36e']},w);
  function tent(c,big){
    const size=big?142:80,tip=big?-216:-152,lip=big?-108:-86;
    at(big?160:96,0,()=>{
      timber(-3,tip-20,7,66);
      if(big){
        timber(-3,-273,7,68);
        poly('#a52448',4,-274,78,-266,56,-253,77,-241,4,-248);
        stroke(gold,2,11,-252,27,-269,42,-251,11,-252);
      }
      for(const s of pair)at(0,0,()=>{
        ink.scale(s,1);
        const w=size-13;
        for(let j=0;j<8;j++){
          const a=Math.round(w*j/8),b=Math.round(w*(j+1)/8),tone=shade(c,(j%2?2:18)-3*j-7*s);
          poly(tone,0,tip,a,lip,b,lip);
          poly(shade(tone,-21),a,lip,b,lip,b+11,-4,a+11,-4);
          linePixels(0,tip,b,lip,shade(tone,26));
          linePixels(b,lip,b+10,-4,shade(tone,-37));
          poly(big?gold:'#af885f',a,lip,b,lip,(a+b)>>1,lip+11);
        }
        stroke('#eed1a1',1,0,tip-3,w,lip,size+4,-5);
        box(0,lip-1,w,2,gold);box(0,-9,w+11,2,'#c88e5e');
        poly(inkBlue,0,lip,39,-3,0,-3);
        poly(shade(c,36),0,lip,24,lip+37,53,-5,37,-8);
        stroke(gold,2,0,lip,24,lip+38,36,-10);
        timber(w-7,lip,6,-lip);lamp(w-4,-44);
      });
      if(big){
        ellipse(0,-138,28,28,gold);ellipse(0,-138,25,25,inkBlue);
        stroke(ivory,3,-17,-127,0,-158,17,-127,-17,-127);
      }
    });
  }
  paint.pavilion=()=>tent('#922b41',true);
  paint.tent=()=>tent('#a76c4b',false);
  paint.teal=()=>tent('#396864',false);
  paint.tower=()=>{tower(0,-114,64,114,rng(91));lamp(32,-42)};
  paint.watch=()=>{
    for(const a of [13,101])timber(a,-116,14,113);
    beam(19,-110,104,-7);beam(104,-110,19,-7);
    timber(4,-136,120,38);cornice(0,-101,128);lamp(64,-89);
    roof(-6,-189,140,53,'#55667a',rng(63));
  };
  for(const key of ['gate','sealed'])paint[key]=()=>{
    for(const a of [0,256])paintGatePier(a);
    for(const s of pair)at(s<0?256:64,0,()=>{
      ink.scale(s,1);
      const w=key==='gate'?12:96;
      for(let i=0;i<=w;i+=12){
        const y=-89-Math.round(21*i/w);
        rim(i-2,y,5,-y-9,'#534d67');
        poly(gold,i,y-12,i+4,y-1,i,y+4,i-4,y-1);
      }
      for(let j of [-86,-59,-23])beam(0,j,w-3,j-(j===-86?21:0),'#53526a',5);
    });
  };
  function paintGatePier(x){
    tower(x,-121,64,121,rng(259));lamp(x+32,-48);
  }
  for(const key of ['wall','wallTorch','wallGlass'])paint[key]=()=>{
    bricks(0,-88,64,88,'#6d5860',10,55);cornice(0,-90,64);timber(0,-81,8,81,umber);
    timber(0,-9,64,9,oak);
    if(key==='wallTorch')lamp(32,-46);
    if(key==='wallGlass')light(32,-16,true);
  };
  paint.door=()=>{ink.scale(1,.84);doorway(32,0)};
  return paint;
}
