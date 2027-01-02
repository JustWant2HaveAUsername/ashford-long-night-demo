// All art is painted in integer pixels, 64 units per square.
const dark="#171526",iron="#65647a",gold="#ebbb70",ivory="#fff1bd";
function at(x,y,fn){ink.save();ink.translate(x,y);fn();ink.restore();}
function linePixels(x,y,u,v,c){
  const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);
  for(let i=0;i<=n;i++)box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),1,1,c);
}
function ellipse(x,y,w,h,c){
  for(let i=-h;i<=h;i++){
    const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
    box(x-r,y+i,2*r+1,1,c);
  }
}
function shade(c,n){
  return '#'+[1,3,5].map(i=>Math.min(255,Math.max(0,parseInt(c.slice(i,i+2),16)+n)).toString(16).padStart(2,'0')).join('');
}
function rng(seed){
  return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
}
// Scan conversion avoids translucent seams between pixel facets.
function poly(c,...v){
  const ys=v.filter((_,i)=>i%2),end=Math.max(...ys);
  ink.fillStyle=c;
  for(let y=Math.min(...ys);y<end;y++){
    const hits=[];
    for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
      const a=v[i+1],b=v[j+1];
      if((a>y)!==(b>y))hits.push(Math.round(v[i]+(y-a)*(v[j]-v[i])/(b-a)));
    }
    hits.sort((a,b)=>a-b);
    for(let i=0;i+1<hits.length;i+=2)ink.fillRect(hits[i],y,hits[i+1]-hits[i],1);
  }
}
function stroke(c,size,...v){
  for(let i=2;i<v.length;i+=2){
    const a=v[i-2],b=v[i-1],dx=v[i]-a,dy=v[i+1]-b,n=Math.max(Math.abs(dx),Math.abs(dy),1);
    for(let k=0;k<=n;k++)box(Math.round(a+dx*k/n),Math.round(b+dy*k/n),size,size,c);
  }
}
function rim(x,y,w,h,c,hi=shade(c,35),lo=shade(c,-32)){
  box(x,y,w,h,lo);box(x,y,w-1,h-2,c);
  box(x,y,w-1,1,hi);box(x,y,1,h-2,hi);
}
function timber(x,y,w,h,c='#805044'){
  const r=rng(1333+x*19+y*71+w);
  box(x,y,w,h,dark);rim(x+1,y+1,w-2,h-2,c,shade(c,45));
  const long=w>=h;
  for(let i=0;i<w*h/40;i++){
    const a=x+2+r(w-4),b=y+2+r(h-4),n=2+r(14);
    box(a,b,long?Math.min(n,x+w-2-a):1,long?1:Math.min(n,y+h-2-b),i%3?'#311e3050':'#fcc58055');
  }
}
function bricks(x,y,w,h,c,step=12,seed=49){
  const r=rng(seed);
  box(x,y,w,h,shade(c,-44));
  for(let j=0;j<h;j+=step){
    const bh=Math.min(step,h-j)-1;
    for(let i=0;i<w;){
      const bw=Math.min(w-i,step+r(step*2)),base=shade(c,r(24)-12);
      if(bw>3&&bh>2){
        rim(x+i,y+j,bw-1,bh,base,shade(base,27),shade(base,-20));
        box(x+i,y+j,2,1,shade(c,-28));
        for(let k=0;k<bw/4;k++)box(x+i+1+r(bw-4),y+j+1+r(bh-2),1+r(3),1,k%2?'#211c3240':'#f2dcb526');
      }
      i+=bw;
    }
  }
}
function radiance(x,y,r,color){
  const g=ink.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');box(x-r,y-r,2*r,2*r,g);
}
function lamp(x,y){
  at(x,y,()=>{
    box(-2,-17,4,24,dark);box(-6,-7,13,16,dark);
    poly(dark,-9,-6,0,-15,10,-6);box(-7,-7,15,2,'#936044');
    box(-5,-5,10,12,'#e26932');box(-4,-4,7,9,'#ffba49');box(-3,-3,4,7,'#fffbc6');
    box(2,-5,1,12,'#974632');box(-7,7,15,3,dark);box(-6,7,11,1,gold);box(-2,10,5,3,'#af6841');
    radiance(0,0,39,'#ffa33266');
  });
}
function arch(x,y,r,h,c){
  for(let i=-r;i<=r;i++)box(x+i,y+Math.round(Math.abs(i)*.85),1,h-Math.round(Math.abs(i)*.85),c);
}
function windowArt(x,y,cold=false){
  at(x,y,()=>{
    arch(0,-57,19,57,'#332337');arch(0,-55,17,53,'#b88863');arch(0,-52,15,50,dark);
    for(const s of [-7,7]){
      arch(s,-40,5,36,cold?'#6da4af':'#e88b49');
      for(let j=-32;j<-4;j+=10){
        poly(cold?'#add8d4':'#ffdb78',s,j-5,s+5,j,s,j+5,s-5,j);
        stroke('#443145',1,s-5,j,s,j+5,s+5,j);
      }
      box(s-4,-34,1,27,cold?'#bdd9dc':'#ffefac');
    }
    for(const j of [-25,-14])box(-14,j,29,2,'#51313c');
    ellipse(0,-41,4,4,dark);ellipse(0,-41,2,2,cold?'#b8e0d8':gold);
    timber(-22,-4,45,7,'#785048');
    if(!cold)radiance(0,-20,40,'#ff852631');
  });
}
function doorway(x,y,open=false){
  at(x,y,()=>{
    arch(0,-99,31,98,'#291d2b');arch(0,-96,29,93,'#a9866c');
    arch(0,-91,26,88,'#443042');arch(0,-88,24,85,dark);
    for(const s of [-1,1]){
      for(let k=0;k<7;k++)rim(s*28-3,-69+9*k,7,8,'#907269');
      stroke('#d7aa79',2,0,-96,s*28,-73);
    }
    if(!open){
      for(let j=-21;j<=21;j+=7){
        const y=-84+Math.abs(j);
        timber(j-3,y,8,-y-4,j<0?'#945037':'#723a32');
      }
      for(const j of [-57,-21]){
        box(-24,j,45,5,dark);box(-21,j,39,1,iron);
        for(const i of [-19,-8,8,16])box(i,j+1,2,2,gold);
        poly(dark,18,j-3,25,j+2,18,j+8);
      }
      ellipse(13,-36,6,7,dark);ellipse(13,-36,4,4,gold);ellipse(13,-35,2,3,'#552e2c');
      ellipse(0,-71,5,6,dark);ellipse(0,-71,3,4,'#fdb955');box(-1,-75,2,9,dark);
    }
    rim(-32,-6,64,6,'#937766');box(-28,-5,46,1,'#efc88e');
  });
}
function vine(x,y,h,r){
  for(let j=0;j<h;j+=3){
    x+=r(3)-1;const s=r(2)?1:-1;
    box(x,y+j,2,4,'#243333');
    poly('#142433',x,y+j,x+9*s,y+j-3,x+5*s,y+j+7);
    poly(['#40725a','#66834f','#36716a'][r(3)],x,y+j,x+8*s,y+j-2,x+5*s,y+j+4);
    box(x+4*s,y+j-1,2,1,'#abac60');
  }
}
function house(b){
  at(b.x*64,b.y*64,()=>{
    const w=b.w*64,h=b.h*64,door=(b.door-b.x)*64+32,r=rng(573+b.x*421+h);
    const fort=b.kind==='yard',inn=b.kind==='inn',pub=b.kind==='tavern';
    const hall=fort||inn||pub||b.kind==='barracks';
    const uniform=['home_guard','home_ron'].includes(b.kind);
    const [edge,roof,trim,plaster]=b.palette,eave=h-(inn?176:110),tim='#54303a';
    box(5,19,w-4,h-12,'#130e2280');
    bricks(5,eave,w-10,h-eave,fort?'#626076':'#75606a',13);
    if(!fort){
      for(let x=9;x<w-20;x+=32){
        box(x,eave,Math.min(32,w-x-9),h-eave-23,shade(plaster,r(21)-24));
        for(let j=0;j<20;j++)box(x+r(25),eave+r(h-eave-26),1+r(4),2,'#74393441');
      }
      for(let x=0;x<=w;x+=64){
        timber(Math.min(w-14,Math.max(4,x-5)),eave,10,h-eave-15,tim);
        if(x&&x<w)for(const s of [-1,1]){
          stroke(tim,6,x-3,eave+32,x-3+25*s,eave+6);
          stroke('#98574a',1,x,eave+32,x+25*s,eave+6);
        }
      }
      timber(5,h-26,w-10,8,tim);
      if(inn)timber(4,h-111,w-8,11,tim);
    }
    for(let x=32;x<w;x+=64){
      if(fort&&(x<64||x>w-64))continue;
      if(x!==door&&!((hall||uniform)&&x===door+64))windowArt(x,h-32);
      if(inn)windowArt(x,h-114);
    }
    doorway(door,h);
    lamp(door-38,h-54);
    // Offset the hanging sign into its own bay, clear of the window glass.
    if(hall||uniform){
      at(door+64,h-56,()=>{
        timber(-31,-37,55,6);for(const i of [-16,15])box(i,-33,2,16,dark);
        rim(-24,-20,49,38,'#926442',gold,dark);box(-21,-17,42,31,fort?'#342e50':pub?'#234643':'#71283c');
        if(inn){
          box(-14,-2,28,6,ivory);box(-14,-10,3,18,ivory);box(11,-6,3,14,ivory);box(-10,-6,7,4,gold);
        }else if(uniform){
          poly(gold,-14,-10,14,-10,12,5,0,13,-12,5);
          poly(b.kind==='home_guard'?'#2f5065':'#503164',-11,-8,11,-8,9,4,0,10,-9,4);
          if(b.kind==='home_guard'){box(-6,-4,12,3,ivory);box(-4,-2,8,7,ivory);box(-1,1,3,5,dark);}
          else poly(ivory,-8,-4,-3,0,0,-6,3,0,8,-4,6,4,-6,4);
        }else if(pub){
          ellipse(9,0,7,7,ivory);ellipse(9,0,4,4,'#234643');rim(-10,-7,18,17,'#e69235');box(-12,-10,22,5,ivory);
          for(let i=0;i<3;i++)ellipse(-8+i*6,-10,4,3,ivory);
        }else{
          for(const s of [-1,1]){stroke(ivory,3,s*-10,-13,s*8,8);stroke(gold,2,-s,8,s*10,0);}
        }
      });
    }
    for(const x of [10,w-10])for(let i=0;i<3;i++)vine(x+(x<20?1:-1)*r(15),eave+3,26+r(47),r);
    // Slates are staggered and clipped to the hip, with a cast shadow under the fascia.
    box(4,eave,w-8,22,'#25162c57');
    // Three rows of rear overhang cover the boots of a passer-by behind the house.
    const ridge=-22;
    for(let y=ridge+5;y<eave;y+=9){
      const cut=Math.floor((eave-y)*.26);
      box(cut,y,w-2*cut,12,dark);
      for(let x=cut+2;x<w-cut-3;){
        const n=Math.min(w-cut-2-x,x===cut+2&&y%2?8:16);
        const c=shade(roof,r(29)-25-Math.floor(y*17/eave));
        if(n>2){
          box(x,y,n-1,9,c);box(x,y,n-1,2,shade(c,-16));box(x+1,y+3,2,5,shade(c,25));
          box(x+1,y+8,n-3,1,shade(trim,-r(38)));box(x+3,y+7,3,1,shade(trim,-12));
        }
        x+=n;
      }
    }
    const cut=Math.floor((eave-ridge)*.26);
    timber(cut,ridge,w-2*cut,9,edge);
    for(let j=cut;j<w-cut-8;j+=13)rim(j,ridge,12,6,shade(roof,5));
    timber(0,eave,w,11,edge);box(1,eave+2,w-2,2,trim);
    for(let x=6;x<w-7;x+=32)rim(x,eave+9,7,6,tim);
    if(!fort){
      const cx=w-(hall?83:49);
      bricks(cx-12,ridge-5,24,48,'#785255',7);rim(cx-16,ridge-5,32,7,'#826361');box(cx-13,ridge-5,26,3,dark);
    }
    const dormers=inn?[84,door,w-84]:pub?[door]:fort?[door+32]:[Math.floor(w/2)];
    for(const cx of dormers){
      const y=eave-(hall?13:3),a=hall?51:35;
      at(cx,y,()=>{
        poly(dark,-a,1,-a,-38,0,-a-36,a,-38,a,1);
        poly(fort?'#74748b':plaster,-a+4,-3,-a+4,-37,0,-a-31,a-4,-37,a-4,-3);
        for(const s of [-1,1]){
          stroke(dark,8,-4,-a-45,s*(a+7)-4,-37);
          stroke(trim,2,-1,-a-44,s*(a+7),-36);
          timber(s*(a-6)-3,-42,7,43,edge);
        }
        timber(-a-2,-5,2*a+4,7,edge);windowArt(0,-7);
        if(hall)ellipse(0,-67,4,4,gold);
      });
    }
    if(!hall&&!uniform){
      const center=door+64;
      timber(center-24,h-30,49,11,'#80412e');
      for(let i=-21;i<21;i+=4){
        const top=h-34-r(7);
        stroke('#2d5339',3,center+i,h-29,center+i+2,top);
        box(center+i,top,3,3,r(3)?'#d96d44':'#ffdb83');
      }
    }
    if(pub){
      for(const base of [10,w-133])for(let x=0;x<120;x+=15){
        const c=x%2?'#8d3441':'#e4bd80';
        box(base+x,h-94,15,18,c);ellipse(base+x+7,h-76,7,5,shade(c,-32));
        box(base+x,h-93,2,16,shade(c,27));
      }
    }
    if(fort)for(const x of [0,w-65]){
      bricks(x,14,65,h-14,'#696779',12,x+1);timber(x,21,65,8,iron);
      for(let i=0;i<4;i++)rim(x+i*17,1,14,20,'#777687');
      windowArt(x+32,h-20,true);
      at(x+32,38,()=>{
        poly('#47223a',-20,0,20,0,20,96,0,119,-20,96);
        poly('#902e46',-17,1,15,1,15,93,0,110,-17,93);
        box(-11,0,4,93,'#ae4051');box(7,0,4,95,'#712439');
        stroke(gold,3,0,13,0,80);stroke(ivory,2,-10,36,11,36);
        stroke(gold,2,-16,87,0,102,15,87);
      });
    }
  });
}

// The gold wheat seal is repeated above the portal, on the tower pennants
// and on the canopy upstairs. All distances below are relative to the door.
function sheaf(x,y){
  at(x,y,()=>{
    for(const s of [-1,0,1]){
      stroke('#ac6336',3,0,18,7*s,0,13*s,-12);
      stroke(ivory,1,0,18,7*s,0,13*s,-12);
      for(let j=0;j<4;j++){
        const u=s*(13-j*2),v=-15+j*4+(s?5:0);
        for(const d of [-1,1])poly(d===1?gold:ivory,u,v+4,u+5*d,v-1,u+4*d,v+4,u,v+6);
      }
    }
    rim(-6,7,13,5,'#bc773c',ivory);
  });
}
// Keep the walkable forecourt below actors, separate from the towers.
function manorCourt(b){
  const r=rng(1830);
  at(b.door*64+32,(b.y+b.h)*64,()=>{
    bricks(-79,0,158,191,'#ad9180',18);
    carpet(-34,6,68,169,'#912b43');
    if(solidTerrain)return;
    for(const s of [-1,1]){
      at(s*178,86,()=>{
        for(const [radius,c] of [[75,dark],[72,'#d5b58c'],[66,'#716061'],[61,'#1a3533']])
          ellipse(0,0,radius,Math.floor(radius*.7),c);
        for(let j=0;j<215;j++){
          const a=r(628)/100,d=r(57),u=Math.round(Math.cos(a)*d),v=Math.round(.65*Math.sin(a)*d);
          ellipse(u,v,5,4,['#225045','#48703f','#6b873f'][r(3)]);
          if(j%4===0){ellipse(u,v-3,4,3,'#9f2546');box(u-2,v-5,4,2,'#fe946d');box(u,v-6,2,2,'#ffca8f');}
        }
      });
    }
  });
}
function manorExterior(b){
  const [edge,roof,trim,stone]=b.palette,r=rng(1830);
  at(b.door*64+32,(b.y+b.h)*64,()=>{
    function slate(cx,base,w,h,peak){
      for(let j=0;j<h;j+=8){
        const a=peak+Math.round((w-peak)*(j+8)/h);
        box(cx-a,base-h+j,2*a,10,dark);
        for(let i=-a+1;i<a;i+=12){
          const n=Math.min(a-i,11),c=shade(roof,r(19)-(i>0?20:4));
          box(cx+i,base-h+j,n,8,c);box(cx+i,base-h+j+7,n,1,shade(trim,-r(55)));
        }
      }
      for(const s of [-1,1]){
        stroke(edge,6,cx+s*peak-3,base-h-3,cx+s*w-3,base-3);
        stroke(gold,2,cx+s*peak-1,base-h-3,cx+s*w-1,base-3);
      }
      rim(cx-w-3,base,2*w+6,10,'#a26a4b',ivory);
      box(cx-w,base+10,w*2,6,'#351a3055');
    }
    function pillar(u,top,h){
      rim(u-9,top,18,h,'#c4a28c',ivory);
      for(const i of [-5,2])box(u+i,top,3,h,'#977569');
      for(const j of [top,top+h-16]){
        rim(u-14,j,28,15,'#b1896f',ivory);
        rim(u-16,j+4,32,6,'#c09456',ivory);
      }
    }
    box(-341,-225,686,234,'#17122596');
    bricks(-332,-222,664,222,stone,14);
    for(const h of [-123,-20])rim(-330,h,660,13,'#865855',gold);
    slate(0,-224,311,96,260);
    for(const s of [-1,1]){
      for(const u of [127,197]){
        for(const v of [-137,-35])windowArt(s*u,v);
        pillar(s*(u-33),-211,208);
      }
      const u=278*s;
      bricks(u-61,-246,122,246,'#b19a8a',13);
      for(const i of [-1,1])pillar(u+i*47,-229,228);
      for(const v of [-210,-117,-20])rim(u-66,v,132,12,'#925749',ivory);
      slate(u,-248,67,104,5);
      stroke(dark,4,u-2,-380,u-2,-348);ellipse(u,-380,5,5,gold);
      poly('#911f43',u,-375,u+49*s,-367,u+30*s,-361,u+47*s,-352,u,-357);
      stroke(gold,2,u,-375,u+49*s,-367);
      windowArt(u,-38);
      at(u,-192,()=>{
        for(const [a,c] of [[27,'#582039'],[24,gold],[21,'#87263e']])poly(c,-a,0,a,0,a,44,0,44+a,-a,44);
        sheaf(0,25);
      });
    }
    bricks(-90,-245,180,245,'#e2c19b',15);
    slate(0,-247,101,96,4);
    for(const s of [-1,1]){
      pillar(s*75,-235,235);
      windowArt(s*27,-149);
      lamp(s*46,-61);
    }
    for(let i=-57;i<=57;i+=12)rim(i,-161,6,38,'#a67357',ivory);
    for(const v of [-166,-129])rim(-78,v,156,9,'#966046',gold);
    doorway(0,0);
    for(const [a,c] of [[42,dark],[39,'#c3884b'],[36,ivory],[34,'#64233e'],[30,'#902640']])ellipse(0,-258,a,a,c);
    sheaf(0,-259);
    for(const v of [-306,-111])poly(ivory,0,v-7,6,v,0,v+7,-6,v);
  });
}
