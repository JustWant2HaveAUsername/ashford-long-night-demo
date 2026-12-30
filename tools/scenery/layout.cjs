const vm=require('node:vm'),fs=require('node:fs');
const data=vm.runInContext(`(()=>{
const rooms={};
for(const [room,objects] of Object.entries(scenes)){
  const [x,y,w,h]=room==='town'?[0,0,COLS,ROWS]:room==='north'?[0,0,northCols,northRows]:isWild(room)?[0,0,24,22]:bounds[room];
  const props=[...(fixtures[room]||[]),...objects].filter(o=>!['npc','monster','beast','facade','branch','tracks'].includes(o.type))
    .map(({type,x,y,w=1,h=1,id,resident,upstairs})=>({type,x,y,w,h,id,resident,upstairs}));
  rooms[room]={x,y,w,h,props,grid:room==='north'?northGrid:wildGrids[room]};
}
return {buildings,rooms,woods};
})()`,require('../rules.cjs')());
fs.writeFileSync(process.argv[2],JSON.stringify(data));
