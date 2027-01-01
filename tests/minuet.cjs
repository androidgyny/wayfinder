const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
 try{
  const page=await browser.newPage({hasTouch:true,viewport:{width:1097,height:592}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="120"><rect width="80" height="120" fill="blue"/></svg>');
   const games=Array.from({length:1200},(_,i)=>({id:'g'+i,title:'Game '+String(i).padStart(4,'0')+(i===14?' A lengthy title'.repeat(12):''),genre:'Group '+i%25,kind:'app',favorite:i%2===0,lastPlayed:i,image:image+'#'+i}));
   window.Portal={view:()=>localStorage.view||'{}',saveView:v=>localStorage.view=v,library:()=>JSON.stringify(games),appsPreferences:()=>'[]',setThemeColor(){},showKeyboard(){},hideKeyboard(){},isDefaultLauncher:()=>true};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  const ready=()=>page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  await ready();
  await page.evaluate(()=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Minuet').values);ulmOpen('all')});
  for(const [width,height,num] of [[1097,592,8],[640,360,5],[480,320,4]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(220);
   await page.evaluate(num=>{
    const check=(ok,label)=>{if(!ok)throw Error(innerWidth+' '+label)};
    const row=()=>$('#grid .ulm-selected'),y=()=>row().getBoundingClientRect().top;
    check(ulmPage===num,'row count '+ulmPage);
    if(innerWidth===1097){
     check(soundScheme==='dial'&&ulmArtwork&&$('#ulm-artwork').value==='on'&&!$('#ulm-preview').hidden,'Minuet defaults');
     check(coverCorners==='rounded'&&parseFloat(getComputedStyle($('#ulm-cover')).borderRadius)>0,'rounded cover by default');
     check(gameImageMatches($('#ulm-cover'),filtered.find(g=>g.id===presentationId)),'selected cover');
     check(!builtinAppearancePresets.some(p=>p.name!=='Minuet'&&p.values.ulmArtwork===true),'other preset defaults');
     setUlmArtwork(false);
    }
    check(!ulmArtwork&&!$('#ulm-cover').hasAttribute('src'),'artwork off');
    ulmSelect(filtered[0].id,true);
    const title=row().querySelector('.ulm-label');
    check(title.offsetWidth<row().offsetWidth&&getComputedStyle(title).backgroundColor!=='rgba(0, 0, 0, 0)','capsule');
    controller('up',true);check(presentationId==='g0','held top');
    controller('up');check(presentationId==='g1199','fresh up');
    controller('down',true);check(presentationId==='g1199','held bottom');
    controller('down');check(presentationId==='g0','fresh down');
    controller('pageDown');check(presentationId==='g'+(num-1),'paging');
    ulmSelect('g14',true);const before=y();
    controller('back');check(ulmLevel==='categories','categories');
    controller('activate');check(presentationId==='g14'&&Math.abs(before-y())<1,'position '+before+' -> '+y());
    check(!$('#art-fit').closest('.settings-row').hidden,'scaling available without persistent artwork');
    controller('right');check(ulmPeek&&!ulmArtwork&&!$('#ulm-preview').hidden,'peek');
    check(getComputedStyle($('#ulm-cover')).objectFit==='cover','temporary cover defaults to Fill');
    for(const fit of ['contain','cover']){
     setArtFit(fit);check(getComputedStyle($('#ulm-cover')).objectFit===fit,'temporary scaling '+fit);
    }
    controller('down');controller('down');window.ulmReleaseDirection();
    check($('#ulm-cover').getAttribute('src')===filtered[16].image,'final art');
    const box=$('#ulm-cover').getBoundingClientRect();
    check(box.width>0&&Math.abs(1.5*box.width-box.height)<1&&box.right<=innerWidth,'2:3 cover');
    controller('back');check(!ulmPeek&&ulmLevel==='games','dismiss');
    controller('search');check(document.activeElement===$('#ulm-search'),'search');
    $('#ulm-search').value='0050';$('#ulm-search').dispatchEvent(new Event('input'));
    check(filtered.length===1,'filter');
    nativeBack();check(presentationId==='g16'&&!query,'search restoration '+presentationId);
    ulmOpen('favorites');check(!$('#grid .favorite-badge')?.offsetWidth,'favorite duplication');
    ulmOpen('all');ulmSelect('g14',true);
   },num);
  }
  await page.waitForTimeout(1050);
  assert.ok(await page.locator('.ulm-running').count(),'long title moves');
  await page.evaluate(()=>controller('down'));
  assert.equal(await page.locator('.ulm-running').count(),0);
  await page.setViewportSize({width:1097,height:592});await page.waitForTimeout(200);
  await page.evaluate(()=>{setUlmLarge(true);persist()});
  assert.equal(await page.evaluate(()=>ulmPage),7);
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>[presentation,ulmLarge,$('#ulm-type').value,ulmArtwork]),['ulm',true,'large',false]);
  assert.deepEqual(errors,[]);console.log('PASS Minuet sizing, wrapping, artwork, search, long titles, restoration');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
