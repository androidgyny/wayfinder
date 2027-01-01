const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
 try {
  const page = await browser.newPage({hasTouch:true,viewport:{width:1097,height:592}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
   const categories = ['Platformers','Co-op','Cozy','週末','Games I promised my brother we would finish together'];
   const data = Array.from({length:1200},(_,i)=>({
    id:'g'+i,title:'Game '+String(i).padStart(4,'0'),genre:categories[i%categories.length],
    lastPlayed:i<24?i+1:0,favorite:i%10===0,package:'test.game',image:'data:image/svg+xml,'+encodeURIComponent(
     '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="hsl('+i+',40%,40%)"/></svg>')
   }));
   window.Portal = {
    sendaiFullscreen:enabled=>window.fullscreenTest=enabled,batteryPercent:()=>78,
    view:()=>localStorage.view||'{}',saveView:value=>localStorage.view=value,
    library:()=>JSON.stringify(data),appsPreferences:()=>'[]',setThemeColor:()=>{},
    launch:id=>window.launched=id,favorite:()=>JSON.stringify({ok:true})
   };
  });
  const ready = () => page.waitForFunction(()=>typeof restoring!=='undefined' && !restoring);
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await ready();
  const layouts=await page.evaluate(()=>Array.from($('#presentation').options,o=>o.value));
  const failures=[],checked=[];
  for(const layout of layouts){
   const result=await page.evaluate(async layout=>{
    query='';genre='';favoritesOnly=false;sort='az';setPresentation(layout);update();
    const index=librarySections().list.findIndex(s=>s.favorite);
    if(index<0)return null;
    libraryOpenSection(index);
    await new Promise(requestAnimationFrame);
    const shelf=$('#grid .prague-column[data-category=favorites],#grid .vienna-section[data-shelf=favorites]')||$('#grid');
    const visible=n=>n.getClientRects().length>0&&getComputedStyle(n).visibility==='visible';
    const bad=Array.from(shelf.querySelectorAll('.favorite-badge,.sf-star,.redmond-star,.atlantis-star,.hongkong-star,.tc-favorite')).filter(visible).map(n=>n.className);
    if(layout==='rochester'&&getComputedStyle($('#grid .game'),'::after').display!=='none')bad.push('film marker');
    for(const n of document.querySelectorAll('#cannes-shown,#sf-metadata,#grid .bend-label,#grid .gallery-title,#hongkong-meta,#tacoma-caption.tc-favorite,#redmond-favorite-value,#atlantis-favorite-value')){
     if(visible(n)&&(/★|Favorite|Yes/i.test(n.textContent)||n.classList.contains('tc-favorite')))bad.push(n.id||n.className);
    }
    if(!libraryShelf().length||libraryShelf().some(g=>!g.favorite))bad.push('wrong shelf');
    return bad.slice(0,4);
   },layout);
   if(result)checked.push(layout);
   if(result?.length)failures.push([layout,result]);
  }
  console.log('Favorites views checked',checked.length,'failures',failures);
  assert.deepEqual(failures,[]);
  const state=await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Mixtape').values);
   tacomaPage=2;tacomaOpenCategory('');
   const first=$('#grid .tc-row');
   const color=n=>getComputedStyle(n.querySelector('.tc-label')).color;
   tacomaSelect(0);
   const selected=color(first);
   tacomaSelect(1);
   const unselected=color(first),normal=color($('#grid .presentation-selected'));
   toggleFavorite(filtered[1].id);
   const added=color($('#grid .presentation-selected'));
   toggleFavorite(filtered[1].id);
   const removed=color($('#grid .presentation-selected'));
   tacomaPageTo(1);tacomaSelect(filtered.findIndex(g=>g.favorite));
   const recent=getComputedStyle($('#tacoma-caption')).color;
   tacomaPageTo(0);
   const favorites=getComputedStyle($('#tacoma-caption')).color;
   return {selected,unselected,normal,added,removed,recent,favorites};
  });
  console.log(state);
  assert.equal(state.selected,'rgb(255, 173, 156)');
  assert.equal(state.unselected,'rgb(236, 144, 127)');
  assert.equal(state.added,state.selected);
  assert.equal(state.removed,state.normal);
  assert.equal(state.recent,state.selected);
  assert.notEqual(state.favorites,state.selected);
  await page.evaluate(()=>{setPresentation('seattle');rain.library(1)});
  assert.equal(await page.locator('.rc-catalog .fav:visible').count(),0);
  await page.evaluate(()=>rain.library(2));
  assert.ok(await page.locator('.rc-catalog .fav:visible').count());
  // A favorite may still be mounted under its genre. Focus must follow
  // the replacement on the active shelf, including when the shelf empties.
  for(const layout of checked){
   const result=await page.evaluate(async layout=>{
    const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    games.forEach((g,i)=>g.favorite=i<3);
    query='';genre='';favoritesOnly=false;sort='az';setPresentation(layout);update();
    libraryOpenSection(librarySections().list.findIndex(s=>s.favorite));
    await paint();
    const states=[];
    for(const index of [1,1,0]){
     const game=libraryShelf()[index],next=libraryShelf()[index+1]||libraryShelf()[index-1];
     librarySelectGame(game);await paint();
     controller('favorite');await paint();
     const active=document.activeElement;
     states.push({removed:!game.favorite,count:libraryShelf().length,
      visible:active!==document.body&&!librarySearchFocused()&&focusableControl(active)&&active.offsetWidth>0,
      matches:libraryShelf().length?next?.id===librarySelectedId()&&active.dataset.id===librarySelectedId()&&libraryShelf().some(g=>g.id===active.dataset.id):!librarySelectedId()});
    }
    return states;
   },layout);
   assert.deepEqual(result,[2,1,0].map(count=>({removed:true,count,visible:true,matches:true})),layout+' favorite removal');
   if(layout==='vienna'){
    await page.evaluate(()=>controller('activate'));
    assert.ok(await page.evaluate(()=>libraryShelf().length>0&&document.activeElement.dataset.id===librarySelectedId()),'A leaves empty Favorites on the next shelf');
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
