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
  const act=(...keys)=>page.evaluate(keys=>keys.forEach(k=>controller(k)),keys);
  const sel=()=>page.evaluate(()=>presentationId);
  const view=()=>page.evaluate(()=>rain.save().state.page);
  const apply=()=>page.evaluate(()=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Raincheck').values);focusStartupGame()});
  const check=async()=>{
   const problems=await page.evaluate(()=>{
    const problems=[];
    const nodes=document.querySelectorAll('.rc .on');
    if(nodes.length!==1)problems.push('focus count '+nodes.length);
    const box=nodes[0]?.getBoundingClientRect();
    if(!box||box.left<0||box.right>innerWidth+1||box.bottom>innerHeight+1||box.top<0)problems.push('clipped focus');
    if(document.activeElement!==nodes[0])problems.push('wrong focus '+document.activeElement.className);
    for(const tile of document.querySelectorAll('.rc .game,.rc .feature')){
     const r=tile.getBoundingClientRect();
     if(Math.abs(r.width*1.5-r.height)>1)problems.push('ratio '+r.width+' x '+r.height)
    }
    return problems
   });assert.deepEqual(problems,[],await view())
  };
  await apply();await check();
  assert.equal(await sel(),'g23');
  const retained=await page.evaluate(()=>{
   const shelf=$('.rc .bottom'),cover=$('.rc .rail [data-cmd="pick:2"] img');
   controller('right');controller('right');
   return shelf===$('.rc .bottom')&&cover===$('.rc .rail .on img')&&
    $('.rc .byline h1').textContent===$('.rc .rail .on').title&&!!$('.rc .byline .sep');
  });
  assert.ok(retained,'Home retains the lower shelf and overlapping covers');
  await check();await act('activate');await check();
  assert.equal(await view(),'detail');
  assert.equal(await page.evaluate(()=>window.launched),undefined);
  await act('activate');assert.equal(await page.evaluate(()=>window.launched),'g21');
  await act('back','up','activate');await check();
  assert.equal(await page.locator('.rc .game').count(),16);
  await page.evaluate(()=>librarySelectGame(filtered[1040]));
  await act('down','right');assert.equal(await sel(),'g1049');
  await act('search');await page.locator('#search').fill('1199');assert.equal(await sel(),'g1199');
  await page.setViewportSize({width:1097,height:304});
  await page.waitForTimeout(100);
  assert.ok(await page.evaluate(()=>{
   const input=$('#search'),box=input.parentElement.getBoundingClientRect(),r=input.getBoundingClientRect();
   return r.top>=box.top-1&&r.bottom<=box.bottom+1&&box.bottom<=$('.ks-summary').getBoundingClientRect().top+1&&getComputedStyle(input).outlineStyle==='none'
  }),'keyboard-sized viewport keeps the input inside one focus frame');
  await page.setViewportSize({width:1097,height:592});
  await act('back');assert.equal(await sel(),'g1049');
  await act('activate','down','right','activate','back','back');await check();
  assert.equal(await sel(),'g1049');
  await page.evaluate(()=>persist());await page.reload();await ready();await check();
  assert.equal(await sel(),'g1049');
  await act('genrePrev');await check();await act('activate');await check();
  assert.equal(await page.evaluate(()=>genre),'Co-op');
  await act('back','back');await check();
  assert.equal(await sel(),'g21');
  await act('genreNext');assert.equal(await page.locator('.rc .fav').count(),0);
  await act('genreNext');const first=await sel();
  await page.locator('.rc .shuffle').click();assert.notEqual(await sel(),first);
  await page.evaluate(()=>rain.surprise());assert.equal(await view(),'detail');
  const pick=await sel();await page.evaluate(()=>rain.surprise());assert.notEqual(await sel(),pick);
  await page.evaluate(()=>{rain.home();seattleOpen()});
  for(const [width,height] of [[640,360],[800,480],[1280,800],[1097,592]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(140);
   await page.evaluate(()=>librarySelectGame(filtered[1199]));await check();
   await page.evaluate(()=>librarySelectGame(filtered[0]));await check();
  }
  const c=await page.context().newCDPSession(page);
  const touch=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:y==null?[]:[{x:450,y}]});
  const firstTile=page.locator('.rc-catalog .game').first();
  const initialY=(await firstTile.boundingBox()).y;
  await touch('touchStart',490);
  for(let i=1;i<=8;i++){
   await touch('touchMove',490-i*39);
   if(i===2){
    await page.waitForTimeout(55);
    assert.ok(Math.abs(initialY-(await firstTile.boundingBox()).y-78)<3,'covers follow finger');
    assert.ok(await page.locator('.rc-track [inert]').count()>0,'incoming row visible')
   }
  }
  await touch('touchEnd');await page.waitForTimeout(600);await check();
  assert.ok(await page.evaluate(()=>filtered.findIndex(g=>g.id===presentationId)>12));
  assert.equal(await page.locator('.rc-track').count(),0);
  const pos=await sel();
  await page.locator('.rc .on').tap();assert.equal(await view(),'detail');assert.equal(await sel(),pos);
  await act('back');await check();
  assert.deepEqual(await page.evaluate(()=>{
   setRainOptions({...rainOptions,start:'1',favorites:'off'});
   const result=[$('#rain-start').value,...Array.from($('#rain-start').options,o=>o.value)];
   setRainOptions({...rainOptions,favorites:'on'});
   return result;
  }),['0','0','2']);
  await page.evaluate(()=>{for(const [name,v] of [['density','9'],['launch','direct'],['color','off'],['immersive','off']]){
   const field=$('#rain-'+name);field.value=v;field.dispatchEvent(new Event('change'))
  }persist()});
  await page.reload();await ready();await check();
  assert.equal(await page.locator('.rc .game').count(),18);
  assert.equal(await page.evaluate(()=>window.fullscreenTest===true),false);
  await act('activate');assert.equal(await page.evaluate(()=>window.launched),pos);
  await page.evaluate(()=>{rain.home();games.forEach(g=>{g.lastPlayed=0;g.favorite=false});update()});
  assert.equal(await page.locator('.rc .hdr h2').textContent(),'Your Games');
  await page.evaluate(()=>{games=[];rebuildGenres();update();focusStartupGame()});await check();
  assert.equal(await page.locator('.rc .on').textContent(),'Add game');
  console.log('PASS Raincheck home, game pages, grid, search, restore, shuffle, touch, density and cold start');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
