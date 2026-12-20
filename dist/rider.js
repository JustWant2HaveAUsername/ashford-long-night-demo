// Pixel scanlines keep the rider and tack sharp throughout the gait.
function ride(ctx,time){
  const outline='#211c2b',umber='#472735',chestnut='#783d35',copper='#b35b3d';
  const brass='#e8a55c',leather='#3b2530',cloth='#2c4a49',light='#fed287';
  const phase=time*Math.PI*2/940;
  const bob=Math.round(Math.sin(phase*2)*2);
  function rect(x,y,w,h,c){
    ctx.fillStyle=c;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function polygon(c,...points){
    let top=Infinity,bottom=-Infinity;
    for(let i=1;i<points.length;i+=2){
      top=Math.min(top,points[i]);bottom=Math.max(bottom,points[i]);
    }
    ctx.fillStyle=c;
    for(let y=Math.ceil(top);y<bottom;y++){
      const hits=[];
      for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
        const a=points[i+1],b=points[j+1];
        if((a>y)!==(b>y))hits.push(points[i]+(y-a)*(points[j]-points[i])/(b-a));
      }
      hits.sort((a,b)=>a-b);
      for(let j=0;j<hits.length;j+=2)ctx.fillRect(Math.round(hits[j]),y,Math.round(hits[j+1])-Math.round(hits[j]),1);
    }
  }
  function line(c,x,y,u,v,width=1){
    const n=Math.max(Math.ceil(Math.hypot(u-x,v-y)),1);
    for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(v-y)*j/n,width,width,c);
  }
  function leg(front,near){
    const angle=phase+(near?0:Math.PI)+(front?1.7:0);
    const root=front?38:-40;
    const reach=Math.sin(angle),lift=Math.max(0,Math.cos(angle));
    const foot=root+Math.round(reach*14),floor=-3-Math.round(lift*11);
    const joint=root+Math.round(reach*8+(front?1:-1)*(4+lift*8));
    const knee=-29-Math.round(lift*6);
    const color=near?chestnut:umber;
    polygon(outline,root-10,-66+bob,root+12,-65+bob,joint+5,knee,foot+3,floor,foot-4,floor,joint-5,knee);
    polygon(color,root-8,-62+bob,root+8,-63+bob,joint+2,knee,foot+1,floor-6,foot-2,floor-6,joint-4,knee);
    line(near?copper:leather,root+6,-58+bob,joint+2,knee-1,2);
    polygon(outline,foot-4,floor-4,foot+3,floor-4,foot+8,floor+2,foot-5,floor+2);
    rect(foot-3,floor-4,7,2,near?'#ba8561':'#745251');
  }
  ctx.save();ctx.translate(626,475);
  for(let j=-5;j<=5;j++){
    const span=Math.round(75*Math.sqrt(1-j*j/25));
    rect(-span,j,span*2,1,'#56303e');
  }
  leg(false,false);leg(true,false);
  const tail=Math.round(Math.sin(phase)*6);
  ctx.save();ctx.translate(0,bob);
  polygon(outline,-45,-86,-63,-83,-75,-69,-84,-50+tail,-102,-42+tail,-87,-43+tail,-95,-34+tail,-71,-43+tail,-57,-67,-46,-70);
  polygon('#65333b',-52,-83,-66,-75,-83,-49+tail,-63,-63);
  line(copper,-53,-83,-67,-74);
  polygon(outline,-58,-77,-48,-88,-24,-91,7,-86,34,-92,53,-119,67,-123,66,-84,56,-58,37,-47,8,-43,-17,-47,-44,-43,-58,-55);
  polygon(chestnut,-55,-76,-45,-85,-26,-88,4,-83,36,-88,50,-71,43,-55,18,-48,-12,-51,-41,-46,-55,-58);
  polygon(umber,-52,-60,-32,-66,7,-52,29,-59,44,-53,8,-46,-31,-50,-45,-45);
  polygon(copper,-54,-71,-46,-84,-28,-86,-21,-80,-40,-79);
  polygon('#96503b',-53,-64,-42,-76,-30,-76,-37,-61,-48,-54);
  ctx.restore();
  leg(false,true);leg(true,true);
  ctx.save();ctx.translate(0,bob);
  const nod=Math.round(2*Math.sin(phase*2+.8));
  polygon(outline,11,-85,27,-108,25,-101,46,-123,60,-128,71,-125,77,-103,58,-78,50,-59,36,-61);
  polygon(chestnut,23,-84,43,-110,59,-122,70,-115,63,-98,49,-63,36,-58);
  polygon('#9a4936',26,-84,52,-115,65,-118,54,-99,43,-89,40,-71);
  polygon(umber,31,-57,40,-77,59,-99,52,-80,48,-61,39,-53);
  for(let i=0;i<6;i++){
    const x=28+i*5,y=-96-i*5;
    polygon(outline,x+10,y-6,x+13,y,x-4,y+11,x,y+5,x-8,y+7);
    line('#985243',x-4,y+4,x+9,y-5);
  }
  ctx.save();ctx.translate(0,nod);
  polygon(outline,52,-119,53,-137,61,-128,68,-137,70,-124,78,-119,90,-100,89,-93,80,-90,71,-98,61,-99,54,-107);
  polygon(chestnut,57,-118,63,-124,74,-118,88,-99,82,-94,70,-102,62,-103,57,-109);
  polygon(copper,68,-121,74,-116,87,-99,80,-101);
  polygon('#ce8553',72,-113,77,-111,87,-98,82,-100);
  polygon('#35212c',77,-99,87,-101,90,-95,83,-92,77,-94);
  line('#dc8653',54,-135,60,-127);line('#df955d',68,-134,70,-124);
  line('#db7c45',70,-124,78,-118);line('#e9a068',78,-118,89,-100);
  line('#d07c43',48,-121,55,-126);line('#b65e3d',39,-110,46,-119);
  rect(69,-114,6,4,outline);rect(72,-113,2,1,light);rect(85,-98,3,2,'#120f18');
  line(leather,59,-125,69,-99,3);line(brass,60,-124,69,-101);
  line(leather,76,-98,85,-105,3);line(brass,76,-98,85,-105);
  rect(68,-102,5,5,brass);rect(69,-101,3,3,outline);
  ctx.restore();
  polygon('#5b2936',-32,-89,22,-92,16,-62,-24,-60);
  polygon('#963b36',-29,-86,18,-89,14,-65,-22,-63);
  line(brass,-23,-66,15,-68,2);line(brass,-26,-85,-23,-65);
  polygon(leather,-28,-94,14,-93,22,-99,21,-87,-24,-81);
  rect(-37,-84,17,18,outline);rect(-35,-82,13,13,'#784534');rect(-35,-80,13,4,'#ab6543');rect(-30,-79,3,6,brass);
  for(let j=0;j<2;j++){
    line(outline,21,-110+j*3,41,-98+j*4,2);
    line(outline,41,-98+j*4,70,-100+nod,2);
  }
  // Seated rider, boots and stirrup.
  polygon(outline,-16,-100,2,-99,19,-86,12,-61,19,-54,6,-54,4,-61,8,-80,-12,-84);
  polygon('#624449',-12,-96,2,-96,16,-84,9,-81,-10,-88);
  polygon('#744234',7,-77,16,-75,10,-61,16,-56,7,-57);
  line(brass,5,-76,15,-74);line(brass,4,-54,18,-54,2);
  const wind=Math.round(Math.sin(phase)*4);
  polygon(outline,-7,-143,-21,-141,-49,-119+wind,-72,-107+wind,-48,-105+wind,-53,-99+wind,-22,-104,-7,-98,5,-121);
  polygon(cloth,-10,-140,-24,-132,-43,-117+wind,-64,-108+wind,-45,-108+wind,-48,-103+wind,-21,-108,-10,-100);
  polygon('#567166',-14,-137,-29,-124,-53,-111+wind,-32,-117+wind);
  polygon(outline,-15,-139,2,-139,8,-126,7,-94,-17,-95,-20,-117);
  polygon(cloth,-14,-137,1,-135,5,-113,2,-99,-13,-100,-17,-118);
  polygon('#496458',-14,-132,-3,-132,-8,-114,-12,-109);
  line('#ab7444',-14,-131,4,-105,3);rect(-15,-105,21,5,leather);rect(-2,-105,4,4,brass);
  polygon(outline,-7,-133,2,-134,12,-116,26,-113,26,-106,5,-108,-7,-122);
  polygon('#557165',-6,-130,1,-132,9,-116,4,-114,-5,-122);
  line('#bb8250',4,-116,10,-119,2);rect(20,-113,6,5,'#c48458');
  polygon(outline,-15,-141,-15,-156,-9,-163,1,-163,9,-155,8,-148,11,-145,8,-144,6,-137,-1,-135);
  polygon('#d88e60',-1,-154,6,-155,6,-148,9,-146,6,-145,5,-139,0,-138,-4,-146);
  rect(4,-150,3,2,outline);
  polygon('#71372e',-18,-152,-10,-161,1,-161,8,-156,-1,-155,-5,-147,-8,-149,-9,-142,-16,-139);
  line('#dd7748',-13,-157,-5,-162,2);line('#db7843',-5,-159,6,-157);
  polygon('#9e392c',-15,-142,3,-140,5,-135,-10,-131,-20,-135,-37,-139+wind,-60,-134+wind,-47,-142+wind,-32,-145+wind);
  line('#f08447',-16,-141,1,-139,2);
  // Wind folds, brass clasp, shoulder plate and hair rim light.
  polygon('#334e4a',-18,-128,-38,-110+wind,-43,-108+wind,-32,-111+wind,-19,-116);
  line('#d78a4e',-48,-103+wind,-24,-107,1);
  line('#752d2c',-28,-141+wind,-11,-137,2);
  line('#ee9b56',-56,-137+wind,-34,-144+wind);
  polygon(outline,-12,-130,-8,-135,-1,-135,4,-130,5,-122,-5,-119,-13,-122);
  polygon('#754136',-10,-130,-5,-133,-1,-133,3,-126,-5,-122,-11,-124);
  line(brass,-10,-126,-5,-123);line(brass,-5,-123,3,-126);
  line(light,-6,-133,-2,-133);rect(-3,-129,2,2,light);
  rect(-14,-137,6,6,outline);rect(-13,-136,4,4,brass);rect(-12,-135,2,2,light);
  line('#e88b4a',-8,-162,-2,-162);line('#aa5030',-4,-158,-9,-150,2);
  line('#9e4c2a',2,-159,-1,-152,2);line('#db8041',4,-157,2,-153);
  line('#ffe0a3',6,-155,7,-153);
  ctx.restore();ctx.restore();
}
