// Existing saves use the original note strings as discovery keys. Keep them
// stable, and save the chosen dialogue separately from the quest state.
const actionTitles={
  witness:'石桥伏击的证人',inquiry:'柜台前的陌生人',askKeeper:'没留下的口信',scout:'门柱下的三角记号',erase:'擦去白痕',drunk:'罗恩的醉话',old:'老队长的最后一笔',
  cart:'手车里的银毛',cage:'林间的回应',find:'巨兽寻子',return:'母兽带走幼崽',
  keep:'石窖的钥匙',ledger:'盖着镇印的分账单',fight:'北门退敌',mentor:'罗恩的夜巡表',
  flee:'留下的徽章',guard:'旧巡夜人归队',raid:'渡口截赃',depose:'镇长下台',thanks:'写给王都的信'
};
const objectTitles={
  potter:'陶灯上的陌生刻印',scribe:'三张相同的剿匪图',dyer:'老队长未还的布钱',
  cobbler:'官靴上的红漆',ferryman:'镇长夜渡',carver:'吓坏队长的警哨',
  '旧告示板':'旅店的寻物启事','车辙里的银毛':'通往值房的车辙','客账副本':'免单页的三角压印',
  '走廊上的泥靴':'窗台与缺角靴印','调任申请':'罗恩的调任申请','被刮伤的石板':'暗门前的拖痕'
};
function objectTitle(o){return objectTitles[o.id]??objectTitles[o.name]??o.name;}
function actionLine(o,id,s){
  const voice=voicedAction(id,s);
  if(!voice)return {name:o.name,text:s.story};
  const [role,text]=voice;
  return {role,name:cast[role].name,text};
}
function memoryLines(id,first,result){
  const lines=(id==='scout'?[]:encounterLines[id]??[]).map(([role,text,other])=>({name:cast[role].name,role,text,other}));
  return [first,...lines,result].filter(line=>line?.text);
}
function oldMemory(note){
  // Old journeys retain only the clue. Look up its authored text without
  // invoking act(), and only use saved facts for branch-dependent dialogue.
  for(const [room,objects] of Object.entries(scenes)){
    const o=objects.find(item=>item.note===note);
    if(o)return {title:objectTitle(o),lines:[objectLine(o,room,state.phase)]};
  }
  if(note==='自己的窗框被刻了三角记号'||note==='客房外的泥靴和窗台留下了相同的缺角印。')
    return {title:'旧日窗边的印记',lines:[{name:'旧日见闻',text:note}]};
  const late=state.flags.returned==='late';
  const contexts=[
    ['inn',0,{}],['inn',1,{scout:true}],['tavern',0,{}],['gate',0,{}],
    ['yard',0,{cart:true}],['yard',2,{}],['yard',late?2:0,{cub:true}],
    ['gate',2,{evacuated:true}],['yard',3,{kept:true,old:true}],
    ['gate',3,{ledger:true}],['square',3,{...state.flags,thanked:false,deposed:false}]
  ];
  for(const [place,phase,flags] of contexts){
    const a=actions(restoreClock({place,phase,flags})).find(item=>item.note===note);
    if(!a)continue;
    const source=Object.values(scenes).flat().find(o=>o.acts?.includes(a.id));
    const line=actionLine(source,a.id,{flags:state.flags,story:a.story});
    return {title:actionTitles[a.id],lines:memoryLines(a.id,null,line)};
  }
  return {title:note.slice(0,12),lines:[{name:'旧日见闻',text:note}]};
}
let noticeTimer;
function clearNotice(){
  clearTimeout(noticeTimer);
  $('notice').hidden=true;
}
function recordMemory(note,title,lines){
  state.memories??={};
  state.memories[note]={title,lines};
  clearNotice();
  $('noticeTitle').textContent=title;
  $('notice').hidden=false;
  sound.fx('discovery');
  noticeTimer=setTimeout(clearNotice,3400);
}

let bookIndex=0,bookEndings=false,directBook=false,memory=null;
let entries=[],pageSize=1;
function openBook(endings,index=0){
  if($('journal').open)return;
  directBook=!endings&&pauseStart===null;
  if(directBook)freezeGame();
  clearNotice();
  bookEndings=endings;bookIndex=index;
  entries=endings?unlocked:state.notes.map(note=>state.memories?.[note]??oldMemory(note)).reverse();
  $('journal').dataset.mode=endings?'endings':'notes';
  $('bookName').textContent=endings?'异闻录':'见闻簿';
  $('closeBook').textContent='合上';
  $('memory').hidden=true;$('bookFooter').hidden=false;
  $('page').hidden=!endings;$('notebook').hidden=endings;
  $('journal').showModal();
  turnPage();
}
function turnPage(delta=0,anchor=null){
  if(anchor===null)sound.fx('page');
  if(bookEndings){
    pageSize=1;
  }else{
    const list=$('noteList');
    // Fit one sheet first. Use two columns on wide screens and at most
    // two sheets; very short landscape views can scroll within a sheet.
    const columns=list.clientWidth>=468&&entries.length*44>list.clientHeight?2:1;
    const needed=Math.max(1,Math.ceil(entries.length/columns));
    const rowHeight=Math.max(36,Math.min(44,Math.floor(list.clientHeight/needed)));
    list.style.setProperty('--row-height',rowHeight+'px');
    list.style.gridTemplateColumns='repeat('+columns+',minmax(0,1fr))';
    const rows=Math.max(1,Math.floor(list.clientHeight/rowHeight));
    pageSize=Math.max(rows*columns,Math.ceil(entries.length/2));
  }
  const pages=Math.max(1,Math.ceil(entries.length/pageSize));
  if(anchor!==null)bookIndex=Math.floor(anchor/pageSize);
  bookIndex=Math.max(0,Math.min(bookIndex+delta,pages-1));
  if(bookEndings)showEnding(entries[bookIndex]);
  else{
    const start=bookIndex*pageSize;
    const buttons=entries.slice(start,start+pageSize).map((entry,i)=>{
      const row=button(entry.title,()=>recall(entry,start+i));
      row.dataset.number=String(start+i+1).padStart(2,'0');
      return row;
    });
    $('noteList').replaceChildren(...buttons);
    $('noteList').scrollTop=0;
    $('emptyNotes').hidden=!!buttons.length;
    if(anchor!==null)buttons[anchor-start]?.focus();
  }
  $('prev').hidden=$('next').hidden=pages<2;
  $('prev').disabled=bookIndex===0;$('next').disabled=bookIndex===pages-1;
  $('folio').textContent=bookEndings||pages>1?(bookIndex+1)+' / '+pages:
    entries.length?'共 '+entries.length+' 条 · 选择标题回忆':'灰渡镇';
}
function showEnding(item){
  $('pageTitle').textContent=item?.title??'';
  $('pageText').textContent=item?.story??'离开灰渡镇后，结局将记在这里。';
  $('rewards').textContent=item?.loot?.length?'行囊 · '+item.loot.join('、'):'';
  $('plate').hidden=!item;
  if(item){
    const c=$('plate'),original=ink;
    ink=c.getContext('2d');
    ink.clearRect(0,0,c.width,c.height);ink.save();
    try{ink.translate(31,1);ink.scale(.20,.20);house({...buildings[0],x:0,y:0,door:3});}
    finally{ink.restore();ink=original;}
  }
  $('page').scrollTop=0;
  $('replay').hidden=!item;
  $('replay').onclick=async()=>{
    const version=sceneVersion;
    $('journal').close();showGame();
    await runCutscene(()=>roadCredits(item.story),{preview:true});
    if(version===sceneVersion){showTitle();openBook(true,bookIndex);}
  };
}
function recall(entry,position){
  memory={entry,position,index:0};
  $('notebook').hidden=$('bookFooter').hidden=true;
  $('memory').hidden=false;
  $('bookName').textContent=entry.title;
  $('closeBook').textContent='返回';
  sound.fx('page');
  playMemoryLine();
}
function playMemoryLine(){
  const {entry,index}=memory;
  const {role,other,name,text}=entry.lines[index];
  const job=memory.job={text};
  $('memoryName').textContent=name;
  $('memoryText').textContent='';
  $('memoryCount').textContent='回忆 · '+(index+1)+' / '+entry.lines.length;
  $('memoryNext').textContent='显示全文';
  $('memoryNext').focus({preventScroll:true});
  $('memoryWords').scrollTop=0;
  drawPortrait(role,other,true);
  typeLine(job,()=>memory?.job===job,n=>{$('memoryText').textContent=text.slice(0,n);},
    finishMemoryLine,fn=>requestAnimationFrame(fn),performance.now());
}
function finishMemoryLine(){
  $('memoryText').textContent=memory.job.text;
  memory.job=null;
  $('memoryNext').textContent=memory.index+1===memory.entry.lines.length?'返回目录':'下一句';
}
function advanceMemory(){
  if(!memory)return;
  if(memory.job){finishMemoryLine();return;}
  if(++memory.index===memory.entry.lines.length)backInBook();
  else playMemoryLine();
}
function backInBook(){
  if(memory){
    const position=memory.position;
    memory=null;cancelAnimationFrame(memoryLoop);
    $('memory').hidden=true;
    $('notebook').hidden=$('bookFooter').hidden=false;
    $('bookName').textContent='见闻簿';$('closeBook').textContent='合上';
    turnPage(0,position);
    return;
  }
  $('journal').close();
  if(directBook)resumeGame();
}
function bookKey(e,k){
  if(k==='Escape'||(k==='j'&&!bookEndings)){
    e.preventDefault();if(e.repeat)return;
    if(k==='j'&&memory)backInBook();
    backInBook();return;
  }
  if(memory){
    if(k==='e'||((k==='Enter'||k===' ')&&e.target!==$('closeBook'))){
      e.preventDefault();if(!e.repeat)advanceMemory();
    }
    return;
  }
  if(k==='ArrowLeft'||k==='ArrowRight'){
    e.preventDefault();turnPage(k==='ArrowLeft'?-1:1);return;
  }
  if(bookEndings)return;
  const rows=Array.from($('noteList').children);
  if(!rows.length)return;
  const i=rows.indexOf(document.activeElement);
  if(k==='ArrowDown'||k==='ArrowUp'||k==='w'||k==='s'){
    e.preventDefault();
    const step=k==='ArrowUp'||k==='w'?-1:1;
    rows[i<0?0:(i+step+rows.length)%rows.length].focus();
  }else if(k==='e'){
    e.preventDefault();if(!e.repeat)rows[Math.max(0,i)].click();
  }
}
window.addEventListener('resize',()=>{
  if(!$('journal').open||bookEndings||memory)return;
  const selected=Array.from($('noteList').children).indexOf(document.activeElement);
  turnPage(0,bookIndex*pageSize+Math.max(0,selected));
});
