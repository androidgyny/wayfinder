const {chromium}=require('playwright'), assert=require('node:assert/strict'), path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const games=Array.from({length:1255},(_,i)=>({id:'g'+i,title:'Game '+String(i).padStart(4,'0'),genre:i<14?'Pinball & brick breakers':'Other',image:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="tomato"/></svg>',favorite:false,kind:'app',package:'test.app'}));
   window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(games),appsPreferences:()=>'[]',setThemeColor:()=>{},launch:id=>window.launched=id};
  });
  await p.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await p.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  const preset=name=>p.evaluate(n=>{
   applyAppearanceValues(builtinAppearancePresets.find(x=>x.name===n).values);
   setGenre('Pinball & brick breakers');librarySelectGame(filtered[6])
  },name);
  const key=async action=>p.evaluate(action=>controller(action),action);
  const id=()=>p.evaluate(()=>presentationId);
  for(const name of ['Field Notes','iTomes']){
   await preset(name);
   const group=await p.evaluate(n=>Array.from(document.querySelectorAll('#appearance-presets optgroup option'))
    .find(x=>x.textContent===n||x.value===n)?.parentElement.label,name);
   assert.equal(group,name==='Field Notes'?'COLLECTION':'FEATURED',name+' preset group');
   if(name==='Field Notes'){
    await key('right');assert.equal(await id(),'g13');await key('left');assert.equal(await id(),'g6');
    await p.locator('#note-ribbon').tap();await key('down');await p.locator('#note-ribbon').tap();assert.equal(await id(),'g6');
    await p.locator('#note-ribbon').tap();await key('pageDown');await key('up');await key('pageUp');assert.equal(await id(),'g4');
    assert.equal(await p.locator('#bath-position').textContent(),'Page 1 of 2');
    const bookmark=async label=>{
     await p.evaluate(()=>sendaiOptionsPanel('game'));
     for(let n=0;n<6&&!await p.evaluate(s=>document.activeElement.textContent.includes(s),label);n++)await key('down');
     assert.ok(await p.evaluate(s=>document.activeElement.textContent.includes(s),label),label);
     await key('activate');
    };
    await bookmark('Bookmark this game');
    assert.equal(await p.locator('#grid .noted').getAttribute('data-id'),'g4');
    await key('pageDown');await bookmark('Return to bookmark');assert.equal(await id(),'g4');
    await bookmark('Remove bookmark');assert.equal(await p.locator('#grid .noted').count(),0);
   }else{
    assert.equal(await p.evaluate(()=>cupertinoSpacing),'airy');
    await key('down');assert.equal(await p.locator('.flow-row').count(),4);
    await key('down');assert.equal(await id(),'g7');await key('back');assert.equal(await p.locator('#flow-panel').isVisible(),false);
    await key('pageDown');assert.equal(await id(),'g12');await key('pageUp');assert.equal(await id(),'g7');
    await p.locator('#flow-toggle').tap({timeout:2000});await p.locator('.flow-row').nth(2).tap({timeout:2000});assert.equal(await id(),'g8');
    await key('back');await p.evaluate(()=>setCupertinoOptions('off','compact'));
   }
   for(const [width,height] of [[1097,592],[960,540],[800,600],[720,480],[1280,800],[1260,540],[640,360],[480,320]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(170);
    const issues=await p.evaluate(()=>{
     const selectors=presentation==='bath'?['#note-ribbon','#bath-next','#bath-position',...(innerWidth>600?['#bath-title','#bath-cover']:['#grid .bath-row'])]:['#category-current','#flow-toggle','#presentation-play','#presentation-edit','#presentation-seek','#grid .presentation-selected .cover'];
     const out=[];
     for(const q of selectors){
      const n=$(q),r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      if(!r.width||r.x< -1||r.y< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||(!n.contains(hit)&&n.matches('button,input')&&!n.disabled))out.push([q,Math.round(r.x),Math.round(r.y),hit?.id||hit?.className])
     }
     return out
    });
    if(issues.length)errors.push({width,height,name,issues});
   }
   await p.setViewportSize({width:1097,height:592});
   await p.evaluate(()=>{setGenre('');librarySelectGame(filtered[1254])});
   assert.ok(await p.locator('#grid .game').count()<=15);
  }
  assert.deepEqual(errors,[]);console.log('PASS Featured shelves, page memory, ribbon, index, controls and geometry')
 }finally{await browser.close()}
})()
