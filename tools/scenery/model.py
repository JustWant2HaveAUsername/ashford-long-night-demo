"""Ashford solid scenery and compatibility atlas. Run with Blender 3.6 in background mode."""
import bpy, math, sys, random, json, os
from mathutils import Vector
from math import sin,cos,pi,ceil,floor
from pathlib import Path
root=Path(sys.argv[sys.argv.index('--')+1]).resolve()
data=json.loads((root/'layout.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.use_denoising=False
scene.cycles.max_bounces=0
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=94
scene.view_settings.view_transform='Standard'
scene.render.filter_size=.8
scene.cycles.filter_width=.85
scene.render.resolution_percentage=100
angle=math.radians(30)
PITCH=56/64
S,C=sin(angle),cos(angle)
rng=random.Random(81)
R=rng.uniform
def linear(hexcode):
    return [(int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4)]
# Pixel grain texture. Rows of the packed image carry wood, mineral and woven patterns.
im=bpy.data.images.new('Ashford • grain, granite, weave, slate',256,256)
pix=[]
for j in range(256):
    for i in range(256):
        k,y=j//64,j%64
        grain=sin(y*1.72+sin(i/17+y/12)*1.7+sin(i/5)*.26)
        v=[.82+.09*grain-.14*(grain<-.85),.78+.07*sin(i/4+y/2)+.05*cos(y/3-i/7),.86+.06*((i+j)%2),.78+.08*sin(i*2+y/12)][k]+R(-.1,.1)
        pix.extend([min(v,1)]*3+[1])
im.pixels[:]=pix
im.pack()
mat=bpy.data.materials.new('Hand stained timber • flint • dyed wool')
mat.use_nodes=True
tree=mat.node_tree
tree.nodes.clear()
def node(name,x,y):
    a=tree.nodes.new('ShaderNode'+name);a.location=(x,y);return a
def link(a,b):tree.links.new(a,b)
uv=node('TexImage',-690,100);uv.image=im;uv.interpolation='Closest'
vc=node('VertexColor',-690,330);vc.layer_name='Tint'
ao=node('AmbientOcclusion',-390,-180);ao.samples=3;ao.inputs['Distance'].default_value=.24
def mix(a,b,x,f):
    m=node('MixRGB',x,240);m.blend_type='MULTIPLY';m.inputs[0].default_value=f
    link(a,m.inputs[1]);link(b,m.inputs[2]);return m.outputs[0]
tex=mix(vc.outputs[0],uv.outputs[0],-390,.86)
sh=mix(tex,ao.outputs[0],-140,.72)
em=node('Emission',100,240);link(sh,em.inputs[0])
out=node('OutputMaterial',340,240);link(em.outputs[0],out.inputs['Surface'])
light=Vector((-.5,-.57,.74)).normalized()
wood='995834';oak='cc8651';dark='4b2b30';ebony='261e30';brass='e9a54a';gold='ffda83';rock='777588';steel='afb9cb';linen='f8dfb0';ruby='ad3043';sea='268b86';leaf='669354'
models={}
def begin(key):
    global verts,polys,tints,uvs,model
    verts=[];polys=[];tints=[];uvs=[];model=key
    rng.seed(key)
def face(v,col,kind=None):
    v=[Vector(p) for p in v]
    a=(v[1]-v[0]);n=a.cross(v[-1]-v[0]).normalized()
    material=kind if kind!=None else (0 if col in (dark,wood,oak,'693d30') else 1 if col in (rock,steel,ebony) else 2)
    base=len(verts);polys.append(tuple(range(base,base+len(v))))
    tint=linear(col)
    illum=(.45+1.07*max(0,n.dot(light)))*R(.91,1.13)
    c=[tint[i]*illum+[.006,.004,.013][i] for i in range(3)]+[1.]
    if col in ('ffef95','ffb23e'):c=[1.7,1.2 if col=='ffef95' else .46,.104,1]
    u,w=R(0,160),R(0,20)
    ax=a.normalized();ay=n.cross(ax)
    for p in v:
        verts.append(p/64);tints.extend(c)
        uvs.extend([((p-v[0]).dot(ax)+u)/256,(material*64+((p-v[0]).dot(ay)+w)%61+1)/256])
def block(x,y,z,w,d,h,c):
    ring=[(x,y,z),(x+w,y,z),(x+w,y+d,z),(x,y+d,z)]
    prism(ring,[(a,b,z+h) for a,b,_ in ring],c)
def prism(lo,hi,c):
    face(list(reversed(lo)),c);face(hi,c)
    for i in range(len(lo)):face([lo[i-1],lo[i],hi[i],hi[i-1]],c)
def taper(x,y,z,r,t,h,c,N=10,dy=1,dx=0):
    def circle(rad,h,u):
        return [(x+u+rad*cos(2*pi*i/N),y+dy*rad*sin(2*pi*i/N),z+h) for i in range(N)]
    prism(circle(r,0,0),circle(max(.15,t),h,dx),c)
def bar(a,b,r,c,n=6):
    a,b=Vector(a),Vector(b);v=(b-a).normalized()
    u=v.orthogonal().normalized();w=v.cross(u)
    ring=[(u*cos(i*2*pi/n)+w*sin(i*2*pi/n))*r for i in range(n)]
    prism([a+p for p in ring],[b+p for p in ring],c)
def gem(x,y,z,r,c,h=None):
    h=h or r
    taper(x,y,z-h,.35*r,r,h,c,8);taper(x,y,z,r,.35*r,h,c,8)
def end():
    m=bpy.data.meshes.new(model);m.from_pydata(verts,[],polys)
    m.uv_layers.new().data.foreach_set('uv',uvs)
    m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='CORNER').data.foreach_set('color',tints)
    m.materials.append(mat);m.update()
    obj=bpy.data.objects.new(model,m);scene.collection.objects.link(obj)
    xs=[p.x*64 for p in verts];ys=[-(S*p.y+C*p.z)*64 for p in verts]
    a,b=floor(min(xs))-3,floor(min(ys))-3
    models[model]=(obj,[a,b,ceil(max(xs))-a+3,ceil(max(ys))-b+3])
def lamp(x,y,z):
    taper(x,y,z,8,6,4,dark);taper(x,y,z+4,5,6,12,'ffb23e',6)
    for i in [-5,5]:block(x+i-1,y-5,z+3,2,2,14,brass)
    taper(x,y,z+16,9,2,7,brass,6);gem(x,y,z+24,2,gold)
def glass(x,y,z,w=31,h=54):
    block(x-w/2-4,y-4,z-4,w+8,7,h+10,dark)
    block(x-w/2,y-6,z,w,4,h,'99542b')
    for i in range(3):
        for j in range(3):
            block(x-w/2+2+i*w/3,y-8,z+2+j*h/3,w/3-3,3,h/3-3,['ffb23e','ffef95','ffb23e'][j])
    for i in [-1,1]:
        a=x+i*(w/2+6)
        block(a-3,y-8,z,6,5,h,'543b3c')
        for j in [z+8,z+h-9]:block(a-4,y-9,j,8,4,2,brass)
    block(x-w/2-7,y-12,z-6,w+14,13,6,oak)
    block(x-w/2-5,y-10,z+h+2,w+10,12,4,brass)
def door(x,y,h=102,w=54):
    block(x-w/2-5,y-5,0,w+10,8,h+6,ebony)
    for i in range(7):
        block(x-w/2+i*w/7,y-9,1,w/7-1,6,h-4,wood if i%2 else '84442d')
    for z in [13,h-14]:
        block(x-w/2,y-11,z,w,4,6,dark)
        for i in range(4):gem(x-w*.38+i*w*.24,y-14,z+3,1.8,brass)
    for d in [-1,1]:block(x+d*(w/2+3)-4,y-9,0,8,10,h+6,oak)
    block(x-w/2-8,y-11,h,w+16,14,7,oak)
    gem(x+w*.29,y-14,h*.44,4,gold)
    block(x-w/2-6,y-20,0,w+12,21,5,rock)
def stone(x,y,z,w,h,col):
    for j in range(ceil(h/14)):
        a=x
        while a<x+w-1:
            dx=min(x+w-a,14 if a==x and j%2 else R(21,39))
            block(a,y-R(0,2),z+j*14,dx-1,7,min(13,h-j*14),col);a+=dx
def roof(x,y,w,d,z,h,c):
    # Two pitched planes and overlapping rows of staggered shingle blocks
    # A continuous dark roof deck under the tiles keeps mortar gaps in shadow.
    for sign in [1,-1]:
        a=y+d/2*(1-sign);b=y+d/2
        card=[(x,a,z-5),(x+w,a,z-5),(x+w,b,z+h-5),(x,b,z+h-5)]
        if sign<0:card.reverse()
        prism([(u,v,k-4) for u,v,k in card],card,ebony)
        rows=ceil((d*.5+h)/17)
        for j in range(rows):
            t=j/rows;f=(j+1.18)/rows
            a=x
            while a<x+w-1:
                tile=17 if solid else 21
                sz=min(x+w-a,tile//2 if j%2 and a==x else tile)
                u=y+d/2*(1-sign*(1-t));v=y+d/2*(1-sign*(1-f))
                r=z+t*h;top=z+f*h
                if solid:r+=1.7;top-=1.45
                card=[(a,u,r),(a+sz-.8,u,r),(a+sz-.8,v,top),(a,v,top)]
                if sign<0:card.reverse()
                tint=c
                if solid:
                    step=rng.choice([-18,-11,-6,1,3,6,12])
                    tint=''.join('%02x'%max(0,min(255,v+step)) for v in bytes.fromhex(c))
                prism([(l,b,k-6) for l,b,k in card],card,tint)
                a+=sz
    block(x-2,y+d/2-6,z+h-3,w+4,12,9,oak)
    block(x-2,y-6,z-9,w+4,10,10,dark)
    for i in range(6,int(w),25):block(x+i,y-9,z-15,7,11,12,oak)
def tower(x,y,r,h,c):
    taper(x,y,0,r,r,h,'b19486',12)
    for a in [6,h*.5,h-8]:taper(x,y,a,r+3,r+4,9,oak,12)
    glass(x,y-r,h*.57,23,50)
    for j in range(10):taper(x,y,h+j*10,(r+12)*(1-j/10),(r+12)*(.88-j/10),12,c,12)
    if solid:
        for j in range(12):
            a=j*pi/6
            bar((x+(r+13)*cos(a),y+(r+13)*sin(a),h),(x,y,h+100),1.4,brass)
            for z in [12,74,138,211]:block(x+r*cos(a)-3,y+r*sin(a)-3,z,6,6,52,oak)
    gem(x,y,h+106,7,brass);bar((x,y,h+108),(x,y,h+140),2,brass)
    face([(x,y,h+114),(x+38,y,h+125),(x,y,h+140)],ruby)
def house(w,h,doorx,c,p,k):
    grand=k=='manor';tall=h>200
    z=205 if grand else 176 if h>260 else 144 if tall else 121
    d=(h+25-z*C)*1.54
    block(3,8,0,w-6,d,z,p)
    for i in range(int(z/15)):
        for a in [2,w-20]:block(a,-3,i*15,18,16,14,rock)
    for i in range(12,w-16,33):
        block(i,0,z-17,24,18,13,'64443c')
        bar((i+6,-5,z-7),(i+6,2,z-27),4,wood)
    stone(3,3,0,w-6,27,rock)
    for l in [25,z-12]+([95] if z>163 else []):block(0,1,l,w,12,8,dark)
    for a in range(6,w,64):
        if abs(a-doorx)<34:continue
        block(a-4,0,0,8,13,z,dark)
        if grand and (min(a,w-a)<78 or 124<abs(a+25-doorx)<188):continue
        if a+51<w and abs(a+25-doorx)>46:
            glass(a+25,1,40,30,42)
            if z>163:glass(a+25,1,111,29,z-137)
            elif k!='warehouse':
                bar((a,1,87),(a+22,1,z-10),3,dark);bar((a+22,1,z-10),(a+50,1,87),3,dark)
    if not grand:
        a=w-66 if k!='yard' else 36
        block(a,d*.48,z-7,30,33,99,rock);block(a-4,d*.48-4,z+87,38,41,11,dark)
        block(a,d*.48,z+99,30,33,4,ebony)
    roof(-5,-4,w+10,d+24,z,56 if h<200 else 81 if h<300 else 99,c)
    # Dormer windows, peaked verge boards and carved bosses on the street side.
    points=[doorx] if w<350 else [w*.25,w*.75]
    if k=='inn':points=[w*.19,w*.5,w*.81]
    if grand:points=[w*.28,w*.5,w*.72]
    if k=='yard':points=[w*.5]
    for a in points:
        if k in ('barn','warehouse'):continue
        wide=58 if grand and a==doorx else 32
        front=d*.09 if tall else 1
        peak=z+wide+53
        block(a-wide,front,z,wide*2,d*.29,57,'956552')
        lo=[(a-wide,front-1,z+52),(a+wide,front-1,z+52),(a,front-1,peak)]
        face(lo,'694338')
        for f in [-1,1]:
            card=[(a,front-15,peak),(a+f*(wide+9),front-15,z+50),(a+f*(wide+9),front+d*.31,z+50),(a,front+d*.31,peak)]
            if f==-1:card.reverse()
            prism([(l,b,m-6) for l,b,m in card],card,'604354' if grand else '774e44')
            for step in range(1,5):
                progress=step/5;lo=(a+f*(wide+9)*progress,front-15,peak-(peak-z-50)*progress)
                bar(lo,(lo[0],front+d*.28,lo[2]),1.3,dark)
            bar((a,front-18,peak),(a+f*(wide+11),front-18,z+48),5,oak)
            bar((a,front-19,peak+3),(a+f*(wide+10),front-19,z+51),2,brass)
        block(a-wide-4,front-11,z,wide*2+8,18,7,wood)
        if grand and a==doorx:
            bar((a,front,z+49),(a,front-13,z+49),40,brass,32)
            bar((a,front-13,z+49),(a,front-15,z+49),35,ebony,32)
            for i in range(12):
                f=i*pi/6;gem(a+29*cos(f),front-18,z+49+29*sin(f),3,gold)
            for u,v in [(15,17),(-9,23)]:bar((a,front-18,z+49),(a+u,front-18,z+49+v),2,gold)
            gem(a,front-20,z+49,4,brass)
        else:
            glass(a,front-1,z+14,25,34)
            gem(a,front-7,z+64,6,brass)
    if k=='warehouse':
        for a in [72,w-72]:
            block(a-25,-4,25,50,6,98,wood)
            for f in [-1,1]:bar((a-24,-10,76+42*f),(a+24,-10,76-42*f),4,oak)
    if k in ('inn','tavern','manor','yard'):
        for a in ([-1,1] if k!='manor' else [-2,2]):
            b=doorx+a*86
            block(b-25,-14,44,50,6,21,dark)
            for j in range(9):
                u=b-21+j*5
                gem(u,-18,R(62,68),R(4,8),'497944')
                gem(u,-23,R(61,66),3,ruby if j%3 else gold)
    if k=='tavern':
        for a in [32,w-32]:
            taper(a,-9,2,25,22,43,wood);taper(a,-9,38,24,23,5,rock)
    for j in range(0 if grand else 2 if w>340 else 1):
        a=21 if j==0 else w-21
        for b in range(18,95,7):
            gem(a+sin(b)*6,-12,b,7,rng.choice(['507850','638749','33523a']))
    door(doorx,0,107,78 if grand or k=='warehouse' else 52)
    for j in [-1,1]:
        a=doorx+45*j
        lamp(a,-13,70)
        bar((doorx,-4,156),(doorx+60*j,-4,103),7,oak)
        face([(doorx,-3,155),(doorx+60*j,-3,103),(doorx,-3,103)],dark)
    block(doorx-63,-16,102,126,22,7,brass)
    bar((doorx,-8,125),(doorx,-15,125),16,brass,12)
    if k in ('manor','warehouse'):
        for dx in [-7,0,7]:bar((doorx,-20,113),(doorx+dx,-20,136-abs(dx)),2,gold)
    elif k=='inn':gem(doorx,-20,125,10,sea)
    elif k=='yard':
        for dx in [-9,9]:bar((doorx-dx,-19,115),(doorx+dx,-19,136),2,steel)
    else:gem(doorx,-19,125,7,ruby)
    if grand:
        for a in [57,w-57]:tower(a,13,53,289,c)
        for a in [doorx-110,doorx+110]:
            taper(a,-3,0,11,10,z,linen)
            for v in [8,z-14]:taper(a,-3,v,17,17,10,brass)
        for a in [doorx-152,doorx+152]:
            block(a-17,-17,74,34,5,110,ruby)
            for j in [-14,14]:block(a+j,-19,74,2,3,110,gold)
            gem(a,-23,130,9,brass,18)
    if k=='yard':
        for a in [31,w-31]:
            block(a-19,-23,40,38,8,108,'215574')
            gem(a,-30,95,12,brass,19)
solid='--solid' in sys.argv or '--maps' in sys.argv
if solid:exec((Path(__file__).parent/'solid.py').read_text())
for idx,b in enumerate(data['buildings']):
    begin('house'+str(idx));house(64*b['w'],64*b['h'],(b['door']-b['x']+.5)*64,b['palette'][1][1:],b['palette'][3][1:],b.get('kind','home'));end()
for k,w,h,c in [('warehouse',7,4,'465878'),('outpost',5,3,'3b5968'),('barn',3,2,'a04032')]:
    begin(k);house(w*64,h*64,w*32,c,'98735a',k);end()
def bottle(x,y,z,c=sea):
    taper(x,y,z,5,5,12,c);taper(x,y,z+12,5,2,4,c)
    taper(x,y,z+16,2,2,6,c);taper(x,y,z+22,2,2,2,brass)
    block(x-4,y-5,z+4,8,2,5,linen)
def papers(x,y,z):
    for i in range(3):block(x-16+R(-3,3),y-16+R(-2,2),z+i,35,33,1,linen)
    for i in range(5):block(x-10,y-10+i*4,z+3,15+i%3*3,1.6,.5,dark)
    gem(x+10,y-11,z+4,4,ruby,2)
def plant(x,y,z):
    taper(x,y,z,11,16,22,'bf6440');taper(x,y,z+19,18,18,6,oak)
    for i in range(24):
        a=i*2.41
        dx,dy=cos(a),sin(a)
        f=R(10,23);k=R(37,58)
        face([(x,y,z+21),(x+dx*11-dy*7,y+dy*11+dx*7,z+33),(x+dx*f,y+dy*f,z+k),(x+dx*11+dy*7,y+dy*11-dx*7,z+33)],['87ae55','417454','609c5a'][i%3])
        if i%5==1:gem(x+dx*f,y+dy*f,z+k,4,ruby)
def table(w,d,t):
    for a in [6,w-14]:
        for b in [12,d-19]:block(a,b,0,8,8,43,dark)
    block(5,12,32,w-10,d-22,10,wood)
    for j in range(5):block(2,8+j*(d-16)/5,42,w-4,(d-16)/5-1,5,oak)
    if t in ('counter','innDesk'):
        block(4,10,1,w-8,5,39,wood)
        for x in range(9,w-48,56):
            block(x,6,5,43,5,29,dark);block(x+3,4,8,37,3,23,'84482e')
def cup(x,y,z):
    taper(x,y,z,7,8,14,brass);taper(x,y,z+14,7,7,1,dark)
    for a,b in [(1,0),(1,11)]:block(x+6,y-1,z+b+1,6,3,2,brass)
    block(x+11,y-1,z+1,2,3,12,brass)
def axe(x,y,z):
    bar((x-7,y,z),(x+5,y,z+68),3,wood)
    block(x+1,y-3,z+57,16,6,13,steel)
    block(x+14,y-4,z+54,4,8,19,linen)
def shield(x,y,z):
    bar((x,y,z),(x,y-6,z),20,brass,12);bar((x,y-6,z),(x,y-8,z),17,'374e6c',12)
    gem(x,y-9,z,7,steel)
def barrel(x,y,z=0):
    taper(x,y,z,19,23,26,wood,14);taper(x,y,z+26,23,19,27,wood,14)
    for h,r in [(4,21),(22,24),(44,22),(51,21)]:taper(x,y,z+h,r,r,4,rock,14)
    taper(x,y,z+55,18,18,1,oak,14);gem(x+6,y+6,z+57,3,dark)
def chest(w,t):
    block(4,17,0,w-8,57,43,wood)
    for z in [2,36]:block(2,13,z,w-4,64,6,oak)
    if t in ('crate','loose'):
        for a in [7,w-8]:bar((a,11,5),(w-a,11,39),4,oak)
        for a in [7,w-12]:block(a,12,0,6,63,45,oak)
        if t=='loose':
            for a in [9,w-14]:block(a,-3,0,3,21,1,'d39a6b')
    else:
        for a in [11,w-19]:
            block(a,11,0,8,66,46,rock)
            for j in [7,37]:gem(a+4,10,j,2,gold)
        block(w/2-6,8,18,12,6,14,brass);gem(w/2,7,25,2,ebony)
        if t in ('spoils','lockedCase'):
            block(4,67,38,w-8,6,38,dark)
            for j in range(65):gem(R(9,w-9),R(18,61),R(43,49),4,[gold,brass,ruby,sea][j%7 if j%7<4 else 0],3)
def bookcase(w,t):
    block(3,68,0,w-6,9,104,dark)
    for x in [3,w-10]:block(x,16,0,7,61,108,wood)
    for z in [5,36,67,99]:block(1,13,z,w-2,66,6,oak)
    for j in range(3):
        z=11+j*31
        if t=='bottles':
            for i in range(17,w-12,16):bottle(i,R(25,45),z,[sea,ruby,'5f8641','7766b9','c88134'][int(R(0,5))])
        elif t=='keys':
            for x in range(20,w-8,21):
                if solid:
                    bar((x,31,z+21),(x,70,z+21),1.4,dark)
                    for k in range(8):
                        a=k*pi/4;b=a+pi/4
                        bar((x+5*cos(a),31,z+18+5*sin(a)),(x+5*cos(b),31,z+18+5*sin(b)),1,gold,4)
                else:gem(x,41,z+18,5,gold)
                block(x,30,z+3,3,4,12,brass);block(x,30,z+3,7,4,4,brass)
        elif t=='linen':
            for i in range(14,w-24,34):
                for k in range(3):block(i,21,z+7*k,28,29,6,[linen,'9cc5b9','db897a'][k])
        else:
            for i in range(12,w-15,10):
                block(i,20,z,9,32,R(16,25),rng.choice([ruby,sea,'475879',oak,wood,'888352']))
                block(i+1,19,z+5,7,2,2,brass)
def bed(w,d,t):
    block(3,8,3,w-6,d-17,19,dark);block(5,10,22,w-10,d-22,11,linen)
    block(1,d-15,0,w-2,8,56,wood)
    block(10,d-51,32,w-20,32,10,'fff2d2')
    c=sea if t=='guest' else '824051' if t!='fieldCot' else '3c6566'
    block(4,11,33,w-8,d-69,6,c)
    for a in [21,d-71]:block(4,a,39,w-8,6,1,brass)
    for a in [2,w-9]:
        for b in [7,d-16]:
            h=130 if t=='canopy' else 48
            block(a,b,0,7,8,h,oak);gem(a+3,b+4,h,5,brass)
            if t=='canopy':block(a-3,b,45,14,12,81,ruby)
    if t=='canopy':
        block(0,6,128,w,d-14,6,ruby);block(0,4,120,w,6,9,brass)
    if t=='guest':charm(w/2,37,41)
def charm(x,y,z):
    block(x-12,y-8,z,24,16,13,dark)
    for k in [-8,6]:block(x+k,y-9,z,3,19,15,brass)
def prop(t,w,h):
    x=w/2;d=h*PITCH/S;y=d*.44
    if t=='partition':
        if h>64:
            block(19,0,0,25,d,56,wood);block(16,0,56,31,d,7,oak)
            for a in range(0,int(d),55):block(15,a,0,33,7,67,dark)
        else:
            block(0,31,0,w,27,77,'ab7971')
            for i in range(0,w,32):block(i,24,0,8,39,84,dark)
            for b in [4,72]:block(0,23,b,w,42,8,wood)
    elif t in ('shelf','keys','bottles','linen'):bookcase(w,t)
    elif t in ('chest','crate','loose','spoils','lockedCase'):chest(w,t)
    elif t in ('bed','guest','canopy','furBed','fieldCot'):bed(w,d,t)
    elif t=='barrel':
        for i in range(32,w,64):barrel(i,43)
    elif t=='planter':plant(x,y,0)
    elif t in ('stool','bench','highSeat'):
        b=t!='stool';wide=w-8 if b else w-26
        for a in [x-wide/2+3,x+wide/2-10]:
            for f in [18,50]:block(a,f,0,7,7,73 if f==50 and b else 28,wood)
        block(x-wide/2,12,27,wide,46,7,oak)
        if b:
            for z in [44,62]:block(3,50,z,w-6,6,13,wood)
        if t=='highSeat':
            block(8,7,34,48,47,9,ruby);block(5,51,48,54,8,58,ruby)
            gem(32,45,83,10,brass)
    elif t=='rack':
        for a in [4,w-11]:block(a,58,0,7,8,86,dark)
        for b in [10,58]:block(1,54,b,w-2,14,9,wood)
        for i in range(13,w-10,22):
            if i%3==0:axe(i,41,0)
            else:
                bar((i,42,7),(i,42,85),2,oak)
                taper(i,42,84,6,0,17,steel,4)
                block(i-8,39,73,17,6,3,brass)
        shield(x,24,25)
    elif t=='fire':
        block(0,20,1,w,62,107,rock)
        block(7,12,8,w-14,17,59,ebony)
        for z in [0,64,102]:block(-4,6,z,w+8,85,9,'ae8170')
        for i in range(13,55,6):
            taper(i,8,8,8,0,R(24,52),'ffb23e',6);taper(i,2,8,4,0,22,'ffef95',5)
    elif t=='cage':
        block(1,6,0,62,91,9,wood)
        gem(32,39,21,16,linen,11);gem(39,28,30,10,steel)
        for a in [34,44]:
            taper(a,28,35,4,0,10,linen)
            gem(a,20,31,2,ebony)
        for a in range(3,65,10):
            for b in [9,89]:block(a,b,7,3,5,66,rock)
        for a in [1,60]:
            for b in range(16,90,11):block(a,b,7,3,4,66,rock)
        block(1,6,67,63,91,7,dark);block(27,4,47,11,7,15,brass)
    elif t in ('stairs','down'):
        for j in range(8):
            z=(j+1)*9 if t=='stairs' else 4
            block(2,7+j*12,0,60,11,z,oak if j%2 else wood)
        if t=='stairs':
            for a in [3,60]:
                for j in [0,7]:block(a-2,8+j*12,0,5,6,40+9*j,wood)
                bar((a,8,40),(a,98,106),3,oak)
    elif t in ('hatch','exit','passage'):
        for i in range(7):block(3+i*8,6,0,7,81,3,wood if t=='hatch' else '883a3c')
        for j in [13,74]:block(2,j,3,58,5,2,brass)
        if t=='hatch':gem(32,29,6,6,steel,3)
        else:
            for a in [-1,1]:bar((32,26,6),(32+a*14,51,6),2,gold)
    elif t=='window':glass(32,90,22,42,49)
    elif t in ('linenBasket','pears','sacks'):
        taper(x,45,1,18,26,26,oak,12)
        for z in [11,22]:taper(x,45,z,z*.31+21,z*.31+21,4,wood,12)
        for i in range(12):gem(x+R(-16,16),45+R(-14,14),R(25,34),6,'dfb647' if t=='pears' else linen)
    elif t in ('well','bell','winch'):
        if t=='well':
            for j in range(4):
                for i in range(10):
                    a=(i+j*.5)*pi/5
                    taper(x+25*cos(a),43+25*sin(a),j*9,9,9,9,rock,6)
            taper(x,43,21,20,20,3,'174057')
        for a in [x-24,x+24]:block(a-3,38,0,7,9,96,dark)
        block(0,37,86,64,11,10,oak)
        if solid and t=='winch':
            for a in [-23,23]:
                bar((x+a,42,18),(x+a,42,79),4,steel)
                bar((x+a,42,45),(x+a+9,42,45),12,wood)
                bar((x+a,42,45),(x+a+9,42,45),5,brass)
            for j in range(12):bar((x-18+3*j,42,45),(x-16+3*j,42,45),10,oak if j%2 else brass)
            bar((x+33,42,45),(x+33,42,67),2,steel)
            bar((x+33,42,67),(x+42,42,67),3,wood)
        elif t=='bell':
            taper(x,40,31,23,13,14,brass);taper(x,40,45,13,9,30,brass)
            taper(x,40,32,25,26,4,gold);gem(x,40,29,5,brass)
            bar((x,40,75),(x,40,92),3,brass)
        else:
            bar((x-29,42,69),(x+29,42,69),6,wood)
            for a in range(-8,10,3):bar((x+a,42,69),(x+a+2,42,69),8,brass)
            bar((x,35,69),(x,33,22),1.5,linen)
            taper(15,12,0,9,12,18,wood);taper(15,12,15,12,12,3,rock)
    elif t in ('sign','post','gatepost','rope','standardLight','cloakStand'):
        block(x-4,39,0,8,8,82,wood)
        if t=='standardLight':lamp(x,42,83)
        elif t=='cloakStand':taper(x,42,9,24,13,66,ruby,9);gem(x,42,78,12,dark)
        elif t=='rope':
            for j in range(6):taper(x,43,9+j*7,15,15,6,brass)
        else:
            for j in [31,59]:
                block(4,30,j,56,10,24,oak);block(6,26,j+3,52,4,18,dark)
                if t=='post':block(15,24,j+4,17,3,16,linen)
                else:
                    for a in [-1,1]:bar((32,22,j+(19 if t=='gatepost' else 5)),(32+a*9,22,j+(5 if t=='gatepost' else 19)),2,gold)
    elif t=='cart':
        block(5,19,19,54,60,28,wood)
        for a in [5,55]:
            bar((a,31,21),(a,-12,26),3,oak)
            bar((a-4,38,16),(a+6,38,16),17,dark,12)
        for h in [20,33,44]:block(4,17,h,56,5,4,oak)
        barrel(32,51,42)
    elif t in ('pot','vase','bowl','shards','boots','quiver'):
        if t=='boots':
            for i in [19,44]:
                block(i-8,14,0,16,41,13,dark);taper(i,46,10,9,10,22,wood)
        elif t=='shards':
            for j in range(9):taper(R(6,53),R(12,74),1,6,4,R(2,6),linen,3)
        else:
            v={'pot':37,'bowl':15,'vase':57,'quiver':49}[t]
            taper(x,39,1,13,21,v*.55,sea);taper(x,39,v*.55,21,9,v*.45,sea)
            taper(x,39,v,13,13,4,brass);taper(x,39,v+4,10,10,1,ebony)
            if t=='pot':
                for k in range(19):
                    a=x+R(-15,15);z=R(49,75)
                    bar((x,39,39),(a,38,z),2,leaf)
                    gem(a,38,z,3,'9d79c6')
            if t=='quiver':
                for j in range(7):bar((x,39,v),(R(17,45),40,R(69,92)),2,oak)
    else:desk(t,w,d)
def desk(t,w,d):
    table(w,d,t)
    x=w/2;y=d/2;z=47
    if t=='writing':
        papers(x-11,y,z);bottle(x+24,y+11,z,'4b3674');lamp(17,y+9,z)
        bar((x+24,y+11,z+15),(x+36,y+13,z+44),3,linen)
    elif t=='provisions':
        for i in range(20,w-20,36):
            taper(i,y,z,12,13,7,'42735b')
            for j in range(5):gem(i+R(-8,8),y+R(-8,8),z+10,6,rng.choice([ruby,leaf,brass]))
    elif t=='innDesk':
        papers(x,y,z)
        for i in [25,w-27]:lamp(i,y,z)
        charm(x-52,y,z);cup(x+49,y,z)
    elif t in ('table','counter','sideboard'):
        if w==320 and d>120:
            for a in [60,125,207]:papers(a,63,47)
            for a in [23,285]:lamp(a,58,47)
            return
        if t=='counter':
            for i in range(26,w-24,67):
                bottle(i,y+11,z,rng.choice([sea,'89713b',ruby]))
                cup(i+16,y-4,z)
            papers(w/2,y-19,z)
            return
        for i in range(22,w-21,53):
            if i%3==0:lamp(i,y,z)
            elif i%5==0:bottle(i,y,z);cup(i+11,y+14,z)
            else:
                taper(i,y,z,10,16,5,linen)
                gem(i,y,z+7,9,'bb5224',5)
                cup(i+14,y+17,z)
    elif t in ('battleMap','chart','book','ledger','letter','sealDesk','tides','quill','tag'):
        if t=='battleMap':
            block(20,35,z,w-40,d-70,2,linen)
            for j in range(17):bar((26+j*8,y+sin(j)*15,z+3),(34+j*8,y+sin(j+1)*15,z+3),2,sea)
            for j in range(8):taper(R(31,w-29),R(53,d-48),z+4,6,1,14,ruby if j%2 else sea)
        else:
            if t in ('book','ledger'):block(x-21,y-20,z,42,42,4,ruby);z+=4
            papers(x,y,z)
            if t in ('quill','ledger','sealDesk'):
                taper(x+18,y+16,z,6,5,11,ebony);bar((x+18,y+16,z+8),(x+26,y+17,z+37),3,linen)
    elif t=='mug':
        taper(x,y,z,12,9,20,wood);taper(x,y,z+18,10,10,3,brass)
        block(x+9,y-1,z+3,8,4,14,oak);cup(x-17,y+19,z)
    elif t in ('bandages','lace','cloth','sole','last'):
        for i in range(3):block(12+i*2,y-18,z+i*5,35,34,5,linen if t=='bandages' else dark if t in ('sole','last') else sea)
        block(x-2,y-21,z,4,41,17,brass)
    elif t=='whistles':
        for i in [-8,8]:
            bar((x+i,y-19,z+4),(x+i,y+19,z+4),5,oak)
            for j in range(4):gem(x+i,y-11+j*6,z+9,1.8,ebony)
    elif t=='bread':
        for i in [-9,8]:taper(x+i,y,z,8,6,13,'e99d4f',9,2)
    elif t in ('ceramics','pottery','apothecary','kettle'):
        taper(x,y,z,8,15,19,rock if t=='kettle' else '55ac9b')
        taper(x,y,z+19,12,12,2,ebony)
        if t=='apothecary':
            bar((x,y,z+14),(x+17,y,z+37),5,oak)
            for a in [19,37,w-18]:bottle(a,y,z)
        elif t=='kettle':bar((x-9,y,z+5),(x-24,y,z+20),4,rock)
        else:bottle(x-18,y+12,z)
    elif t=='markedLamp':lamp(x,y,z)
    elif t=='diceTable':
        for j in range(6):taper(21+j*14,y+19,z,5,5,3,brass)
        for a in [34,65,95]:
            block(a,y-20,z,12,12,12,linen);gem(a+5,y-21,z+6,2,ebony)
    elif t=='scales':
        block(x-2,y,z,4,4,49,brass);block(x-38,y,z+46,76,4,4,brass)
        for a in [x-30,x+30]:
            for k in [-12,12]:bar((a,y,z+46),(a+k,y,z+16),1,brass)
            taper(a,y,z+9,7,17,7,gold)
    elif t=='smithBench':
        block(x-20,y-15,z,40,27,20,rock);block(x-35,y-17,z+20,70,31,10,steel);axe(29,y,28)
    elif t=='shields':
        for a in [30,87]:shield(a,y,z+18)
    else:raise ValueError(t)
def variant(o):
    t=o['type']
    if t=='stairs' and not o.get('upstairs'):return 'down'
    if t=='bed':return 'canopy' if o.get('resident')=='mayor' else 'guest' if o.get('id') else t
    return {'looseCrate':'loose','northGate':'gatepost'}.get(o.get('id'),t)
extra=['cart','rack','barrel','crate','bench']
for o in [dict(type=t,w=1,h=1) for t in extra]+[o for room in data['rooms'].values() for o in room['props']]:
    t=variant(o);w=o['w'];h=o['h']
    key=f'{t}-{w}-{h}'
    if key not in models:
        begin(key);prop(t,w*64,h*64);end()
for key,t,w in [('writing-2-1','writing',128),('provisions-2-1','provisions',128),('innDesk-4-1','innDesk',256)]:
    begin(key);desk(t,w,56/S);end()
for i in range(4):
    begin('pine'+str(i))
    a=32;b=24
    taper(a,b,0,10,3,112,wood)
    for j in range(6):
        r=42-j*5+i;z=26+j*(18+i*2)
        taper(a,b,z,r,2,63,'164346',10)
        if solid:
            for k in range(6):
                a0=2*pi*k/6+j*.49
                dx=r*cos(a0);dy=r*sin(a0)
                bar((a,b,z+18),(a+dx,b+dy,z+1),2.2,dark,4)
                taper(a+dx,b+dy,z-4,8,1,24,'39706a' if k%2 else '27544c',5,1,-dx*.22)
        for k in range(8 if solid else 14):
            f=k*2.4;u,v=cos(f),sin(f)
            c=rng.choice(['2c6259','27544c','244e4a','437454','39706a'])
            taper(a+u*r*.72,b+v*r*.72,z+R(-9,8),r*.39,1,38,c,6,1,-u*r*.32)
    end()
for t in ['pear','crooked','bush','rock','den','rail','stakes','hay','firepit','watch','tent','teal','pavilion','tower','gate','sealed','barricade','boat','bridge','dock','wheat','greens','wall','wallGlass','wallTorch','door','floor','flagstone','lawn']:
    begin(t)
    if t in ('pear','crooked','bush'):
        x=32;y=32
        if t=='crooked':
            bar((31,y,0),(9,y,88),14,wood);bar((9,y,88),(26,y,192),12,wood)
            if solid:
                for i in range(11):
                    f=i*2.4;u=14*cos(f);v=14*sin(f)
                    bar((31+u*2,y+v*2,2),(27+u*.8,y+v*.8,24),4,dark)
                    bar((27+u*.8,y+v*.8,24),(9+u*.85,y+v*.85,88),2.6,dark)
                    bar((9+u*.85,y+v*.85,88),(24+u*.73,y+v*.73,184),2.4,oak)
            for a,b,u,v in [(6,96,-64,126),(-64,126,-157,193),(-157,193,-180,205),(-157,193,-181,184),(17,153,92,201),(21,185,-68,239)]:
                bar((a,y,b),(u,y,v),6,wood)
                if solid:
                    bar((a,y-5,b-2),(u,y-5,v-2),2,dark)
                    for j in range(3):
                        t=.2+j*.27;p=a+(u-a)*t;q=b+(v-b)*t
                        bar((p,y,q),(p-12,y+j*11-9,q+21),2.7,wood)
                        bar((p-12,y+j*11-9,q+21),(p-7,y+5,q+37),1.5,dark)
        elif t=='pear':
            taper(x,y,0,10,5,108,wood)
            for i in [-1,1]:bar((x,y,46),(x+i*32,y,106),5,wood)
        for j in range(37):
            a=x+R(-1,1)*(27 if t=='bush' else 48);b=y+R(-31,28)
            z=R(10,35) if t=='bush' else R(91,148)-abs(a-x)*.45 if t=='pear' else R(202,246)
            gem(a,b,z,R(9,22),rng.choice(['41805a','345b4b','729345','28554e']))
            if t=='pear' and j%2:gem(a,b-17,z,4,'ffb632',6)
    elif t in ('rock','den'):
        if t=='den':block(24,24,0,145,43,83,ebony)
        for j in range(14 if t=='den' else 6):
            x=R(12,178) if t=='den' else R(9,57)
            z=32 if t=='den' and abs(x-96)>42 else 77 if t=='den' else 22
            if solid and t=='rock':
                y=R(12,68);r=R(14,26);h=R(17,56)
                taper(x,y,0,r,r*.68,h,rng.choice(['676877','565467','8c8182']),7,1.2,-5)
                taper(x-5,y,h,r*.68,r*.46,5,'907978',7,1.2,-2)
                for k in range(4):gem(x+R(-8,8),y+R(-8,8),h+4,5,'345b4b',2)
            else:gem(x,R(6,44),z,R(22,37) if t=='den' else R(13,28),rng.choice(['676877','565467','8c8182']),R(22,47))
    elif t in ('rail','stakes'):
        for x in ([4,52] if t=='rail' else range(6,64,13)):
            taper(x,25,0,8,7,53 if t=='rail' else 92,wood,6)
            if t=='stakes':taper(x,25,90,8,0,21,oak,6)
        for j in [13,37]:block(0,14,j,64,7,7,oak)
    elif t=='hay':
        taper(32,32,0,31,22,57,'cb9235');taper(32,32,57,22,1,25,brass)
        if solid:
            for i in range(32):
                a=i*pi/16;u=cos(a);v=sin(a)
                bar((32+31*u,32+31*v,2),(32+22*u,32+22*v,57),1.6,brass if i%2 else oak,4)
            for z in [12,38]:taper(32,32,z,33-z*.15,33-z*.15,4,wood,16)
    elif t=='firepit':
        for j in range(12):gem(32+34*cos(j*pi/6),34+34*sin(j*pi/6),7,10,rock)
        for j in range(11):taper(R(14,47),R(18,47),6,8,1,R(15,54),'ffb23e')
    elif t in ('tent','teal','pavilion'):
        big=t=='pavilion';x=160 if big else 96;r=x-13
        c=ruby if big else '38716c' if t=='teal' else 'ab674e'
        taper(x,76,0,r,r*.87,101,c,16,.61)
        taper(x,76,101,r*.95,4,x*.8,c,16,.64)
        taper(x,76,96,r*.92,r*.93,7,brass,16,.65)
        block(x-27,-16,0,54,58,93,ebony)
        for s in [-1,1]:
            bar((x+s*48,-16,0),(x+s*9,-16,98),10,oak)
            lamp(x+s*59,-3,40);block(x+s*59-2,-2,0,4,58,45,wood)
        for j in range(16):
            f=2*pi*j/16
            a=x+r*.94*cos(f);b=76+r*.6*sin(f)
            bar((x,76,102+x*.8),(a,b,101),1.7,oak if not big else brass)
            bar((a,b,101),(x+r*cos(f),76+r*.61*sin(f),0),1.8,oak)
            if big:
                face([(a,b,99),(x+r*.94*cos(f+.38),76+r*.6*sin(f+.38),99),(x+r*.95*cos(f+.18),76+r*.63*sin(f+.18),83)],brass)
        if big:
            bar((x,73,223),(x,73,297),4,brass)
            face([(x,73,257),(x+67,73,279),(x,73,297)],ruby)
            shield(x,-19,115)
    elif t in ('tower','gate','sealed','watch'):
        for x in ([32] if t=='tower' else [21,107] if t=='watch' else [32,288]):
            block(x-24,16,0,48,56,116,rock);stone(x-24,9,0,48,116,rock)
            block(x-29,7,112,58,69,8,steel)
            for a in [-25,-5,15]:block(x+a,7,120,12,15,16,rock)
            lamp(x,-1,59)
        if t=='watch':
            if solid:
                block(0,16,117,128,62,18,wood)
                for x in [0,126]:
                    p=[(x,0,134),(x,110,134),(x,55,186)]
                    prism(p,[(a+3,b,v) for a,b,v in p],dark)
            roof(0,0,128,110,137,52,'444d62')
        if t in ('gate','sealed'):
            for a in [63,257]:
                dx=1 if a==63 else -1
                w=13 if t=='gate' else 97
                for j in range(9):
                    x=a+w*dx*j/8;y=36+j*9 if t=='gate' else 36
                    block(x-2,y,0,5,5,92+j*3,rock)
                    taper(x,y,92+j*3,6,.5,14,brass,4)
                for z in [13,62,83]:bar((a,36,z),(a+w*dx,108 if t=='gate' else 36,z),4,steel)
    elif t=='barricade':
        for a in [13,51]:
            for k in [-1,1]:bar((a-k*12,42,0),(a+k*12,22,67),4,oak)
        block(0,21,28,64,12,12,wood)
        for x in [11,31,51]:taper(x,18,37,7,1,24,steel)
    elif t=='boat':
        taper(160,0,0,113,142,24,wood,8,.71)
        for j in range(-7,8):block(154+j*14,-70,25,13,140,4,oak)
        for x in [70,250]:bar((x,8,28),(x,-138,25),4,oak)
        if solid:
            for j in range(8):
                a=j*pi/4;b=a+pi/4
                x=160+142*cos(a);y=100*sin(a)
                bar((x,y,24),(160+142*cos(b),100*sin(b),24),6,dark)
                bar((x,y,30),(160+142*cos(b),100*sin(b),30),3,oak)
            for x in [130,205]:block(x,-84,28,18,168,6,wood)
        barrel(86,22,28);lamp(160,58,28)
    elif t in ('bridge','dock'):
        bridge=t=='bridge';w=192 if bridge else 320;length=(384 if bridge else 128)/S
        block(0,0,-17,w,length,16,dark)
        if bridge:
            for x in [13,179]:
                for k in range(4 if solid else 0):
                    # Stone arches below the walkable deck.
                    block(x-12,k*length/3-20,-97,24,42,88,rock)
            for i in range(6):
                gem(96,55+i*length/6,2,7,brass,2)

        for j in range(24 if bridge else 10):
            for i in range(4):
                a=length/(24 if bridge else 10)
                block(i*w/4,j*a,-1,w/4-1,a-1,2,rng.choice([rock,'887e80','807b7c']) if bridge else wood)
        for x in [9,w-9]:
            if bridge:
                for j in range(19):block(x-9,j*length/19,0,18,length/19-1,20,steel)
                lamp(x,length/2,21)
            for y in [18,length-18]:
                block(x-8,y-9,0,16,18,37,rock if bridge else oak);lamp(x,y,37)
    elif t in ('wheat','greens'):
        block(0,0,-2,64,64/S,2,'613926')
        for i in range(54):
            x=R(2,62);y=R(5,110)
            if t=='wheat':
                bar((x,y,0),(x+2,y,19),1,leaf,4)
                gem(x+2,y,R(16,24),3,rng.choice([gold,brass,oak]),8)
            else:gem(x,y,7,6,leaf)
    elif t.startswith('wall'):
        block(0,8,0,64,16,89,'966559');stone(0,4,4,64,79,'967064')
        for z in [2,80]:block(0,1,z,64,21,8,wood)
        block(0,1,0,6,19,92,dark)
        if t=='wallGlass':
            glass(33,3,21,32,43)
            if solid:
                for x in [16,50]:block(x-4,-11,16,8,12,58,wood)
                block(9,-9,67,48,13,6,oak)
        if t=='wallTorch':lamp(32,-9,39)
    elif t=='door':door(32,17,75,49)
    elif t in ('floor','flagstone','lawn'):
        flag=t=='flagstone';n=8 if flag else 16
        for j in range(n):
            a=0
            while a<256:
                sz=min(256-a,R(30,51) if flag else R(76,142))
                block(a,j*256/S/n,-6,sz-.9,256/S/n-1,6,rock if flag else '486047' if t=='lawn' else '84513e')
                if not flag and t!='lawn' and sz>10:
                    for f in [3,sz-4]:gem(a+f,j*256/S/n+5,.8,1.5,dark,.9)
                a+=sz
    end()
def camera(sc,w,h,x,y):
    cam=bpy.data.cameras.new('Parallel 30');cam.type='ORTHO';cam.ortho_scale=max(w,h)/64
    cam.clip_end=600
    obj=bpy.data.objects.new('Camera',cam);sc.collection.objects.link(obj);sc.camera=obj
    obj.rotation_euler=(pi/2-angle,0,0);obj.location=(x/64,y/64-150*C,150*S)
    sc.render.resolution_x=w;sc.render.resolution_y=h
def atlas():
    row=0;left=0;top=0;index={};width=2048
    for k,(obj,(x,y,w,h)) in sorted(models.items(),key=lambda it:-it[1][1][3]):
        if left+w>width:top+=row;left=0;row=0
        index[k]=[left,top,w,h,x,y]
        obj.location=((left-x)/64,(y-top)/64/S,0)
        left+=w;row=max(row,h)
    height=top+row
    print('ATLAS',len(index),width,height,flush=True)
    (root/'atlas.json').write_text(json.dumps(index,separators=(',',':')))
    camera(scene,width,height,width/2,-height/2/S)
    scene.render.filepath=str(root/'atlas.webp')
    bpy.ops.render.render(write_still=True)
if solid:
    extras()
    write_stream()
else:atlas()

def build_maps():

    # Linked meshes keep every copy of an asset editable from the library.
    maps=json.loads((root/'maps.json').read_text())
    scene.name='00 • Town'
    sources=bpy.data.collections.new('Library • hidden variants')
    scene.collection.children.link(sources)
    for obj,_ in models.values():
        scene.collection.objects.unlink(obj);sources.objects.link(obj)
    sources.hide_viewport=True;sources.hide_render=True
    for idx,(room,m) in enumerate(maps.items()):
        sc=scene if idx==0 else bpy.data.scenes.new(f'{idx:02} • {room}')
        sc.view_settings.view_transform='Standard'
        sc.render.engine='CYCLES';sc.cycles.samples=4;sc.cycles.use_denoising=False
        sc.render.resolution_percentage=100
        sc.world=bpy.data.worlds.new(room+' • Night');sc.world.color=(.013,.009,.025)
        u,v,w,h=[m[k] for k in ('x','y','w','h')]
        deck=bpy.data.meshes.new(room+' terrain')
        deck.from_pydata([(0,0,-.02),(w,0,-.02),(w,h*PITCH/S,-.02),(0,h*PITCH/S,-.02)],[],[(0,1,2,3)])
        deck.uv_layers.new().data.foreach_set('uv',[0,0,1,0,1,1,0,1])
        obj=bpy.data.objects.new(room+' • terrain',deck);sc.collection.objects.link(obj)
        texmat=bpy.data.materials.new(room+' ground');texmat.use_nodes=True
        nodes=texmat.node_tree.nodes
        tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(root/(room+'.png')))
        tex.image.pack();tex.interpolation='Closest'
        emit=nodes.new('ShaderNodeEmission')
        texmat.node_tree.links.new(tex.outputs[0],emit.inputs[0])
        texmat.node_tree.links.new(emit.outputs[0],nodes['Material Output'].inputs[0])
        deck.materials.append(texmat)
        for i,(key,x,y) in enumerate(m['objects']):
            obj=bpy.data.objects.new(f'{room} • {key} {i:03}',models[key][0].data)
            sc.collection.objects.link(obj)
            if key in ('dock','bridge','wheat','greens'):obj.scale[1]=PITCH
            obj.location=(x/64-u,(v+h-y/64)*PITCH/S,0)
        # Same physical dimensions as the runtime. A wider framing fits the whole scene.
        for ob in sc.objects:
            ob.scale.y*=.74;ob.location.y*=.74
        exterior=room in ('town','north','camp','trail')
        yaw=math.radians(24 if exterior else 15);pitch=math.radians(31 if exterior else 38)
        camera(sc,1600,960,0,0)
        cam=sc.camera;cam.data.type='PERSP';cam.data.lens=46;cam.data.name='Street perspective'
        center=Vector((w/2,h*PITCH*.74/2/S,1.1))
        cam.location=center+Vector((cos(pitch)*sin(yaw),-cos(pitch)*cos(yaw),sin(pitch)))*(max(w,h*1.3)*2.15+9)
        cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.region_3d.view_perspective='CAMERA'
                view.overlay.show_overlays=False
                view.shading.color_type='VERTEX'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'Ashford.blend'),compress=True)
if '--maps' in sys.argv:build_maps()
