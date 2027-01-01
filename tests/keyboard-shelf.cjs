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
const modes=await page.locator('#presentation option').evaluateAll(ns=>ns.map(n=>n.value));const fails=[];
for(const layout of modes){
 await page.evaluate(l=>{document.activeElement.blur();window.wayfinderKeyboardChanged(false);query=genre='';$('#search').value='';favoritesOnly=false;setPresentation(l);update();controller('search');window.wayfinderKeyboardChanged(true)},layout);
 await page.setViewportSize({width:1097,height:304});await page.waitForTimeout(200);
 // Let the resized shelf paint before sampling its hit targets. A timer
 // alone can expire while the previous full-height shelf is still painted.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const sample=()=>page.evaluate(()=>{
  const input=document.activeElement,tile=$('.ks-tile'),image=$('.ks-cover img'),bounds=n=>n?.getBoundingClientRect(),hit=n=>{const r=bounds(n);return r&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
  return [input.id,!!hit(input),!!hit(tile),bounds(image)?.height>130&&bounds(image)?.bottom<innerHeight, !!hit($('.ks-done')),bounds(input)?.y,bounds(tile)?.y,document.querySelectorAll('.ks-tile').length]
 });
 const before=await sample();await page.keyboard.type('Game');await page.waitForTimeout(80);const after=await sample();
 if(![before,after].every(a=>a[1]&&a[2]&&a[3]&&a[4]))fails.push([layout,before,after]);
 await page.evaluate(()=>{controller('down');controller('right');controller('right')});
 assert.equal(await page.locator('.ks-picked').getAttribute('data-pos'),'2',layout);
 assert.ok(await page.evaluate(()=>librarySearchFocused()),layout);
 await page.evaluate(()=>controller('up'));
 assert.equal(await page.locator('.ks-picked').count(),0,layout);
 const tile=page.locator('.ks-tile').nth(2);
 const target=await tile.getAttribute('title',{timeout:2000});
 await tile.tap({timeout:2200});
 await page.evaluate(()=>window.wayfinderKeyboardChanged(false));await page.setViewportSize({width:1097,height:592});await page.waitForTimeout(170);
 let actual=await page.evaluate(()=>games.find(x=>x.id===librarySelectedId())?.title);
 if(actual!==target)fails.push([layout,target,actual]);
}
// Recently played is reverse chronological here. Pick a different result
// from the one selected behind the keyboard, then exercise the native X path.
for(const layout of modes){
 const result=await page.evaluate(async l=>{
  document.activeElement.blur();query=genre='';$('#search').value='';favoritesOnly=false;
  setPresentation(l);update();
  const pick=async()=>{
   controller('search');window.wayfinderKeyboardChanged(true);
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   controller('down');controller('right');controller('right');
   const title=document.querySelector('.ks-picked')?.title;
   return games.find(g=>g.title===title)?.id
  };
  const id=await pick();
  sendaiEditKey(true);controller('right');sendaiEditKey(false);
  const stale=!!topDialog();controller('left');
  sendaiEditKey(true);sendaiEditKey(false);
  const edited=$('#editor').open&&draft.id;
  hideDialog('#editor');window.wayfinderKeyboardChanged(false);
  const held=await pick();sendaiEditKey(true);sendaiHoldEdit();sendaiEditKey(false);
  const options=$('#sendai-side').open&&!$('#editor').open&&$('#sendai-side')._game?.id;
  hideDialog('#sendai-side');window.wayfinderKeyboardChanged(false);
  const target=await pick(),g=games.find(g=>g.id===target),before=g?.favorite;
  controller('favorite');const changed=g?.favorite!==before;
  window.wayfinderKeyboardChanged(false);
  return {stale,edited:!!id&&edited===id,options:!!held&&options===held,changed}
 },layout);
 assert.deepEqual(result,{stale:false,edited:true,options:true,changed:true},layout);
}
// A temporary, almost collapsed Dashboard can blur the result before the
// final resize. The selected id alone doesn't prove controller focus survived.
for(const [width,height,short] of [[1097,592,242],[640,360,202]]){
 await page.setViewportSize({width,height});
 await page.evaluate(()=>{
  applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='dashboard').values);
  query=genre='';$('#search').value='';favoritesOnly=false;update();controller('search');window.wayfinderKeyboardChanged(true)
 });
 await page.setViewportSize({width,height:short});await page.waitForTimeout(180);
 await page.keyboard.type('Game');await page.waitForTimeout(90);
 await page.evaluate(()=>{controller('down');controller('activate');window.wayfinderKeyboardChanged(false)});
 await page.setViewportSize({width,height});
 await page.waitForTimeout(260);
 assert.ok(await page.evaluate(()=>document.activeElement.matches('#grid .game')&&document.activeElement.dataset.id===presentationId),'Boxer keeps result focus at '+width);
}
assert.deepEqual(fails,[]);assert.deepEqual(errors,[]);console.log('PASS keyboard shelf across '+modes.length+' layouts')
}finally{await browser.close()}})()
