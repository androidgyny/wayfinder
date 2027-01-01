const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const categories=['Action & adventure','Action RPGs','Arcade & reflex','Local multiplayer','A very long custom category name that needs to remain readable'];
const art='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="#438b81"/><circle cx="200" cy="220" r="130" fill="#efbc63"/></svg>');
const fixture=Array.from({length:1200},(_,i)=>({id:'p'+i,title:'ABCMXYZ'[i%7]+' Game '+String(i).padStart(4,'0')+(i===0?' with a very long title that should stay within its cover':''),genre:categories[i%categories.length],image:art+'#'+i,package:'test.game',favorite:false}));
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{channel:process.env.BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined)}),args:['--disable-gpu','--no-zygote']}),errors=[];
 try{
 const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(g=>{if(!localStorage.getItem('auditGames'))localStorage.setItem('auditGames',JSON.stringify(g));window.Portal={view:()=>localStorage.getItem('view')||'{}',saveView:v=>localStorage.setItem('view',v),library:()=>localStorage.getItem('auditGames'),sound:()=>{},hideKeyboard:()=>{},setThemeColor:()=>{},appsPreferences:()=>'[]',launch:id=>window.launched=id,favorite:(id,on)=>{let d=JSON.parse(localStorage.getItem('auditGames'));d.find(g=>g.id===id).favorite=on;localStorage.setItem('auditGames',JSON.stringify(d));return '{"ok":true}'}};},fixture);
 await page.goto(require('node:url').pathToFileURL(path.join(root,'index.html')).href);
 await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
 const preset=async name=>{
  await page.evaluate(name=>{
   query='';genre='';favoritesOnly=false;
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name===name).values);
   update();document.body.dataset.input='controller';focusStartupGame()
  },name);
  await page.waitForTimeout(260)
 };
 await preset('Stargazer');
 const keys=(...actions)=>page.evaluate(actions=>actions.forEach(a=>controller(a)),actions);
 const index=()=>page.evaluate(()=>filtered.findIndex(g=>g.id===presentationId));
 assert.equal(await page.locator('.fs-star').count(),6);
 await keys('down','down');assert.equal(await page.evaluate(()=>document.activeElement.id),'fs-wish');
 const old=await index();await keys('activate');
 assert.notEqual(await index(),old);assert.equal(await page.evaluate(()=>window.launched),undefined);
 await page.evaluate(()=>flagstaff.select(0));
 await keys('right','down','pageDown');assert.equal(await index(),10);
 await keys('genreNext','genrePrev');assert.equal(await index(),10);
 await keys('back');assert.equal(await page.locator('#sd-overview.category-left[open]').count(),1);
 await keys('back');
 await page.evaluate(()=>sendaiOptionsPanel('game'));
 assert.equal(await page.locator('#sendai-side.options-left[open]').count(),1);
 await keys('back');
 await page.evaluate(()=>flagstaff.select(0));
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:215}]:[]});
 await touch('touchStart',630);
 for(let x=585;x>=90;x-=45)await touch('touchMove',x);
 await touch('touchEnd');await page.waitForTimeout(700);
 assert.ok(await index()>=6,'Swipe changes chart');
 assert.equal(await page.locator('.flagstaff-shelf').count(),1);
 await page.locator('.fs-caption').nth(1).tap();
 assert.equal((await index())%6,1);
 await page.locator('#fs-play').tap();
 assert.equal(await page.evaluate(()=>window.launched===presentationId),true);
 for(const [width,height] of [[568,320],[640,360],[1097,592],[1024,768]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(150);
  await page.evaluate(()=>{
   const r=$('#grid').getBoundingClientRect(),a=$('#fs-cover').getBoundingClientRect();
   if(Math.abs(a.width*1.5-a.height)>1)throw Error('Portrait ratio');
   for(let i=0;i<42;i+=6){
    flagstaff.select(i);
    for(const n of document.querySelectorAll('.fs-caption')){
     const b=n.getBoundingClientRect();
     if(b.top<r.top-1||b.bottom>r.bottom+1||b.left<r.left-1||b.right>r.right+1)throw Error('Label outside chart at '+innerWidth)
    }
   }
  })
 }
 await page.evaluate(()=>{flagstaff.setSky('aurora');persist()});
 await page.reload();await page.waitForFunction(()=>!restoring);
 assert.deepEqual(await page.evaluate(()=>[presentation,flagstaff.sky]),['flagstaff','aurora']);
 assert.deepEqual(errors,[]);
 console.log('PASS Flagstaff charts, Wish, menus, swipes, selection, artwork and saved sky')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
