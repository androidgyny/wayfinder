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
  await page.emulateMedia({reducedMotion:'reduce'});
  const layouts=await page.evaluate(()=>{
   games.forEach((g,i)=>g.genre='Category '+String(i%34).padStart(2,'0')+(i%3?'':' with a very long title and multiple lines'));
   rebuildGenres();
   return Array.from($('#presentation').options,o=>o.value);
  });
  for(const layout of layouts){
   await page.evaluate(layout=>{
    setPresentation(layout);update();sendaiOverview();
    const pane=$('#sd-overview'),list=$('#sd-categories'),rect=pane.getBoundingClientRect();
    const check=(ok,msg)=>{if(!ok)throw Error(layout+' '+msg)};
    check(!list.querySelector('svg')&&list.querySelector('small'),'text and counts');
    check(rect.width<=490&&rect.height===innerHeight&&(rect.left===0||rect.right===innerWidth),'sidebar geometry '+JSON.stringify(rect));
    check(list.scrollWidth<=list.clientWidth+1&&pane.scrollHeight<=pane.clientHeight+1,'overflow');
    check(list.querySelector('[aria-current=true]')===document.activeElement,'active category');
    for(let i=0;i<30;i++)controller('pageDown');
    const last=list.lastElementChild.getBoundingClientRect();
    check(list.lastElementChild===document.activeElement&&last.bottom<=list.getBoundingClientRect().bottom+1,'page down');
    for(let i=0;i<30;i++)controller('pageUp');
    check(list.firstElementChild===document.activeElement,'page up');
    controller('back');check(!topDialog(),'cancel');
   },layout);
  }
  for(const layout of layouts){
   const pair=await page.evaluate(layout=>{
    setPresentation(layout);update();
    if(layout==='dashboard')dashboardOpen(0,'games');
    function styles(id){
     const panel=$(id),row=panel.querySelector(':is(#sendai-actions,#sd-categories) button:enabled'),badge=panel.querySelector('footer b');
     row.focus();
     const s=getComputedStyle(panel),r=getComputedStyle(row),b=getComputedStyle(badge);
     return [s.width,s.background,s.padding,s.backdropFilter,r.background,r.color,r.font,r.padding,r.borderRadius,b.background,b.color];
    }
    sendaiOptionsPanel('game');
    const options=styles('#sendai-side');
    hideDialog('#sendai-side');sendaiOverview();
    const categories=styles('#sd-overview');
    controller('back');
    return [options,categories];
   },layout);
   assert.deepEqual(pair[0],pair[1],layout+' menu styles '+JSON.stringify(pair));
  }
  for(const view of ['list','carousel']){
   await page.evaluate(view=>{
    setPresentation('sendai');setSendaiOptions({...sendaiOptions,view});update();galleryFocus();
   },view);
   const art=view==='list'?'#sendai-art':'#grid .presentation-selected .sendai-thumbnail';
   await page.waitForSelector(art,{state:'visible',timeout:3000});
   await page.evaluate(()=>sendaiOverview());
   const cover=await page.locator(art).boundingBox(),pane=await page.locator('#sd-overview').boundingBox();
   assert.ok(cover.x+cover.width<=pane.x||pane.x+pane.width<=cover.x,view+' cover obscured');
   assert.equal(pane.x===0,view==='list');
   await page.evaluate(()=>controller('back'));
  }
  await page.setViewportSize({width:640,height:360});
  await page.evaluate(()=>{setPresentation('library');update();sendaiOverview()});
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('PageDown');
  assert.ok(await page.evaluate(()=>$('#sd-categories').scrollTop>0));
  await page.locator('#sd-categories button').last().tap();
  assert.equal(await page.evaluate(()=>!!topDialog()),false);

  // Check incoming category names while the finger is down. A check after
  // touchEnd alone misses labels that are only repainted on scrollend.
  await page.evaluate(()=>{
   games.forEach((game,i)=>game.genre='Category '+String(i%40).padStart(2,'0'));
   genre='';favoritesOnly=false;query='';rebuildGenres();update();
  });
  const session=await page.context().newCDPSession(page);
  const touch=(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  for(const mode of ['hongkong','bath','bend','brussels','florence','manhattan','sedona']){
   await page.evaluate(mode=>{setPresentation(mode);update()},mode);
   const tabs=page.locator('#'+mode+'-tabs');
   await tabs.waitFor({state:'visible'});
   if(mode==='sedona'){
    // The player uses a single category selector in its title bar.
    const label=tabs.locator('.current');
    assert.ok(await label.isVisible()&&(await label.innerText()).trim());
    await label.tap();
    assert.ok(await page.locator('#sd-overview').isVisible());
    assert.ok(await page.locator('#sd-categories button').count()>=40);
    await page.evaluate(()=>hideDialog('#sd-overview'));
    continue;
   }
   if(mode==='bend'){
    // The video store has one aisle sign between buttons instead of a scroll strip.
    const name=tabs.locator('#bend-sign-name'),initial=await name.textContent();
    await tabs.locator('.bend-chevron').last().tap();
    assert.notEqual(await name.textContent(),initial);
    await tabs.locator('.bend-chevron').first().tap();
    assert.equal(await name.textContent(),initial);
    await tabs.locator('.current').tap();
    assert.ok(await page.locator('#sd-overview').isVisible());
    await page.evaluate(()=>hideDialog('#sd-overview'));
    continue;
   }
   const box=await tabs.boundingBox(),y=box.y+box.height/2;
   const start=await tabs.evaluate(n=>n.scrollLeft);
   await touch('touchStart',box.x+box.width*.85,y);
   try{
    for(let i=1;i<=8;i++)await touch('touchMove',box.x+box.width*(.85-.09*i),y);
    await page.waitForFunction(({mode,start})=>document.getElementById(mode+'-tabs').scrollLeft>start+50,{mode,start},{timeout:2000});
    const labels=await tabs.evaluate(n=>{
     const box=n.getBoundingClientRect();
     return Array.from(n.children).filter(tab=>{
      const r=tab.getBoundingClientRect();
      return r.width>0&&r.left>=box.left&&r.right<=box.right;
     }).map(tab=>getComputedStyle(tab).visibility==='visible'&&tab.innerText.trim().length>0);
    });
    assert.ok(labels.length&&labels.every(Boolean),mode+' shows category names during drag');
   }finally{await touch('touchEnd')}
  }
  // Hyperstack turns a page on release instead of scrolling a tab strip.
  await page.evaluate(()=>{setPresentation('paloalto');stackOpenAt(0);stackShowDesk()});
  const desk=page.locator('#paloalto-tabs'),box=await desk.boundingBox(),y=box.y+box.height/2;
  await touch('touchStart',box.x+box.width*.85,y);
  for(let i=1;i<=8;i++)await touch('touchMove',box.x+box.width*(.85-.09*i),y);
  await touch('touchEnd');
  await page.waitForFunction(()=>stackCursor===12,null,{timeout:2000});
  assert.equal(await desk.locator('strong:visible').count(),12);
  assert.deepEqual(errors,[]);
  console.log('Sidebar navigation and geometry passed in '+layouts.length+' layouts, including keyboard and touch checks.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
