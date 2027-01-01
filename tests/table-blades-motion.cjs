const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www'),out=path.resolve(__dirname,'../output/sedona-audit');fs.mkdirSync(out,{recursive:true});
const fixture=Array.from({length:1200},(_,i)=>({id:'g'+i,title:i===0?'Monument Valley':'Title '+String(i).padStart(4,'0'),genre:['Puzzles','Story adventures','Racing','A very long user category name that must remain usable'][i%4],image:'audit.svg',package:'test.app',kind:'app',favorite:i<3}));
(async()=>{
 const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost').pathname;
 if(url==='/audit.svg'){res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#367c83"/><circle cx="300" cy="350" r="180" fill="#f4b5c2"/><text x="300" y="750" text-anchor="middle" font-size="50">MONUMENT VALLEY</text></svg>')}
 if(url==='/games.js'){res.setHeader('Content-Type','application/javascript');return res.end('window.GAMES='+JSON.stringify(fixture))}
 try{const file=path.join(root,url==='/'?'index.html':url);res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.ttf')?'font/ttf':file.endsWith('.svg')?'image/svg+xml':'text/html');res.end(fs.readFileSync(file))}catch{res.statusCode=404;res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true}),errors=[];
 try{const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(g=>{window.auditGames=g;window.Portal={view:()=>localStorage.getItem('view')||'{}',saveView:v=>localStorage.setItem('view',v),library:()=>JSON.stringify(auditGames),sound:()=>{},hideKeyboard:()=>window.keyboardDismissals=(window.keyboardDismissals||0)+1,setThemeColor:c=>window.themeColor=c,appsPreferences:()=>'[]',launch:id=>window.launched=id,favorite:(id,on)=>{auditGames.find(g=>g.id===id).favorite=on;return '{"ok":true}'}}},fixture);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
 await page.evaluate(()=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Full House').values);query='';genre='';update()});
 // Table changes are reversible, including through temporary views and controller moves.
 const hand=()=>page.evaluate(()=>({ids:copenhagenIds.slice(),kept:copenhagenKept.slice(),id:presentationId}));
 const press=(...actions)=>page.evaluate(actions=>actions.forEach(a=>controller(a)),actions);
 await page.evaluate(()=>{presentationId=copenhagenIds[2];renderCopenhagen();controllerFocus($('#grid .presentation-selected'))});
 const opening=await hand();
 await press('up');assert.deepEqual(await hand(),opening);
 await press('genrePrev','down','genrePrev','right');
 const pinned=await hand();
 assert.deepEqual(pinned.kept,[opening.ids[2],opening.ids[8]]);
 await press('pageDown');
 const shuffled=await hand();
 assert.equal(new Set(shuffled.ids).size,12);
 assert.deepEqual(shuffled.ids.filter(id=>opening.ids.includes(id)),pinned.kept);
 assert.equal(shuffled.ids[8],pinned.ids[8]);
 const deal=await page.evaluate(()=>Array.from(copenhagenFlights,([card,animation])=>[card.dataset.id,animation.effect.getComputedTiming().endTime]));
 assert.deepEqual(deal.map(([id])=>id),shuffled.ids.filter(id=>!pinned.kept.includes(id)));
 assert.ok(deal.at(-1)[1]>1200&&deal.at(-1)[1]<1800);
 await press('genreNext');assert.deepEqual(await hand(),pinned);
 assert.equal(await page.locator('.copenhagen-flight').count(),0);
 await press('pageUp');
 const replaced=await hand();
 assert.equal(replaced.ids.filter((id,i)=>id!==pinned.ids[i]).length,1);
 await page.tap('#copenhagen-count');
 assert.deepEqual((await hand()).ids,pinned.kept);
 await press('pageDown');const pick=(await hand()).id;
 assert.equal(await page.evaluate(()=>window.launched),undefined);
 await press('back');assert.deepEqual(await hand(),{...replaced,id:pick});
 await press('genreNext');assert.deepEqual(await hand(),pinned);
 await page.evaluate(()=>{query='Monument Valley';update()});
 assert.equal((await hand()).ids.length,1);assert.equal(await page.isDisabled('#copenhagen-shuffle'),true);
 await page.evaluate(()=>{query='';update()});assert.deepEqual(await hand(),pinned);
 await page.evaluate(()=>sendaiOptionsPanel('game'));
 await page.locator('#sendai-actions button').filter({hasText:'Move card'}).click();
 await press('left','activate');assert.equal((await hand()).ids[8],pinned.id);
 await press('genreNext');assert.deepEqual(await hand(),pinned);
 await page.evaluate(()=>{copenhagenReview();persist()});
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.view).copenhagenIds),pinned.ids);
 await press('back');
 await page.evaluate(()=>{copenhagenKept=[];cph.history=[];cph.recent=[];renderCopenhagen()});
 // Save/restore through the real view path, then exercise uneven and exhausted pools.
 await page.evaluate(()=>{setPalette('ink');persist()});
 const savedHand=await hand();
 await page.reload();await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
 assert.equal(await page.evaluate(()=>palette),'ink');
 assert.deepEqual(await hand(),savedHand);
 await page.tap('#copenhagen-source');
 await page.locator('#sd-categories button').filter({hasText:'Puzzles'}).first().click();
 assert.equal(await page.locator('#copenhagen-source span').innerText(),'Puzzles');
 assert.equal(await page.evaluate(()=>filtered.length===300&&filtered.every(g=>g.genre==='Puzzles')),true);
 await page.tap('#copenhagen-source');
 await page.locator('#sd-categories button').first().click();
 await page.evaluate(()=>{window.originalGames=games;games=games.slice(0,13);copenhagenKept=[];copenhagenIds=[];update()});
 const small=await hand();
 await press('pageDown');
 assert.equal((await hand()).ids.filter((id,i)=>id!==small.ids[i]).length,1);
 await page.evaluate(()=>{games=games.slice(0,5);update()});
 assert.equal(await page.isDisabled('#copenhagen-shuffle'),true);
 await page.evaluate(()=>{games=originalGames;copenhagenIds=[];copenhagenKept=[];setPalette('felt');update()});
 const check=()=>page.evaluate(()=>{const bounds=$('#grid').getBoundingClientRect();return [...document.querySelectorAll('#grid .game')].map(n=>{const r=n.getBoundingClientRect();return {id:n.dataset.id,inside:r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1}})});
 for(const size of [{width:1097,height:592},{width:800,height:450},{width:1024,height:768}]){
  await page.setViewportSize(size);await page.waitForTimeout(200);
  for(let i=0;i<12;i++){await page.evaluate(i=>{presentationId=copenhagenIds[i];renderCopenhagen()},i);for(const delay of [0,45,80]){await page.waitForTimeout(delay);assert.ok((await check()).every(r=>r.inside),'selection stays inside table')}}
  const first=page.locator('#grid .game').first(),r=await first.boundingBox();
  await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width/2+20,r.y+r.height/2+20);await page.waitForTimeout(30);
  await page.mouse.move(0,0);await page.waitForTimeout(30);assert.ok((await check()).every(r=>r.inside),'drag bounded at upper left');
  await page.mouse.move(size.width,size.height);await page.waitForTimeout(30);assert.ok((await check()).every(r=>r.inside),'drag bounded at lower right');
  await page.mouse.up();await page.waitForTimeout(220);assert.equal(await page.locator('.copenhagen-dragging').count(),0);
 }
 const before=await page.evaluate(()=>copenhagenIds.slice());
 const a=await page.locator('#grid .game').nth(0).boundingBox(),b=await page.locator('#grid .game').nth(1).boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:5});await page.mouse.up();await page.waitForTimeout(250);
 assert.deepEqual(await page.evaluate(()=>copenhagenIds.slice(0,2)),[before[1],before[0]],'drag swaps the two slots');
 await page.evaluate(()=>{copenhagenShuffle();controller('right');copenhagenShuffle();controller('left')});
 // A navigation input immediately settles a deal.
 await page.waitForTimeout(220);assert.equal(await page.locator('#grid').evaluate(n=>n.getAnimations({subtree:true}).length),0,'deal animations settle');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(30);
 assert.ok(await page.locator('#grid .game').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).transform==='none')),'reduced motion disables lift/tilt');
 await page.evaluate(()=>{setPresentation('bellevue');showcaseOpen(2)});
 assert.equal(await page.locator('.blade-overlay').count(),0,'no blade overlay under reduced motion');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.waitForFunction(()=>!matchMedia('(prefers-reduced-motion:reduce)').matches);
 const sweep=()=>page.evaluate(()=>{
  showcaseOpen(sectionIndex()===3?2:3);
  const rib=$('.blade-rib'),old=$('.blade-out');
  window.auditSweep=rib?.getAnimations()[0];
  return [!!old?.inert,!!rib?.inert,rib?.getAnimations().length];
 });
 // A normal switch uses one moving blade. Repeat inputs within 140ms use a short fade.
 assert.deepEqual(await sweep(),[true,true,1],'category switch plays one blade sweep');
 await page.evaluate(()=>{showcaseSelect(1);showcaseSelect(2)});
 assert.ok(await page.locator('.blade-rib').count()<=1,'game navigation does not stack blades');
 await page.waitForFunction(()=>!$('.blade-overlay'),null,{timeout:2000});
 assert.ok(await page.evaluate(()=>{
  showcaseOpen(2);showcaseOpen(3);showcaseOpen(2);
  return document.querySelectorAll('.blade-rib').length+$('#grid').getAnimations().filter(a=>a.effect.getTiming().duration===80).length===1;
 }),'rapid switching leaves just the current transition');
 await page.waitForFunction(()=>!$('.blade-overlay')&&!$('#grid').getAnimations().length,null,{timeout:2000});
 for(const interruption of ['dialog','pause','reduce']){
  await page.waitForTimeout(160); // outside the fast repeat window
  assert.deepEqual(await sweep(),[true,true,1],interruption);
  if(interruption==='dialog')await page.evaluate(()=>showDialog('#settings-dialog'));
  if(interruption==='pause')await page.evaluate(()=>onNativePause());
  if(interruption==='reduce')await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>auditSweep.playState==='idle'&&!$('.blade-overlay'),null,{timeout:1500});
  if(interruption==='dialog')await page.evaluate(()=>hideDialog('#settings-dialog'));
  if(interruption==='pause')await page.evaluate(()=>onNativeResume());
 }
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>{setPresentation('copenhagen');copenhagenShuffle();onNativePause()});assert.equal(await page.locator('#grid').evaluate(n=>n.getAnimations({subtree:true}).length),0,'backgrounding cancels card movement');await page.evaluate(()=>onNativeResume());
 assert.deepEqual(errors,[]);console.log('PASS table/blades motion: in-flight bounds, dragging, rapid deal/navigation, reduced motion, single blade sweep and cleanup');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
