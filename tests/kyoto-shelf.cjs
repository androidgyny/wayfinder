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
   window.Portal.saveView=()=>{}; // Prevent the outgoing view from replacing the legacy fixture.
   localStorage.view=JSON.stringify({...smitchishValues(true),coverGlow:true});
  });
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>[presentation,palette,coverGlow]),['kyoto','graphite',false]);
  await page.evaluate(()=>{setCoverGlow(true);persist()});
  await page.reload();await ready();
  assert.equal(await page.evaluate(()=>coverGlow),true,'honor a manually restored glow');
  await page.evaluate(()=>{
   window.Portal.saveView=()=>{}; // Prevent the outgoing view from replacing the legacy fixture.
   localStorage.view=JSON.stringify({...smitchishValues(true),palette:'midnight',coverGlow:true});
  });
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>[palette,coverGlow]),['midnight',true],'preserve custom colors');
  const layouts=await page.evaluate(()=>Array.from($('#presentation').options,o=>o.value).filter(v=>v!=='sendai'));
  for(const layout of layouts){
   const leaks=await page.evaluate(layout=>{
    setPresentation('sendai');
    setGenre('');
    if(!$('#sendai-label').getClientRects().length)throw Error('No Sendai label');
    $('#sendai-origin').textContent='Origin';
    $('#sendai-letter').textContent='A';
    setPresentation(layout);
    if(presentation!==layout)throw Error(layout);
    return Array.from(document.querySelectorAll('.sendai-part,.sendai-wave,.sd-outgoing,.sendai-row,#sendai-random')).filter(n=>n.getClientRects().length).map(n=>n.id||n.className);
   },layout);
   assert.deepEqual(leaks,[],layout);
  }
  console.log('Sendai isolation passed for',layouts.length,'other layouts');
  for(const preset of ['daylight','graphite']){
   await page.evaluate(name=>{
    applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Smitchish').values);if(palette!==name)kyotoTheme();
    kyotoOpen(0);galleryFocus();
   },preset);
   await page.waitForTimeout(200);
   const dark=preset==='graphite';
   assert.deepEqual(await page.evaluate(()=>{
    const cover=getComputedStyle($('#grid .presentation-selected .cover'));
    return [getComputedStyle(document.body).backgroundColor,cover.outline,cover.outlineOffset,cover.boxShadow,coverGlow];
   }),[dark?'rgb(32, 35, 39)':'rgb(241, 241, 238)',
       dark?'3px solid rgb(139, 218, 210)':'3px solid rgb(0, 126, 134)','3px',
       'rgba(0, 0, 0, '+(dark?'0.25':'0.11')+') 0px 5px 12px 0px',false]);
   const gear=page.locator('#kyoto-functions').getByRole('button',{name:'Settings'});
   assert.equal(await page.locator('#kyoto-functions button').count(),7);
   assert.equal(await gear.locator('svg').evaluate(n=>getComputedStyle(n).stroke),'rgb(136, 136, 136)');
   const selection=await page.evaluate(()=>presentationId);
   await gear.tap();
   assert.equal(await page.evaluate(()=>topDialog()?.id),'settings-dialog');
   await page.evaluate(()=>{controller('back');galleryFocus();controller('down');controller('left')});
   assert.equal(await gear.evaluate(n=>document.activeElement===n),true);
   await page.evaluate(()=>controller('activate'));
   assert.equal(await page.evaluate(()=>topDialog()?.id),'settings-dialog');
   await page.evaluate(()=>controller('back'));
   assert.equal(await page.evaluate(()=>presentationId),selection);
   await page.click('#category-current',{timeout:2000});
   await page.click('#sd-categories button:nth-child(3)',{timeout:2000});
   assert.deepEqual(await page.evaluate(()=>[kyotoRecent,filtered.length,filtered[0].lastPlayed]),[true,20,24]);
   assert.deepEqual(await page.evaluate(()=>{
    syncSearchFeedback();
    return [$('#category-before').textContent,$('#category-current').textContent,$('#category-after').textContent];
   }),['LB','Recent games20','RB']);
   const before=await page.evaluate(()=>[presentationId,kyotoFirst,palette]);
   const toggleState=()=>page.evaluate(()=>[
    document.activeElement===$('#grid .presentation-selected'),
    getComputedStyle($('#kyoto-theme svg')).outlineStyle
   ]);
   await page.click('#kyoto-theme');
   assert.deepEqual(await toggleState(),[true,'none'],'mouse still over toggle');
   await page.tap('#kyoto-theme');
   assert.deepEqual(await toggleState(),[true,'none'],'touch release');
   await page.evaluate(()=>{controller('down');controller('left');controller('left');controller('left');controller('left')});
   assert.deepEqual(await toggleState(),[false,'solid'],'controller on toggle');
   await page.evaluate(()=>controller('activate'));
   assert.deepEqual(await toggleState(),[true,'none'],'controller returns to game');
   assert.deepEqual(await page.evaluate(()=>[presentationId,kyotoFirst,kyotoRecent,palette]),[before[0],before[1],true,before[2]==='graphite'?'daylight':'graphite']);
   assert.equal(await page.evaluate(()=>{galleryFocus();controller('down');controller('left');controller('activate');return favoritesOnly}),true);
   await page.evaluate(()=>{controller('genreNext');controller('genreNext')});
   assert.equal(await page.evaluate(()=>genre),await page.evaluate(()=>genres[0]));
   await page.evaluate(()=>{sendaiEditKey(true);sendaiHoldEdit()});
   await page.getByText('View artwork',{exact:true}).first().click({timeout:2500});
   assert.equal(await page.evaluate(()=>topDialog().id),'sendai-gallery');
   await page.evaluate(()=>{controller('right');controller('back')});
   await page.waitForTimeout(150);
   await page.click('#kyoto-functions button:nth-child(4)',{timeout:2000});
   await page.evaluate(()=>controller('activate'));
   for(const [density,count] of [['large',4],['compact',7],['classic',5]]){
    assert.equal(await page.evaluate(d=>{const select=$('#kyoto-density');select.value=d;select.onchange({target:select});return presentationPageSize()},density),count);
   }
  }
  await page.evaluate(()=>{
   games.forEach((g,i)=>g.title=(i<600?'A':'B')+i);
   sort='az';kyotoOpen(0);selectPresentation(filtered[0].id);
   pageTrigger(1,true);pageTrigger(1,false);
  });
  assert.equal(await page.evaluate(()=>filtered.findIndex(g=>g.id===presentationId)),5);
  await page.evaluate(()=>pageTrigger(1,true));
  await page.waitForTimeout(520);
  assert.equal(await page.evaluate(()=>{pageTrigger(1,false);return filtered.find(g=>g.id===presentationId).title[0]}),'B');
  await page.clock.setFixedTime(new Date(2026,11,16,12));
  await page.evaluate(()=>{
   const titles=['Alpha','Alpine','Beta','Bravo','Cave','Delta','Echo','Fox'];
   const played=[16,16,15,14,5,-2,0,0];
   games=games.slice(0,titles.length).map((game,i)=>({...game,title:titles[i],favorite:i===0||i===2,
    lastPlayed:played[i]?new Date(2026,11,played[i],9).getTime():0}));
   rebuildGenres();sort='za';kyotoOpen(0);
  });
  const jumps=()=>page.evaluate(()=>kyotoJumpSections(new Date(2026,11,16,12)).map(s=>[s.group,s.label,s.count]));
  assert.deepEqual((await jumps()).map(s=>s[1]),['F','E','D','C','B','A']);
  await page.evaluate(()=>{sort='favorites';update();kyotoJump()});
  assert.ok(await page.evaluate(()=>libraryJumpSections(filtered.filter(g=>g.favorite),'favorites').every(s=>!s.group)),'A single favorites group needs no heading');
  assert.deepEqual((await jumps()).slice(0,4),[['Favorites','A',1],['Favorites','B',1],['Non-favorites','A',1],['Non-favorites','B',1]]);
  assert.deepEqual(await page.evaluate(()=>Array.from(document.querySelectorAll('.kyoto-group'),n=>n.textContent)),['Favorites','Non-favorites']);
  await page.evaluate(()=>{controller('down');controller('activate')});
  const selected=()=>page.evaluate(()=>filtered.find(g=>g.id===presentationId).title);
  assert.equal(await selected(),'Alpine');
  const holdTrigger=async direction=>{
   await page.evaluate(d=>pageTrigger(d,true),direction);
   await page.waitForFunction(()=>!!$('#kyoto-letter').textContent,null,{timeout:2000});
   await page.evaluate(d=>pageTrigger(d,false),direction);
  };
  await holdTrigger(-1);
  assert.equal(await selected(),'Beta');
  await page.evaluate(()=>{sort='recent';update();selectPresentation(filtered[0].id)});
  const dates=[['','Today',2],['','Yesterday',1],['','This week',1],['','This month',1],['','Older',1],['','Never played',2]];
  assert.deepEqual(await jumps(),dates);
  await page.evaluate(()=>{pageTrigger(1,true);pageTrigger(1,false)});
  assert.equal(await selected(),'Delta');
  await page.evaluate(()=>{selectPresentation(filtered[0].id);kyotoJump()});
  await page.locator('.kyoto-jump').last().click();
  assert.equal(await selected(),'Echo');
  await page.evaluate(()=>{sort='az';kyotoOpen(2)});
  assert.deepEqual(await jumps(),dates.slice(0,-1));
  await page.evaluate(()=>selectPresentation(filtered[0].id));
  await holdTrigger(1);
  assert.equal(await selected(),'Beta');
  console.log('PASS contextual Jump ordering, local calendar groups, counts, controller, touch and trigger navigation');
  await page.evaluate(()=>{sendaiBumper('genreNext',true,false,false);sendaiHoldBumper();sendaiBumper('genreNext',false,false,false)});
  assert.equal(await page.evaluate(()=>topDialog().id),'sd-overview');
  assert.deepEqual(errors,[]);
  console.log('PASS Kyoto shelves, dock, density, theme, gallery and overview');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
