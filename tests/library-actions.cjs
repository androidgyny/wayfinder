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
  const layouts=await page.evaluate(()=>{
   games.forEach((g,i)=>g.title=String.fromCharCode(65+(i%23))+i);
   return Array.from($('#presentation').options,o=>o.value);
  });
  const failed=[];
  await page.setViewportSize({width:568,height:320});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const layout of layouts){
   await page.evaluate(layout=>{
    setPresentation(layout);update();
    if(layout==='dashboard')dashboardOpen(0,'games');
    const sample={...games[0],title:'Title and subtitle with an unusually long unbroken suffix '+ 'Z'.repeat(80),genre:'Multiplayer adventure and role playing games'};
    sendaiOptionsPanel('game',sample);
    const p=$('#sendai-side'),a=$('#sendai-actions');
    if(!p.open||p.scrollWidth>p.clientWidth+1||p.scrollHeight>p.clientHeight+1||a.clientHeight<76||a.scrollWidth>a.clientWidth+1)throw Error(layout+' compact overflow '+a.clientHeight);
    nativeBack();
   },layout);
  }
  await page.setViewportSize({width:1097,height:592});
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const layout of layouts){
   try{
    const result=await page.evaluate(async layout=>{
     function check(ok,msg){if(!ok)throw Error(msg)}
     const pause=()=>new Promise(r=>setTimeout(r,54));
     while(topDialog())hideDialog('#'+topDialog().id);
     query='';genre='';favoritesOnly=false;sort='az';setPresentation(layout);update();
     const action='genreNext';
     sendaiBumper(action,true,0,false);sendaiBumper(action,true,1,false,true);sendaiBumper(action,false,0,false);
     check(topDialog()?.id==='sd-overview','missing selector');
     const buttons=[...$('#sd-categories').children];
     const target=buttons.find(b=>b.title==='Cozy');
     check(target&&target.offsetWidth,'missing category');
     controllerFocus(target,true);controller('activate');await pause();
     const items=libraryShelf();
     check(!topDialog()&&items.length&&items.every(g=>g.genre==='Cozy'),'wrong section '+genre+' '+items.length);
     const sections=libraryJumpSections(items,libraryOrder());
     const step=layout==='copenhagen'?{index:1}:sections[1];
     check(step,'no next section');
     librarySelectGame(items[0]);await pause();
     check(librarySelectedId()===items[0].id,'initial selection');
     libraryJumpStep(1,{});await pause();
     if(layout==='copenhagen')check($('#library-jump-badge').textContent==='Card 2 / '+items.length,'shuffled hand needs a position');
     const game=items[step.index];
     check(librarySelectedId()===game.id,'jump missed '+game.id+' got '+librarySelectedId());
     check(document.activeElement?.dataset.id===game.id||$('#grid .presentation-selected')?.dataset.id===game.id,'missing focused card '+document.activeElement?.className);
     sendaiEditKey(true);sendaiHoldEdit();sendaiEditKey(false);
     check(topDialog()?.id==='sendai-side'&&$('#sendai-side-title').textContent===game.title,'X wrong '+$('#sendai-side-title').textContent);
     check($('#sendai-actions').offsetWidth,'hidden menu');
     await pause();
     const art=$('#option-cover img'),frame=$('#option-cover').getBoundingClientRect();
     check(art?.naturalWidth&&Math.abs(frame.width*1.5-frame.height)<2,'portrait cover');
     check($('#option-category').textContent===game.genre&&$('#option-played').textContent===(game.lastPlayed?'Last played '+new Date(game.lastPlayed).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Never played'),'metadata');
     check($('#sendai-actions').clientHeight>=90&&$('#sendai-side').scrollHeight<=$('#sendai-side').clientHeight+1,'menu overflow');
     controller('right');check(!$('#option-cover').offsetWidth,'art on category');check($('#sendai-side').dataset.tab==='category','tab');
     controller('left');controller('down');
     if(layout==='prague'){
      for(let i=0;i<3&&!document.activeElement.innerText.includes('View artwork');i++)controller('down');
      check(document.activeElement.innerText.includes('View artwork'),'gallery action after column controls');
     }
     if(layout==='copenhagen'){
      check(document.activeElement.innerText.includes('Move card'),'missing Move card action');
      controller('down');
     }
     controller('activate');
     check(topDialog()?.id==='sendai-gallery','gallery');
     controller('right');controller('back');await pause();
     check(librarySelectedId()===items[(step.index+1)%items.length].id,'gallery return '+librarySelectedId());
     sendaiEditKey(true);sendaiEditKey(false);
     check(topDialog()?.id==='editor'&&draft.id===librarySelectedId(),'tap X '+topDialog()?.id);
     nativeBack();await pause();
     sendaiEditKey(true);sendaiHoldEdit();sendaiEditKey(false);
     controller('pageUp');
     check($('#sendai-side-title').textContent===game.title,'previous game');
     const actions=$('#sendai-actions');
     for(let i=1;i<actions.children.length;i++)controller('down');
     const last=document.activeElement.getBoundingClientRect(),bounds=actions.getBoundingClientRect();
     check(document.activeElement===actions.lastElementChild&&last.bottom<=bounds.bottom+1,'last action out of view');
     controller('back');await pause();
     check(librarySelectedId()===game.id,'stepped game lost');
     return items.length;
    },layout);
    console.log(layout,result);
   }catch(e){failed.push(layout+' '+e.message.split('\n')[0]);}
  }
  await page.evaluate(()=>{
   setPresentation('library');setGenre('Cozy');controllerFocus($('#grid .game'),true);
   sendaiBumper('genreNext',true,0,false);sendaiBumper('genreNext',false,0,true);
   sendaiEditKey(true);sendaiEditKey(false,true);
   pageTrigger(1,true);window.dispatchEvent(new Event('blur'));
  });
  await page.waitForTimeout(550);
  assert.deepEqual(await page.evaluate(()=>[genre,!!topDialog(),!!triggerHold]),['Cozy',false,false]);
  await page.evaluate(()=>{
   query='this-search-returns-no-games';update();
   sendaiEditKey(true);
  });
  await page.waitForTimeout(525);
  assert.deepEqual(await page.evaluate(()=>[topDialog()?.dataset.tab,$('#sendai-side [data-tab="game"]').disabled]),['category',true]);
  await page.evaluate(()=>{sendaiEditKey(false);controller('back');sendaiBumper('genrePrev',true,0,false)});
  await page.waitForTimeout(525);
  assert.equal(await page.evaluate(()=>{sendaiBumper('genrePrev',false,0,false);return topDialog()?.id}),'sd-overview');
  await page.evaluate(()=>{
   controller('back');
   query='';$('#search').value='';sort='az';
   games.forEach((g,i)=>g.genre=['all','favorites','recent','dashboard','Cozy'][i%5]);
   rebuildGenres();
  });
  for(const layout of ['sendai','kyoto','library','bath','dashboard','seattle','hongkong']){
   const collisions=await page.evaluate(async layout=>{
    genre='';favoritesOnly=false;setPresentation(layout);update();
    const list=librarySections().list,issues=[];
    const pick=async(i,index)=>{
     libraryOpenSection(i);
     if(index!=null)librarySelectGame(libraryShelf()[index]);
     await new Promise(requestAnimationFrame);
     return [librarySelectedId(),categoryPlaceKey()];
    };
    for(const name of ['all','favorites','recent','dashboard']){
     const user=list.findIndex(s=>s.genre===name);
     const builtin=list.findIndex(s=>!s.genre&&(name==='all'?!s.home&&!s.recent&&!s.favorite:name==='favorites'?s.favorite:name==='dashboard'?s.home:s.recent));
     if(user<0||builtin<0)continue;
     const initial=await pick(builtin,6),custom=await pick(user,11),restored=await pick(builtin);
     if(!initial[0]||initial[1]===custom[1]||initial[0]!==restored[0])issues.push(name);
    }
    return issues;
   },layout);
   assert.deepEqual(collisions,[],layout+' user categories keep independent positions');
  }
  // Reload the original fixture before checking persistent selections.
  await page.reload();await ready();
  for(const layout of ['bend','brussels','copenhagen']){
   const id=await page.evaluate(async layout=>{
    genre='';favoritesOnly=false;query='';sort='az';setPresentation(layout);update();
    libraryOpenSection(librarySections().list.findIndex(s=>s.genre==='Co-op'));
    const target=libraryShelf()[8];
    librarySelectGame(target);
    await new Promise(requestAnimationFrame);
    persist();
    return target.id;
   },layout);
   await page.reload();await ready();
   assert.deepEqual(await page.evaluate(()=>[presentation,genre,librarySelectedId(),document.activeElement.dataset.id]),
    [layout,'Co-op',id,id],layout+' restores category, game and focus after restart');
  }
  console.log('failures',failed,'errors',errors.slice(0,6));
  assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
