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
 await preset('After Hours');
 const cdp=await page.context().newCDPSession(page);
 const point=letter=>page.locator('#oxford-index button').filter({hasText:letter}).evaluate(b=>{
  const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}
 });
 for(const [a,b] of [['A','Y'],['Z','B']]){
  const start=await point(a),end=await point(b);
  const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:start.y}]:[]});
  await touch('touchStart',start.x);
  for(let i=1;i<=8;i++)await touch('touchMove',start.x+(end.x-start.x)*i/8);
  await touch('touchEnd');
  await page.waitForTimeout(170);
  assert.equal(await page.locator('#oxford-index [aria-current=true]').textContent(),b);
  assert.equal(await page.locator('#presentation-info').getAttribute('data-letter'),b)
 }
 await preset('Playrite');
 for(const [w,h] of [[1097,592],[640,360],[960,540]]){
  await page.setViewportSize({width:w,height:h});
  for(const size of [64,144,200]){
   await page.evaluate(n=>setBerlinCoverSize(n),size);
   await page.waitForTimeout(100);
   for(const command of ['pageDown','down','pageUp','right']){
    const ok=await page.evaluate(command=>{
     controller(command);
     const b=$('#grid .presentation-selected'),r=b.querySelector('.cover').getBoundingClientRect(),g=$('#grid').getBoundingClientRect();
     return b.dataset.id===presentationId&&Math.abs(r.height-1.5*r.width)<2&&r.top>=g.top-1&&r.bottom<=g.bottom+1
    },command);
    assert.ok(ok,[w,h,size,command].join(' '))
   }
  }
 }
 await page.setViewportSize({width:1097,height:592});
 await preset('iTomes');
 await page.evaluate(()=>controller('down'));
 assert.equal(await page.locator('#flow-toggle').getAttribute('aria-expanded'),'true');
 await page.evaluate(()=>controller('back'));
 assert.equal(await page.locator('#flow-toggle').getAttribute('aria-expanded'),'false');
 await preset('Fan Favorite');
 await page.evaluate(()=>{presentationId=filtered[8].id;renderPresentation()});
 await page.waitForTimeout(300);
 assert.ok(await page.evaluate(()=>{
  const b=$('#grid .game[data-carousel-index="9"]'),matrix=new DOMMatrix(getComputedStyle(b).transform);
  return Math.abs(matrix.m41-b.offsetWidth*.64)<1
 }),'Fan spacing should agree with the drag pitch');
 await preset('Final Frontier');
 const from=await page.locator('#sf-brand').getAttribute('data-locator');
 await page.evaluate(()=>controller('down'));
 assert.notEqual(await page.locator('#sf-brand').getAttribute('data-locator'),from);
 await preset('Cross Reference');
 await page.evaluate(()=>{pragueOpen('genre:'+genres[0],true);praguePin('favorites')});
 assert.equal(await page.locator('.pg-pinned .pg-pin').getAttribute('aria-pressed'),'true');
 const read=()=>page.locator('.prague-column.expanded .prague-heading small').evaluate(n=>n.style.getPropertyValue('--pg-place'));
 const before=await read();
 await page.evaluate(()=>{for(let i=0;i<20;i++)controller('down')});
 assert.notEqual(await read(),before);
 await page.evaluate(()=>{for(const g of games)g.favorite=false;update();pragueStatus()});
 for(const name of ['Fresh Ink','Folio Nova']){
  await preset(name);
  await page.evaluate(()=>{
   if(presentation==='portland')portlandOpen(genres[0]);
   else viennaOpen('genre:'+genres[0],true)
  });
  for(const action of ['genreNext','genreNext','genrePrev']){
   const ok=await page.evaluate(action=>{
    controller(action,true);
    const tiles=[...document.querySelectorAll(presentation==='portland'?'#grid .game':'.vienna-row .game')];
    return tiles.length>0&&tiles.every(tile=>{
     const im=tile.querySelector('img'),g=games.find(x=>x.id===tile.dataset.id);
     return im&&g&&im.loading!=='lazy'&&gameImageMatches(im,g)
    })
   },action);
   assert.ok(ok,name+' should request the mounted covers immediately after '+action)
  }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS cover wall, alphabet drag, Index, fan pitch, sector readout, pinned reading positions')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
