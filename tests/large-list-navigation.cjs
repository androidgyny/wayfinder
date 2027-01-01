const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--disable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:1097,height:592}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
 const data=Array.from({length:1200},(_,i)=>({id:'stress_'+i,title:(i===1199?'Z':'A')+String(i).padStart(4,'0'),genre:'Category '+Math.floor(i/40),favorite:i%10===0,lastPlayed:i,image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="red"/></svg>')}));
 window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(data),setThemeColor:()=>{},appsPreferences:()=>'[]'};
 });
 await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
 await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
 // Switching away discards the list window, but must not stack more
 // pointer handlers on the persistent alphabet bar.
 const client=await page.context().newCDPSession(page);
 for(let pass=0;pass<3;pass++){
  await page.evaluate(()=>{setPresentation('prague');setPresentation('oxford')});
  const {result}=await client.send('Runtime.evaluate',{expression:'document.getElementById("oxford-index")'});
  const {listeners}=await client.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
  await client.send('Runtime.releaseObject',{objectId:result.objectId});
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','click']){
   assert.equal(listeners.filter(l=>l.type===type).length,1,'Oxford '+type+' after visit '+(pass+1));
  }
 }
 await client.detach();

 for(const [width,height] of [[1097,592],[800,600],[640,320],[960,280],[540,320],[1280,720]]){
  await page.setViewportSize({width,height});
  const findings=await page.evaluate(async()=>{
   const issues=[],check=(ok,msg)=>{if(!ok)issues.push(msg)};
   const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const grid=$('#grid');
   const testSelection=(list,index)=>{
    const selected=list.querySelector('.presentation-selected'),r=selected?.getBoundingClientRect(),g=list.getBoundingClientRect();
    check(selected?.dataset.id==='stress_'+index,'selection '+index+' got '+selected?.dataset.id);
    check(selected===document.activeElement,'focus '+index);
    check(r&&r.top>=g.top-1&&r.bottom<=g.bottom+1,'clipped '+index);
    check(grid.querySelectorAll('.presentation-selected').length===1,'duplicate selection');
   };
   setPresentation('oxford');await paint();
   check(grid.querySelectorAll('.game').length<64,'Oxford eagerly mounted');
   check(Math.abs(grid.scrollHeight-(1200*47+12))<2,'Oxford height '+grid.scrollHeight);
   for(const n of [1199,0,601,602,850,120,5,1100,1199]){
    if(n===1199)oxfordJump('Z');else selectPresentation('stress_'+n);
    await paint();testSelection(grid,n);
   }
   grid.scrollTop=47*600;await paint();
   check(!!grid.querySelector('[data-id="stress_600"]'),'Oxford native scroll');
   check(presentationId==='stress_1199','scroll changed selection');
   controller('up');await paint();testSelection(grid,1198);
   setPresentation('prague');await paint();
   check(grid.querySelectorAll('.game').length<250,'Prague eagerly mounted');
   grid.scrollLeft=grid.scrollWidth;await paint();
   check(!!grid.lastElementChild.querySelector('.game'),'last column blank');
   pragueOpen('genre:Category 29',true);await paint();
   let list=$('.expanded .prague-list');
   check(Math.abs(list.scrollHeight-(40*pragueSize.pitch))<2,'Prague height '+list.scrollHeight);
   pragueSelect('stress_1199',true);
   while(categoryTrackMotion.has(list))await paint();
   testSelection(list,1199);
   pragueOpen('genre:Category 0',true);pragueOpen('genre:Category 29',true);await paint();testSelection(list,1199);
   const old=games.map(g=>g.genre);
   games.forEach(g=>g.genre='All titles');rebuildGenres();update();pragueOpen('genre:All titles',true);
   list=$('.expanded .prague-list');await paint();
   check(Math.abs(list.scrollHeight-(1200*pragueSize.pitch))<2,'large column '+list.scrollHeight);
   for(const n of [550,1199,0,687]){
    pragueSelect('stress_'+n,true);
    while(categoryTrackMotion.has(list))await paint();
    testSelection(list,n);
    check(list.querySelectorAll('.game').length<64,'large column mounted');
   }
   list.scrollTop=pragueSize.pitch*70;await paint();
   check(!!list.querySelector('[data-id="stress_70"]'),'Prague native scroll');
   games.forEach((g,i)=>g.genre=old[i]);rebuildGenres();
   return issues;
  });
  assert.deepEqual(findings,[],width+'x'+height+' '+findings);
  if(width===1097){
   // The Portal's status bar takes back 24 CSS pixels after startup.
   await page.evaluate(()=>{pragueOpen('genre:All titles',true);pragueSelect('stress_1199',false,true);});
   await page.setViewportSize({width,height:height-24});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.ok(await page.evaluate(()=>{
    const list=$('.expanded .prague-list'),row=list.querySelector('.presentation-selected');
    return row.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+1;
   }),'Prague keeps the last game visible when system bars return');
  }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS Oxford and Prague large libraries, native scrolling, focus, category memory and jumps');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
