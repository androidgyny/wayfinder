/* Run with Node and Playwright installed; BROWSER_CHANNEL defaults to msedge.
   Uses a synthetic library and images. No device or personal files are required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const fixture={id:'audit',title:'Audit & Cover',genre:'Puzzles',kind:'app',package:'test.audit',image:'audit-image.svg',favorite:true,lastPlayed:123};
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#357a62"/></svg>';
(async()=>{
 const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname.includes('audit-image')||pathname.startsWith('/icon/')||pathname.startsWith('/app-icon/')||pathname.startsWith('/art-icon/')){res.setHeader('Content-Type','image/svg+xml');res.end(svg);return;}
 if(pathname==='/games.js'){res.setHeader('Content-Type','application/javascript');res.end('window.GAMES='+JSON.stringify([fixture]));return;}
 const file=path.join(root,pathname==='/'?'index.html':pathname);try{res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.ttf')?'font/ttf':'text/html');res.end(fs.readFileSync(file));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 const page=await browser.newPage({hasTouch:true,viewport:{width:1097,height:700}}),errors=[],passed=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
 await page.addInitScript(fixture=>{window.auditDb=[fixture];window.calls={search:[],download:[],save:[],browser:[],files:[]};window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(auditDb),sound:()=>{},setThemeColor:()=>{},appsPreferences:()=>'[]',showKeyboard:()=>{},artworkSearch:(...a)=>calls.search.push(a),artworkDownload:(...a)=>calls.download.push(a),artworkSave:(...a)=>calls.save.push(a),openArtworkBrowser:(...a)=>calls.browser.push(a),chooseCover:(...a)=>calls.files.push(a)};},fixture);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof editGame==='function');



 await page.evaluate(()=>{drawerCatalog=Array.from({length:80},(_,i)=>({package:'test.app'+i,title:'A long application title '+i}));drawerPreferences=drawerCatalog.slice(0,8).map((a,i)=>({package:a.package,pinned:true,order:i}));native.appsPreferences=()=>JSON.stringify(drawerPreferences);openApps()});


 // 105 apps at the Portal width leave one full row and one app on the end.
 await page.setViewportSize({width:1097,height:592});
 // A vertical swipe on a pin must scroll a long shelf without changing its order.
 await page.evaluate(()=>{
  window.initialPins=drawerPreferences;
  drawerPreferences=drawerCatalog.map((a,i)=>({package:a.package,pinned:true,order:i}));
  window.moves=[];native.reorderApps=ids=>{moves.push(JSON.parse(ids));return '{"ok":true}'};
  drawerView='pinned';renderDrawer();
 });
 await page.waitForSelector('#apps-drawer.has-pages #drawer-grid.pins-draggable .drawer-app');
 const cdp=await page.context().newCDPSession(page);
 async function dragPin(from,to){
  const [start,end]=await page.evaluate(pair=>pair.map(i=>{
   const b=drawerCards[i].getBoundingClientRect();
   return [b.x+b.width/2,b.y+b.height/2];
  }),[from,to]);
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  await touch('touchStart',...start);
  for(let i=1;i<=14;i++)await touch('touchMove',...start.map((s,j)=>s+(end[j]-s)*i/14));
  await touch('touchEnd');
 }
 await page.evaluate(()=>$('#drawer-grid').addEventListener('scrollend',()=>window.swipeSettled=true,{once:true}));
 await dragPin(18,2);
 await page.waitForFunction(()=>window.swipeSettled&&$('#drawer-grid').scrollTop>40);
 assert.equal(await page.evaluate(()=>moves.length),0);
 await page.evaluate(()=>$('#drawer-grid').scrollTo({top:0,behavior:'instant'}));
 await page.waitForFunction(()=>$('#drawer-grid').scrollTop===0);
 await dragPin(2,5);
 assert.deepEqual(await page.evaluate(()=>[moves.length,moves[0]?.[5],!!pinDrag,topDialog()?.id]),[1,'test.app2',false,'apps-drawer']);
 await cdp.detach();
 await page.evaluate(()=>{drawerPreferences=initialPins;drawerView='home';renderDrawer()});
 const pathThroughGrid=await page.evaluate(()=>{
  const old=drawerCatalog;
  drawerCatalog=Array.from({length:105},(_,i)=>({package:'grid.'+i,title:'Test '+String(i).padStart(3,'0')}));
  drawerView='other';renderDrawer();
  const path=[];
  function move(action){
   controller(action);
   path.push(document.activeElement.dataset.package||document.activeElement.dataset.drawerView||document.activeElement.id);
  }
  controllerFocus(document.querySelectorAll('#drawer-grid .drawer-app')[98]);
  move('up');move('down');move('down');move('up');move('up');
  for(let i=0;i<11;i++)move('up');
  move('up');move('down');
  drawerCatalog=old;drawerView='home';renderDrawer();
  return path;
 });
 assert.deepEqual(pathThroughGrid,['grid.90','grid.98','grid.104','grid.98','grid.90','grid.82','grid.74','grid.66','grid.58','grid.50','grid.42','grid.34','grid.26','grid.18','grid.10','grid.2','other','grid.2']);

 const triggerResults=await page.evaluate(async()=>{
  const old=drawerCatalog,steps=[];
  drawerCatalog=Array.from({length:99},(_,i)=>({package:'letter.'+i,title:(i<49?'Alpha':i<96?'Écho':'Zulu')+' '+i}));
  drawerView='other';renderDrawer();controllerFocus($('#drawer-grid .drawer-app'));
  const badge=$('#drawer-jump-badge');
  const snapshot=()=>[document.activeElement.dataset.package,badge.textContent];
  async function hold(direction){
   pageTrigger(direction,true);
   await new Promise(r=>setTimeout(r,510));
   steps.push(snapshot());pageTrigger(direction,false);
   if(!badge.textContent)throw Error('Jump feedback disappeared on release');
   const limit=performance.now()+1000;
   while(badge.textContent&&performance.now()<limit)await new Promise(requestAnimationFrame);
   steps.push(snapshot());
  }
  await hold(1);await hold(-1);
  pageTrigger(1,true);pageTrigger(1,false);steps.push(snapshot());
  drawerView='home';drawerSection='tools';renderDrawer();controllerFocus($('#drawer-grid .drawer-app'));
  await hold(1);
  drawerSection='';drawerView='pinned';renderDrawer();steps.push(drawerHoldsEnabled());
  drawerView='recent';renderDrawer();steps.push(drawerHoldsEnabled());
  drawerCatalog=old;drawerView='home';renderDrawer();
  return steps;
 });
 assert.deepEqual(triggerResults,[['letter.49','E'],['letter.49',''],['letter.0','A'],['letter.0',''],['letter.32',''],['letter.49','E'],['letter.49',''],false,false]);

 const groups=await page.evaluate(()=>{
  const old=drawerCatalog,checks=[];
  for(const count of [5,20,65]){
   drawerCatalog=Array.from({length:count},(_,i)=>({package:'test.app'+i,title:'System tool '+i}));
   drawerView='home';drawerSection='system';renderDrawer();
   const grid=$('#drawer-grid'),r=grid.getBoundingClientRect();
   const cards=[...grid.querySelectorAll('.drawer-app')],a=cards[0].getBoundingClientRect(),b=cards[Math.min(cards.length-1,drawerMetrics().rows*drawerColumns(cards)-1)].getBoundingClientRect();
   checks.push([drawerColumns(cards),Math.abs(a.top-r.top-(r.bottom-b.bottom))<2,grid.scrollHeight>grid.clientHeight]);
  }
  drawerCatalog=old;drawerSection='';
  return checks;
 });
 assert.deepEqual(groups,[[5,true,false],[10,true,false],[10,true,true]],'center short categories and show two complete rows before scrolling');
 const stationary=await page.evaluate(()=>{
  const old=drawerCatalog;
  drawerCatalog=Array.from({length:1205},(_,i)=>({package:'paging.'+i,title:'Utility '+i}));
  drawerView='all';renderDrawer();controllerFocus($('#drawer-grid .drawer-app'));
  const grid=$('#drawer-grid'),drawer=$('#apps-drawer');
  const positions=()=>['#drawer-search','#drawer-tabs','.apps-controller-hints'].map(s=>$(s).getBoundingClientRect().top);
  const original=positions();
  const rect=grid.getBoundingClientRect(),tiles=[...grid.querySelectorAll('.drawer-app')];
  if(tiles[31].getBoundingClientRect().bottom>rect.bottom||tiles.length!==1205||document.querySelector('#apps-drawer .drawer-pages'))throw Error('Expected four complete rows in a continuous grid');
  let drift=false,scrolled=false;
  const check=()=>{if(drawer.scrollTop||positions().some((v,i)=>v!==original[i]))drift=true;if(grid.scrollTop>0)scrolled=true};
  for(let i=0;i<20;i++){controller('down');check();const stride=grid.firstElementChild.offsetHeight+parseFloat(getComputedStyle(grid).rowGap);if(grid.scrollTop%stride!==0)drift=true}
  for(let i=0;i<10;i++){controller('up');check()}
  controllerFocus(tiles[2]);grid.scrollTop=0;
  controller('pageDown');check();
  if(document.activeElement!==tiles[34]||grid.scrollTop!==(tiles[32].parentElement.offsetTop-tiles[0].parentElement.offsetTop))throw Error('Trigger should scroll a full screen and preserve column');
  const outer=$('#apps-drawer');
  outer.style.height=(outer.offsetHeight-4)+'px';sizeDrawerGrid();
  if(Math.abs(tiles[34].parentElement.getBoundingClientRect().top-grid.getBoundingClientRect().top-8)>1)throw Error('Inset changes should preserve the top row');
  outer.style.height='';sizeDrawerGrid();
  controller('pageUp');check();
  if(document.activeElement!==tiles[2]||grid.scrollTop!==0)throw Error('Reverse trigger should return to the starting app');
  for(let i=0;i<40;i++){controller('pageDown');check()}
  const last=tiles.indexOf(document.activeElement);
  controller('pageUp');check();
  drawerCatalog=old;drawerView='home';renderDrawer();
  return {drift,scrolled,last};
 });
 assert.deepEqual(stationary,{drift:false,scrolled:true,last:1202},'search, tabs and hints stay fixed through the final row');
 // Controller input after a touch scroll must never act on a hidden app.
 await page.evaluate(()=>{
  drawerView='all';renderDrawer();
  native.launchApp=pkg=>window.testLaunch=pkg;
  controllerFocus(drawerCards[0]);
 });
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 const mixed=await page.evaluate(()=>{
  const grid=$('#drawer-grid'),visible=()=>{
   const a=document.activeElement.getBoundingClientRect(),r=grid.getBoundingClientRect();
   return !!document.activeElement.closest('#drawer-grid')&&a.top>=r.top-1&&a.bottom<=r.bottom+1;
  };
  const results=[];
  for(const action of ['activate','edit']){
   controllerFocus(drawerCards[0]);grid.scrollTop=grid.scrollHeight;
   controller(action);
   results.push(!window.testLaunch&&topDialog().id==='apps-drawer'&&visible());
  }
  controller('edit');
  const pkg=appearanceDraft.package;
  $('#appearance-name').value='A first renamed app';
  $('#app-appearance-form').requestSubmit();
  results.push(document.activeElement.dataset.package===pkg&&visible());
  return results;
 });
 assert.deepEqual(mixed,[true,true,true],'a hidden tile cannot launch or edit, and a renamed tile stays visible');
 await page.evaluate(()=>controllerFocus(drawerCards[49]));
 await page.setViewportSize({width:640,height:360});
 await page.waitForFunction(()=>{
  const b=document.activeElement,r=b.getBoundingClientRect(),g=$('#drawer-grid').getBoundingClientRect();
  return b===drawerCards[49]&&r.top>=g.top&&r.bottom<=g.bottom;
 });
 await page.evaluate(()=>{controller('search');wayfinderKeyboardChanged(true)});
 await page.fill('#drawer-search','long');
 for(const [width,height] of [[1097,320],[1097,220],[640,180],[640,160],[480,260]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  assert.ok(await page.evaluate(()=>{
   const s=$('#drawer-search').getBoundingClientRect(),g=$('#drawer-grid').getBoundingClientRect(),b=drawerCards[0].getBoundingClientRect();
   return s.top>=0&&s.bottom<=g.top&&b.top>=g.top-1&&b.bottom<=g.bottom+1&&g.bottom<=innerHeight;
  }),'Apps field and full first result at '+width+'x'+height);
 }
 await page.evaluate(()=>{wayfinderKeyboardChanged(false);nativeBack();drawerView='home';drawerSection='';renderDrawer()});
 await page.setViewportSize({width:1097,height:592});
 const sizes=[{width:1097,height:592},{width:640,height:360},{width:800,height:600},{width:960,height:600},{width:900,height:600},{width:1280,height:549},{width:960,height:540},{width:720,height:480},{width:600,height:800},{width:1024,height:438}];
 const checkFocus=async(selector,index=0)=>{
 await page.evaluate(({selector,index})=>controllerFocus([...document.querySelectorAll(selector)].at(index)),{selector,index});
 const result=await page.evaluate(()=>{const b=document.activeElement,r=b.getBoundingClientRect(),s=getComputedStyle(b),ring=parseFloat(s.outlineWidth)+Math.max(0,parseFloat(s.outlineOffset)),ancestors=[];for(let p=b.parentElement;p;p=p.parentElement){const c=getComputedStyle(p);if(/auto|scroll|hidden/.test(c.overflowY)&&p.clientHeight){const g=p.getBoundingClientRect();ancestors.push({tag:p.id||p.className,top:r.top-ring>=g.top+p.clientTop-1,bottom:r.bottom+ring<=g.top+p.clientTop+p.clientHeight+1})}}return {ancestors,screen:r.top-ring>=0&&r.bottom+ring<=innerHeight}});
 assert.ok(result.screen&&result.ancestors.every(a=>a.top&&a.bottom),JSON.stringify({selector,index,result}));
 };
 for(const size of sizes){
 await page.setViewportSize(size);
 await page.evaluate(()=>{customAppSections=Array.from({length:20},(_,i)=>({id:'custom_a'+i,name:'Emulation and a long custom category '+i,note:'Imitation is the sincerest form of flattery',icon:'puzzle-piece'}));appSections=[...builtInAppSections,...customAppSections];drawerView='home';drawerSection='';renderDrawer()});
 for(const selector of ['#manage-app-sections','#android-settings']){await checkFocus(selector);assert.ok(await page.evaluate(()=>{const r=document.activeElement.getBoundingClientRect();return r.bottom+7<=$('#drawer-search').getBoundingClientRect().top}),'header focus clears search field');}
 for(const index of [0,12,-1])await checkFocus('#app-sections button',index);
 for(const index of [0,-1])await checkFocus('#app-dock .drawer-app',index);
 assert.ok(await page.evaluate(()=>$('#app-dock').getBoundingClientRect().bottom<=$('.apps-controller-hints').getBoundingClientRect().top+1),'dock and hints do not overlap');
 for(const section of ['tools','custom_a19']){
 await page.evaluate(section=>{drawerSection=section;renderDrawer()},section);
 await checkFocus('#app-sections button',-1);
 if(section==='tools'){
  const drift=await page.evaluate(()=>{
   const first=$('#drawer-grid .drawer-app'),grid=$('#drawer-grid');
   controllerFocus(first);
   const top=()=>document.activeElement.querySelector('img').getBoundingClientRect().top;
   const start=top(),scroll=grid.scrollTop;
   for(let i=0;i<24;i++){
    appsController(i%2?'left':'right');
    if((document.activeElement===first)!==(i%2===1)||Math.abs(top()-start)>.01||grid.scrollTop!==scroll)return {i,start,end:top(),scroll,now:grid.scrollTop};
   }
   return null;
  });
  assert.equal(drift,null,JSON.stringify({size,drift}));
 }
 if(section==='tools')for(const index of [0,8,40,-1,0]){await checkFocus('#drawer-grid .drawer-app',index);}
 assert.ok(await page.evaluate(()=>$('#drawer-grid').getBoundingClientRect().bottom<=$('#app-dock').getBoundingClientRect().top+1),'open category stays above dock');
 }
 for(const view of ['all','other','pinned','recent']){
 await page.evaluate(view=>{drawerView=view;drawerSection='';renderDrawer()},view);
 if(await page.locator('#drawer-grid .drawer-app').count())for(const index of [0,-1])await checkFocus('#drawer-grid .drawer-app',index);
 }
 await page.evaluate(()=>{drawerView='home';$('#drawer-search').value='No matching app';renderDrawer()});
 assert.ok(await page.locator('#drawer-status').isVisible());
 await page.evaluate(()=>{$('#drawer-search').value='';renderDrawer();$('#manage-app-sections').click()});
 await checkFocus('#app-section-manager-list button',-1);
 await page.evaluate(()=>$('#add-app-section').click());
 await checkFocus('#app-section-icon-picker button',-1);await checkFocus('#app-section-color-picker button',-1);
 await page.evaluate(()=>{hideDialog('#app-section-editor');hideDialog('#app-section-manager')});
 console.log('PASS Apps spacing: '+size.width+'x'+size.height);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1});
