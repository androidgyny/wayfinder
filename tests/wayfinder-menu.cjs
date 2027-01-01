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
   const data = Array.from({length:60},(_,i)=>({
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
  let tested=0;
  for(const [width,height] of [[1097,592],[640,360],[800,600]]){
   await page.setViewportSize({width,height});
   for(const layout of layouts){
    const before=await page.evaluate(async layout=>{
     setPresentation(layout);update();
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const marks=[...document.querySelectorAll('[data-wayfinder-menu]')].filter(focusableControl);
     if(!marks.length)return null;
     const n=marks[0],mark=n.querySelector('.mark');
     const r=(mark?.getClientRects().length?mark:n).getBoundingClientRect();
     const x=r.x+r.width/2,y=r.y+r.height/2;
     return {count:marks.length,id:presentationId,x,y,visible:r.width>0&&r.height>0&&n.contains(document.elementFromPoint(x,y)),
      accessible:controllerControlList(document).includes(n)&&n.matches('button,[role=button]')};
    },layout);
    const what=layout+' @'+width;
    if(width===1097)assert.equal(!!before,!['redmond','ulm','hongkong'].includes(layout),what+' branding');
    if(!before)continue;
    assert.equal(before.count,1,what+' has one visible shortcut');
    assert.ok(before.visible&&before.accessible,what+' has a usable hit area');
    await page.touchscreen.tap(before.x,before.y);
    await page.waitForFunction(()=>topDialog()?.id==='kyoto-index',null,{timeout:1800});
    const result=await page.evaluate(()=>{
     const menu=topDialog(),labels=[...menu.querySelectorAll('div button')].map(b=>b.textContent);
     const overflow=menu.scrollWidth-menu.clientWidth;
     for(let i=0;i<labels.indexOf('Library settings');i++)controller('down');controller('activate');
     const dialog=topDialog()?.id;
     controller('back');
     return {labels,dialog,closed:!topDialog(),overflow,id:presentationId};
    });
    const custom={bend:['Video club card'],sedona:['Player controls'],rochester:[await page.evaluate(()=>rochesterOptions.view==='table'?'Contact sheet':'Light table')]};
    assert.deepEqual(result.labels,[...(custom[layout]||[]),...(layout==='seattle'?['Home','Library','Categories','Favorites','Recent games','Search','Surprise me']:[]),'Apps','Add game','Library settings','Category options'],what);
    assert.equal(result.dialog,'settings-dialog',what);
    assert.ok(result.closed&&result.overflow<=1,what+' closes cleanly');
    assert.equal(result.id,before.id,what+' preserves selection');
    tested++;
   }
  }
  assert.deepEqual(errors,[]);
  console.log(tested+' Wayfinder menu checks passed');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
