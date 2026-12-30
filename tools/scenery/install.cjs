// Assemble the fixed-camera texture pass offline. No extra canvas work in the game.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core');
(async()=>{
  const root=path.resolve(process.argv[2]);
  const frames=JSON.parse(fs.readFileSync(path.join(root,'atlas.json')));
  const {buildings}=JSON.parse(fs.readFileSync(path.join(root,'layout.json')));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    const page=await browser.newPage();
    await page.addScriptTag({content:'let ink; const box=(x,y,w,h,c)=>{ink.fillStyle=c;ink.fillRect(x,y,w,h)};'});
    for(const file of ['dist/art.js','tools/scenery/architecture.js'])await page.addScriptTag({path:file});
    const data=fs.readFileSync(path.join(root,'atlas.webp')).toString('base64');
    const {pixels,keys}=await page.evaluate(async ({data,frames,buildings})=>{
      const raw=new Image();raw.src='data:image/webp;base64,'+data;await raw.decode();
      const sheet=document.createElement('canvas');
      sheet.width=raw.width;sheet.height=raw.height;ink=sheet.getContext('2d');ink.drawImage(raw,0,0);
      const paint=architecture(buildings);
      for(const [key,draw] of Object.entries(paint)){
        const [x,y,w,h,dx,dy]=frames[key];
        ink.save();ink.beginPath();ink.rect(x,y,w,h);ink.clip();ink.clearRect(x,y,w,h);
        ink.translate(x-dx,y-dy);draw();ink.restore();
        const alpha=ink.getImageData(x,y,w,h).data;
        if(!alpha.some((v,i)=>i%4===3&&v===255))throw Error('blank texture '+key);
      }
      return {pixels:sheet.toDataURL('image/webp',1).split(',')[1],keys:Object.keys(paint)};
    },{data,frames,buildings});
    const sheet=Buffer.from(pixels,'base64');
    fs.writeFileSync('dist/ashford.webp',sheet);
    fs.writeFileSync(path.join(root,'painted.webp'),sheet);
    fs.writeFileSync(path.join(root,'painted.json'),JSON.stringify(Object.fromEntries(keys.map(key=>[key,frames[key]]))));
    fs.writeFileSync('dist/frames.js','// Blender atlas: source x,y,width,height and projected origin offsets\nconst blenderFrames={\n'+Object.entries(frames).map(([name,rect])=>'  '+JSON.stringify(name)+':'+JSON.stringify(rect)).join(',\n')+'\n};\n');
    console.log(keys.length,'painted frames in',Object.keys(frames).length,'atlas entries');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
