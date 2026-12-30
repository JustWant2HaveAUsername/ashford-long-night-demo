// Serve local assets through a private in-memory origin, including the canvas texture.
// file:// images can be drawn but cannot be sampled by browser pixel tests.
const path=require('node:path');
module.exports=async (page,file='dist/index.html')=>{
  const root=path.dirname(path.resolve(file));
  await page.route('https://ashford.invalid/**',route=>{
    const name=decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
    if(name.includes('/')||name==='..')return route.abort();
    return route.fulfill({path:path.join(root,name)});
  });
  await page.goto('https://ashford.invalid/'+encodeURIComponent(path.basename(file)));
};
