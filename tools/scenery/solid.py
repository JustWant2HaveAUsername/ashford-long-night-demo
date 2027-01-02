"""Shared closed solids for the editable Blender file and the WebGL game."""
import base64,struct
streams={}
rawface=face
texture_rng=random.Random(47)
def face(v,col,kind=None):
    # Cloth, pennants and leaves have an edge and a back, even at grazing angles.
    n=(Vector(v[1])-Vector(v[0])).cross(Vector(v[-1])-Vector(v[0])).normalized()
    prism([Vector(p)-n*.75 for p in v],[Vector(p)+n*.75 for p in v],col)

def prism(lo,hi,c):
    data=streams.setdefault(model,bytearray())
    # Even an end cap facing the other way must wind outward for mesh editing.
    if (Vector(lo[1])-Vector(lo[0])).cross(Vector(lo[-1])-Vector(lo[0])).dot(Vector(hi[0])-Vector(lo[0]))<0:
        lo=lo[::-1];hi=hi[::-1]
    # One closed part per pair of rings. Corners are shared within each part.
    n=len(lo)
    m=1 if c in (wood,dark,oak,'693d30','52313a','84442d') else 2 if c in (rock,steel,'966559','967064','907978','847786') else 3 if c in ('ffef95','ffb23e') else 4 if c in ('164346','2c6259','27544c','244e4a','437454','39706a','41805a','345b4b','729345','28554e',leaf) else 0
    data.extend(bytes([n,m])+bytes.fromhex(c))
    ring=lo+hi
    for p in ring:data.extend(struct.pack('<hhh',*(round(v*32) for v in p)))
    if '--maps' not in sys.argv:return
    global R
    R=texture_rng.uniform
    base=len(verts)
    rawface(list(reversed(lo)),c);rawface(hi,c)
    for i in range(n):rawface([lo[i-1],lo[i],hi[i],hi[i-1]],c)
    R=rng.uniform
    # Replace the per-corner positions by welded rings; UVs/tints stay per loop.
    verts[base:]=[Vector(p)/64 for p in ring]
    polys[-n-2:]=[tuple(range(base+n-1,base-1,-1)),tuple(range(base+n,base+2*n))]+[
        (base+i,base+(i+1)%n,base+n+(i+1)%n,base+n+i) for i in range(n)]
    # Side loop order must match the order used by rawface above.
    polys[-n:]=[polys[-1]]+polys[-n:-1]

oldend=end
def end():
    if '--maps' in sys.argv:oldend()
    else:models[model]=None

def panel(x,y,z,r,h,depth,c):
    # Pointed arch with a continuous reveal and a recessed inner leaf.
    p=[(x-r,y,z),(x+r,y,z),(x+r,y,z+h-r*.78),(x,y,z+h),(x-r,y,z+h-r*.78)]
    prism(p,[(a,y+depth,b) for a,_,b in p],c)
def lancet(x,y,z):
    panel(x,y-2,z,18,57,9,ebony)
    panel(x,y-3,z+3,14,50,4,'ffb23e')
    for i in [-1,1]:
        a=x+i*17
        block(a-2,y-9,z,5,11,43,dark)
        bar((a,y-7,z+43),(x,y-7,z+57),3,oak)
        block(a+5*i-3,y-7,z,6,8,40,wood)
        for j in range(6):block(a+5*i-3,y-9,z+j*6+2,6,3,2,dark)
        for j in range(3):
            u=x+7*i;v=z+5+j*11
            for f in [-1,1]:
                bar((u,y-5,v),(u+f*6,y-5,v+6),.86,dark,4)
                bar((u+f*6,y-5,v+6),(u,y-5,v+11),.86,dark,4)
    for j in [16,28,39]:block(x-15,y-6,z+j,30,4,2,oak)
    block(x-1.5,y-6,z,3,6,48,dark)
    block(x-24,y-12,z-4,48,17,6,oak)
    gem(x,y-7,z+44,3,gold)
def emblem(x,y,z,kind):
    bar((x,y+3,z),(x,y-3,z),24,brass,20)
    bar((x,y-3,z),(x,y-5,z),21,linen if kind=='inn' else ebony,20)
    if kind=='inn':
        gem(x-1,y-6,z,9,ebony,12);gem(x+6,y-7,z+10,6,ebony)
        face([(x-17,y-9,z-14),(x-6,y-9,z+6),(x+3,y-9,z+4)],'394062')
        face([(x+10,y-7,z+12),(x+16,y-7,z+9),(x+10,y-7,z+8)],dark)
        gem(x+8,y-12,z+11,1,gold)
    elif kind=='tavern':
        taper(x,y-8,z-13,10,12,13,wood,10,.43)
        taper(x,y-8,z,12,10,13,wood,10,.43)
        for h in [-9,7]:block(x-11,y-13,z+h,22,3,3,steel)
    elif kind in ('manor','warehouse','home_well'):
        for i in [-1,0,1]:
            bar((x,y-8,z-13),(x+11*i,y-8,z+10),1,gold)
            for j in range(3):gem(x+i*(6+j*2),y-8,z+2+j*4,2,gold,3)
    else:
        for s in [-1,1]:bar((x-s*11,y-7,z-12),(x+s*11,y-7,z+12),2,steel)
def entry(x,y,k):
    panel(x,y+3,0,32,112,9,ebony)
    for j in range(-3,4):block(x+j*7-3,y,4,6.6,10,98-abs(j)*6,wood if j%2 else '84442d')
    for s in [-1,1]:
        for z in range(0,87,10):block(x+s*29-4,y-6,z,8,15,9.6,'907978')
        bar((x+s*29,y-2,87),(x,y-2,112),5,'907978')
    for z in [18,64]:
        block(x-24,y-3,z,48,4,5,ebony)
        for u in [-21,-12,11,21]:gem(x+u,y-4,z+2,1.6,brass)
    for j in range(12):
        a=j*pi/6;b=a+pi/6
        bar((x+14+5*cos(a),y-5,44+6*sin(a)),(x+14+5*cos(b),y-5,44+6*sin(b)),1.3,gold)
    block(x-34,y-13,0,68,27,5,rock)
    for s in [-1,1]:
        block(x+s*41-3,y-14,0,7,8,110,oak)
        lamp(x+s*42,y-21,53)
        bar((x+s*41,y-17,74),(x+s*41,y-6,74),2,dark)
def gable(x,y,z,w,d,h,c):
    p=[(x-w,y,z),(x+w,y,z),(x,y,z+h)]
    prism(p,[(a,b+d,v) for a,b,v in p],dark)
    for s in [-1,1]:
        p=[(x,y-5,z+h+4),(x+s*(w+6),y-5,z),(x+s*(w+6),y+d,z),(x,y+d,z+h+4)]
        if s<0:p.reverse()
        prism([(a,b,v-5) for a,b,v in p],p,c)
        bar(p[0],p[1],4,oak)
        for j in range(1,6):
            a=x+s*(w+6)*j/6;b=z+(h+4)*(1-j/6)
            bar((a,y-6,b),(a,y+d,b),1.2,brass if j==5 else dark,4)
    block(x-w-4,y-6,z-5,2*w+8,9,6,oak)
def trade_sign(x,k):
    # Forged bracket, hanging links, embossed trade device and corner studs.
    block(x-27,-33,101,54,6,5,oak)
    for u in [x-17,x+17]:
        bar((u,3,103),(u,-31,103),2,dark)
        bar((u,1,94),(u,-26,103),1.8,brass)
        for j in range(4):taper(u,-30,85+4*j,2,2,3.8,steel if j%2 else dark,5)
    block(x-24,-35,49,48,9,38,brass)
    block(x-22,-36,51,44,7,34,ruby if k=='inn' else '21484c' if k=='tavern' else '28334a')
    for a in [-19,19]:
        for z in [54,82]:gem(x+a,-37,z,1.5,gold)
    if k=='inn':
        for a in [-13,11]:block(x+a,-40,58,3,5,18,oak)
        block(x-12,-40,62,25,4,5,linen)
        block(x-10,-40,67,9,4,5,linen);block(x,-40,67,12,4,4,'ea8054')
    elif k=='tavern':
        block(x-10,-40,58,18,6,18,wood)
        for i in [-8,-3,2,7]:block(x+i,-41,59,2,3,15,brass)
        for i in range(4):gem(x-9+5*i,-40,75,4,linen)
        for j in range(8):
            a=j*pi/4;b=a+pi/4
            bar((x+9+5*cos(a),-39,66+6*sin(a)),(x+9+5*cos(b),-39,66+6*sin(b)),1.5,gold)
    elif k in ('home_guard','home_ron'):
        panel(x,-39,56,10,24,4,brass)
        block(x-2,-41,60,4,4,15,linen);block(x-7,-41,68,14,4,4,linen)
    else:
        for i in [-1,1]:
            bar((x-10*i,-39,78),(x+10*i,-39,58),1.8,steel)
            bar((x+2*i,-40,58),(x+11*i,-40,67),1.6,gold)
def house(w,h,doorx,c,p,k):
    grand=k=='manor';fort=k=='yard';inn=k=='inn';pub=k=='tavern'
    z=216 if grand else 194 if inn else 153 if fort else 138
    d=h*1.75-24;rise=96 if grand or inn else 72 if h>=192 else 54
    # Structural core behind an articulated plaster skin. Windows have real inset bays.
    block(8,26,0,w-16,d-23,z,ebony)
    for u,l in [(0,doorx-32),(doorx+32,w-doorx-32)]:stone(u,-1,0,l,18,rock)
    for i in range(0,w,64):
        x=i+32
        if k in ('warehouse','barn') and abs(x-doorx)==64:
            block(i,6,0,64,22,z,p)
            block(x-17,0,27,34,7,58,wood)
            for j in range(7):block(x-15,-3,32+7*j,30,4,4,dark)
            continue
        if x==doorx:
            block(i,16,0,64,13,z,p)
            block(i,6,110,64,12,z-110,p)
            continue
        block(i,13,0,64,15,z,p)
        for v in [i,i+46]:block(v,6,0,18,9,z,p)
        block(i+18,6,0,28,9,34,p)
        block(i+18,6,85,28,9,32 if inn or grand else z-85,p)
        lancet(x,11,33)
        if inn or grand:
            block(i+18,6,172,28,9,z-172,p)
            lancet(x,11,118)
        if i%128==0 and not fort:
            block(x-21,-9,21,42,16,11,wood)
            for j in range(9):
                a=x-17+j*4
                gem(a,-3,34,5,leaf)
                gem(a,-6,38+R(-2,2),3,ruby if j%2 else gold)
    for a in range(0,w+1,64):
        block(a-4,-1,0,8,16,z,dark)
        for s in [-1,1]:
            if 0<=a+s*24<=w:bar((a,2,z-37),(a+s*24,2,z-8),3,oak)
    for b in [19,z-12]+([100] if inn or grand else []):
        if b<100:
            for a,m in [(0,doorx-32),(doorx+32,w-doorx-32)]:block(a,0,b,m,12,8,dark)
        else:block(0,0,b,w,13,8,dark)
    for s in [-1,1]:
        x=0 if s<0 else w
        block(x-4,7,0,8,d,z,p)
        for v in [0,26,z-12]+([102] if inn or grand else []):block(x-7,5,v,14,d,10,dark)
        n=max(2,int(d/82))
        for j in range(n):
            b=8+j*d/n
            block(x-8,b,0,16,8,z,dark)
            a=b+d/n*.5
            block(x-6,a-18,37,12,36,54,ebony)
            for u in [-1,1]:
                block(x+s*10-5,a+u*18-2,37,10,5,56,wood)
                block(x+s*9-4,a+u*9-9,88,8,19,5,oak)
            for u in [-1,1]:
                bar((x+s*12,a+u*20,92),(x+s*12,a,108),2.5,dark)
            for u in [55,72]:block(x+s*8-2,a-16,u,4,32,3,oak)
            for u in [-8,8]:
                for v in [41,58,75]:block(x-7,a+u-6,v,14,12,14,'ffb23e')
            block(x-11,a-22,33,22,44,6,oak)
            for e in [-1,1]:bar((x+s*7,a,94),(x+s*7,a+e*d/n*.46,z-7),3,wood)
        # Filled end gable and both verges.
        p1=[(x-4,7,z-12),(x-4,d+7,z-12),(x-4,7+d/2,z+rise-8)]
        prism(p1,[(a+8,b,v) for a,b,v in p1],wood)
        for e in [6,d+7]:bar((x+s*6,e,z-9),(x+s*6,7+d/2,z+rise),7,dark)
        for j in range(1,8):
            v=d*j/8+7
            block(x-6,v,z-11,12,6,max(4,rise*(1-abs(4-j)/4)),oak)
    block(0,d-3,0,w,11,z,p)
    for i in range(0,w,64):
        block(i,d,0,7,12,z,dark)
        block(i+16,d+7,44,34,4,44,wood)
        for a in range(3):block(i+19+10*a,d+10,46,7,4,38,'ffb23e')
    roof(-12,-14,w+24,d+42,z,rise,c)
    a=w-53 if not grand else w*.25
    block(a,d*.55,z,27,29,rise+36,rock)
    for j in [29,37]:block(a-3,d*.55-3,z+rise+j,33,35,5,dark)
    block(a+3,d*.55+4,z+rise+42,21,20,1,ebony)
    if k in ('warehouse','barn'):
        for u in [-1,1]:
            panel(doorx+u*29,-4,0,29,100,13,dark)
            for i in range(6):block(doorx+u*(5+9*i)-4,-8,1,8,7,92,wood if i%2 else '84442d')
            for v in [12,82]:block(doorx+u*28-27,-11,v,54,6,6,ebony)
            bar((doorx+u*6,-11,15),(doorx+u*50,-11,83),3,oak)
            gem(doorx+u*9,-15,46,5,brass)
        gable(doorx,-23,104,67,50,46,c)
    else:
        entry(doorx,0,k)
        gable(doorx,-23,112,52,40,39,c)
    if k in ('inn','tavern','yard','barracks','home_ron','home_guard','outpost'):trade_sign(doorx+76,k)
    if model=='house5':
        bar((10,-24,105),(126,-24,105),3,oak)
        for a in [14,119]:bar((a,-24,105),(a,5,105),2,dark)
        for i,col in enumerate(['3d7583','933855','a85b40']):
            for j in range(8):
                x=19+i*35+j*4;y=-26+2*sin(j*1.7)
                block(x,y,46-i*4,4.2,4,60+i*4,col)
                for e in [2,6]:block(x,y-1,46-i*4+e,4.2,3,1.4,gold)
    if model in ('house3','house6','house8'):
        bar((doorx,-23,127),(doorx,-27,127),11,ebony,14)
        bar((doorx,-27,127),(doorx,-28,127),8,'ffb23e',14)
        block(doorx-1,-30,118,2,3,18,wood);block(doorx-9,-30,126,18,3,2,wood)
    for u in [7,w-7]:
        for i in range(9):
            v=z-14-i*7
            bar((u,-9,v),(u,-9,v-8),1.3,'345b4b',4)
            gem(u+(-5 if i%2 else 5),-10,v,4,'437454' if i%3 else leaf,6)
    if (w>=320 or model=='house4') and k!='barn':
        dormers=[w*.22,w*.78] if w>=384 else [doorx]
        if k=='warehouse':dormers=[w*.25,w*.75]
        for a in dormers:
            block(a-25,23,z-4,50,d*.19,62,wood)
            lancet(a,22,z+6);gable(a,13,z+58,29,d*.24,29,c)
    if grand or inn or pub or fort:
        block(doorx-38,12,z,76,d*.24,68,wood)
        gable(doorx,5,z+67,45,d*.25,44,c)
        if grand:
            bar((doorx,15,z+46),(doorx,-1,z+46),36,brass,32)
            bar((doorx,-1,z+46),(doorx,-3,z+46),32,ebony,32)
            for i in range(12):
                f=i*pi/6;gem(doorx+27*cos(f),-4,z+46+27*sin(f),2,gold)
            for u,v in [(15,17),(-9,23)]:bar((doorx,-6,z+46),(doorx+u,-6,z+46+v),2,gold)
        else:emblem(doorx,7,z+39,k)
    if grand or k=='warehouse':emblem(doorx,-25,126,k)
    if pub:
        for x in [4,w-113]:
            for j in range(9):
                a=x+j*12
                p1=[(a,-33,91),(a+12,-33,91),(a+12,2,119),(a,2,119)]
                prism([(u,v,b-4) for u,v,b in p1],p1,sea if j%2 else linen)
                block(a,-34,83,12,4,9,sea if j%2 else linen)
    if grand:
        for x in [55,w-55]:tower(x,29,54,267,c)
        for x in [doorx-120,doorx+120]:
            taper(x,-8,0,10,10,z,linen)
            for j in range(9):
                a=j*2*pi/9
                taper(x+10*cos(a),-8+10*sin(a),15,1.6,1.6,z-29,brass,5)
            for v in [0,z-14]:taper(x,-8,v,15,15,14,brass)
    if fort:
        for x in [33,w-33]:
            block(x-36,-8,0,72,104,216,rock)
            for v in [17,135,202]:block(x-40,-11,v,80,108,9,steel)
            for a in [-31,-7,17]:block(x+a,-10,214,15,24,19,rock)
    if grand or fort:
        for a in [55,w-55] if fort else [doorx-178,doorx+178]:
            y=-15
            block(a-18,y,47,36,6,103,ruby if grand else '215574')
            for j in [-17,15]:block(a+j,y-1,47,2,3,104,gold)
            emblem(a,y-4,99,k)
def extras():
    begin('lantern')
    taper(0,0,0,11,8,11,rock,8);taper(0,0,10,6,3,84,dark,8)
    for z in [10,17,79,89]:taper(0,0,z,7,7,4,brass)
    lamp(0,0,92);end()
    begin('sprig')
    for i in range(7):
        a=R(-12,12);b=R(-8,8)
        bar((a,b,0),(a+2,b+3,14),1,leaf,4)
        gem(a,b,7,6,'437454');gem(a+2,b+3,15,3,brass if i%2 else ruby)
    end()
    begin('fern')
    for i in range(8):taper(0,0,0,8,.5,R(10,26),leaf,4,1,R(-16,16))
    end()
    begin('mushrooms')
    for i in range(5):
        a=R(-12,12);b=R(-9,9);z=R(7,18)
        taper(a,b,0,2,1,z,linen);taper(a,b,z,7,3,5,sea)
    end()
    begin('flag')
    block(0,0,0,6,7,154,wood);block(-31,0,140,65,6,7,oak)
    block(-24,1,65,48,4,75,ruby)
    for d in [-1,1]:bar((0,-2,125),(d*16,-2,87),2,gold)
    block(-16,-3,85,32,2,4,gold);end()
    begin('spit')
    for x in [-47,47]:
        for y in [-18,18]:bar((x,y,0),(x,-y/3,60),3,oak)
    bar((-54,0,54),(54,0,54),3,dark);bar((-20,0,54),(20,0,54),12,wood,9);end()
    begin('flowerBed')
    for i in range(18):
        a=i*pi/9
        taper(65*cos(a),74*sin(a),0,13,13,14,rock,6)
        taper(65*cos(a),74*sin(a),14,14,14,3,oak,6)
    taper(0,0,0,62,62,15,'432532',18,1.2)
    for i in range(52):
        a=i*2.4;r=7*math.sqrt(i)
        u=r*cos(a);v=r*sin(a)*1.2;z=R(20,30)
        gem(u,v,z,11,'437454',10);gem(u,v,z+11,5,ruby,4);gem(u,v,z+15,2,gold)
    end()
    begin('returnWall')
    block(0,0,0,11,112,54,rock)
    for i in range(4):
        for j in range(4):block(-1,j*28,i*13,13,27,12,'967064')
    block(-1,0,52,13,112,6,oak)
    for j in [0,54]:block(-1,j,0,14,6,59,wood)
    end()
    begin('sill');block(0,0,0,64,10,12,wood);end()
    for key,c in [('fabric',ruby),('fabricTeal',sea),('fabricBrown',wood)]:
        begin(key);block(0,0,0,64,9,108,c)
        for i in range(8):taper(i*8+4,2,0,5,5,108,c,6)
        block(0,-5,0,8,14,121,oak)
        for z in [4,90,102]:block(0,-5,z,64,6,4,brass)
        end()
    begin('washout')
    for i in range(45):
        x=R(-69,69);y=R(-31,31)
        taper(x,y,0,R(4,12),R(3,6),R(5,13),rng.choice([rock,'967064','927572']),6,1,R(-2,3))
    for x in [-62,-12,48]:
        bar((x,0,0),(x-6,11,34),5,wood)
        bar((x-5,11,26),(x+19,12,14),3,oak)
    end()
    begin('ferryLine')
    bar((0,0,36),(0,604,36),1.9,oak)
    end()
    begin('simplePine')
    taper(32,22,0,7,4,106,wood,5)
    for j in range(5):taper(32,22,24+25*j,47-7*j,1,65,'27544c' if j%2 else '164346',8)
    end()
def write_stream():
    chunks={name:base64.b64encode(buf).decode() for name,buf in streams.items() if name not in ('floor','flagstone','lawn')}
    (root/'solids.js').write_text('// Generated by tools/scenery/model.py --solid\nconst solids='+json.dumps(chunks,separators=(',',':'))+';\n')
    print('Solid assets',len(chunks),'bytes',sum(map(len,chunks.values())))
