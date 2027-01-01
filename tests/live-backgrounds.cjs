const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   const url='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="red"/></svg>');
   window.Portal={view:()=>localStorage.view||'{}',saveView:v=>localStorage.view=v,backgroundSettings:()=>JSON.stringify({url,name:'Example'}),
    library:()=>JSON.stringify([{id:'g',title:'Example',genre:'Test',image:url,favorite:true,lastPlayed:100}]),appsPreferences:()=>'[]',setThemeColor:()=>{}};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  await page.evaluate(()=>{setPresentation('library');update();setBackgroundDim(0)});
  for(const [id,first] of Object.entries({'sendai-ribbon':'off',backdrop:'flat','taipei-gridBackdrop':'flat','bx-option-colors':'fixed'})){
   const picker=await page.evaluate(id=>{
    const select=document.getElementById(id);
    const values=Array.from(select.options,o=>o.value);
    openControllerChoice(select);
    const groups=Array.from(document.querySelectorAll('#controller-choice-options .choice-heading'),e=>e.textContent);
    const controllerValues=controllerChoice.options.map(o=>o.value);
    closeControllerChoice();
    return {values,groups,controllerValues};
   },id);
   assert.equal(picker.values[0],first);
   assert.equal(new Set(picker.values).size,picker.values.length);
   assert.deepEqual(picker.groups,['Basics','Waves & patterns','Light & weather','Animated scenes']);
   assert.deepEqual(picker.controllerValues,picker.values);
  }
  const keys=await page.evaluate(()=>Object.keys(liveEffects));
  assert.equal(keys.length,12);
  for(const key of keys){
   const first=await page.evaluate(key=>{
    setAtmosphere(key,selectionStyle);
    if($('#backdrop').value!==key||!$('#custom-backdrop').hidden)throw Error(key);
    return $('#live-backdrop').toDataURL();
   },key);
   await page.waitForFunction(first=>$('#live-backdrop').toDataURL()!==first,first,{timeout:3000});
  }
  // Repeated motion holds the current bitmap. A single tap leaves it live.
  await page.evaluate(()=>setAtmosphere('live-orbit',selectionStyle));
  await page.waitForTimeout(240);
  assert.deepEqual(await page.evaluate(async()=>{
   noteBrowseMotion();
   const single=backdropHeld('orbit');
   noteBrowseMotion();
   const start=liveBackdrop.phase,canvas=$('#live-backdrop');
   const burst=backdropHeld('orbit'),snow=backdropHeld('snow');
   for(let n=0;n<4;n++){
    noteBrowseMotion(true);
    await new Promise(requestAnimationFrame)
   }
   return [single,burst,snow,canvas.hidden,start===liveBackdrop.phase]
  }),[false,true,false,false,true]);
  const phase=await page.evaluate(()=>liveBackdrop.phase);
  await page.waitForFunction(phase=>liveBackdrop.phase>phase,phase,{timeout:3000});
  await page.evaluate(()=>{setAtmosphere('live-contours',selectionStyle);persist()});
  await page.reload();
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  assert.equal(await page.evaluate(()=>backdrop),'live-contours');
  await page.evaluate(()=>{$('#settings-dialog').showModal();syncPreviewBackdrop()});
  await page.waitForTimeout(160);
  const frame=()=>page.evaluate(()=>$('#live-backdrop').toDataURL());
  const stopped=await frame();
  await page.waitForTimeout(160);
  assert.ok(stopped===await frame(),'fullscreen animation paused');
  assert.ok(await page.evaluate(()=>!!$('#appearance-preview canvas[data-scene="live-contours"]:not([hidden])')));
  await page.evaluate(()=>$('#settings-dialog').close());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForTimeout(150);
  const still=await frame();await page.waitForTimeout(120);assert.ok(still===await frame());
  await page.evaluate(()=>{
   for(const {value} of $('#presentation').options){
    setPresentation(value);update();
    if($('#live-backdrop').hidden===supportsBackdrop(value))throw Error(value);
   }
   for(const layout of ['sendai','dashboard']){
    setPresentation(layout);update();
    for(const key of ['contours','digital','fireflies']){
     if(layout==='sendai')setSendaiOptions({...sendaiOptions,ribbon:'wall-'+key});
     else setDashboardOptions({...dashboardOptions,colors:'wall-'+key});
     const live=$('#live-backdrop');
     if(live.hidden||live.dataset.scene!==key||!$('#custom-backdrop').hidden||$('#custom-backdrop').hasAttribute('src'))throw Error(layout+' live '+key);
     if(layout==='sendai'?!$('.sendai-wave').hidden:getComputedStyle($('#bx-light')).display!=='none')throw Error('overlap '+key);
     const sample=document.createElement('canvas');
     liveBackdrop.preview(sample,key,0);
     const first=sample.toDataURL();
     liveBackdrop.preview(sample,key,16);
     if(sample.toDataURL()===first)throw Error(key+' repeated the old loop');
    }
    for(const key of Object.keys(builtinBackgrounds).filter(k=>k!=='tidal')){
     if(layout==='sendai')setSendaiOptions({...sendaiOptions,ribbon:'wall-'+key});
     else setDashboardOptions({...dashboardOptions,colors:'wall-'+key});
     if($('#custom-backdrop').hidden||!$('#custom-backdrop').src.endsWith(builtinBackgrounds[key].file))throw Error(layout+key);
     if(layout==='sendai'?!$('.sendai-wave').hidden:getComputedStyle($('#bx-light')).display!=='none')throw Error('overlap '+key);
    }
   }
   const seen=new Set();
   for(const colors of Object.keys(waveEffects)){
    setDashboardOptions({...dashboardOptions,colors});
    if(!$('#custom-backdrop').hidden||getComputedStyle($('#bx-light')).display==='none')throw Error(colors);
    const c=document.createElement('canvas').getContext('2d');
    paintSky(c,colors,1,[20,80,100],'#222');
    seen.add(c.canvas.toDataURL());
   }
   if(seen.size!==4)throw Error('Durango particle rendering');
   setPresentation('taipei');setTaipeiOptions({...taipeiOptions,gridBackdrop:'live-aurora'});
   $('#settings-dialog').showModal();syncPreviewBackdrop();
   if(!$('#taipei-preview-grid canvas[data-scene="live-aurora"]'))throw Error('grid sample');
  });
  assert.deepEqual(errors,[]);
  console.log('Shared effects, persistence, pause, layout isolation, native wallpaper choices and samples passed');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
