const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
 try {
  const page = await browser.newPage({hasTouch:true,viewport:{width:1097,height:592}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
   const categories = ['Platformers','Co-op','Cozy','週末','Games I promised my brother we would finish together'];
   const data = Array.from({length:1200},(_,i)=>({
    id:'g'+i,title:'Game '+String(i).padStart(4,'0'),genre:categories[i%categories.length],
    lastPlayed:i<24?i+1:0,favorite:i%10===0,package:'test.game',image:'data:image/svg+xml,'+encodeURIComponent(
     '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="hsl('+i+',40%,40%)"/></svg>')
   }));
   window.Portal = {
    sendaiFullscreen:enabled=>window.fullscreenTest=enabled,batteryPercent:()=>78,
    view:()=>localStorage.view||'{}',saveView:value=>localStorage.view=value,
    library:()=>JSON.stringify(data),appsPreferences:()=>'[]',setThemeColor:()=>{},
    launch:id=>window.launched=id,favorite:()=>JSON.stringify({ok:true})
   };
  });
  const ready = () => page.waitForFunction(()=>typeof restoring!=='undefined' && !restoring);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await ready();
  await page.emulateMedia({reducedMotion:'no-preference'});
  const act=(...keys)=>page.evaluate(ks=>ks.forEach(k=>controller(k)),keys);
  const selected=()=>page.evaluate(()=>presentationId);
  const check=async()=>{
   await page.waitForTimeout(350);
   const state=await page.evaluate(()=>{
    const grid=$('#grid'),r=grid.querySelector('.presentation-selected')?.getBoundingClientRect(),v=grid.getBoundingClientRect();
    return [!!r&&r.top>=v.top-1&&r.bottom<=v.bottom+1&&r.left>=v.left-1&&r.right<=v.right+1,
     grid.querySelectorAll('.presentation-selected').length,grid.querySelectorAll('.tc-row').length<45,
     !$('.tc-flight'),document.activeElement===grid.querySelector('.presentation-selected')]
   });
   assert.deepEqual(state,[true,1,true,true,true])
  };
  await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Mixtape').values);
   tacomaPageTo(0);librarySelectGame(filtered[90]);
  });
  await check();const fav=await selected();
  await act('genreNext','genrePrev');await check();assert.equal(await selected(),fav);
  await act('genreNext','genreNext','down','down');
  const cat=await page.evaluate(()=>tacomaCategory);
  await act('search');await page.locator('#search').fill('Game 01');await act('back');
  assert.deepEqual(await page.evaluate(()=>[tacomaCategory,tacomaDirectory()]),[cat,true]);
  await act('activate');await page.evaluate(()=>librarySelectGame(filtered[170]));
  const deep=await selected();await act('back');await check();
  assert.equal(await page.evaluate(()=>$('#tacoma-art img').alt),await page.evaluate(id=>games.find(g=>g.id===id).title,deep));
  await act('activate','genreNext','genrePrev');await check();assert.equal(await selected(),deep);
  await page.evaluate(()=>{tacomaOpenCategory('');librarySelectGame(filtered[1099]);persist()});
  await check();await page.reload();await ready();await check();
  assert.equal(await selected(),'g1099');
  // A held direction should pass the titles under a stable reading line.
  const trace=await page.evaluate(async()=>{
   const tops=[],grid=$('#grid');
   for(const delay of [110,110,110,65,65,65,65,65]){
    controller('down');
    const marker=$('#tc-marker');
    if(marker)tops.push(marker.getBoundingClientRect().top-grid.getBoundingClientRect().top);
    await new Promise(resolve=>setTimeout(resolve,delay))
   }
   controller('up');
   await new Promise(resolve=>setTimeout(resolve,260));
   return [tops.length,Math.max(...tops)-Math.min(...tops),presentationId,!!$('#tc-marker')]
  });
  assert.ok(trace[0]>=6&&trace[1]<2,'steady hold marker '+trace);
  assert.deepEqual(trace.slice(2),['g1106',false]);
  await page.evaluate(()=>librarySelectGame(filtered[1099]));
  await act('up','down','down','up');await check();
  assert.equal(await page.locator('#tacoma-art img').first().getAttribute('alt'),'Game 1099');
  // The 65 ms repeat must not starve previews. Release flushes the pending
  // frame, even if an earlier decode finishes after the selected game.
  const preview=await page.evaluate(async()=>{
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   const host=$('#tacoma-art'),samples=[];
   const observer=new MutationObserver(()=>samples.push([performance.now(),host.firstChild?.alt]));
   observer.observe(host,{childList:true});
   try{
    for(let i=0;i<23;i++){controller('down');await wait(65)}
    const during=samples.slice();
    controller('down');controller('down');
    const queued=!!tcArtTimer;
    window.tcReleaseDirection();
    const flushed=!tcArtTimer;
    const expected=tcView.items[tcView.index].title;
    await wait(300);
    return {during,queued,flushed,expected,actual:host.firstChild?.alt}
   }finally{observer.disconnect()}
  });
  assert.ok(new Set(preview.during.map(s=>s[1])).size>=7,'previews advance throughout sustained repeat');
  assert.ok(preview.queued&&preview.flushed,'direction release immediately requests the last preview');
  assert.equal(preview.actual,preview.expected);
  await page.evaluate(()=>librarySelectGame(filtered[1099]));await check();
  await page.evaluate(()=>sendaiOptionsPanel('game'));
  await page.locator('#sendai-side button').filter({hasText:'Jump to'}).click();
  assert.equal(await page.locator('#kyoto-index .kyoto-jump:disabled').count(),26);
  await act('down','left','back');await check();
  assert.equal(await selected(),'g1099');
  await page.evaluate(()=>{sort='favorites';update();tacomaFocus()});
  await page.locator('#tacoma-caption').click();
  assert.equal(await page.locator('#kyoto-index .kyoto-group').count(),2);
  await act('back');
  await page.evaluate(()=>{tacomaPageTo(1);tcJump()});
  assert.equal(await page.locator('#kyoto-index div').getAttribute('data-columns'),'1');
  await act('activate');await check();
  await page.evaluate(()=>{tacomaPageTo(2);tacomaOpenCategory('');librarySelectGame(filtered[1199])});
  await check();await page.setViewportSize({width:800,height:480});await check();
  await page.evaluate(()=>tacomaPageTo(0));await check();
  await page.evaluate(()=>{setPresentation('kyoto');update()});
  assert.equal(await page.locator('.tc-flight,.tc-window').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS Tacoma positions, scope, artwork, index, bounded windows and resizing')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
