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
  await page.evaluate(()=>{
   games.forEach((g,i)=>{g.title=i%2?'A long adventure through the ruins of the lost islands '+i:'Title '+i});
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Crossfade').values);
   setGenre('');presentationId=filtered[30].id;sendaiRows();galleryFocus();
  });
  // The next image can arrive after multiple controller repeats. Hold real
  // requests so we can inspect the frame before, between and after responses.
  const pending=new Map();
  await page.route('https://covers.invalid/**',route=>{pending.set(new URL(route.request().url()).pathname.slice(1),route)});
  const release=async(name,fail=false)=>{
   const until=Date.now()+3000;
   while(!pending.has(name)&&Date.now()<until)await page.waitForTimeout(15);
   const route=pending.get(name);
   assert.ok(route,'requested '+name);
   if(fail)return route.abort();
   await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="teal"/></svg>'});
  };
  const choose=name=>page.evaluate(name=>{
   const g=filtered[30+['first','middle','last','missing','return'].indexOf(name)];
   g.image='https://covers.invalid/'+name;
   presentationId=g.id;sendaiRows();galleryFocus();
  },name);
  const inspect=()=>page.evaluate(()=>{
   const frame=$('#sendai-art'),imgs=Array.from(frame.querySelectorAll('img'));
   return {visible:imgs.filter(i=>i.complete&&i.naturalWidth&&getComputedStyle(i).visibility==='visible'&&+getComputedStyle(i).opacity>.01).map(i=>i.src.split('/').pop()),
    text:frame.innerText.trim(),label:frame.getAttribute('aria-label'),current:'Play '+filtered.find(g=>g.id===presentationId)?.title};
  });
  await choose('first');await release('first');await page.waitForTimeout(320);
  await choose('middle');await page.waitForTimeout(30);
  await choose('last');await page.waitForTimeout(55);
  const waiting=await inspect();
  assert.equal(waiting.text,'','no placeholder text during rapid navigation');
  assert.deepEqual(waiting.visible,['first'],'last loaded cover remains in place');
  assert.equal(waiting.label,waiting.current,'preview action tracks the new selection immediately');
  await release('last');await page.waitForTimeout(300);
  await release('middle');await page.waitForTimeout(100);
  assert.deepEqual((await inspect()).visible,['last'],'an older response cannot replace the selection');
  await choose('missing');await release('missing',true);await page.waitForTimeout(330);
  assert.ok((await inspect()).text,'an actual error still gets a title fallback');
  await choose('return');await page.waitForTimeout(30);
  assert.equal((await inspect()).text,'','a previous error must clear immediately');
  await release('return');await page.waitForTimeout(300);
  assert.deepEqual((await inspect()).visible,['return']);
  // A temporarily selected game with no cover must not start a stale fallback.
  await page.evaluate(()=>{
   const current=filtered.find(g=>g.id===presentationId);
   sendaiArtwork({...current,id:'no-cover',image:''});
   sendaiArtwork(current);
  });
  await page.waitForTimeout(260);
  assert.deepEqual((await inspect()).visible,['return']);
  await page.evaluate(()=>sendaiArtwork(null));
  assert.equal(await page.locator('#sendai-art img').count(),0);
  await page.evaluate(()=>{
   const row=el('span');row.id='thumbnail-test';
   row.append(el('span','sendai-thumbnail'));
   document.body.append(row);
   sendaiThumbnail(row,{title:'Artwork',image:'https://covers.invalid/thumb'});
  });
  assert.equal(await page.locator('#thumbnail-test').textContent(),'','no initial flashes in the portrait carousel');
  await release('thumb',true);
  await page.waitForFunction(()=>$('#thumbnail-test').textContent==='A');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
