/* Audit actual visibility and controller reachability, using synthetic data. */
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www');
const modes=['tokyo','sendai','taipei','portland','rochester','cannes','florence','bend','brussels','flagstaff','osaka','monterey','manhattan','ithaca','tacoma','hongkong','sedona','milan','bellevue','bath','dashboard','abbotsford','library','berlin','cambridge','copenhagen','cupertino','kyoto','oxford','prague','seattle','ulm','venice','vienna','paloalto','redmond','sanfrancisco','atlantis'];
const fixture=Array.from({length:8},(_,i)=>({id:'audit'+i,title:'Synthetic '+i,genre:'Puzzles',kind:'app',package:'test.audit',image:'audit.svg',favorite:i<2,lastPlayed:i+1}));
(async()=>{
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost').pathname;
  if(url==='/audit.svg'){res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="green"/></svg>');}
  if(url==='/games.js'){res.setHeader('Content-Type','application/javascript');return res.end('window.GAMES='+JSON.stringify(fixture));}
  if(url==='/font/00000000-0000-0000-0000-000000000000.ttf'){res.setHeader('Content-Type','font/ttf');return res.end(fs.readFileSync(path.join(root,'fonts/Outfit.ttf')));}
  try{const file=path.join(root,url==='/'?'index.html':url);res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file));}catch{res.statusCode=404;res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true}),records=[],errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592}});page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(games=>{window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(games),appsPreferences:()=>'[]',sound:()=>{},setThemeColor:()=>{}}},fixture);
  await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof setPresentation==='function'&&!restoring);
  assert.deepEqual(await page.locator('#presentation option').evaluateAll(nodes=>nodes.map(n=>n.value).sort()),[...modes].sort(),'audit covers every offered layout');
  assert.deepEqual(await page.evaluate(()=>builtinAppearancePresets.filter(p=>p.values.artFit!=='cover').map(p=>p.name)),[],'all built-in presets use Fill');
  assert.equal(await page.evaluate(()=>artFit),'cover','fresh installation uses Fill');
  for(const width of [640,1097]){
   await page.setViewportSize({width,height:592});
   for(const mode of modes){
    for(const artwork of ['ulm','cambridge'].includes(mode)?[true,false]:[true]){
     for(const recent of ['ulm','cambridge','kyoto','sendai','tokyo'].includes(mode)?[false,true]:[false]){
      const result=await page.evaluate(({mode,artwork,recent})=>{
       while(topDialog())nativeBack();ithacaLevel='games';ithacaScope='all';tacomaPage=0;setPresentation(mode);setUlmArtwork(artwork,false);setCambridgeArtwork(artwork,false);
       if(mode==='sendai')sendaiRecent=recent;
       if(mode==='kyoto')kyotoRecent=recent;
       if(mode==='tokyo')tokyoRecent=recent;
       if(mode==='ulm'){ulmLevel='games';ulmSection=recent?'recent':'all';}
       if(mode==='cambridge')cambridgeSection=recent?'recent':'all';
       showDialog('#settings-dialog');selectSettingsSection('appearance');refreshCupertinoControls();refreshApplicableAppearanceControls();
       const ids=['mt-options','tokyo-options','sendai-options','kyoto-options','cambridge-options','ulm-options','vienna-options','title-placement-options','berlin-options','cupertino-options','presentation-sort','art-fit','cover-border','cover-corners','cover-glow','cover-shadow','typography','cover-brightness','menu-buttons','selection-style','appearance-preview'];
       const checkAlignment=()=>{
        for(const field of document.querySelectorAll('#settings-content .settings-row > :is(select,input[type=color],input[type=range])')){
         if(!field.offsetWidth)continue;
         const row=field.parentElement,box=row.getBoundingClientRect(),control=field.getBoundingClientRect();
         const right=box.right-parseFloat(getComputedStyle(row).paddingRight);
         if(Math.abs(right-control.right)>1||control.left<box.left-1)throw Error(mode+' misaligned '+field.id+' at '+innerWidth);
        }
       };
       if(mode==='dashboard'){
        for(const section of ['library','apps','sound','system','appearance']){selectSettingsSection(section);checkAlignment()}
        const wall=$('#bx-preview-wall'),preview=$('#appearance-preview');
        if(wall.offsetWidth&&wall.offsetParent!==preview)throw Error('Wallpaper escaped Appearance preview');
       }
       checkAlignment();
       const controls=dialogControls($('#settings-dialog')).map(e=>e.id);
       const rows=Object.fromEntries(ids.map(id=>{const node=$('#'+id),row=node.closest('.settings-row')||node;return [id,!row.closest('[hidden]')&&getComputedStyle(row).display!=='none'];}));
       selectSettingsSection(mode==='taipei'?'appearance':'library');rows['presentation-sort']=focusableControl($('#presentation-sort'));controls.push(...dialogControls($('#settings-library')).map(e=>e.id));selectSettingsSection('appearance');
       return {rows,controls,overflow:$('#settings-dialog').scrollWidth-$('#settings-dialog').clientWidth,brightness:$('#cover-brightness').closest('.settings-row').querySelector('h3').textContent};
      },{mode,artwork,recent});
      const text=['ulm','cambridge','abbotsford'].includes(mode),art=mode!=='abbotsford'&&(!text||artwork);
      const expected={
       'mt-options':mode==='monterey','tokyo-options':mode==='tokyo','sendai-options':mode==='sendai','kyoto-options':mode==='kyoto','cambridge-options':mode==='cambridge','ulm-options':mode==='ulm','vienna-options':mode==='vienna',
       'title-placement-options':['kyoto','cupertino'].includes(mode),'berlin-options':mode==='berlin','cupertino-options':mode==='cupertino',
       'presentation-sort':!['oxford','copenhagen'].includes(mode)&&!recent,
       'art-fit':true,'cover-border':art,'cover-corners':art,'cover-glow':art&&!['hongkong','sedona','milan','bellevue','bath','paloalto','redmond','sanfrancisco','atlantis'].includes(mode),'appearance-preview':art,
       'cover-shadow':art&&!['hongkong','sedona','milan','bellevue','bath','kyoto','cupertino','venice','paloalto','redmond','sanfrancisco','atlantis'].includes(mode),'typography':true,
       'cover-brightness':!['hongkong','sedona','milan','bellevue','bath','paloalto','redmond','sanfrancisco','atlantis'].includes(mode)&&(!text||mode==='abbotsford'),'menu-buttons':!['library','copenhagen','kyoto','cupertino','hongkong','sedona','milan','bellevue','bath','ulm','cambridge','venice','abbotsford','paloalto','redmond','sanfrancisco','atlantis'].includes(mode),'selection-style':!text&&!['hongkong','sedona','milan','bellevue','bath','paloalto','redmond','sanfrancisco','atlantis'].includes(mode)
      };
      if(['rochester','florence','bend','brussels','flagstaff','osaka','monterey','sendai','tokyo'].includes(mode))for(const id of ['cover-border','cover-corners','cover-glow','cover-shadow','selection-style','menu-buttons','cover-brightness'])expected[id]=false;
      if(['manhattan','ithaca','tacoma'].includes(mode))for(const id of ['cover-glow','cover-shadow','selection-style','menu-buttons'])expected[id]=false;
      if(['manhattan','ithaca'].includes(mode))expected['cover-brightness']=false;
      if(mode==='monterey'||mode==='osaka'||mode==='flagstaff'||mode==='brussels')expected.typography=false; if(['portland','taipei'].includes(mode))for(const id of ['cover-border','cover-corners','cover-glow','cover-shadow','selection-style','menu-buttons','cover-brightness','typography'])expected[id]=false;
      if(mode==='seattle')for(const id of ['menu-buttons','selection-style','cover-corners','cover-border','cover-shadow','cover-glow','cover-brightness','typography'])expected[id]=false;
      if(mode==='monterey'||mode==='osaka'||mode==='tokyo')expected['appearance-preview']=false; // Uses the full layout preview.
      if(mode==='taipei'){expected['cover-corners']=true;expected['cover-brightness']=true;expected['appearance-preview']=false;}
      // Cannes keeps its lit brass cases; dimming unlit cases and artwork fit still apply.
      if(mode==='cannes')for(const id of ['cover-border','cover-corners','cover-glow','cover-shadow','selection-style','menu-buttons'])expected[id]=false;
      assert.deepEqual(result.rows,expected,JSON.stringify({mode,artwork,recent,width}));
      for(const [id,visible] of Object.entries(expected))if(!visible)assert.ok(!result.controls.includes(id),'hidden control reachable: '+mode+' '+id);
      assert.ok(result.overflow<=1,mode+' settings overflow');
      assert.equal(result.brightness,mode==='taipei'?'Unselected games':['oxford','abbotsford'].includes(mode)?'Unselected titles':'Unselected covers');
      records.push({mode,artwork,recent,width,visible:Object.keys(expected).filter(id=>expected[id])});
     }
    }
   }
  }
  assert.deepEqual(errors,[]);
  for(const [font,family] of [['ibmvga','IBMVGA'],['outfit','Outfit'],['editorial','WayfinderEditorial'],['custom','Outfit']]){
   const result=await page.evaluate(font=>{
    while(topDialog())nativeBack();
    typography=font;document.body.dataset.typography=font;document.body.style.setProperty('--custom-font-family','Outfit');
    setPresentation('kyoto');setPresentation('cambridge');
    showDialog('#settings-dialog');refreshApplicableAppearanceControls();
    const families=['#grid .game-title','.cambridge-category','#cambridge-title','#editor-heading'].map(s=>getComputedStyle($(s)).fontFamily);
    const customVisible=!$('#custom-font-controls').hidden;
    while(topDialog())nativeBack();setPresentation('oxford');
    return {families,customVisible,restored:document.body.dataset.typography,saved:appearanceSnapshot().typography};
   },font);
   assert.ok(result.families.every(f=>f.includes(family)),'Cambridge lists and dialog heading use '+font);
   assert.equal(result.saved,font);assert.equal(result.restored,font);
   assert.equal(result.customVisible,font==='custom');
  }
  await page.evaluate(()=>applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Title Commander').values));
  assert.equal(await page.evaluate(()=>typography),'computer','Title Commander chooses its own font');
  await page.evaluate(async()=>{
   while(topDialog())nativeBack();setPresentation('cambridge');
   await loadCustomFont({url:'font/00000000-0000-0000-0000-000000000000.ttf',name:'Audit imported font'});
  });
  assert.equal(await page.evaluate(()=>typography),'custom','real imported font loads in Cambridge');
  assert.ok((await page.locator('#grid .game-title').first().evaluate(n=>getComputedStyle(n).fontFamily)).includes('WayfinderCustom'));
  for(const width of [640,1097]){
   await page.setViewportSize({width,height:592});
   for(const font of ['custom','computer','ibmvga','editorial','clean','outfit','spacegrotesk','oxanium','spacemono','ibmplexsans','nunito']){
    for(const artwork of [true,false]){
     const overflow=await page.evaluate(async({font,artwork})=>{
      if(font==='custom')await loadCustomFont({url:'font/00000000-0000-0000-0000-000000000000.ttf',name:'Audit imported font'});else setTypography(font);setCambridgeArtwork(artwork,false);sizePresentation();
      return ['#main','#grid','#cambridge-categories'].map(s=>{const n=$(s);return n.scrollWidth-n.clientWidth});
     },{font,artwork});
     assert.ok(overflow.every(n=>n<=1),'Cambridge horizontal overflow: '+JSON.stringify({width,font,artwork,overflow}));
    }
   }
  }
  // A wrapped field can fit on screen even while its name has scrolled out of view.
  await page.setViewportSize({width:480,height:320});
  await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='brussels').values);
   showDialog('#settings-dialog');selectSettingsSection('appearance');
   controllerFocus($('#brussels-background'),true);
  });
  assert.ok(await page.evaluate(()=>{
   const label=$('#brussels-background').labels[0],r=label.getBoundingClientRect(),bounds=$('#settings-content').getBoundingClientRect();
   return r.top>=bounds.top-1&&$('#brussels-background').getBoundingClientRect().bottom<=bounds.bottom+1;
  }),'Keep the label and field together on short screens');
  await page.evaluate(()=>hideDialog('#settings-dialog'));

  // Check the shared status bar at its widest, including a three-digit charging level.
  for(const mode of ['dashboard','kyoto','sendai']){
   await page.evaluate(mode=>{
    native.batteryPercent=()=>100;native.batteryCharging=()=>true;
    applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===mode).values);sendaiClock();
   },mode);
   for(const [width,height] of [[320,560],[480,320],[640,360],[1097,617]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(100);
    assert.ok(await page.evaluate(()=>{
     const status=$('#sendai-status').getBoundingClientRect();
     const controls=$(presentation==='dashboard'?'#bx-tools':presentation==='kyoto'?'#category-after':'.app-actions').getBoundingClientRect();
     return $('#battery-level').textContent==='100%'&&$('#sendai-battery').classList.contains('charging')
      &&$('#'+presentation+'-options').contains($('#battery-percentage'))
      &&status.width>0&&status.right<=innerWidth&&status.left>=controls.right-1;
    }),mode+' charging display at '+width);
   }
  }
  await page.setViewportSize({width:640,height:360});
  for(const mode of ['library','seattle']){
   await page.evaluate(mode=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===mode).values);focusStartupGame()},mode);
   await page.waitForTimeout(300);
   assert.ok(await page.evaluate(()=>{
    const r=document.activeElement.closest('.game')?.getBoundingClientRect();
    return r&&r.bottom<=innerHeight-2&&r.top>=$('.topbar').getBoundingClientRect().bottom+2;
   }),mode+' initial focus fits under the header');
  }
  for(const mode of ['bend','brussels','sedona']){
   await page.evaluate(mode=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===mode).values);focusStartupGame()},mode);
   const before=await page.evaluate(()=>document.activeElement.closest('.game')?.dataset.id);
   await page.evaluate(()=>{showDialog('#settings-dialog');selectSettingsSection('appearance');$('#appearance-presets').value='Boxer';auditionAppearancePreset()});
   await page.waitForTimeout(200);
   await page.evaluate(()=>finishAppearanceAudition(false));await page.waitForTimeout(250);
   await page.evaluate(()=>nativeBack());await page.waitForTimeout(200);
   assert.ok(before,mode+' starts with a focused game');
   assert.equal(await page.evaluate(()=>document.activeElement.closest('.game')?.dataset.id),before,mode+' focus after preview and revert');
  }
  if(process.env.SETTINGS_AUDIT_REPORT)fs.writeFileSync(process.env.SETTINGS_AUDIT_REPORT,JSON.stringify(records,null,2));
  console.log('PASS '+records.length+' settings states across all '+modes.length+' layouts: visible controls, artwork off, Recent sorting, controller reachability, and dialog width');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
