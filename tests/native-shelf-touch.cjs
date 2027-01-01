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
  // Deliver real Chromium touch flings, including compositor momentum.
  const cdp=await page.context().newCDPSession(page);
  await page.evaluate(()=>{window.picks=[];play=id=>picks.push(id)});
  const layouts='abbotsford library atlantis berlin cambridge portland dashboard hongkong oxford prague redmond sanfrancisco tacoma taipei ulm vienna'.split(' ');
  for(const mode of layouts){
   await page.evaluate(l=>{
    query='';genre='';favoritesOnly=false;
    applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===l).values);
    if(l==='dashboard')dashboardOpen(0,'games');
    if(['taipei','portland','ulm','tacoma','cambridge'].includes(l))libraryOpenSection(3);

    focusStartupGame();picks.length=0;
   },mode);
   await page.waitForTimeout(350);
   const horizontal=mode==='vienna';
   const box=await page.evaluate(()=>{
    const grid=$('#grid'),node=grid.querySelector('.prague-column.expanded .prague-list,.seattle-shelf,.vienna-row')||grid;
    const r=node.getBoundingClientRect(),x=Math.max(0,r.x),y=Math.max(0,r.y);
    return {x,y,w:Math.min(innerWidth,r.right)-x,h:Math.min(innerHeight,r.bottom)-y};
   });
   const touch=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[
    {x:box.x+box.w*(horizontal?t:.5),y:box.y+box.h*(horizontal?.46:t)}
   ]});
   const flick=async()=>{
    await touch('touchStart',.81);
    for(let i=1;i<=7;i++)await touch('touchMove',.81-i*.08);
    await touch('touchEnd');
    await page.waitForFunction(()=>shelfScroll?.moving,null,{timeout:1500});
   };
   for(const phase of ['brake','settle']){
    await flick();
    if(phase==='brake'){
     await page.waitForTimeout(70);
     await page.evaluate(()=>controller('activate'));
    }else if(mode==='abbotsford'||mode==='taipei'){
     // The first fling can send scrollend after the second pointerdown.
     await page.waitForTimeout(70);
     await flick();
     await page.waitForTimeout(90);
     await page.evaluate(()=>controller('edit'));
    }
    await page.waitForFunction(()=>!shelfScroll&&!shelfBrake,null,{timeout:5500});
    await page.waitForTimeout(320);
    const result=await page.evaluate(()=>{
     const sid=librarySelectedId();
     const grid=$('#grid'),scope=grid.querySelector('.prague-column.expanded .prague-list,.seattle-shelf,.vienna-row')||grid;
     const card=scope.querySelector('.game[data-id="'+CSS.escape(sid)+'"]');
     const r=card?.getBoundingClientRect(),b=scope.getBoundingClientRect();
     const visible=r&&r.width>0&&r.bottom>Math.max(0,b.top)&&r.top<Math.min(innerHeight,b.bottom)&&
      r.right>Math.max(0,b.left)&&r.left<Math.min(innerWidth,b.right);
     return {sid,visible,picks:[...picks],dialog:topDialog()?.id};
    });
    assert.ok(result.visible,mode+' '+phase+' should show '+result.sid);
    assert.deepEqual(result.picks,[],mode+' '+phase+' unexpectedly played');
    assert.ok(!result.dialog,mode+' '+phase+' unexpectedly opened a menu');
   }
   const selection=await page.evaluate(()=>{
    const id=librarySelectedId();controller('activate');
    const dialog=topDialog();if(dialog)controller('back');
    return {id,played:picks[0],dialog:dialog?.id};
   });
   assert.ok(selection.dialog==='sendai-side'||selection.played===selection.id,mode+' '+JSON.stringify(selection));
   console.log('PASS',mode,'touch to gamepad');
  }
  // A WebView carousel snap may finish on the exact center of the next
  // card after gamepad navigation. Its focus ring must move with the title.
  await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='hongkong').values);
   setHongKongOptions('carousel','dark');hongkongPane='games';hongkongSelect(40);
  });
  await page.waitForTimeout(300);
  const snap=await page.evaluate(async()=>{
   const grid=$('#grid'),card=grid.querySelector('.presentation-selected'),next=card.nextElementSibling;
   grid.scrollLeft+=next.offsetLeft-card.offsetLeft;
   await new Promise(resolve=>setTimeout(resolve,350));
   return {selected:presentationId,focus:document.activeElement.dataset.id,expected:next.dataset.id};
  });
  assert.equal(snap.selected,snap.expected,'snap selects centered game');
  assert.equal(snap.focus,snap.selected,'no second outline after snap');
  // WebView may send a compatibility click into the dialog that replaced
  // the held target. The next deliberate touch must still work immediately.
  for(const mode of ['library','oxford','redmond']){
   await page.evaluate(m=>{
    applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===m).values);
    query=genre='';favoritesOnly=false;update();picks.length=0;
   },mode);
   await page.waitForTimeout(500);
   const pt=await page.evaluate(()=>{
    for(const card of document.querySelectorAll('#grid .game[data-id]')){
     const r=card.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
     if(card.contains(document.elementFromPoint(x,y)))return {x,y,id:card.dataset.id};
    }
   });
   assert.ok(pt,mode+' has a visible game');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pt.x,y:pt.y}]});
   await page.waitForFunction(()=>document.querySelector('#sendai-side').open,null,{timeout:2000});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForTimeout(100);
   assert.deepEqual(await page.evaluate(()=>[topDialog()?.id,topDialog()?._game?.id,picks]),['sendai-side',pt.id,[]],mode+' release stays in options');
   await page.locator('#sendai-side .sd-dismiss').tap({timeout:2500});
   await page.waitForFunction(()=>!topDialog(),null,{timeout:1500});
  }
  await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='prague').values);
   query=genre='';favoritesOnly=false;update();pragueOpen('favorites',false);
   document.body.dataset.input='touch';
  });
  await page.waitForTimeout(300);
  const swipeBoard=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:215}]:[]});
  await page.evaluate(()=>controller('right'));
  assert.ok(await page.evaluate(()=>$('#grid').classList.contains('pg-tracking')));
  await swipeBoard('touchStart',900);
  for(let x=860;x>=350;x-=40){await swipeBoard('touchMove',x);await page.waitForTimeout(14)}
  await swipeBoard('touchEnd');
  await page.waitForFunction(()=>pragueBoard.left>0&&!pragueHorizontal&&!categoryTrackMotion.has($('#grid')),null,{timeout:3500});
  assert.ok(await page.evaluate(()=>{
   const r=$('.prague-column.expanded .presentation-selected').getBoundingClientRect();
   return r.left>=0&&r.right<=innerWidth&&Math.abs($('#grid').scrollLeft-pragueBoard.left*pragueSize.width)<2&&!picks.length;
  }),'a swipe lands on whole columns with the selected game visible');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
