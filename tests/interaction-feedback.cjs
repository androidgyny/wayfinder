const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#a85555"/></svg>');
   const games=Array.from({length:1200},(_,i)=>({id:'g'+i,title:'Study '+String(i).padStart(4,'0'),genre:'Study',image,package:'test.study'}));
   window.cues=[];
   window.Portal={library:()=>JSON.stringify(games),view:()=>localStorage.getItem('view')||'{}',saveView:v=>localStorage.setItem('view',v),
    appsPreferences:()=>'[]',setThemeColor:()=>{},sound:v=>cues.push(v),favorite:()=>JSON.stringify({ok:!window.failSave})};
  });
  const load=async()=>{await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)};
  await load();

  const layouts=await page.evaluate(()=>Array.from($('#presentation').options,o=>o.value));
  for(const mode of [...layouts,'dashboard-library']){
   await page.evaluate(variant=>{
     const mode=variant==='dashboard-library'?'dashboard':variant;
     document.activeElement.blur();
     query='';genre='';favoritesOnly=false;
     const preset=builtinAppearancePresets.find(p=>p.values.presentation===mode);
     if(preset)applyAppearanceValues(preset.values);
     setPresentation(mode);
     if(variant==='dashboard-library')boxerView(false);
     if(mode==='portland')portlandOpen(null);
     if(mode==='taipei')taipeiOpen('all');
     if(mode==='osaka'||mode==='monterey')libraryOpenSection(0);
     if(mode==='cambridge'){cambridgeArtwork=true;cambridgeOpen('all','games');}
     if(mode==='prague')pragueOpen('genre:Study',true);
     if(mode==='vienna')viennaOpen('genre:Study',true);
     if(mode==='ulm'){ulmArtwork=true;ulmOpen('all');}
     if(mode==='ithaca')ithacaOpen('all');
     if(mode==='tacoma'){tacomaPageTo(2);tacomaOpenCategory('Study');}
     if(mode==='seattle')seattleBrowse=true;
     update();

     controllerFocus($('#grid .presentation-selected')||$('#grid .game'),true);
     window.marks=[];
     window.observer?.disconnect();
     window.observer=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)
      if(n.classList?.contains('arrival-mark')||n.classList?.contains('recent-polish-layer'))marks.push(n.className)});
     observer.observe($('#grid'),{subtree:true,childList:true});
     const horizontal=variant==='dashboard'||['flagstaff','monterey','osaka','tokyo','library','kyoto','cupertino','venice','vienna','seattle','florence','rochester','cannes'].includes(mode);
     for(let i=0;i<3;i++)controller(horizontal?'right':'down');
   },mode);
   await page.waitForTimeout(350);
   const state=await page.evaluate(()=>{
    const row=presentation==='dashboard'&&boxer.home?$('#bx-games .chosen'):document.activeElement.closest('.game')||$('#grid .game.presentation-selected')||$('#grid .game');
    if(!row)return null;
    const r=row.getBoundingClientRect();
    row.dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true,isPrimary:true,pointerId:3}));
    const presses=row.getAnimations({subtree:true}).filter(a=>a.id==='layout-press');
    const face=presses[0]?.effect.target;
    const check={inner:face!==row,held:presses[0]?.playState,count:presses.length,
     stable:JSON.stringify(r)===JSON.stringify(row.getBoundingClientRect()),visible:!!(face?.offsetWidth&&face.offsetHeight&&getComputedStyle(face).visibility!=='hidden'),marks};
    row.dispatchEvent(new PointerEvent('pointercancel',{button:0,bubbles:true,isPrimary:true,pointerId:3}));
    check.clean=!row.getAnimations({subtree:true}).some(a=>a.id==='layout-press');
    return check;
   });
   assert.deepEqual(state,{inner:true,held:'paused',count:1,stable:true,visible:true,marks:[],clean:true},mode+' responds once without shifting its hit area or flashing');
  }
  console.log(layouts.length+' layouts passed press and selection checks');
  for(const layout of ['sedona','bath','taipei']){
   await page.evaluate(mode=>{
    query='';genre='';favoritesOnly=false;
    applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===mode).values);
    if(mode==='taipei')taipeiOpen('all');
    window[mode+'Select'](3,true);cues.length=0;marks.length=0;
   },layout);
   const row=page.locator('#grid .game.presentation-selected').first();
   // Bath's paper uses SVG turbulence. Isolate the row from the texture
   // behind it, keeping the actual marker, text, icons and their animations.
   const paper=layout==='bath'?await page.addStyleTag({content:'body[data-presentation=bath] #main{background-image:none!important}'}):null;
   try{
    await row.evaluate(async node=>{
     node.getBoundingClientRect();
     await document.fonts.ready;
     await Promise.allSettled(node.closest('#grid').getAnimations().map(a=>a.finished));
    });
    const bounds=await row.boundingBox(),first=await row.screenshot();
    await page.waitForTimeout(175);
    assert.deepEqual(await row.boundingBox(),bounds,layout+' selection bounds stay fixed');
    assert.ok(first.equals(await row.screenshot()),layout+' selection stays still');
   }finally{if(paper)await paper.evaluate(n=>n.remove())}
   await page.evaluate(()=>{controller('favorite')});
   const saved=layout==='sedona'?'detent-select':await page.evaluate(()=>schemeCue('select')||'saved');
   assert.deepEqual(await page.evaluate(()=>cues.filter(s=>['saved','removed'].includes(s)||/-(select|back)$/.test(s))),[saved],layout+' emits one save cue');
   assert.ok(await page.evaluate(()=>document.getAnimations().some(a=>a.id==='favorite-stamp')),layout+' saved star');
   await page.evaluate(()=>{controller('favorite');controller('search');nativeBack()});
   await page.waitForTimeout(330);assert.deepEqual(await page.evaluate(()=>marks),[]);
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.evaluate(()=>{controller('favorite')});
   assert.ok(await page.evaluate(()=>!document.getAnimations().some(a=>a.id==='favorite-stamp')));
   await page.evaluate(()=>controller('favorite'));
   await page.emulateMedia({reducedMotion:'no-preference'});
  }
  await page.evaluate(()=>{setPresentation('sedona');setSoundScheme('standard');sedonaSelect(0);cues.length=0;window.failSave=true});
  const fav=page.locator('#sedona-favorite'),box=await fav.boundingBox();
  await page.mouse.move(box.x+10,box.y+10);await page.mouse.down();await page.waitForTimeout(480);
  assert.ok(await fav.evaluate(b=>b.querySelector('b').getAnimations().some(a=>a.playState==='paused')));
  await page.mouse.move(1,1);await page.mouse.up();
  assert.equal(await fav.evaluate(b=>b.getAnimations({subtree:true}).length),0);
  await fav.tap();assert.deepEqual(await page.evaluate(()=>cues),[],'no save cue on failure');
  await page.evaluate(()=>{window.failSave=false;cues.length=0});
  await fav.tap();assert.deepEqual(await page.evaluate(()=>cues),['saved']);
  await page.evaluate(()=>{interactionKey('favorite','0/109',true);controller('favorite')});
  await page.waitForTimeout(350);
  assert.equal(await fav.evaluate(b=>b.querySelector('b').getAnimations()[0]?.playState),'paused');
  await page.evaluate(()=>interactionKey('favorite','0/109',false));
  await page.waitForTimeout(240);
  assert.equal(await fav.evaluate(b=>b.getAnimations({subtree:true}).length),0);
  await page.evaluate(()=>{$('#interaction-enabled').click();persist()});
  await page.reload();await page.waitForFunction(()=>!restoring);
  assert.deepEqual(await page.evaluate(()=>$('#interaction-enabled').checked),false);
  assert.deepEqual(errors,[]);console.log('Press, cancel, favorite, and preference checks passed');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});