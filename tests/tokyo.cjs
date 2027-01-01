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
  await page.emulateMedia({reducedMotion:'reduce'});
  const run=(...keys)=>page.evaluate(keys=>keys.forEach(k=>controller(k)),keys);
  const selected=()=>page.evaluate(()=>presentationId);
  const initial=await page.evaluate(()=>{
   $('#appearance-presets').value='Duality';applyAppearancePreset();
   return [presentation,tokyoOptions.arrangement,backdrop,filtered.length,fullscreenTest];
  });
  assert.deepEqual(initial,['tokyo','marquee','afterglow',1200,true]);
  await run('right','right','right','right');
  const saved=await selected();
  await run('genreNext');
  assert.equal(await page.evaluate(()=>filtered.length),120);
  await run('right','genreNext');
  assert.deepEqual(await page.evaluate(()=>[tokyoRecent,filtered.length,libraryOrder()]),[true,20,'recent']);
  await run('down','down');
  assert.equal(await page.locator('.tk-cards button').count(),2);
  await run('back','genrePrev','genrePrev');
  assert.equal(await selected(),saved);
  await run('down','down');
  assert.equal(await page.locator('.tk-cards button').count(),3);
  await run('right','activate');
  assert.notEqual(await selected(),saved);
  assert.equal(await page.evaluate(()=>!!window.launched),false);
  await run('up','activate');
  assert.equal(await page.evaluate(()=>topDialog()?.id),'sd-overview');
  await run('back');
  await page.locator('.tk-rail button:not(.sel)').nth(2).tap({timeout:3000});
  assert.equal(await page.evaluate(()=>!!window.launched),false);
  await page.locator('.tk-more').tap({timeout:3000});
  assert.equal(await page.evaluate(()=>topDialog()?.id),'sendai-side');
  await run('back');
  await page.evaluate(()=>{
   tokyoSelect(1199);
   for(let i=0;i<100;i++)controller('left');
   if($('#grid').querySelectorAll('.game').length>13||tokyo.index!==1099)throw Error('windowing');
   games[1099].title='A game with an unusually long title that should fit in exactly two lines even beside a large portrait cover';
   renderTokyo();
  });
  for(const [width,height] of [[1097,617],[854,480],[960,720],[1280,720]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>tokyoSize());
   const problems=await page.evaluate(()=>{
    const issues=[];
    for(const arrangement of ['marquee','horizon'])for(const enlargement of ['small','normal','large']){
     setTokyoOptions({...tokyoOptions,arrangement,enlargement},afterglowOptions);renderTokyo();
     const r=s=>tk(s).getBoundingClientRect();
     const art=r('.sel'),label=r('.tk-genre'),title=r('h1'),actions=r('.tk-actions');
     if(Math.abs(art.width/art.height-2/3)>.001||art.bottom>r('footer').top-5||art.bottom+9>r('.tk-rail').bottom||
      (arrangement==='horizon'&&art.bottom+5>=label.top)||actions.bottom>=r('footer').top||
      title.bottom+1>=actions.top||art.left<6)issues.push([arrangement,enlargement,art.bottom,label.top,actions.bottom]);
    }
    return issues;
   });
   assert.deepEqual(problems,[],width+' geometry '+JSON.stringify(problems));
  }
  await page.evaluate(()=>{
   showDialog('#settings-dialog');selectSettingsSection('appearance');
   $('#tokyo-ring').value='pulse';$('#tokyo-ring').onchange();
   $('#afterglow-source').value='fixed';$('#afterglow-source').onchange();
  });
  await page.waitForFunction(()=>document.querySelector('#layout-preview iframe')?.contentDocument.querySelector('.tk-screen.compact .sel'));
  await page.evaluate(()=>{
   hideDialog('#settings-dialog');persist();
  });
  const prior=await selected();
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>[presentation,tokyoOptions.arrangement,tokyoOptions.ring,afterglowOptions.source,presentationId]),['tokyo','horizon','pulse','fixed',prior]);
  await run('search');
  await page.fill('#search','zzzzzzz');
  await page.waitForSelector('.search-empty',{timeout:3000});
  await page.fill('#search','Game 0488');
  await page.waitForFunction(()=>filtered.length===1);
  assert.equal(await page.locator('.tk-down').isVisible(),false);
  await page.evaluate(()=>{galleryBack();tokyoOpen(librarySections().list[2]);persist()});
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>[tokyoRecent,filtered.length]),[true,20]);
  await page.evaluate(()=>{
   setPresentation('library');if(!$('.topbar #sendai-status')||!$('.afterglow:not([hidden])'))throw Error('layout exit');
   setPresentation('tokyo');tokyoSelect(8);
   showDialog('#settings-dialog');$('#appearance-presets').value='Crossfade';auditionAppearancePreset();
   finishAppearanceAudition(false);
   if(presentation!=='tokyo'||tokyo.index!==8)throw Error('preview rollback');
   hideDialog('#settings-dialog');
   games=[];rebuildGenres();update();
   if(!$('.tk-empty')||$('.tk-empty').hidden)throw Error('empty');
  });
  assert.deepEqual(errors,[]);
  console.log('Tokyo passed navigation, Discover, touch, geometry, presets, search, empty state and reload.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
