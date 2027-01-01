/* Run with Node and Playwright installed; BROWSER_CHANNEL defaults to msedge.
   Uses a synthetic library and images. No device or personal files are required. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const fixture={id:'audit',title:'Audit & Cover',genre:'Alpha',kind:'app',package:'test.audit',image:'audit-image.svg',lastPlayed:0};
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#357a62"/></svg>';
(async()=>{
 const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname.includes('audit-image')||pathname.startsWith('/icon/')||pathname.startsWith('/art-icon/')){res.setHeader('Content-Type','image/svg+xml');res.end(svg);return;}
 if(pathname==='/games.js'){res.setHeader('Content-Type','application/javascript');res.end('window.GAMES='+JSON.stringify([fixture]));return;}
 const file=path.join(root,pathname==='/'?'index.html':pathname);try{res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.ttf')?'font/ttf':'text/html');res.end(fs.readFileSync(file));}catch{res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});

 const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
 await page.evaluate(()=>{games=[{id:'a',title:'Ordinary',genre:'Alpha',image:'audit-image.svg'},{id:'b',title:'Retro One',genre:'Beta',favorite:true,image:'audit-image.svg'},{id:'c',title:'Retro Two',genre:'Gamma',lastPlayed:42,image:'audit-image.svg'}];rebuildGenres();setPresentation('cambridge');cambridgeOpen('genre:Alpha');query='retro';$('#search').value=query;update();});
 assert.equal(await page.evaluate(()=>cambridgeSection),'genre:Alpha');
 assert.match(await page.locator('.search-empty').innerText(),/2 matches elsewhere/);
 assert.equal(await page.locator('.cambridge-category[data-key="genre:Beta"] small').innerText(),'1');
 await page.evaluate(()=>{cambridgePane='categories';cambridgeFocus();controller('right');});
 assert.equal(await page.evaluate(()=>document.activeElement.classList.contains('show-all-matches')),true);
 await page.evaluate(()=>controller('activate'));
 assert.deepEqual(await page.evaluate(()=>[query,filtered.length,cambridgeSection]),['retro',2,'all']);
 await page.evaluate(()=>{query='no such game';update();});assert.equal(await page.locator('.show-all-matches').count(),0);
 await page.evaluate(()=>{query='';update();});assert.equal(await page.locator('.search-no-match').count(),0);
 for(const mode of ['library','seattle','cambridge','oxford','berlin','kyoto','cupertino','venice','ulm','abbotsford','paloalto','redmond','sanfrancisco','atlantis','dashboard','bath','milan','bellevue','sedona','hongkong']){
 await page.evaluate(mode=>{query='';setPresentation(mode);if(mode==='ulm')ulmOpen('genre:Alpha');else if(mode==='cambridge')cambridgeOpen('genre:Alpha');else {genre='Alpha';favoritesOnly=false;if(mode==='seattle')seattleBrowse=true;}query='retro';$('#search').value=query;update();},mode);
 assert.equal(await page.locator('.show-all-matches').count(),1,mode);assert.equal(await page.locator('.show-all-matches').isVisible(),true,mode);
 for(const width of [480,640,1097,1440]){
 await page.setViewportSize({width,height:700});
 // Raincheck scales its fixed canvas in the resize event. Playwright can
 // return from setViewportSize before the WebView has applied that scale.
 if(mode==='seattle')await page.waitForFunction(()=>Number($('.rc')?.style.getPropertyValue('--zoom'))===Math.min(innerWidth/1280,innerHeight/720));
 const bounds=await page.evaluate(()=>{const p=$('.search-empty').getBoundingClientRect(),b=$('.show-all-matches').getBoundingClientRect();return {panel:p.left>=-1&&p.right<=innerWidth+1,button:b.left>=-1&&b.right<=innerWidth+1};});
 assert.deepEqual(bounds,{panel:true,button:true},mode+' at '+width);
 const local=await page.evaluate(()=>{const p=$('.search-empty').getBoundingClientRect(),g=$('.search-empty').parentElement.getBoundingClientRect();return p.left>=g.left-1&&p.right<=g.right+1&&p.top>=g.top-1&&p.bottom<=g.bottom+1});assert.ok(local,mode+' feedback stays inside results');
 const contained=await page.evaluate(()=>{const p=$('.search-empty').getBoundingClientRect();return [...$('.search-empty').children].every(e=>{const r=e.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1;});});assert.equal(contained,true,mode+' content fits at '+width);
 }
 await page.setViewportSize({width:1097,height:592});
 fs.mkdirSync(path.join(__dirname,'../output/search-visual-audit'),{recursive:true});await page.screenshot({path:path.join(__dirname,'../output/search-visual-audit',mode+'-normal.png')});
 if(mode==='seattle'){
 assert.equal(await page.locator('.seattle-empty').count(),0);
 assert.match(await page.locator('.rc-empty .show-all-matches').innerText(),/2 matches/i);
 const bounds=await page.evaluate(()=>{const panel=$('.search-empty').getBoundingClientRect(),heading=$('.rc.library .hdr').getBoundingClientRect(),button=$('.show-all-matches').getBoundingClientRect();return {below:panel.top>=heading.bottom,contained:button.bottom<=panel.bottom&&button.top>=panel.top};});
 assert.deepEqual(bounds,{below:true,contained:true});
 }
 await page.locator('.show-all-matches').click();assert.deepEqual(await page.evaluate(()=>[query,filtered.length]),['retro',2],mode);
 }
 await page.evaluate(()=>{setPresentation('ulm');query='retro';update();ulmOpen('genre:Beta');});assert.deepEqual(await page.evaluate(()=>[query,filtered.length]),['retro',1]);

 for(const mode of ['library','seattle','cambridge','ulm','oxford','berlin','kyoto','cupertino','venice','paloalto']){
 await page.evaluate(mode=>{query='';setPresentation('library');genre='Beta';favoritesOnly=false;update();setPresentation(mode);query='retro';update();controllerFocus($('#grid .presentation-selected')||$('#grid .game'));controller('back');},mode);
 assert.deepEqual(await page.evaluate(()=>[genre,query]),['Beta',''],mode+' Back clears search without exiting category');
 }
 // Searching must not silently select another category or clear the query on layout changes.
 for(const mode of ['library','seattle','cambridge','ulm','oxford','berlin','kyoto','cupertino','venice','paloalto']){
 await page.evaluate(()=>{query='';setPresentation('library');genre='Beta';favoritesOnly=false;update();$('#search').value='retro';$('#search').dispatchEvent(new Event('input'));});
 await page.evaluate(mode=>setPresentation(mode),mode);
 assert.deepEqual(await page.evaluate(()=>[query,genre,filtered.length]),['retro','Beta',1],mode+' preserves scope');
 }
 for(const mode of ['vienna','prague']){
 await page.evaluate(mode=>{query='';setPresentation(mode);if(mode==='vienna')viennaOpen('genre:Alpha');else pragueOpen('genre:Alpha');$('#search').value='retro';$('#search').dispatchEvent(new Event('input'));},mode);
 if(mode==='prague'){
  assert.ok(await page.evaluate(()=>pragueColumns.every(c=>c.items.length)&&filtered.length===2&&pragueKey!=='genre:Alpha'));
  assert.equal(await page.locator('#pg-matches').innerText(),'2 matches');
  await page.evaluate(()=>{$('#search').value='';$('#search').dispatchEvent(new Event('input'))});
  assert.equal(await page.evaluate(()=>pragueKey),'genre:Alpha','clearing restores the original column');
  continue;
 }
 assert.ok(await page.evaluate(()=>viennaShelves.every(s=>s.items.length)&&viennaShelves.flatMap(s=>s.items).length===2&&viennaKey!=='genre:Alpha'));
 await page.evaluate(()=>{$('#search').value='';$('#search').dispatchEvent(new Event('input'))});
 assert.equal(await page.evaluate(()=>viennaKey),'genre:Alpha','Vienna restores the original shelf');
 }
 await page.evaluate(()=>{setPresentation('berlin');genre='Alpha';query='retro';update();controllerFocus($('#category-current'));controller('down');controller('up');});
 assert.equal(await page.evaluate(()=>document.activeElement.id),'category-current','Berlin can leave empty action');
 for(const mode of ['library','seattle','cambridge','ulm','oxford','berlin','kyoto','cupertino','venice','vienna','prague','copenhagen','paloalto','abbotsford','redmond','sanfrancisco','atlantis','dashboard','bath','milan','bellevue','sedona','hongkong']){
 await page.evaluate(mode=>{query='';setPresentation(mode);if(mode==='ulm')ulmOpen('all');query='zz nonexistent';update();},mode);
 assert.equal(await page.locator('.show-all-matches').count(),0,mode+' global empty has no false escape');
 const count=await page.locator('.search-empty').count();assert.equal(count,1,mode+' single feedback');
 await page.evaluate(()=>{query='';update();});assert.equal(await page.locator('.search-empty').count(),0);assert.equal(await page.evaluate(()=>document.body.classList.contains('search-no-results')),false);
 }
 await page.evaluate(()=>{query='';setPresentation('copenhagen');copenhagenKept=[];copenhagenIds=[];update();presentationId='a';copenhagenKeep();presentationId='b';copenhagenKeep();query='Retro';update();});
 assert.deepEqual(await page.evaluate(()=>copenhagenIds.every(id=>filtered.some(g=>g.id===id))),true);
 await page.evaluate(()=>{query='no such title';update();});assert.equal(await page.evaluate(()=>copenhagenIds.length),0);
 await page.evaluate(()=>{query='';update();});assert.equal(await page.evaluate(()=>['a','b'].every(id=>copenhagenIds.includes(id))),true,'Hidden kept cards return when search clears');
 // Exercise the real search action from a populated shelf. The action can
 // exist in the DOM yet be cut off by the shelf's scrolling or clipping.
 const layouts=await page.evaluate(()=>[...$('#presentation').options].map(o=>o.value));
 const searchAlpha=(mode,text)=>page.evaluate(([mode,text])=>{
  document.activeElement?.blur();query='';$('#search').value='';genre='';favoritesOnly=false;
  const preset=builtinAppearancePresets.find(p=>p.values.presentation===mode);
  if(preset)applyAppearanceValues(preset.values);
  setPresentation(mode);update();focusStartupGame();
  const ix=librarySections().list.findIndex(s=>s.genre==='Alpha'||s.key==='genre:Alpha'||s.label==='Alpha');
  if(ix<0)throw Error('Missing Alpha in '+mode);
  libraryOpenSection(ix);
  controller('search');
  const input=document.activeElement;
  input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));
 },[mode,text]);
 await page.setViewportSize({width:640,height:336});
 for(const mode of layouts){
  await searchAlpha(mode,'r');
  await page.waitForFunction(()=>query==='r');
  await page.evaluate(()=>wayfinderKeyboardChanged(true));
  await page.waitForSelector('#keyboard-shelf');
  const button=page.locator('#search-all-games');
  const local=await page.evaluate(()=>filtered.length);
  if(local===3)assert.equal(await button.isVisible(),false,mode+' already global');
  else{
   assert.equal(local,1,mode);
   assert.equal(await button.innerText(),'Search all games (3 matches)',mode);
   if(mode==='tacoma'||mode==='cambridge'){
    const guarded=await page.evaluate(()=>{
     const before=games.map(g=>g.favorite);
     const gameButtons=()=>{sendaiEditKey(true);sendaiEditKey(false);controller('favorite')};
     gameButtons();
     controller('up');gameButtons();
     return !topDialog()&&librarySearchFocused()&&games.every((g,i)=>g.favorite===before[i])
    });
    assert.ok(guarded,mode+' search controls must not edit a game behind the shelf');
    assert.equal(await button.evaluate(n=>n.classList.contains('ks-picked')),true,mode);
    await page.evaluate(()=>controller('activate'));
   }else await button.tap({timeout:2500});
   assert.deepEqual(await page.evaluate(()=>[query,filtered.length]),['r',3],mode);
   assert.equal(await button.isVisible(),false,mode+' expanded');
  }
  await page.evaluate(()=>{document.activeElement.blur();wayfinderKeyboardChanged(false)});
  await page.waitForSelector('#keyboard-shelf',{state:'detached'});
 }
 for(const [width,height] of [[480,320],[640,336]]){
  await page.setViewportSize({width,height});
  for(const mode of layouts){
   await searchAlpha(mode,'Retro One');
   await page.waitForFunction(()=>query==='Retro One');
   await page.evaluate(()=>{document.activeElement.blur();wayfinderKeyboardChanged(false)});
   const tag=mode+' '+width+'x'+height;
   if(mode==='prague'||mode==='vienna'||mode==='osaka'||mode==='monterey'){
    // These layouts show the matching game directly.
    assert.ok(await page.evaluate(()=>{
     const card=presentation==='monterey'?$('#mt-deck .presentation-selected'):presentation==='osaka'?$('#os-screen .sel'):presentation==='vienna'?$('.vienna-row .presentation-selected'):pragueCurrent()?.window.rows.get(pragueCurrent().index),rect=card?.getBoundingClientRect();
     return presentationId==='b'&&filtered.length===1&&rect?.height>=28&&
      card.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    }),'Missing direct result in '+tag);
    continue;
   }
   const reachable=()=>{const b=$('.show-all-matches'),r=b?.getBoundingClientRect();
    return r?.height>=28&&[r.top+4,r.bottom-4].every(y=>b.contains(document.elementFromPoint(r.x+r.width/2,y)))};
   await page.waitForFunction(reachable,null,{timeout:3000}).catch(()=>assert.fail('Clipped match action in '+tag));
   await page.locator('.show-all-matches').click({timeout:2500});
   await page.waitForFunction(()=>query==='Retro One'&&libraryShelf().some(g=>g.id==='b'),null,{timeout:2000}).catch(()=>assert.fail('Missing result in '+tag));
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS compact match actions across '+layouts.length+' layouts: empty/cleared searches, category and query preservation, overview selection, controller escape/action, counts, and four viewport widths');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1});
