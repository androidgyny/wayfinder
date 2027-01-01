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
const c=await page.context().newCDPSession(page);
const flick=async(x,y,dx,dy,delay=1700)=>{const input=(type,t)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx*t,y:y+dy*t}]});await input('touchStart',0);for(let i=1;i<=9;i++)await input('touchMove',i/9);await input('touchEnd');if(delay>=1000){await page.waitForFunction(()=>shelfScroll?.moving);await page.waitForFunction(()=>!shelfScroll,{},{timeout:6000})}else await page.waitForTimeout(delay)};

 const preset=name=>page.evaluate(name=>{applyAppearanceValues(builtinAppearancePresets.find(v=>v.name===name).values);focusStartupGame()},name);
 const keys=(...seq)=>page.evaluate(seq=>seq.forEach(a=>controller(a)),seq);
 const check=async label=>{
  const s=await page.evaluate(()=>{
   const view=$('#grid').getBoundingClientRect(),tile=$('#grid .game.presentation-selected'),r=tile?.getBoundingClientRect();
   return {selected:presentationId,button:tile?.dataset.id,count:document.querySelectorAll('#grid .game').length,
    visible:!!r&&r.top>=view.top-3&&r.bottom<=view.bottom+3&&r.left>=view.left-3&&r.right<=view.right+3};
  });
  assert.ok(s.visible&&s.selected===s.button&&s.count<90,label+JSON.stringify(s));return s.selected;
 };
 await page.evaluate(()=>{window.testPlays=[];play=id=>testPlays.push(id)});
 await preset('Dawn');
 await flick(760,260,-370,0,300);
 assert.equal(await page.evaluate(()=>taipeiCategory),'favorites');
 await keys('right','activate');assert.deepEqual(await page.evaluate(()=>[taipeiCategory,filtered.length,filtered[0].id]),['recent',20,'g23']);
 await keys('back','left','left','activate');await page.waitForTimeout(300);
 await page.evaluate(()=>{const {columns}=taipeiGridMetrics();taipeiSelect((Math.ceil(filtered.length/columns)-1)*columns-1,true)});
 const inset=await page.evaluate(()=>{
  const h=$('#taipei-heading'),old=h.textContent,r=document.createRange();
  h.textContent='Action RPGs';r.selectNodeContents(h);
  const room=h.getBoundingClientRect().right-r.getBoundingClientRect().right;
  h.textContent=old;return room;
 });
 assert.ok(inset>=3,'last letter needs space before the clipping boundary');
 const start=await check('last full row');await keys('down','up');assert.equal(await check('column'),start);
 await page.evaluate(()=>taipeiSelect(0,true));await page.waitForTimeout(250);
 await flick(540,465,0,-310);
 const landed=await check('Dawn fling');assert.notEqual(landed,'g0');
 await keys('activate');assert.equal(await page.evaluate(()=>testPlays.pop()),landed);
 await keys('back');await page.click('.dawn-deal');await page.click('#kyoto-index div button:last-child');await page.click('#kyoto-index div button:first-of-type');await check('random');
 await preset('Cognate');
 for(const view of ['list','grid','carousel']){
  await page.evaluate(v=>{setHongKongOptions(v,'light');hongkongPane='games';hongkongSelect(0)},view);
  await page.waitForTimeout(300);
  const swipe=ms=>view==='carousel'?flick(800,241,-480,0,ms):flick(346,455,0,-285,ms);
  await swipe(2000);const id=await check(view+' settled');assert.notEqual(id,'g0');
  await keys('activate');assert.equal(await page.evaluate(()=>testPlays.pop()),id);
  await swipe(100);await keys('activate');await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>testPlays),[],view+' momentum launched');
  await check(view+' stopped');
  await keys(view==='carousel'?'right':'down');await page.waitForTimeout(230);await check(view+' direction');
  await page.evaluate(()=>hongkongSelect(1107));await page.waitForTimeout(200);assert.equal(await check(view+' deep jump'),'g1107');
 }
 await page.evaluate(()=>{sendaiOptionsPanel('game')});await page.getByRole('button',{name:/Change view/}).click();await page.click('#kyoto-index div button:last-child');await page.waitForTimeout(300);assert.equal(await check('menu view'),'g1107');
 assert.deepEqual(errors,[]);console.log('PASS Dawn and Cognate navigation, held-X view, surprise, column and touch handoff');
}finally{await browser.close()}})();
