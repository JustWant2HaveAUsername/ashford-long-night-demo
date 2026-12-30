// Export the exact source rectangles used in paintBust. No face animation, crop trimming or resampling.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
  const dest=path.resolve(process.argv[2]);
  fs.mkdirSync(path.join(dest,'portraits'),{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage();
    await page.route('https://**/*',r=>r.abort());
    await require('./browser.cjs')(page,process.argv[3]);
    const list=await page.evaluate(async()=>{
      await Promise.all([portraitSheet.decode(),courtSheet.decode()]);
      return Object.entries(cast).map(([id,{name}])=>{
        const [x,y,w,h]=faces[id],src=courtFaces[id]?courtSheet:portraitSheet;
        const c=document.createElement('canvas');c.width=w;c.height=h;
        c.getContext('2d').drawImage(src,x,y,w,h,0,0,w,h);
        return {id,name,width:w,height:h,bodyHeight:Math.round(105*wardrobe[id][4]/100),png:c.toDataURL().split(',')[1]};
      });
    });
    for(const a of list){
      fs.writeFileSync(path.join(dest,'portraits',a.id+'.png'),Buffer.from(a.png,'base64'));
      delete a.png;
    }
    fs.writeFileSync(path.join(dest,'cast.json'),JSON.stringify(list,null,2));
    fs.writeFileSync(path.join(dest,'人物索引.csv'),'\uFEFFID,人物,建议站立高度px\n'+list.map(a=>[a.id,a.name,a.bodyHeight].join(',')).join('\n'));
    fs.writeFileSync(path.join(dest,'人物一览.html'),'<!doctype html><meta charset=utf-8><title>灰渡镇 · 角色原画</title><style>body{background:#191826;color:#ffdfa1;display:flex;flex-wrap:wrap;justify-content:center;font:17px sans-serif}figure{margin:12px;background:#34303c;text-align:center;padding:12px}img{display:block;object-fit:contain;width:280px;height:280px;margin-bottom:12px}</style>'+list.map(a=>'<figure><img src="portraits/'+a.id+'.png">'+a.name+' · '+a.id+'</figure>').join(''));
    console.log(list.length);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
