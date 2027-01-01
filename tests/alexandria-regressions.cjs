const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const games=Array.from({length:1200},(_,i)=>({
    id:'g'+i,title:'Game '+String(i).padStart(4,'0'),genre:['A','B','recent','never','All games','Action & adventure'][i%6],
    favorite:i%7===0,lastPlayed:i%3?Date.now()-i*86400000:0,package:'test.'+i,kind:'app',
    image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="90"/>')
   }));
   window.launches=[];window.Portal={library:()=>JSON.stringify(games),view:()=>localStorage.view||'{}',saveView:s=>localStorage.view=s,
    launch:id=>launches.push(id),appsPreferences:()=>'[]',setThemeColor(){},sound(){},showKeyboard(){},hideKeyboard(){}};
  });
  const evaluate=fn=>page.evaluate(fn);
  const settle=()=>evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  const key=async a=>{await page.evaluate(a=>controller(a),a);await settle()};
  const ready=()=>page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);await ready();
  await evaluate(()=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Launchbiz').values);reset();focusStartupGame()});await settle();
  const geometry=()=>evaluate(()=>{
   const t=$('.topbar').getBoundingClientRect().bottom,b=$('#lb-bar').getBoundingClientRect().top;
   const cards=[...document.querySelectorAll('#grid .game')].map(n=>n.getBoundingClientRect());
   return [cards.filter(r=>r.y>=t-1&&r.bottom<=b+1).length,getComputedStyle($('#grid')).gridTemplateColumns.split(' ').length]
  });
  assert.deepEqual(await geometry(),[14,7]);
  const icons=await evaluate(()=>[...document.querySelectorAll('#sidebar .lb-shelf-icon')].map(icon=>{
   const r=icon.getBoundingClientRect(),row=icon.closest('button').getBoundingClientRect();
   const text=document.createRange();text.selectNodeContents(icon.parentElement.lastChild);
   return [r.x,r.width,r.height,text.getBoundingClientRect().x,Math.round(r.top+r.height/2-row.top-row.height/2)]
  }));
  assert.equal(icons.length,4);
  assert.ok(icons.every(([x,w,h,label,dy])=>x===icons[0][0]&&w===17&&h===17&&label===x+w+8&&dy===0),'uniform shelf icons and label insets');
  assert.ok(await evaluate(()=>{
   libraryOpenSection(librarySections().list.findIndex(s=>s.key==='genre:A'));
   const slot=$('#grid .game'),old=slot.dataset.id;
   libraryOpenSection(librarySections().list.findIndex(s=>s.key==='genre:B'));
   const g=filtered[0],original=window.play,open=window.openGame,panel=window.sendaiOptionsPanel;
   let clicked,edited,context;
   try{
    window.play=id=>{clicked=id};
    slot.click();
    window.openGame=id=>{edited=id};
    slot.querySelector('.card-edit').click();
    window.openGame=id=>{context=id};
    window.sendaiOptionsPanel=()=>{context=presentationId};
    slot.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
    return slot===$('#grid .game')&&old!==g.id&&clicked===g.id&&edited===g.id&&context===g.id&&
     slot.dataset.id===g.id&&slot.querySelector('.game-title').textContent===g.title&&
     slot.querySelector('.card-edit').getAttribute('aria-label')==='Options for '+g.title&&
     slot.querySelector('img').getAttribute('src')===g.image&&
     !!slot.querySelector('.favorite-badge')===!!g.favorite
   }finally{window.play=original;window.openGame=open;window.sendaiOptionsPanel=panel;libraryOpenSection(0)}
  }),'Launchbiz reuses cards with the new category’s game and actions');
  // Replacing footer nodes on each key repeat forces WebView to restyle the library.
  assert.ok(await evaluate(()=>{
   librarySelectGame(filtered[0]);
   const labels=['game','meta','position','fav'].map(id=>$('#lb-'+id).firstChild);
   controller('down',true);
   const ok=labels.every(n=>n.isConnected)&&labels[0].data===filtered[7].title&&
    document.activeElement.dataset.id===filtered[7].id&&labels[2].data.startsWith('8 /');
   controller('up',true);
   return ok&&presentationId===filtered[0].id;
  }),'moving a row updates the footer in place');
  await page.click('#lb-pin');await settle();assert.deepEqual(await geometry(),[10,5]);
  await page.click('#lb-pin');await page.click('#lb-density');await page.click('#lb-density');await settle();
  assert.deepEqual(await geometry(),[27,9]);await page.click('#lb-density');
  await page.click('#lb-recent');assert.deepEqual(await evaluate(()=>[sort,filtered.length,librarySections().active]),['recent',800,2]);
  await page.click('#lb-never');assert.deepEqual(await evaluate(()=>[filtered.length,librarySections().active]),[400,3]);
  const open=async key=>{await page.evaluate(key=>libraryOpenSection(librarySections().list.findIndex(s=>s.key===key)),key);await settle()};
  await open('genre:never');assert.equal(await evaluate(()=>filtered.length),200);
  await page.selectOption('#sort','za');await open('genre:B');await open('genre:never');assert.equal(await evaluate(()=>sort),'za');
  await open('all');await evaluate(()=>librarySelectGame(filtered[604]));await settle();
  await page.click('#lb-pin');await settle();assert.equal(await evaluate(()=>presentationId),'g604');
  assert.ok(await evaluate(()=>{
   const game=filtered[605],art=$('#lb-art');
   librarySelectGame(game);
   const visible=!art.hidden&&art.offsetWidth>0&&gameImageMatches(art,game);
   librarySelectGame(filtered[604]);return visible
  }),'Pinned details keep their cover during repeat input');
  await key('edit');assert.equal(await evaluate(()=>topDialog()?.id),'editor');await key('back');
  await evaluate(()=>{sendaiEditKey(true);sendaiHoldEdit();sendaiEditKey(false)});assert.equal(await evaluate(()=>topDialog()?.id),'sendai-side');
  await page.click('#lb-pivot');await settle();assert.deepEqual(await evaluate(()=>[genre,presentationId]),['All games','g604']);
  await key('back');assert.deepEqual(await evaluate(()=>[genre,presentationId]),['','g604']);
  await page.fill('#search','Game 0017');await settle();
  assert.deepEqual(await evaluate(()=>[$('.genre.all span:last-child').textContent,$('#favorites-count').textContent]),['1','0']);
  await key('down');await evaluate(()=>{sendaiEditKey(true);sendaiHoldEdit();sendaiEditKey(false)});await page.click('#lb-pivot');await settle();await key('back');
  assert.deepEqual(await evaluate(()=>[query,presentationId]),['Game 0017','g17']);
  await key('back');await open('genre:A');await page.fill('#search','Game 0017');await settle();
  await page.click('.show-all-matches');await settle();assert.equal(await evaluate(()=>filtered[0].id),'g17');
  await evaluate(()=>{query=$('#search').value='';update()});await open('genre:never');
  await evaluate(()=>{librarySelectGame(filtered[75]);persist()});
  const prior=await evaluate(()=>presentationId);
  await page.reload();await ready();await settle();
  assert.deepEqual(await evaluate(()=>[genre,sort,presentationId,alexandria.settings().pinned]),['never','za',prior,true]);
  await evaluate(()=>{showDialog('#settings-dialog');selectSettingsSection('appearance');updateAppearancePreview()});
  await page.waitForFunction(()=>document.querySelector('#layout-preview iframe')?.contentDocument?.querySelector('#lb-peek')?.offsetWidth>0);
  assert.equal(await evaluate(()=>$('#layout-preview iframe').contentDocument.querySelector('#lb-game').textContent),await evaluate(()=>$('#lb-game').textContent));
  await evaluate(()=>{$('#appearance-presets').value='Crossfade';auditionAppearancePreset()});
  assert.equal(await evaluate(()=>presentation),'sendai');
  await evaluate(()=>{finishAppearanceAudition(false);hideDialog('#settings-dialog')});await settle();
  assert.deepEqual(await evaluate(()=>[genre,sort,presentationId,alexandria.settings().pinned]),['never','za',prior,true]);
  await evaluate(()=>sendaiOptionsPanel('category'));
  await page.locator('#sendai-actions button').filter({hasText:'Pin category'}).first().click();
  assert.equal(await evaluate(()=>$('#genres button').dataset.genre),'never');
  await open('all');await page.click('#lb-pin');await settle();
  const track=await page.locator('#lb-track').boundingBox();
  await page.mouse.move(track.x+6,track.y+4);await page.mouse.down();
  await page.mouse.move(track.x+6,track.y+track.height-2,{steps:5});await page.mouse.up();await settle();
  assert.ok(await evaluate(()=>filtered.findIndex(g=>g.id===presentationId)>1100),'scrubber reaches end');
  await evaluate(()=>window.scrollTo(0,0));await settle();await key('activate');
  assert.deepEqual(await evaluate(()=>launches),[],'offscreen target cannot launch');
  await page.setViewportSize({width:720,height:414});await settle();
  await page.tap('#menu');await page.waitForTimeout(260);
  assert.ok(await evaluate(()=>$('#sidebar').getBoundingClientRect().left>=0));
  await page.tap('#lb-recent');await settle();assert.equal(await evaluate(()=>alexandria.extraKey()),'recent');
  await evaluate(()=>setPresentation('sendai'));await settle();assert.equal(await page.locator('#lb-bar').isVisible(),false);
  assert.equal(await page.locator('#lb-settings').isVisible(),false);assert.deepEqual(errors,[]);
  console.log('PASS Alexandria grid, pane, wall, shelves, search, category return, order and reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
