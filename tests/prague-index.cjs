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
  await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(x=>x.values.presentation==='prague').values);
   setPresentation('prague');update();
  });
  const shape=()=>page.evaluate(()=>[pragueSize.slots,pragueSize.lines]);
  const key=a=>page.evaluate(a=>controller(a),a);
  const place=()=>page.evaluate(()=>praguePlace());
  const widths=()=>page.evaluate(()=>pragueColumns.map(c=>c.section.getBoundingClientRect().width));
  assert.deepEqual(await shape(),[4,6]);
  const original=await widths();
  assert.equal(new Set(original).size,1);
  await key('right');
  await page.waitForTimeout(200);
  assert.deepEqual(await widths(),original);
  assert.equal(await page.evaluate(()=>$('#grid').scrollLeft),0);
  await page.locator('#pg-index').tap();
  await key('edit');
  const pin=(await place()).pin;
  assert.ok(pin&&pin!=='favorites');
  assert.equal(await page.evaluate(()=>new Set(pragueColumns.map(c=>c.key)).size),6);
  await page.evaluate(()=>{pragueOpen('favorites',true);pragueSelect('g400')});
  await page.waitForTimeout(250);
  const before=await place();
  for(const [action,target] of [['Show in category','genre:Platformers'],['Show in Favorites','favorites']]){
   await page.locator('#pg-options').tap();
   await page.getByText(action,{exact:true}).first().tap({timeout:3000});
   assert.equal((await place()).key,target);
   assert.equal(await page.evaluate(()=>presentationId),'g400');
  }
  await key('back');
  assert.deepEqual(await place(),before);
  await page.fill('#search','Game 0400');
  await page.waitForFunction(()=>filtered.length===1);
  assert.equal(await page.evaluate(()=>pragueColumns.length),2);
  await page.fill('#search','');
  await page.waitForFunction(()=>filtered.length===1200);
  assert.deepEqual(await place(),before);
  await page.evaluate(()=>{
   for(const [option,value] of [['paper','on'],['density','folio'],['accents','on']]){
    const b=$('#prague-'+option);b.value=value;b.dispatchEvent(new Event('change'));
   }
  });
  assert.deepEqual(await shape(),[3,5]);
  await page.waitForFunction(()=>JSON.parse(localStorage.view).pragueOptions?.density==='folio',{},{timeout:3000});
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>pragueOptions),{paper:'on',density:'folio',accents:'on'});
  assert.equal((await place()).pin,pin);
  assert.equal(await page.evaluate(()=>presentationId),'g400');
  // Dispatch faster than WebView can paint. Options must still target the
  // latest row, even before the deferred focus has settled.
  await page.evaluate(()=>{
   for(let i=0;i<8;i++)controller('down',true);
  });
  assert.equal(await page.evaluate(()=>currentGame().id),'g480');
  await page.waitForFunction(()=>document.activeElement.dataset.id==='g480',null,{timeout:2000});
  await page.evaluate(()=>{
   for(let i=0;i<8;i++)controller('up',true);
   controller('edit');
  });
  assert.equal(await page.evaluate(()=>presentationId),'g400');
  await key('back');
  for(const paper of ['on','off']){
   await page.evaluate(paper=>{setPragueOptions({paper});update()},paper);
   for(const id of ['palette','interface-contrast','selection-style','cover-border','title-weight']){
    const values=await page.evaluate(id=>{
     const control=$('#'+id),initial=control.value;
     const set=v=>{control.value=v;control.dispatchEvent(new Event('change',{bubbles:true}))};
     const samples=[...control.options].slice(0,3).map(o=>{
      set(o.value);
      const row=$('.expanded .presentation-selected');
      return JSON.stringify([getComputedStyle(row).backgroundColor,getComputedStyle(row).boxShadow,
       getComputedStyle(row.querySelector('.cover')).border,getComputedStyle(row.querySelector('.game-title')).fontWeight,
       getComputedStyle($('.prague-column')).borderRightColor]);
     });
     set(initial);return samples;
    },id);
    assert.equal(new Set(values).size,values.length,id+' paper='+paper);
   }
  }
  await page.evaluate(()=>{setPragueOptions({});update()});
  for(const [width,height,slots] of [[800,600,3],[640,360,2]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(n=>pragueSize.slots===n,slots,{timeout:3000});
  }
  assert.deepEqual(await shape(),[2,4]);
  await page.evaluate(()=>setPresentation('seattle'));
  for(const id of ['pg-index','pg-foot','pg-matches'])assert.equal(await page.locator('#'+id).isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS fixed columns, pin, cross-references, search, saved options, resizing and layout isolation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
