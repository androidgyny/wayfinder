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
  for(const [width,height] of [[1097,592],[640,360]])for(const view of ['list','carousel']){
   await page.setViewportSize({width,height});
   await page.evaluate(view=>setSendaiOptions({...sendaiOptions,view}),view);
   await page.waitForTimeout(300);
   const results=await page.evaluate(async()=>{
    let min=Infinity,worst=[],overlaps=0,samples=0;
    const frame=()=>new Promise(r=>requestAnimationFrame(r));
    for(const [key,ms] of [['down',220],['up',220],...Array.from({length:18},(_,i)=>[i<6||i>=12?'down':'up',i<4?110:65]),['up',250]]){
     controller(key);
     const end=performance.now()+ms;
     do{
      const boxes=Array.from(document.querySelectorAll('.sendai-row'),row=>{
       const copy=row.querySelector('.sd-copy').getBoundingClientRect();
       return {id:row.dataset.id,top:copy.top,bottom:copy.bottom};
      }).sort((a,b)=>a.top-b.top);
      samples++;
      for(let i=1;i<boxes.length;i++){
       const gap=boxes[i].top-boxes[i-1].bottom;
       if(gap<0)overlaps++;
       if(gap<min){min=gap;worst=[boxes[i-1],boxes[i]]}
      }
      await frame();
     }while(performance.now()<end);
    }
    return {samples,min,overlaps,worst};
   });
   console.log(view,width,results.samples,'samples, minimum gap',results.min);
   assert.ok(results.min>=2,JSON.stringify(results));
   assert.equal(await page.locator('.sd-scrolling').count(),0);
   assert.equal(await page.locator('.presentation-selected .sd-detail').isVisible(),true);
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await page.evaluate(()=>{controller('down');return !!$('.sd-scrolling')}),false);
   await page.emulateMedia({reducedMotion:'no-preference'});
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
