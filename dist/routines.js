// Reuse the original residents, including their interaction IDs, at night.
// During combat and at dawn the authored battle/epilogue placements take over.
const shifts={};
const onDuty=(s,event)=>s.phase<2&&!!occurred(s,event);
function changePost(id,event,from,to,x,y,options={}){
  (shifts[event]??=[]).push({id,room:to,x,y});
  const original=scenes[from].find(o=>o.id===id);
  const hide=original.hide;
  const replacement={...original,x,y,...options,show:s=>onDuty(s,event)};
  original.hide=s=>onDuty(s,event)||hide?.(s);
  scenes[to].push(replacement);
}
changePost('refugee','farmHome','north','home_well',18,10,{greeting:'麦子都收进仓了。她刚把梨送去镇长府。汤还温着。'});
changePost('villager','farmHome','town','home_well',13,11,{greeting:'今晚给镇长家送的梨，全挑了最好的。剩下这些，煮汤正合适。'});
changePost('gardener','weaverHome','town','home_dyer',17,9,{greeting:'我在补一件旧披风。还没穿过，扣子倒先褪了色。'});
changePost('mayor','mayorHome','town','manor',17,12,{greeting:'这么晚还在外面？明天还得赶路，早些回旅店吧。'});
changePost('patron','carpenterHome','tavern','home_patron',17,11,{name:'木匠',greeting:'明天还得给镇长府修窗子。北门的活，又得往后挪。'});
changePost('witness','patientUp','inn','innUp',16,8,{greeting:'咳……楼下太冷，我先上来了。能帮我倒杯水吗？'});
scenes.tavern.find(o=>o.id==='ron').show=s=>s.phase===0&&!occurred(s,'ronLeaves');
scenes.cellar.find(o=>o.id==='ron').show=s=>(s.phase>=2||occurred(s,'ronArrives'))&&!s.flags.fled;
scenes.camp.find(o=>o.id==='stranger').hide=s=>s.flags.raid||onDuty(s,'scoutLeaves')&&!occurred(s,'scoutBack');
scenes.camp.find(o=>o.id==='burglar').hide=s=>s.flags.raid||s.phase<3&&!!occurred(s,'burglarLeaves');
scenes.innUp.push(
  object('chalk',21,10,'tracks','门柱下的白痕',{show:markedDoor,place:'inn',acts:['scout','erase'],
    say:'右边门柱上有几笔白痕，离地不过一掌高。'}),
  object('mud',20,12,'tracks','未干的鞋印',{show:s=>occurred(s,'mark')==='chalk',
    say:'黑泥从楼梯一路印到靠街的房门，右脚后跟缺了一角。回程的印子浅得多。',
    note:'缺角的泥鞋印在我的房门前折返。'}),
  object('burglar',22,11,'npc','俯身的金发青年',{show:atLock,face:'upLeft',place:'inn',acts:['ledger'],
    greeting:'……嘘。别出声。',say:'他袖口露出一截细长的铁丝。'})
);
// A scheduled arrival must not displace a player who is already on its tile.
// Record the alternate position in the normal NPC pose store for save/resume.
function keepPlayerTile(s,room,player){
  const occupied=activeObjects(room,s).find(o=>o.type==='npc'&&covers(o,...player));
  if(!occupied)return s;
  const free=sides(occupied).find(([x,y])=>!tileBlocked(room,x,y,s)&&
    !scenes[room].some(o=>covers(o,x,y))&&(start[room][0]!==x||start[room][1]!==y));
  if(!free)return s;
  if(s.travel?.[occupied.id]){
    const a=s.travel[occupied.id];
    [a.x,a.y]=free;delete a.step;
    return s;
  }
  const [x,y]=free,phase=s.npcs?.[s.phase];
  return {...s,npcs:{...s.npcs,[s.phase]:{...phase,[room]:{...phase?.[room],[occupied.id]:{x,y,face:heading(player[0]-x,player[1]-y)}}}}};
}

// Attach topics after all shifts are registered so the same person keeps
// their history when changing rooms. Never attach them to battle doubles.
for(const [room,objects] of Object.entries(scenes)){
  for(const o of objects){
    if(o.type==='npc'){
      const ids=Object.entries(lore.topics).filter(([,t])=>t.who===o.id&&(!t.place||t.place===o.place)).map(([id])=>id);
      if(ids.length){o.place??='square';o.acts=[...(o.acts??[]),...ids];}
    }
    if(room==='home_dyer'&&o.id==='keepsake')o.hide=s=>lore.custody(s).cloak!=='home_dyer';
    if(['guests','ironCase','seal','loot'].includes(o.id)||room==='home_dyer'&&o.id==='keepsake')o.note=o.say;
  }
}

// Authoritative per-journey projection for rules and offline simulation.
// Off-map travel has no pretend coordinates. A saved pose wins over a post.
function worldSnapshot(s){
  const actors={};
  for(const id of Object.keys(cast))actors[id]={location:null,home:null};
  for(const room of Object.keys(scenes)){
    for(const o of [...(fixtures[room]??[]),...scenes[room]]){
      if(o.resident&&actors[o.resident])actors[o.resident].home=room;
    }
    for(const o of activeObjects(room,s)){
      if(o.type==='npc')actors[o.role??o.id].location={room,x:o.x,y:o.y};
    }
  }
  if(s.area&&s.pos)actors.hero.location={room:s.area,x:s.pos[0],y:s.pos[1]};
  const world=lore.world(s);
  for(const [id,actor] of Object.entries(actors)){
    actor.holds=[...new Set([...Object.keys(world.objects).filter(item=>world.objects[item]===id),...(s.arc?.bags[id]??[])])];
  }
  return {...world,actors};
}
