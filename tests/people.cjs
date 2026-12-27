const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.route('https://**/*',r=>r.abort());
  page.setDefaultTimeout(8000);
  const run=code=>page.evaluate(code),key=k=>page.keyboard.press(k);
  const shot=async name=>{if(process.env.UI_SHOTS)await page.screenshot({path:path.join(process.env.UI_SHOTS,name+'.png')})};
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'dist/index.html')).href);
  await page.tap('#newGame');await key('k');
  await page.waitForFunction('state.begun&&!cinematic');
  await key('j');await key('p');
  assert.equal(await run("$('peopleList').children.length"),3);
  assert(!await run("/维克托|分赃|抓走|幼兽|披风/.test($('peoplePage').textContent)"));
  await key('Escape');
  await run("area='tavern';pos=[16,13];face='up';render()");
  await key('e');await page.tap('#giveItem');await page.tap('[data-item=badge]');
  await page.fill('#ronInput','你有什么心事？我愿意听');await page.tap('#ronSend');await page.locator('#choices button').first().tap();
  assert(await run("state.flags.cub&&!state.flags.sawCub&&state.notes.length===2"));
  await key('j');await page.tap('#peopleTab');
  await page.tap('[data-role=ron]');
  assert(await run("$('personSheet').textContent.includes('听闻')&&!$('personSheet').textContent.includes('新月')"));
  await shot('ron');
  await page.tap('#peopleTab');await page.tap('#noteList button');
  await key('Escape');await key('Escape');
  const social=await run("JSON.stringify(state.social)");
  await page.reload();await page.tap('#continueGame');
  assert.equal(await run("JSON.stringify(state.social)"),social);
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,800],[1920,1080]]){
    await page.setViewportSize({width,height});
    await key('t');
    await page.selectOption('#waitHour','23');await page.selectOption('#waitMinute','58');
    assert(await run("$('waitRange').value==='1438'&&$('waitBox').scrollWidth<=$('waitBox').clientWidth+1"));
    await shot('wait'+width);
    await key('Escape');
    assert(await run("pauseStart===null&&!$('waitBox').open&&state.clock.minute<1140"));
    await key('j');await key('p');
    assert(await run("$('peoplePage').clientWidth>0&&$('journal').scrollWidth<=$('journal').clientWidth+1"));
    await page.click('[data-role=ron]');
    for(const full of [false,true]){
      if(full)await run("(()=>{const oldContacts=state; for(const id of Object.keys(cast))if(id!=='hero')state=lore.meet(state,id,'town');togglePeople();togglePeople();showContact('ron');state=oldContacts;})()");
      assert(await run(`(()=>{
        const [a,b,c]=['peopleList','personSheet','peoplePage'].map(id=>$(id).getBoundingClientRect());
        const row=$('peopleList').querySelector('[aria-pressed=true]').getBoundingClientRect();
        return (a.right<=b.left||a.bottom<=b.top)&&a.left>=c.left&&b.right<=c.right+1&&b.bottom<=c.bottom+1&&
          row.left>=a.left-1&&row.right<=a.right+1&&row.top>=a.top-1&&row.bottom<=a.bottom+1&&row.height<80&&
          $('personSheet').scrollWidth<=$('personSheet').clientWidth+1;
      })()`), 'contacts '+width+' full '+full);
      await shot('contacts'+width+'-'+full);
    }
    await key('Escape');
  }
  await key('t');await page.selectOption('#waitHour','23');await page.selectOption('#waitMinute','59');
  await key('e');
  assert(await run("state.clock.minute===1439"));
  await key('t');
  assert(await run("$('waitHour').options.length===1&&$('waitMinute').disabled&&$('waitGo').textContent==='等到 00:00'"));
  await page.tap('#waitGo');
  await page.waitForFunction("cinematic");await key('k');
  await page.waitForFunction("!cinematic&&open");
  assert(await run("state.phase===2&&state.clock.minute===1440&&$('phase').disabled&&$('written').textContent.includes('等候')"));
  await key('e');
  await run("area='cellar';pos=[19,10];face='up';render()");
  await key('e');await key('e');
  assert(await run("state.flags.sawCub&&lore.knows(state,'hero','cub')"));
  await key('e');await key('e');await page.getByRole('button',{name:'带幼崽去林边，打开笼门'}).click();
  assert(await run("state.flags.returned==='late'&&state.phase===3"));
  assert.deepEqual(errors,[]);
  console.log('PASS people leaf, trust, knowledge, save/reload, time picker, midnight and cub interaction');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
