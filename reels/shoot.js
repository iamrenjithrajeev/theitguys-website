const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport:{width:430,height:932}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
  const p = await ctx.newPage();
  const out = process.argv[2];
  // The IT Guys site (local copy)
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'), {waitUntil:'load'}).catch(()=>{});
  await p.waitForTimeout(3500);
  await p.screenshot({path: out+'/itguys_hero.png'});
  for (const [i,y] of [[1,1400],[2,3200],[3,5200]].entries()) { await p.evaluate(v=>window.scrollTo(0,v), y[1]); await p.waitForTimeout(1200); await p.screenshot({path: out+`/itguys_${y[0]}.png`}); }
  // story site
  const q = await ctx.newPage();
  await q.goto('https://story.theitguys.online/', {waitUntil:'networkidle', timeout:45000}).catch(e=>console.log('story',e.message));
  await q.waitForTimeout(3000);
  await q.screenshot({path: out+'/story_hero.png'});
  for (const y of [1,2,3]) { await q.evaluate(v=>window.scrollTo(0,v), y*900); await q.waitForTimeout(1200); await q.screenshot({path: out+`/story_${y}.png`}); }
  await b.close();
})();
