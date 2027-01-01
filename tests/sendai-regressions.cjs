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
  const crossfadeState=()=>page.evaluate(()=>[
   $('#art-fit').value,$('#sendai-immersive').value,
   getComputedStyle($('#sendai-cover')).objectFit,
   document.body.classList.contains('sendai-immersive'),window.fullscreenTest
  ]);
  const crossfadeDefaults=['cover','on','cover',true,true];
  await page.evaluate(()=>{
   setArtFit('contain');
   setSendaiOptions({...sendaiDefaults,immersive:'off'});
   showDialog('#settings-dialog');
   $('#appearance-presets').value='Crossfade';
   auditionAppearancePreset();
  });
  assert.equal(await page.evaluate(()=>presentation),'sendai');
  assert.deepEqual(await crossfadeState(),crossfadeDefaults);
  await page.evaluate(()=>finishAppearanceAudition(false));
  assert.notEqual(await page.evaluate(()=>presentation),'sendai');
  assert.deepEqual(await page.evaluate(()=>[artFit,sendaiOptions.immersive]),['contain','off']);
  await page.evaluate(()=>{
   $('#appearance-presets').value='Crossfade';
   applyAppearancePreset();
   hideDialog('#settings-dialog');
   setGenre('Platformers');
   focusStartupGame();
  });
  assert.deepEqual(await crossfadeState(),crossfadeDefaults);
  assert.deepEqual(await page.evaluate(()=>[sendaiOptions.source,sendaiOptions.visibility,soundScheme,quietTerminal,sendaiOptions.info,sendaiOptions.counts]),['art','auto','standard',true,'both','on']);
  assert.equal(await page.locator('#sendai-label small').textContent(),'240');
  assert.match(await page.locator('.presentation-selected .sd-detail').textContent(),/Played/);
  await page.evaluate(()=>sendaiBumper('genreNext',true,0,false));
  await page.waitForSelector('#sd-overview[open]');
  assert.equal(await page.locator('#sd-categories button').count(),8);
  await page.evaluate(()=>{sendaiBumper('genreNext',false,0,false);controller('left');controller('activate')});
  assert.equal(await page.evaluate(()=>sendaiRecent || genre!=='Platformers'),true);
  await page.evaluate(()=>{setGenre('Platformers');galleryFocus()});
  await page.evaluate(()=>{
   restoreSendaiIcons({portland:{art:[['Cozy','puzzles']]}});
   portlandAssignments.set('Cozy','racing');
   portlandAssignments.set('Platformers','racing');
   sendaiRail($('#sendai-rail-view'));
  });
  assert.equal(await page.evaluate(()=>sendaiAssignments.get('genre:Cozy')),'puzzles');
  const activeIcon = () => page.locator('#sendai-rail-view [aria-current=true] path').getAttribute('d');
  assert.equal(await activeIcon(),await page.evaluate(()=>sendaiIcons.platformers));
  await page.locator('#sendai-rail-view [aria-current=true]').click({button:'right'});
  await page.getByRole('button',{name:'Change icon',exact:true}).tap();
  await page.locator('#sendai-icon-options button').filter({hasText:'Handheld'}).tap();
  assert.equal(await activeIcon(),await page.evaluate(()=>sendaiHandheld));
  assert.equal(await page.evaluate(()=>portlandAssignments.get('Platformers')),'racing');
  const selected = () => page.locator('#grid .presentation-selected').getAttribute('data-id');
  await page.evaluate(()=>{controller('down');controller('pageDown')});
  assert.equal(await selected(),'g40');
  await page.evaluate(()=>{controller('right');controller('down');controller('left')});
  assert.equal(await selected(),'g40');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.id),'g40');
  await page.evaluate(()=>{controller('favorite');persist()});
  assert.equal(await selected(),'g40');
  await page.reload();
  await ready();
  assert.equal(await selected(),'g40');
  assert.equal(await page.evaluate(()=>presentation),'sendai');
  assert.equal(await activeIcon(),await page.evaluate(()=>sendaiHandheld));
  await page.evaluate(()=>{controller('menu');selectSettingsSection('appearance')});
  await page.locator('#sendai-assign').click();
  await page.locator('#sendai-icon-options button').filter({hasText:'Automatic'}).click();
  assert.equal(await activeIcon(),await page.evaluate(()=>sendaiIcons.platformers));
  await page.evaluate(()=>{hideDialog('#settings-dialog');galleryFocus()});
  const face = page.locator('#sendai-footer .sendai-face').first();
  assert.equal(await face.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(244, 247, 255)');
  const wave = () => page.evaluate(()=>$('.sendai-wave').toDataURL());
  const firstFrame = await wave();
  await page.waitForFunction(frame=>$('.sendai-wave').toDataURL()!==frame,firstFrame);
  assert.deepEqual(await page.locator('#sendai-ribbon option').allTextContents(),['Off','Ribbon','Ripple','Flowing Contours','Orbit','Topography','Digital Rain','Aurora','Bokeh','Fireflies','Snow','Snowflake','Starfield',...await page.locator('#backdrop option').evaluateAll(list=>list.filter(o=>builtinBackgrounds[o.value]?.file.endsWith('.webp')).map(o=>o.text))]);
  const intensities=await page.evaluate(()=>{
   const frames=['low','high','normal'].map(intensity=>{
    setSendaiOptions({...sendaiOptions,intensity});
    return $('.sendai-wave').toDataURL();
   });
   return new Set(frames).size;
  });
  assert.equal(intensities,3);
  const migrated = await page.evaluate(()=>['simple-ribbon','simple-snow','static'].map(ribbon=>{
   setSendaiOptions({...sendaiOptions,ribbon});
   return [sendaiOptions.ribbon,$('.sendai-wave').hidden];
  }));
  assert.deepEqual(migrated,[['on',false],['snow',false],['off',true]]);
  for (const effect of ['snow','bokeh','snowflake','orbit','aurora','stars','contours','ripple']) {
   await page.evaluate(ribbon=>setSendaiOptions({...sendaiOptions,ribbon}),effect);
   const start = await wave();
   await page.waitForFunction(frame=>$('.sendai-wave').toDataURL()!==frame,start,{timeout:3000});
  }
  await page.evaluate(()=>{showDialog('#settings-dialog');selectSettingsSection('appearance')});
  const paused = await wave();
  await page.selectOption('#sendai-color','plum');
  await page.selectOption('#sendai-hints','outline');
  await page.selectOption('#sendai-view','carousel');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
  assert.equal((await wave())===paused,true,'animation pauses behind settings');
  await page.evaluate(()=>{hideDialog('#settings-dialog');persist()});
  assert.equal(await selected(),'g40');
  await page.reload();
  await ready();
  assert.deepEqual(await page.evaluate(()=>[sendaiOptions.view,sendaiOptions.color,sendaiOptions.ribbon]),['carousel','plum','ripple']);
  assert.equal(await selected(),'g40');
  assert.equal(await face.evaluate(n=>getComputedStyle(n).backgroundColor),'rgba(0, 0, 0, 0)');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>{controller('pageDown');controller('down')});
  assert.equal(await selected(),'g60');
  await page.waitForFunction(()=>[...document.querySelectorAll('.sendai-thumbnail img')].every(i=>i.complete && i.naturalWidth));
  assert.equal(await page.locator('.sendai-thumbnail img').count(),3);
  await page.evaluate(()=>{controller('up');controller('pageUp');setSendaiOptions(sendaiDefaults);galleryFocus()});
  assert.equal(await selected(),'g40');
  const target = page.locator('.sendai-row[data-id="g45"]');
  await target.tap();
  assert.equal(await selected(),'g45');
  assert.equal(await page.evaluate(()=>window.launched),undefined);
  await target.tap();
  assert.equal(await page.evaluate(()=>window.launched),'g45');
  await page.evaluate(()=>{
   for(let i=0;i<40;i++) controller('pageDown');
  });
  assert.equal(await selected(),'g1195');
  assert.ok(await page.locator('.sendai-row').count()<=7);
  await page.evaluate(()=>setGenre('Games I promised my brother we would finish together'));
  for(const [width,height] of [[1097,592],[1280,720],[800,600],[960,640],[1280,800],[1680,720],[640,360]]){
   await page.setViewportSize({width,height});
   const result=await page.evaluate(()=>{
    const box=selector=>$(selector).getBoundingClientRect();
    const art=box('#sendai-art'), row=box('.sendai-row.presentation-selected');
    return Math.abs(art.width*1.5-art.height)<1 && art.left>=row.right && art.bottom<box('#sendai-footer').top &&
     box('#sendai-label').bottom<=row.top && row.bottom<box('#sendai-footer').top;
   });
   assert.ok(result,width+'x'+height);
   const fits = await page.evaluate(()=>{
    setSendaiOptions({...sendaiOptions,view:'carousel'});
    controller('down');
    const covers = [...document.querySelectorAll('.sendai-thumbnail')].map(n=>n.getBoundingClientRect()).sort((a,b)=>a.top-b.top);
    const clear = covers.length===3 && covers.every(r=>Math.abs(r.width*1.5-r.height)<1) &&
     covers[0].top>=$('#sendai-label').getBoundingClientRect().bottom &&
     covers[0].bottom<=covers[1].top && covers[1].bottom<=covers[2].top &&
     covers[2].bottom<$('#sendai-footer').getBoundingClientRect().top;
    controller('up');
    setSendaiOptions(sendaiDefaults);
    return clear;
   });
   assert.ok(fits,'carousel '+width+'x'+height);
  }
  await page.setViewportSize({width:1097,height:592});
  await page.evaluate(()=>{
   games.forEach((g,i)=>{g.lastPlayed=i<24?i+1:0;g.title=(i<10?'Alpha ':i<25?'Beta ':'Delta ')+i;});
   setSendaiOptions({...sendaiDefaults,source:'art',clock:'on',immersive:'on',visibility:'auto'});
   sendaiOpen(2);
  });
  assert.deepEqual(await page.evaluate(()=>[filtered.length,filtered[0].id,filtered.at(-1).id,fullscreenTest,$('#sendai-battery').title]),[20,'g23','g4',true,'78%']);
  await page.waitForFunction(()=>document.body.dataset.sendaiColor==='adaptive');
  assert.deepEqual(await page.evaluate(()=>{
   const meter=$('#sendai-battery'),level=$('#battery-level'),option=$('#battery-percentage');
   const baseline=[level.textContent,option.value,meter.classList.contains('charging')];
   native.batteryCharging=()=>true;refreshImmersiveBattery();
   option.value='off';option.onchange();
   return [...baseline,meter.classList.contains('charging'),meter.getAttribute('aria-label'),level.textContent];
  }),['78%','on',false,true,'Battery 78% · Charging','']);
  await page.evaluate(()=>{persist()});
  await page.reload(); await ready();
  assert.equal(await page.evaluate(()=>sendaiRecent && $('#sendai-label').firstChild.textContent),'Recently played');
  assert.deepEqual(await page.evaluate(()=>[$('#battery-level').textContent,$('#battery-percentage').value]),['','off']);
  await page.evaluate(()=>{const option=$('#battery-percentage');option.value='on';option.onchange()});
  await page.evaluate(()=>{games.forEach((g,i)=>g.title=(i<10?'Alpha ':i<25?'Beta ':'Delta ')+i);sendaiOpen(0);presentationId=filtered[0].id;sendaiRows();galleryFocus();pageTrigger(1,true);pageTrigger(1,false)});
  assert.equal(await page.evaluate(()=>filtered.findIndex(g=>g.id===presentationId)),7);
  await page.evaluate(()=>pageTrigger(1,true));
  await page.waitForFunction(()=>$('#sendai-letter').textContent==='B');
  await page.evaluate(()=>pageTrigger(1,false));
  assert.equal(await page.evaluate(()=>$('#sendai-letter').textContent),'B');
  await page.waitForFunction(()=>!$('#sendai-letter').textContent,null,{timeout:1000});
  await page.evaluate(()=>{sendaiPickIcon(0)});
  await page.selectOption('#sendai-tint','green');
  await page.click('#sendai-picker-close');
  assert.equal(await page.evaluate(()=>document.body.dataset.sendaiColor),'green');
  await page.click('#sendai-random');
  for (const [width,height] of [[640,360],[1097,592]]) {
   await page.setViewportSize({width,height});
   const spacing=await page.locator('#sendai-random-dialog').evaluate(dialog=>{
    const box=dialog.getBoundingClientRect();
    const rows=[...dialog.querySelectorAll('.sendai-pool')].map(b=>b.getBoundingClientRect());
    const title=dialog.querySelector('h2').getBoundingClientRect();
    const close=dialog.querySelector('.close').getBoundingClientRect();
    return box.height>=dialog.scrollHeight && title.top-box.top>=16 && title.right<close.left &&
     rows.every(row=>row.left-box.left>=16 && box.right-row.right>=16) && box.bottom-rows.at(-1).bottom>=16;
   });
   assert.ok(spacing,'Random menu padding at '+width+'x'+height);
  }
  await page.locator('.sendai-pool').last().click();
  assert.equal(await page.evaluate(()=>!window.launched && !!presentationId && !games.find(g=>g.id===presentationId).lastPlayed),true);
  await page.waitForFunction(()=>$('#sendai-footer').classList.contains('idle'));
  await page.evaluate(()=>{controller('down');controller('right');controller('left');controller('pageDown')});
  const hiddenBars=()=>page.evaluate(()=>['.app-actions','#sendai-footer'].map(s=>getComputedStyle($(s)).opacity));
  assert.deepEqual(await hiddenBars(),['0','0']);
  await page.evaluate(()=>controller('controls'));
  assert.equal(await page.evaluate(()=>document.activeElement.id),'sendai-random');
  assert.deepEqual(await hiddenBars(),['1','1']);
  await page.evaluate(()=>controller('back'));
  await page.waitForFunction(()=>$('#sendai-footer').classList.contains('idle'));
  await page.touchscreen.tap(510,22);
  assert.deepEqual(await hiddenBars(),['1','1']);
  const ends=await page.evaluate(()=>{
   const original=genres;
   const results=[3,5,8,11,30].map(n=>{
    genres=Array.from({length:n-3},(_,i)=>'Category '+i);
    const rail=$('#sendai-rail-view');
    sendaiRail(rail);
    return [rail.children.length,rail.firstChild.style.left,rail.lastChild.style.left];
   });
   genres=original;sendaiRail($('#sendai-rail-view'));
   return results;
  });
  assert.deepEqual(ends,[3,5,8,11,11].map(n=>[n,'5%','95%']));
  const overviewFits=await page.evaluate(()=>{
   const original=genres;
   genres=Array.from({length:27},(_,i)=>'A long category '+i);
   sendaiOverview();
   const dialog=$('#sd-overview');
   const fits=dialog.scrollHeight<=dialog.clientHeight+1;
   controller('back');
   genres=original;
   return fits;
  });
  assert.ok(overviewFits,'30 categories fit on handheld');
  await page.evaluate(()=>{showDialog('#apps-drawer')});
  await page.waitForFunction(()=>!window.fullscreenTest);
  await page.evaluate(()=>hideDialog('#apps-drawer'));
  await page.waitForFunction(()=>window.fullscreenTest);
  await page.evaluate(()=>{setSendaiOptions({...sendaiOptions,immersive:'clean'});});
  assert.equal(await page.locator('#sendai-time').isVisible(),false);
  await page.evaluate(()=>{setSendaiOptions({...sendaiOptions,immersive:'off',clock:'on'});});
  assert.equal(await page.evaluate(()=>!fullscreenTest && !$('#sendai-time').hidden && $('#sendai-battery').hidden),true);
  await page.evaluate(()=>{sendaiOpen(0);presentationId=filtered[0].id;sendaiRows();galleryFocus();});
  await page.locator('#sendai-footer [aria-label="Next page"]').tap();
  assert.equal(await page.evaluate(()=>filtered.findIndex(g=>g.id===presentationId)),7);
  await page.evaluate(()=>{setGenre('Platformers');galleryFocus();sendaiEditKey(true)});
  await page.waitForSelector('#sendai-side[open]');
  await page.evaluate(()=>{sendaiEditKey(false);controller('down');controller('activate')});
  await page.waitForSelector('#sendai-gallery img:visible');
  const initial=await selected();
  await page.waitForSelector('#sendai-gallery .sd-blur');
  await page.evaluate(()=>controller('search'));
  assert.equal(await page.getAttribute('#sendai-gallery','data-bg'),'black');
  await page.evaluate(()=>{controller('edit');controller('left')});
  assert.equal(await selected(),initial);
  await page.evaluate(()=>{controller('edit');sendaiOptions.interval='3';controller('activate')});
  await page.waitForFunction(id=>presentationId!==id,initial);
  await page.evaluate(()=>{controller('activate');controller('left')});
  assert.equal(await selected(),initial);
  await page.evaluate(()=>{controller('left');controller('right')});
  assert.equal(await selected(),initial);
  await page.evaluate(()=>{for(let i=0;i<8;i++)controller('right')});
  const reached=await selected();
  assert.notEqual(reached,initial);
  await page.evaluate(()=>controller('back'));
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.id),reached);
  await page.locator('#grid .presentation-selected').click({button:'right'});
  await page.evaluate(()=>controller('right'));
  await page.locator('#sendai-actions button').filter({hasText:'Sort games'}).click();
  await page.locator('#sendai-actions button').filter({hasText:'Title Z–A'}).click();
  assert.deepEqual(await page.evaluate(()=>[sort,sendaiOrder(),filtered[0].title>filtered.at(-1).title]),['az','za',true]);
  await page.evaluate(()=>sendaiOptionsPanel('category'));
  await page.locator('#sendai-actions button').filter({hasText:'Hide from Sendai'}).click();
  assert.deepEqual(await page.evaluate(()=>[genre,sendaiSections().some(s=>s.genre==='Platformers'),genres.includes('Platformers')]),['',false,true]);
  await page.evaluate(()=>sendaiOptionsPanel('category'));
  await page.locator('#sendai-actions button').filter({hasText:'Show hidden'}).click();
  await page.locator('#sendai-actions button').filter({hasText:'Platformers'}).click();
  assert.equal(await page.evaluate(()=>genre),'Platformers');
  await page.evaluate(()=>{sendaiEditKey(true);sendaiEditKey(false)});
  assert.equal(await page.evaluate(()=>topDialog()?.id),'editor');
  assert.deepEqual(errors,[]);
  console.log('PASS Sendai selection, touch, category memory, favorites, preview, reload and geometry');
 } finally {
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1});
