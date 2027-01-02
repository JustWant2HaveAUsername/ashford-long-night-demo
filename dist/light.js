// The story owns the clock. Interpolate radiance even while the quest phase stays fixed.
function skyAt(s){
  const m=s.phase>=3?1800:s.phase===2?1440:Math.max(s.phase===1?1410:1080,s.clock?.minute??1080);
  // minute, illumination, distant air, sunset, night, lamps, shadow direction
  const keys=[
    [1080,1.09,.96,.81, 1,.63,.36, 1,0,.36, 1],
    [1130,1.02,.81,.76, .93,.45,.38, .71,.14,.79, 1.25],
    [1180,.83,.75,.99, .53,.38,.65, .24,.47,.95, 1.45],
    [1260,.57,.65,.92, .22,.34,.58, 0,.78,1, 1.03],
    [1380,.43,.57,.84, .13,.28,.46, 0,.98,1, .68],
    [1440,.39,.55,.81, .11,.24,.43, 0,1,1, .57],
    [1800,1.01,1.11,1.04, 1,.89,.67, .34,0,.16, -.78]
  ];
  const i=Math.max(1,keys.findIndex(k=>k[0]>=Math.min(m,1800)));
  const a=keys[i-1],b=keys[i],t=Math.min(1,(m-a[0])/(b[0]-a[0]));
  const c=a.map((v,j)=>v+(b[j]-v)*t);
  return {sun:c.slice(1,4),mist:c.slice(4,7),gold:c[7],night:c[8],lamps:c[9],cast:c[10],dawn:m>=1800};
}
const optics={
  vertex:`#version 300 es
    layout(location=0) in vec3 world;
    layout(location=1) in vec2 uv;
    layout(location=2) in vec4 tint;
    layout(location=3) in float kind;
    layout(location=4) in vec3 anchor;
    uniform vec4 camera,basis;
    uniform float passID;
    uniform vec3 lens;
    out vec2 st;
    out vec4 colour;
    out vec3 at,local;
    flat out float mode;
    void main(){
      st=uv;colour=tint;local=world;at=world;mode=kind;
      if(passID>0.){
        at.xy=anchor.xy+world.xy*vec2(1.,-anchor.z);
        mode=7.;
        if(passID>1.){
          at.xy+=at.z*vec2(lens.x,.19);
          at.z=0.;mode=8.;
        }
      }
      vec2 delta=(at.xy-camera.xy)*vec2(1.,(64./56.));
      float f=dot(delta,basis.yx);
      float side=dot(delta,vec2(basis.x,-basis.y));
      float w=1.-(f*basis.z+at.z*basis.w)*camera.z*lens.y;
      gl_Position=vec4(side*lens.z*camera.z,(at.z*basis.z-f*basis.w)*camera.z*camera.w,.8*w-.68,w);
      if(mode==0.)gl_Position.z+=.00028;
    }`,
  fragment:`#version 300 es
    precision highp float;
    in vec2 st;
    in vec4 colour;
    in vec3 at,local;
    uniform vec4 basis;
    uniform vec3 lens;
    flat in float mode;
    uniform sampler2D sheet;
    uniform vec3 sun, mist;
    uniform vec4 weather, camera;
    uniform vec3 lamps[12];
    uniform int count;
    out vec4 pixel;
    float grain(vec2 q){
      vec3 v=fract(q.xyx*vec3(.1031,.1030,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    // Pixel clusters anchored to the dominant local face. No camera-baked bevels.
    vec3 finishSurface(vec3 base,float mat){
      vec3 pos=at*vec3(1.,(64./56.),1.);
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
      vec3 eye=vec3(basis.y*basis.z,basis.x*basis.z,basis.w);
      if(dot(n,eye)<0.)n=-n;
      vec3 a=abs(n);
      vec2 p=a.z>max(a.x,a.y)?local.xy:a.x>a.y?local.yz:local.xz;
      p=floor(p);
      float fine=grain(p),patches=grain(floor(p/vec2(4.,3.)));
      float value=.94+.12*fine+.09*(patches-.5);
      if(mat==1.){
        float v=p.y+floor(1.7*sin(p.x*.069+floor(p.y/12.)));
        value+=.24*(grain(vec2(floor(p.x/17.),v))-.5);
        value-=.12*step(.91,fract(v/13.));
      }else if(mat==2.){
        vec2 tile=vec2(p.x+floor(p.y/13.)*11.,p.y)/vec2(24.,13.);
        value+=.18*(grain(floor(tile))-.5);
        vec2 d=fract(tile);
        if(d.x<.045||d.y<.08)value-=.18;
        else if(d.y>.91)value+=.15;
      }else if(mat==4.){
        value+=.42*(patches-.5)+.21*step(.81,fine);
        value*=.8+.35*smoothstep(10.,120.,local.z);
      }
      float sunlit=max(0.,dot(n,normalize(vec3(-sign(lens.x)*.73,.36,.78))));
      vec3 ramp=mix(vec3(.55,.59,.76),vec3(1.30,1.23,1.13),sunlit);
      ramp=mix(ramp,vec3(.78+.38*sunlit),weather.z*.6);
      value*=.67+.33*smoothstep(-3.,24.,local.z);
      return base*value*(mat==3.?vec3(1.):ramp);
    }
    void main(){
      // Radial sprites are used for contact shadows and diffuse light spill.
      if(mode==3.){
        vec2 q=st*2.-1.;
        float l=max(0.,1.-dot(q,q));
        pixel=vec4(colour.rgb,colour.a*l*l*l);
        return;
      }
      if(mode==8.){pixel=vec4(.035,.028,.105,.37-.12*weather.y-.16*weather.z);return;}
      vec4 src=vec4(1.);
      if(mode==7.){
        src.rgb=finishSurface(colour.rgb,colour.a);
      }else{
        vec2 size=vec2(textureSize(sheet,0)),p=st*size;
        vec2 fw=max(fwidth(p),vec2(.001));
        vec2 sampleUV=(floor(p)+.5+clamp((fract(p)-.5)/fw,-.5,.5))/size;
        if(mode==4.){
          // Hold texel centres while magnifying. Blend only across the narrow
          // band that straddles a boundary, approaching linear at a distance.
          vec2 band=clamp(fw*.28+smoothstep(vec2(.84),vec2(1.24),fw),.08,1.);
          vec2 f=fract(p);
          sampleUV=(floor(p)+.5+(f-clamp(f,band*.5,1.-band*.5))/band)/size;
        }
        src=texture(sheet,sampleUV);
        if(src.a<.018)discard;
        if(mode==2.){pixel=vec4(colour.rgb,src.a*colour.a);return;}
        if(mode==6.){pixel=src;return;}
      }
      float night=weather.y, indoor=weather.z, lampPower=weather.w;
      vec3 c=mode==7.?src.rgb:src.rgb*colour.rgb;
      float actor=step(3.5,mode)*step(mode,4.5);
      float depth=dot((at.xy-camera.xy)*vec2(1.,(64./56.)),basis.yx)*camera.z*camera.w*.5;
      float haze=smoothstep(.08,.89,-depth)*(.39-.33*indoor);
      float warm=0.;
      for(int i=0;i<12;i++){
        if(i>=count)break;
        vec2 d=(at.xy-lamps[i].xy)*vec2(.93,1.18);
        float attenuation=max(0.,1.-dot(d,d)/30600.);
        warm+=attenuation*attenuation*lamps[i].z;
      }
      warm=min(1.18,warm)*lampPower;
      float l=dot(c,vec3(.24,.63,.13));
      vec3 sky=mix(sun,vec3(.81,.72,.71)+sun*.14,indoor);
      // Keep faces and clothing readable in shadow. Metal and stone catch cool skylight.
      sky=mix(sky,vec3(1.12,1.05,1.),actor*(.3+.44*night));
      vec3 shade=c*sky;
      shade+=vec3(.42,.201,.039)*warm*(.095+c*.78)*(1.-.52*actor)*mix(1.,.42,smoothstep(5.,135.,at.z));
      shade+=vec3(.014,.035,.066)*night*(1.-l);
      // Only hot highlights in a window, lantern or brazier emit light.
      if(mode==7.&&colour.a==3.){
        float ember=smoothstep(.8,.97,c.r)*smoothstep(.48,.77,c.g)*smoothstep(.29,.48,c.r-c.b);
        shade=mix(shade,vec3(1.,.83,.46),ember*lampPower*.92);
      }
      if(mode==0.){
        float variation=sin(at.x*.016+at.y*.008)+sin(at.y*.029-at.x*.008);
        shade*=1.+variation*.055*(1.-indoor);
      }
      shade=mix(shade,mist,haze);
      shade*=1.-.16*smoothstep(.12,.49,depth)*(1.-actor);
      // Filmic shoulder keeps pale plaster and paper out of lamp bloom.
      vec3 hi=max(vec3(0.),shade-.62);
      shade=min(shade,vec3(.62))+hi/(1.+hi*1.95);
      pixel=vec4(shade,mode==7.?1.:src.a*colour.a);
    }`,
  screen:`#version 300 es
    out vec2 uv;
    void main(){
      vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      uv=corner;gl_Position=vec4(corner*2.-1.,0.,1.);
    }`,
  soften:`#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D frame;
    uniform vec2 stepUV;
    out vec4 pixel;
    void main(){
      vec3 c=texture(frame,uv).rgb*.227;
      for(int i=-1;i<=1;i+=2){
        c+=texture(frame,uv+float(i)*stepUV*1.385).rgb*.3162;
        c+=texture(frame,uv+float(i)*stepUV*3.231).rgb*.0703;
      }
      pixel=vec4(c,1.);
    }`,
  finish:`#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D frame,soft;
    uniform vec4 weather,flash;
    uniform vec3 mist;
    uniform vec2 focus;
    uniform float origin;
    out vec4 pixel;
    void main(){
      vec3 c=texture(frame,uv).rgb;
      vec3 air=texture(soft,uv).rgb;
      float dusk=weather.x,night=weather.y,inside=weather.z;
      // Tilt-shift on the distant skyline and the extreme foreground only.
      float edge=max(smoothstep(.66,.995,uv.y),1.-smoothstep(-.02,.21,uv.y));
      edge*=smoothstep(.105,.28,distance(uv,focus));
      c=mix(c,air,edge*(.82-inside*.34));
      float l=dot(air,vec3(.4,.5,.1));
      c+=air*smoothstep(.53,.94,l)*(.17+night*.25);
      float x=uv.x+origin+(1.-uv.y)*.43;
      float beams=pow(max(0.,sin(x*18.)*.32+sin(x*7.)*.46+.25+sin(x*81.)*.07),2.);
      float fall=pow(uv.y,2.)*(1.-inside);
      float sunbeam=fall*(.05+.21*beams)*(.27+dusk);
      c+=mist*sunbeam;
      c+=vec3(.045,.056,.12)*night*fall;
      c=(c-.27)*1.053+.27;
      vec2 v=uv*(1.-uv);
      c*=.62+.40*pow(16.*v.x*v.y,.23);
      pixel=vec4(mix(c,flash.rgb,flash.a),1.);
    }`
};
