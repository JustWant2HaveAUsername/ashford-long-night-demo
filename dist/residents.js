// Each home is linked to its existing street door. All residents use the same
// collision, dialogue, portrait and NPC control code as the original cast.
const households=[
  ['potter','陶匠阿槐','apron','#a06346','我给客栈烧的灯罩，底下都有我的圆印。昨晚有人拿来一盏刻着三角的，问能不能烧掉那道印。那不是我做的。','灰渡的陶灯原本盖圆印，另有人在灯上刻三角。','三角灯罩','三条刻痕深浅不一，沟里还有新刮下的陶粉。','shelf'],
  ['scribe','抄书人芮安','cap','#657485','镇长让我誊过三张剿匪路图。石桥后那片滩地早塌了，他偏要我一笔不改地画。我只好把草稿留下。','镇长多次让人誊抄同一条过石桥的旧路。','压着镇印的草图','三张旧稿在石桥处都有同一道折痕。','table'],
  ['dyer','染布婆婆','wrap','#856996','我闺女在井边织布，我在家染。老队长最后一次来，赊了两尺白布，说巡完夜就来结。我一直没舍得划掉他的名字。','老队长失踪那天原本打算巡夜后回镇。','赊账布签','布签上写着两尺白麻，账目停在两年前。','chest'],
  ['cobbler','补靴匠南叔','apron','#927448','罗恩那双官靴，后跟一点没磨，鞋尖倒磕坏了。他说是追狼，我在鞋缝里挑出来的分明是地窖门那种红漆。','罗恩的官靴很少走山路，鞋上却沾着门漆。','待补的靴底','厚底几乎没磨平，鞋头留着一小块暗红漆皮。','stool'],
  ['ferryman','老渡工','cap','#4f7875','三角灯亮的时候我就留船。头一回我以为是商队，等来的却是镇长一个人。他在对岸下船，连灯都不许我点。','老渡工曾在三角灯亮起时送镇长独自过河。','潮汐木牌','渡次刻痕里夹着三角。旁边一行小字写着「不点船灯」。','barrel'],
  ['carver','刻哨人小栎','hood','#7c7553','北门两短一长，是收队的哨。前天新人练这个，才吹了第一声，罗恩就把汤碗扣在头上了。我们都装作没看见。','罗恩听到警哨时慌了神。','一对木哨','大哨边缘已经磨圆，小哨上的队徽还没刻完。','shelf']
];
buildings.filter(b=>!b.kind).forEach((b,i)=>{
  const [id,name,shape,coat,say,note,propName,description,workbench]=households[i];
  const room='home_'+id;
  const door=scenes.town.find(o=>o.type==='facade'&&o.x===b.door&&o.y===b.y+b.h-1);
  door.door=room;door.spawn=[13,13];
  areaName[room]=b.name;start[room]=door.spawn;bounds[room]=[11,7,11,8];
  furnish(room,[
    ['bed',20,8,1,2],[workbench,12,8,2],['table',17,10,2],['stool',18,11],
    ['bench',11,11,2],['planter',21,12],['shelf',16,7,2],['chest',18,8],
    [['crate','linen','linen','crate','barrel','crate'][i],11,9]
  ]);
  cast[id]={name,shape,coat,hair:'#665047',trim:'#c1a578'};
  scenes[room]=[portal('out',13,14,'exit','走出民居','town',[door.x,door.y+1]),
    object(id,15,10,'npc',name,{say,note}),object('keepsake',14,8,['markedLamp','chart','tag','sole','tides','whistles'][i],propName,{say:description})];
});
