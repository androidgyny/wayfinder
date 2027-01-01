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
// The first preview must restore a virtualized list even when the
// selected row is several screens below the fold and CSS is still loading.
await page.evaluate(()=>{
 applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='berlin').values);
 query='';genre='';favoritesOnly=false;update();librarySelectGame(filtered[250]);
});
await page.waitForFunction(()=>$('#grid').scrollTop>500);
await page.evaluate(()=>{showDialog('#settings-dialog');selectSettingsSection('appearance')});
await page.waitForFunction(()=>{
 const copy=$('#layout-preview iframe')?.contentDocument?.getElementById('grid');
 return copy?.scrollTop>500&&Math.abs(copy.scrollTop-$('#grid').scrollTop)<2;
},null,{timeout:4000});
await page.evaluate(()=>hideDialog('#settings-dialog'));
for(const layout of await page.evaluate(()=>[...$('#presentation').options].map(o=>o.value))){
 await page.evaluate(layout=>{
  applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===layout).values);
  showDialog('#settings-dialog');selectSettingsSection('appearance');
 },layout);
 if(layout==='monterey'){
  // Inspect the first visible frame, before the usual settling wait.
  await page.waitForFunction(()=>getComputedStyle($('#settings-dialog')).opacity==='1');
  assert.equal(await page.evaluate(()=>{
   const host=$('#layout-preview');
   return host.classList.contains('scene-ready')&&getComputedStyle(host).opacity==='1'&&
    !!host.querySelector('iframe')?.contentDocument.querySelector('#mt-cube')?.offsetWidth
  }),true,'Monterey scene must appear with Settings');
 }
 await page.waitForFunction(l=>{const d=document.querySelector('#layout-preview iframe')?.contentDocument;return d?.body.dataset.presentation===l&&d.querySelector('#main')?.offsetWidth>0},layout,{timeout:5000});
 await page.waitForTimeout(['sendai','tokyo'].includes(layout)?800:240);
 const diff=await page.evaluate(()=>{
  const doc=$('#layout-preview iframe').contentDocument,issues=[];
  for(const sel of ['body','.shell','#main','#grid','#custom-backdrop','#live-backdrop','.afterglow','.afterglow .on','#bx-light','.sendai-wave','.tk-screen','#grid .game','#grid .game img']){
   const a=$(sel),b=doc.querySelector(sel);if(!a)continue;
   if(!b){issues.push(sel+' missing');continue}
   for(const prop of ['backgroundImage','backgroundColor','filter','objectFit','borderRadius','fontFamily','color','display','width','height']){
    if(getComputedStyle(a)[prop]!==getComputedStyle(b)[prop])issues.push(sel+' '+prop+' '+getComputedStyle(a)[prop].slice(0,15)+' '+getComputedStyle(b)[prop].slice(0,15));
   }
  }
  hideDialog('#settings-dialog');
  return issues;
 });
 assert.deepEqual(diff,[],layout+' preview '+diff.join(', '));
 await page.waitForTimeout(60);
}
// Computed styles and canvas data can agree even if the WebView displays a blank canvas.
await page.emulateMedia({reducedMotion:'reduce'});
await page.evaluate(()=>applyAppearanceValues({...builtinAppearancePresets.find(p=>p.name==='Duality').values,
 backdrop:'live-aurora',backgroundDim:15,backgroundColor:'palette',palette:'graphite'}));
await page.waitForTimeout(450);
const live=await page.screenshot();
await page.evaluate(()=>{showDialog('#settings-dialog');selectSettingsSection('appearance')});
await page.waitForTimeout(550);
const miniature=await page.locator('#layout-preview').screenshot();
const samples=await page.evaluate(async images=>Promise.all(images.map(async data=>{
 const image=new Image();image.src='data:image/png;base64,'+data;await image.decode();
 const ctx=document.createElement('canvas').getContext('2d');
 ctx.drawImage(image,0,0,180,100);
 const values=ctx.getImageData(130,37,35,14).data;
 return values.reduce((sum,n,i)=>sum+(i%4===3?0:n),0)/(35*14*3);
})),[live,miniature].map(image=>image.toString('base64')));
assert.ok(samples[0]>26&&Math.abs(samples[0]-samples[1])<7,'Aurora brightness '+samples);
await page.evaluate(()=>hideDialog('#settings-dialog'));
await page.emulateMedia({reducedMotion:'no-preference'});
const c=await page.context().newCDPSession(page);
for(const l of 'tokyo sendai bath milan bellevue brussels manhattan paloalto sedona ithaca bend florence rochester'.split(' ')){
 const p=await page.evaluate(l=>{setPresentation(l);if(l==='ithaca')libraryOpenSection(3);librarySelectGame(filtered[0]);const r=$('#grid').getBoundingClientRect();return [r.x,r.y,r.width,r.height]},l);
 await page.waitForTimeout(140);
 const horiz=['tokyo','bend','florence','rochester'].includes(l);
 const input=(type,t)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:p[0]+p[2]*(horiz?t:.5),y:p[1]+p[3]*(horiz?.35:t)}]});
 await input('touchStart',.81);
 const shelf=page.locator('.'+l+'-shelf').first();
 const paged=['bend','florence','rochester'].includes(l);
 const startX=paged?(await shelf.boundingBox()).x:0;
 for(let i=1;i<=7;i++){
  await input('touchMove',.81-i*.08);
  if(i===3&&paged){
   await page.waitForTimeout(65);
   assert.ok(Math.abs(startX-(await shelf.boundingBox()).x-p[2]*.24)<5,l+' follows drag');
   assert.ok(await page.locator('#grid [inert] .game').count(),l+' shows neighboring page')
  }
 }
 await input('touchEnd');await page.waitForTimeout(570);
 if(paged)assert.equal(await page.locator('#grid [inert]').count(),0);
 const [i,dialog,launch]=await page.evaluate(()=>[filtered.findIndex(g=>g.id===librarySelectedId()),topDialog()?.id,window.launched]);
 assert.ok(i>1&&!dialog&&!launch,l+' flick '+i+' '+dialog+' '+launch);
}
// Changing input method and swiping Settings must not recreate the miniature.
await page.evaluate(()=>{
 applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='iTomes').values);
 document.body.dataset.input='controller';
 showDialog('#settings-dialog');selectSettingsSection('appearance');
 $('#settings-content').scrollTop=0;
});
await page.waitForFunction(()=>document.querySelector('#layout-preview iframe')?.contentDocument.body.dataset.presentation==='cupertino');
await page.waitForTimeout(500);
const scrollBody=await page.evaluateHandle(()=>$('#layout-preview iframe').contentDocument.body);
const swipe=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:380,y}]:[]});
for(let n=0;n<6;n++){
 const start=n%2?205:440,delta=n%2?35:-35;
 await swipe('touchStart',start);
 for(let i=1;i<=6;i++){await swipe('touchMove',start+i*delta);await page.waitForTimeout(12)}
 await swipe('touchEnd');await page.waitForTimeout(60);
 if(!n)assert.ok(await page.evaluate(()=>$('#settings-content').scrollTop>0));
}
await page.waitForTimeout(300);
assert.ok(await scrollBody.evaluate(body=>body.isConnected),'Settings scroll replaced preview');
await page.evaluate(()=>setArtFit(document.body.dataset.artFit==='cover'?'contain':'cover'));
await page.waitForFunction(()=>document.querySelector('#layout-preview iframe').contentDocument.body.dataset.artFit===document.body.dataset.artFit);
assert.deepEqual(errors,[]); console.log('PASS layout previews, Settings scroll stability and fixed-window flicks');
}finally{await browser.close()}})();
