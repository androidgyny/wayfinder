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
  const featured=['Blades','Boxer','Cognate','Crossfade','Duality','Full House','iTomes','Mixtape','Raincheck','Smitchish'];
  const picker=page.locator('#appearance-presets');
  const groups=async()=>picker.evaluate(s=>Array.from(s.querySelectorAll('optgroup'),g=>[g.label,Array.from(g.children,o=>o.value)]));
  await page.evaluate(()=>showDialog('#settings-dialog'));
  const [first,second]=await groups();
  assert.deepEqual(first,['FEATURED',featured]);assert.equal(second[0],'COLLECTION');
  assert.deepEqual(second[1],await page.evaluate(names=>availableAppearancePresets().map(p=>p.name).filter(n=>!names.includes(n)),featured));
  await page.evaluate(()=>{const s=$('#appearance-presets');s.focus();controller('activate')});
  const active=()=>page.evaluate(()=>document.activeElement.textContent);
  assert.ok(second[1].includes('Field Notes'));
  assert.equal(await active(),'Blades');
  await page.evaluate(()=>controller('pageDown'));
  assert.equal(await active(),second[1][0]);
  await page.evaluate(()=>controller('up'));
  assert.equal(await active(),'Smitchish');
  await page.evaluate(()=>controller('activate'));
  assert.equal(await picker.inputValue(),'Smitchish');
  await picker.selectOption('Full House');
  assert.equal(await page.locator('#preset-apply').isEnabled(),true);
  await page.evaluate(()=>{$('#preset-name').value='My preset';saveAppearancePreset()});
  assert.ok((await groups())[1][1].includes('My preset'));
  await page.evaluate(()=>{$('#preset-name').value='boxer';saveAppearancePreset()});
  assert.deepEqual((await groups())[0][1],['Blades','boxer',...featured.slice(2)]);
  await page.evaluate(()=>deleteAppearancePreset());
  assert.deepEqual((await groups())[0],first);
  assert.deepEqual(errors,[]);console.log('PASS preset groups, gamepad navigation and saved presets');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
