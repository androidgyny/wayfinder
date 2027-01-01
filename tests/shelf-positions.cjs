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
  const modes=await page.evaluate(()=>[...$('#presentation').options].map(o=>o.value));
  for(const mode of modes){
   const result=await page.evaluate(l=>{
    query='';$('#search').value='';genre='';favoritesOnly=false;document.activeElement?.blur();
    const preset=builtinAppearancePresets.find(p=>p.values.presentation===l);
    if(preset)applyAppearanceValues(preset.values);else{setPresentation(l);update()}
    if(l==='dashboard')dashboardOpen(0,'games');
    if(['taipei','portland','ulm','tacoma','cambridge','ithaca','monterey','osaka'].includes(l))libraryOpenSection(3);
    if(l==='seattle')libraryOpenSection(1);
    const hand=l==='copenhagen';
    const game=libraryShelf()[hand?1:22];
    librarySelectGame(game);
    if(hand&&!copenhagenKept.includes(game.id))copenhagenKeep();
    const id=librarySelectedId();
    function set(q){
     const field=$('#search');field.value=q;field.dispatchEvent(new Event('input',{bubbles:true}));
    }
    const last=libraryShelf().at(-1);
    set(last.title);const found=librarySelectedId();
    set('no such game');set('');
    return {wanted:game.id,id,found,last:last.id,end:librarySelectedId(),kept:hand&&copenhagenIds.includes(game.id)};
   },mode);
   assert.equal(result.id,result.wanted,mode+' initial selection');
   assert.equal(result.found,result.last,mode+' matched game');
   if(mode==='copenhagen')assert.ok(result.kept,'kept card returned');
   else assert.equal(result.end,result.id,mode+' position after clearing search');
  }
  console.log('PASS search positions across',modes.length,'layouts');
  const density=()=>page.evaluate(()=>[...document.querySelectorAll('.taipei-density [aria-pressed=true]')].map(n=>n.id||n.dataset.size));
  await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='taipei').values);
   taipeiOpen('all');$('#dawn-two').click();
  });
  assert.deepEqual(await density(),['dawn-two']);
  await page.setViewportSize({width:1050,height:600});
  await page.waitForTimeout(250);
  assert.deepEqual(await density(),['dawn-two'],'only one density after resize');
  const trip=await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='portland').values);
   portlandOpen(null);
   const {columns}=portlandGridMetrics();
   if(filtered.length%columns===0){filtered=filtered.slice(0,-1);renderPortland()}
   portlandSelect(filtered.length-filtered.length%columns-1,true);
   const start=presentationId;controller('down');const bottom=presentationId;controller('up');
   return {start,bottom,end:presentationId};
  });
  assert.notEqual(trip.start,trip.bottom);
  assert.equal(trip.start,trip.end,'return from short row restores column');
  console.log('PASS Dawn resize and Fresh Ink short rows');
  // The Android startup animation reveals a WebView that may have put
  // initial D-pad focus in an empty search field.
  const startup=await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='hongkong').values);
   setHongKongOptions('carousel','dark');hongkongPane='games';hongkongSelect(40);
   focusStartupGame();
   const field=$('#search');field.focus();focusStartupGame(true);
   const gameFocused=document.activeElement?.dataset.id===presentationId;
   field.focus();field.value='Game';field.dispatchEvent(new Event('input',{bubbles:true}));
   focusStartupGame(true);
   return {gameFocused,typing:document.activeElement===field,query};
  });
  assert.deepEqual(startup,{gameFocused:true,typing:true,query:'Game'});
  console.log('PASS startup focus and active search');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
