// Exercise delayed image requests across all browsing layouts. A shared
// data URI would let every row reuse the first cover's decoded pixels.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const root=path.resolve(__dirname,'../app/src/main/assets/www');
  await page.route('http://wayfinder.test/**',async route=>{
   const name=decodeURIComponent(new URL(route.request().url()).pathname.slice(1));
   if(!path.resolve(root,name).startsWith(root+path.sep))return route.abort();
   if(!name.startsWith('user/'))return route.fulfill({path:path.join(root,name)});
   const index=Number(name.slice(5,-4));
   await new Promise(done=>setTimeout(done,10+index%4*10));
   await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="'+(100+index)+'" height="150"><rect width="100%" height="100%" fill="teal"/></svg>'});
  });
  await page.addInitScript(()=>{
   const games=Array.from({length:1200},(_,i)=>({id:String(i),title:'Title '+String(i).padStart(4,'0'),
    genre:'Group '+String(Math.floor(i/75)).padStart(2,'0'),favorite:i%31===0,lastPlayed:i<30?Date.now()-i*10000:0,image:'user/'+i+'.svg'}));
   window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(games),setThemeColor:()=>{},appsPreferences:()=>'[]'};
  });
  await page.goto('http://wayfinder.test/index.html');
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);

  const layouts=await page.evaluate(()=>Array.from($('#presentation').options,o=>o.value));
  for(const variant of [...layouts,'hongkong-grid','hongkong-carousel','tacoma-recent']){
   const mode=variant.split('-')[0];
   await page.evaluate(variant=>{
    const mode=variant.split('-')[0];
    document.activeElement?.blur();query='';genre='';favoritesOnly=false;
    applyAppearanceValues({...builtinAppearancePresets.find(p=>p.values.presentation===mode)?.values,presentation:mode,cambridgeArtwork:true,ulmArtwork:true,backdrop:'flat'});
    if(variant.startsWith('hongkong-'))setHongKongOptions(variant.slice(9),'dark');
    if(variant==='tacoma-recent')tacomaPageTo(1);
    if(mode==='ithaca')ithacaOpen('all');if(mode==='cambridge')cambridgeOpen('all','games');
    if(mode==='prague')pragueOpen('genre:Group 00',true);if(mode==='vienna')viennaOpen('genre:Group 00',true);
    if(mode==='ulm')ulmOpen('all');if(mode==='seattle')seattleBrowse=true;
    if(mode==='osaka'||mode==='monterey')libraryOpenSection(0);
    if(mode==='portland')portlandOpen(null);if(mode==='taipei')taipeiOpen('all');
    update();focusStartupGame();document.body.dataset.input='controller';
   },variant);
   await page.evaluate(async mode=>{
    const horizontal=['flagstaff','monterey','osaka','tokyo','kyoto','cupertino','venice','vienna','seattle','prague','cannes','tacoma','bend','florence','rochester','taipei','portland','dashboard','library','berlin','copenhagen'].includes(mode)||mode==='hongkong'&&hongkongView!=='list';
    const forward=horizontal?'right':'down',back=horizontal?'left':'up';
    for(const action of [forward,back])for(let i=0;i<12;i++){
     controller(action);
     if(i%4===3)await new Promise(requestAnimationFrame);
    }
   },mode);
   if(mode==='abbotsford'){
    await page.evaluate(()=>openGame(presentationId,document.querySelector('#grid .presentation-selected')));
    await page.waitForFunction(()=>[...document.querySelectorAll('#option-cover img')].some(im=>im.offsetWidth&&im.complete&&im.naturalWidth>0));
    await page.evaluate(()=>nativeBack());
    continue;
   }
   const stats=await page.evaluate(async()=>{
    const deadline=performance.now()+8000;
    const pause=t=>new Promise(resolve=>setTimeout(resolve,t));
    await pause(320);
    while(true){
     const visible=Array.from(document.querySelectorAll('img[src^="user/"]')).filter(im=>{
      const r=im.getBoundingClientRect();if(!r.width||!r.height||im.closest('dialog')||im.hidden)return false;
      let top=0,left=0,bottom=innerHeight,right=innerWidth;
      // Body overflow propagates to the viewport above a fixed-position stage.
      for(let p=im.parentElement;p&&p!==document.body;p=p.parentElement){
       const s=getComputedStyle(p);if(s.visibility==='hidden'||s.opacity==='0')return false;
       if(s.overflow==='visible')continue;
       const b=p.getBoundingClientRect();
       top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom);left=Math.max(left,b.left);right=Math.min(right,b.right);
      }
      return Math.min(right,r.right)-Math.max(left,r.left)>2&&Math.min(bottom,r.bottom)-Math.max(top,r.top)>2;
     });
     const missing=visible.filter(im=>!im.complete||!im.naturalWidth||im.naturalWidth!==100+Number(im.getAttribute('src').slice(5,-4)));
     if(visible.length&&!missing.length||performance.now()>deadline)return {visible:visible.length,lazy:visible.filter(im=>im.loading==='lazy').length,missing:missing.length,mounted:document.querySelectorAll('#grid .game').length};
     await pause(100);
    }
   });
   console.log(variant,stats.visible,stats.lazy,stats.missing,stats.mounted);
   assert.ok(stats.visible>0,variant+' must exercise visible artwork');
   assert.equal(stats.missing,0,variant);
   if(['prague','berlin','cannes','copenhagen','dashboard','portland','taipei'].includes(mode)){
    assert.equal(stats.lazy,0,variant+' must load bounded cards when mounted');
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});