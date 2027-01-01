const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const categories=['Action & adventure','Action RPGs','Arcade & reflex','Local multiplayer','A very long custom category name that needs to remain readable'];
const art='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="#438b81"/><circle cx="200" cy="220" r="130" fill="#efbc63"/></svg>');
const fixture=Array.from({length:1200},(_,i)=>({id:'p'+i,title:'ABCMXYZ'[i%7]+' Game '+String(i).padStart(4,'0')+(i===0?' with a very long title that should stay within its cover':''),genre:categories[i%categories.length],image:art+'#'+i,package:'test.game',lastPlayed:i<7?1000-i:0,favorite:false}));
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{channel:process.env.BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined)}),args:['--disable-gpu','--no-zygote']}),errors=[];
 try{
 const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(g=>{if(!localStorage.getItem('auditGames'))localStorage.setItem('auditGames',JSON.stringify(g));window.Portal={installed:()=>nativeEvent('installed',{apps:[]}),view:()=>localStorage.getItem('view')||'{}',saveView:v=>localStorage.setItem('view',v),library:()=>localStorage.getItem('auditGames'),sound:()=>{},hideKeyboard:()=>{},setThemeColor:()=>{},appsPreferences:()=>'[]',launch:id=>window.launched=id,favorite:(id,on)=>{let d=JSON.parse(localStorage.getItem('auditGames'));d.find(g=>g.id===id).favorite=on;localStorage.setItem('auditGames',JSON.stringify(d));return '{"ok":true}'}};},fixture);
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
 await preset('Indigo');
 const press=(...seq)=>page.evaluate(a=>a.forEach(k=>controller(k)),seq);
 const id=()=>page.evaluate(()=>monterey.chosen()?.id);
 const level=()=>page.evaluate(()=>monterey.state().level);
 const full=()=>page.evaluate(()=>[presentation,genre,presentationId,document.activeElement.dataset.id]);
 assert.deepEqual(await page.evaluate(()=>[presentation,soundScheme,monterey.isHome(),libraryShelf().length]),['monterey','sonar',true,4]);
 assert.equal(await id(),'p0');
 // The side cover advances the cube. Only the front cover launches.
 const side=await page.locator('#mt-cube .mt-glass').nth(1).boundingBox();
 await page.touchscreen.tap(side.x+side.width*.58,side.y+side.height/2);
 assert.equal(await id(),'p1');
 assert.equal(await page.evaluate(()=>window.launched),undefined);
 await page.evaluate(()=>{
  showDialog('#settings-dialog');selectSettingsSection('appearance',true);
  $('#appearance-presets').value='Channel Surf';refreshPresetButtons();startPresetTour();
  finishAppearanceAudition(false);hideDialog('#settings-dialog');focusStartupGame()
 });
 assert.equal(await id(),'p1');
 await press('genrePrev','genreNext');
 assert.equal(await id(),'p1');
 await page.evaluate(()=>{sendaiEditKey(true);sendaiHoldEdit();sendaiEditKey(false)});
 assert.deepEqual(await page.evaluate(()=>[topDialog()?.id,$('#sendai-side')._game?.id]),['sendai-side','p1']);
 await press('back','activate');
 assert.equal(await page.evaluate(()=>window.launched),'p1');
 await page.evaluate(()=>delete window.launched);
 await press('up');
 assert.deepEqual(await page.evaluate(()=>[monterey.history(),filtered.length,filtered[0].id]),[true,7,'p0']);
 await press('back','right');
 assert.equal(await page.evaluate(()=>filtered.length),0);
 await press('back','left','right','down');
 const wanted=await page.evaluate(()=>monterey.state().channel);
 await press('activate','right','pageDown');
 const saved=await full();assert.equal(saved[1],wanted);assert.equal(saved[2],saved[3]);
 await press('back','activate');
 assert.deepEqual(await full(),saved);
 await press('search');
 await page.fill('#search','1199',{timeout:2000});
 await page.waitForFunction(()=>filtered.length===1,null,{timeout:2000});
 assert.equal(await id(),'p1199');
 await press('back');
 assert.deepEqual(await full(),saved);
 await page.evaluate(()=>{sendaiBumper('genreNext',true,false,false);sendaiHoldBumper();sendaiBumper('genreNext',false,false,false)});
 assert.equal(await page.evaluate(()=>topDialog()?.id),'sd-overview');
 await press('back','back','back','down');
 assert.equal(await page.evaluate(()=>filtered.length),1200);
 await page.evaluate(()=>monterey.chooseGame(filtered[0]));
 await press('pageDown','pageDown','pageUp','pageUp');
 assert.equal(await page.evaluate(()=>monterey.chosen()===filtered[0]),true);
 const touch=await page.context().newCDPSession(page);
 const send=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
 const swipe=async(x0,x1,y,cancel=false)=>{
  await send('touchStart',x0,y);
  for(let k=1;k<=7;k++)await send('touchMove',x0+(x1-x0)*k/7,y);
  await send(cancel?'touchCancel':'touchEnd');
 };
 await swipe(940,570,245,true);
 assert.equal(await page.evaluate(()=>monterey.chosen()===filtered[0]),true);
 await swipe(940,570,245);
 assert.equal(await page.evaluate(()=>monterey.chosen()===filtered[10]),true);
 await swipe(248,113,226);
 assert.equal(await page.evaluate(()=>monterey.chosen()===filtered[11]),true);
 assert.equal(await page.evaluate(()=>window.launched),undefined);
 await page.evaluate(()=>{
  monterey.configure({finish:'spice',drift:false});monterey.paint();persist();
 });
 const pick=await id();
 await page.reload();await page.waitForFunction(()=>!restoring);
 assert.equal(await id(),pick);
 assert.deepEqual(await page.evaluate(()=>monterey.prefs()),{finish:'spice',drift:false});
 await press('back');
 assert.equal(await level(),'home');
 await page.evaluate(()=>{for(const g of games)g.lastPlayed=0;games[13].favorite=true;update()});
 assert.equal(await id(),'p13');
 assert.equal(await page.locator('#mt-lb').isEnabled(),false);
 await page.evaluate(()=>{games[13].favorite=false;update()});
 assert.equal(await page.evaluate(()=>libraryShelf().length),4);
 await page.locator('#mt-compass [data-way=left]').tap({timeout:2500});
 assert.equal(await level(),'categories');
 await page.locator('#mt-deck button').first().tap({timeout:2500});
 assert.equal(await level(),'games');
 await page.evaluate(()=>{games=[];rebuildGenres();monterey.restore({level:'home'});update();monterey.focus()});
 await press('activate');
 assert.equal(await page.evaluate(()=>topDialog()?.id),'app-picker');
 assert.deepEqual(errors,[]);
 console.log('PASS Monterey quick launch, memory cards, menu pairing, paging, swipes, search and restoration')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
