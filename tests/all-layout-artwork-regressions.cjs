const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
 try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
   const dimensions = [[24,24],[128,128],[192,192],[512,512],[800,400],[400,800],[600,900]];
   const library = dimensions.map(([width,height],i) => ({id:'g'+i,title:'Artwork '+i,genre:'Test',favorite:true,lastPlayed:100+i,package:'test.game',image:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#cb4264"/></svg>`)}));
   window.Portal = {view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(library),appsPreferences:()=>'[]',setThemeColor:()=>{}};
  });
  await page.route('**/icon/test.game',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="orange"/></svg>'}));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(() => typeof restoring !== 'undefined' && !restoring);
  const layouts=await page.evaluate(()=>Array.from($('#presentation').options,o=>o.value));
  let checks=0;
  for(const [width,height] of [[1097,592],[800,600],[900,600],[960,600],[1260,540],[640,320],[960,280]]){
   await page.setViewportSize({width,height});
   for(const mode of layouts){
    const count=await page.evaluate(async mode=>{
     document.activeElement.blur();
     query='';genre='';favoritesOnly=false;
     const preset=builtinAppearancePresets.find(p=>p.values.presentation===mode);
     if(preset)applyAppearanceValues(preset.values);
     setPresentation(mode);
     if(mode==='portland')portlandOpen(null);
     if(mode==='taipei')taipeiOpen('all');
     if(mode==='osaka'||mode==='monterey')libraryOpenSection(0);
     if(mode==='cambridge'){cambridgeArtwork=true;cambridgeOpen('all','games');}
     if(mode==='prague')pragueOpen('genre:Test',true);
     if(mode==='vienna')viennaOpen('genre:Test',true);
     if(mode==='ulm'){ulmArtwork=true;ulmOpen('all');}
     if(mode==='ithaca')ithacaOpen('all');
     if(mode==='tacoma'){tacomaPageTo(2);tacomaOpenCategory('Test');}
     if(mode==='seattle')seattleBrowse=true;
     update();
     // Crossfade leaves incoming art hidden while it loads. Measure the
     // displayed cover, even on a cold first render with no previous frame.
     if(mode==='sendai'){
      const cover=$('#sendai-cover');
      if(cover?.hidden)await new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>reject(Error('Sendai preview did not become visible')),3000);
       cover.addEventListener('load',()=>{clearTimeout(timer);resolve()},{once:true});
       cover.addEventListener('error',()=>{clearTimeout(timer);reject(Error('Sendai preview failed'))},{once:true});
      });
     }
     // Cambridge sets its cover dimensions in a ResizeObserver, after the
     // first animation frame. Measure Fit and Fill once the panel has settled.
     if(mode==='cambridge')await new Promise(requestAnimationFrame);
     if(mode==='abbotsford')openGame(filtered[0].id,$('#grid .game'));
     let n=0;
     for(const border of ['none','matte']){
      document.body.dataset.coverBorder=border;
      await new Promise(requestAnimationFrame);
      const images=Array.from(document.images).filter(i=>i.src.startsWith('data:image/svg')&&i.offsetWidth);
      if(!images.length)throw Error(mode+' has no artwork at '+innerWidth);
      const frames=new Map();
      for(const fit of ['cover','contain']){
       setArtFit(fit);
       const sources=[games[0].image,games[4].image];
       if(innerWidth===1097)sources.unshift('icon/test.game');
       for(const src of sources){
        await Promise.all(images.map(i=>{i.loading='eager';i.src=src;return i.decode();}));
        for(const i of images){
         const w=i.clientWidth,h=i.clientHeight,actual=getComputedStyle(i).objectFit;
         const context=[mode,innerWidth,innerHeight,border,fit,i.id||i.parentElement.className,w,h].join(' ');
         if(i.closest('.rc-back')){
          if(actual!=='cover'||w<innerWidth)throw Error(context+' background must fill the screen');
          continue;
         }
         if(actual!==fit)throw Error(context+' got '+actual);
         if(!w||!h||Math.abs(w*1.5-h)>2)throw Error(context+' expected 2:3 image area');
         if(frames.has(i)&&frames.get(i)!==w+'x'+h)throw Error(context+' changed from '+frames.get(i));
         frames.set(i,w+'x'+h);
         n++;
        }
       }
      }
     }
     if(mode==='abbotsford')hideDialog('#sendai-side');
     return n;
    },mode);
    checks+=count;
   }
  }
  assert.deepEqual(errors,[]);
  console.log(layouts.length+' layouts, '+checks+' artwork checks passed');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
