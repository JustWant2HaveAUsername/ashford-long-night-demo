const fs=require('node:fs'),path=require('node:path');
const src=process.argv[2],atlas=JSON.parse(fs.readFileSync(path.join(src,'atlas.json')));
fs.copyFileSync(path.join(src,'atlas.webp'),'dist/ashford.webp');
fs.writeFileSync('dist/frames.js','// Blender atlas: source x,y,width,height and projected origin offsets\nconst blenderFrames={\n'+Object.entries(atlas).map(([name,rect])=>'  '+JSON.stringify(name)+':'+JSON.stringify(rect)).join(',\n')+'\n};\n');
