// Reuse the game's own terrain layers, clipping and placement. No account or save is loaded.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
(async()=>{
  const root=path.resolve(process.argv[2]);
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage();
    await page.route('https://**/*',r=>r.abort());
    await require('./browser.cjs')(page);
    await page.waitForFunction('relief.ready');
    const maps={};
    for(const room of await page.evaluate(()=>Object.keys(scenes))){
      const result=await page.evaluate(room=>{
        const [x,y,w,h]=room==='town'?[0,0,COLS,ROWS]:room==='north'?[0,0,northCols,northRows]:
          isWild(room)?[0,0,24,22]:bounds[room];
        const objects=[],layers=[];
        const stamp=relief.stamp;
        relief.stamp=(key,a,b)=>{
          if(['floor','flagstone','lawn'].includes(key))return stamp(key,a,b);
          if(key.startsWith('wall')){a+=64*x;b+=64*y;}
          objects.push([key,a,b]);return true;
        };
        const field=surface(w*64,h*64,()=>{
          ink.translate(-x*64,-y*64);
          if(room==='north'){
            for(let i=0;i<w;i+=8)for(let j=0;j<h;j+=8){
              const patch=surface(512,512,()=>northTerrain(i,j));
              ink.drawImage(patch,i*64,j*64);
            }
            northScenery(layers);
            objects.push(['boat',36*64,22*64-76]);
          }else terrain(room,layers);
        });
        relief.stamp=stamp;
        for(const l of layers)if(l.key){
          const [,,,,dx,dy]=blenderFrames[l.key];
          objects.push([l.key,l.x-dx,l.y-dy]);
        }
        if(room==='town'||room==='north'){
          for(const o of relief.defenses(fresh(),room==='north'))objects.push([o.key,o.x*64,(o.y+o.h)*64]);
        }
        if(room==='innUp')for(const i of [13,16,21])objects.push(['door',i*64,704]);
        for(const o of [...(fixtures[room]||[]),...scenes[room]]){
          if(['npc','beast','monster','facade','branch','tracks'].includes(o.type))continue;
          const key=relief.prop(o,room);
          if(!blenderFrames[key])throw Error(room+' '+key);
          objects.push([key,o.x*64,(o.y+(o.h||1))*64-4]);
        }
        const unique=[...new Set(objects.map(a=>JSON.stringify(a)))].map(a=>JSON.parse(a));
        return {x,y,w,h,objects:unique,base:field.toDataURL('image/png').split(',')[1]};
      },room);
      fs.writeFileSync(path.join(root,room+'.png'),Buffer.from(result.base,'base64'));
      delete result.base;maps[room]=result;
    }
    fs.writeFileSync(path.join(root,'maps.json'),JSON.stringify(maps));
    console.log('Maps',Object.keys(maps).length,'instances',Object.values(maps).reduce((n,m)=>n+m.objects.length,0));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
