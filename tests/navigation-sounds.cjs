const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'msedge'});
 try {
  const page = await browser.newPage({viewport:{width:1097,height:592}});
  await page.addInitScript(() => {
   window.heard = [];window.levels=[];
   const games = Array.from({length:120}, (_,i) => ({
    id:'g'+i, title:'Game '+i, genre:'Arcade', image:'', kind:'app', favorite:true, lastPlayed:i
   }));
   window.Portal = {view:()=>sessionStorage.legacyFixture||localStorage.view||'{}', library:()=>JSON.stringify(games), saveView(v){localStorage.view=v},
    appsPreferences:()=>'[]', setThemeColor(){}, setEffectsVolume:n=>levels.push(n), sound:name=>heard.push(name),sendaiSound:name=>heard.push('soft-'+name)};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  const layouts = await page.locator('#presentation option').evaluateAll(options=>options.map(o=>o.value));
  assert.equal(await page.locator('#settings-sound #sound-scheme').count(),1);
  assert.equal(await page.locator('#bx-option-sounds,#sendai-sounds').count(),0);
  assert.deepEqual(await page.evaluate(()=>builtinAppearancePresets.filter(p=>p.values.soundScheme==='pulse').map(p=>p.name)),['Boxer']);
  assert.deepEqual(await page.evaluate(()=>builtinAppearancePresets.filter(p=>p.values.soundScheme==='press').map(p=>p.name).sort()),['Cross Reference','Homage']);
  assert.deepEqual(await page.evaluate(()=>builtinAppearancePresets.filter(p=>p.values.soundScheme==='vellum').map(p=>p.name)),['Folio Nova']);
  const featured=await page.evaluate(()=>Object.fromEntries(builtinAppearancePresets.filter(p=>featuredPresetNames.has(p.name.toLowerCase())).map(p=>[p.name,p.values.soundScheme])));
  assert.deepEqual(featured,{Blades:'glide',Boxer:'pulse',Cognate:'pebble',Crossfade:'standard',Duality:'prism','Full House':'felt',iTomes:'dial',Mixtape:'signal',Raincheck:'harbor',Smitchish:'pop'});
  const available=await page.locator('#sound-scheme option').evaluateAll(opts=>opts.map(o=>o.value));
  assert.equal(available.length,20);
  assert.deepEqual(await page.evaluate(()=>builtinAppearancePresets.filter(p=>p.values.soundScheme==='sonar').map(p=>p.name)),['Indigo']);
  assert.deepEqual(await page.evaluate(()=>builtinAppearancePresets.filter(p=>p.values.soundScheme==='checkout').map(p=>p.name)),['Be Kind, Rewind']);
  assert.ok(!available.includes('soft'));
  for(const scheme of Object.values(featured))assert.ok(available.includes(scheme),scheme);
  for (const layout of layouts) {
   const moves = await page.evaluate(mode => {
    document.activeElement.blur();
    genre=''; query=''; favoritesOnly=false;
    const preset=builtinAppearancePresets.find(p=>p.values.presentation===mode);
    if(preset) applyAppearanceValues(preset.values);
    setPresentation(mode);
    const presetScheme=soundScheme,presetQuiet=quietTerminal;
    const selector=$('#sound-scheme');
    selector.value='pulse';selector.dispatchEvent(new Event('change',{bubbles:true}));
    const cues=['move','page','select','back','launch'];
    heard.length=0;
    for(const cue of cues){lastSoundAt=-Infinity;effect(cue)}
    const pulse=heard.slice();
    // All custom schemes use the same five actions, including outside their preset.
    for(const option of selector.options){
     const id=option.value;
     if(id==='standard')continue;
     setSoundScheme(id);heard.length=0;
     for(const cue of cues){lastSoundAt=-Infinity;effect(cue)}
     const prefix=id==='pulse'?'durango':id;
     if(selector.value!==id)throw Error(mode+' selector lost '+id);
     if(heard.join()!==cues.map(c=>prefix+'-'+c).join())throw Error(mode+' '+id+' '+heard);
     if(interactionFeedback.enabled()){
      heard.length=0;
      interactionFeedback.favorite('missing',false);
      if(heard.join()!==prefix+'-back')throw Error(mode+' favorite cue '+id);
     }
     heard.length=0;lastSoundAt=-Infinity;
     effect('move');effect('move');
     if(heard.join()!==prefix+'-move')throw Error(mode+' repeated movement '+id);
    }
    setSoundScheme(presetScheme,presetQuiet);
    if(mode==='hongkong'){
     // The legacy Soft ticks option applies only to Soft Terminal.
     setSoundScheme('standard');
     heard.length=0;lastSoundAt=-Infinity;effect('move');
     if(heard.join()!=='soft-move')throw Error('Missing Cognate soft tick');
     setSoundScheme(presetScheme);
    }
    if(mode==='portland')portlandOpen(null);
    if(mode==='taipei')taipeiOpen('all');
    if(mode==='osaka'||mode==='monterey')libraryOpenSection(0);
    if(mode==='cambridge') cambridgeOpen('all','games');
    if(mode==='prague') pragueOpen('genre:Arcade',true);
    if(mode==='vienna') viennaOpen('genre:Arcade',true);
    if(mode==='ulm') ulmOpen('all');
    if(mode==='ithaca') ithacaOpen('all');
    if(mode==='tacoma'){tacomaPageTo(2);tacomaOpenCategory('Arcade');}
    if(mode==='seattle') seattleBrowse=true;
    update();
    if(mode==='dashboard'){boxerView(true);dashboardFocus()}
    else controllerFocus($('#grid .presentation-selected')||$('#grid .game'),true);
    const horizontal=['monterey','tokyo','dashboard','library','kyoto','cupertino','venice','vienna','seattle','florence','rochester','cannes'].includes(mode);
    const id=()=>mode==='dashboard'?librarySelectedId():document.activeElement.closest('.game')?.dataset.id||presentationId;
    const step=action=>{
     const before=id(); heard.length=0; lastSoundAt=-Infinity;
     controller(action);
     return {changed:before!==id(),sounds:[...heard]};
    };
    const steps=[step(horizontal?'right':'down')];
    if(!steps[0].changed) steps.push(step(horizontal?'left':'up'));
    if(mode==='dashboard'){
     dashboardOpen(0,'games');dashboardSelect(0);
     steps.push(step('down'));
    }
    soundEnabled=false;
    const muted=step(mode==='dashboard'?'up':horizontal?'left':'up');
    soundEnabled=true;
    return {steps,muted,pulse,presetScheme};
   },layout);
   assert.deepEqual(moves.pulse,['durango-move','durango-page','durango-select','durango-back','durango-launch'],layout);
   const scheme=({flagstaff:'prism',osaka:'chime',monterey:'sonar',prague:'press',vienna:'vellum',dashboard:'pulse',tacoma:'signal',seattle:'harbor',sendai:'standard',milan:'press',bellevue:'glide',bend:'checkout',rochester:'aperture',sedona:'detent',cupertino:'dial',ulm:'dial',ithaca:'dial',paloalto:'carbon',redmond:'pointer',atlantis:'ripple',hongkong:'pebble',copenhagen:'felt',tokyo:'prism',kyoto:'pop'})[layout]||'standard';
   assert.equal(moves.presetScheme,scheme,layout);
   const moveCue=layout==='sendai'?'soft-move':scheme==='standard'?'move':(scheme==='pulse'?'durango':scheme)+'-move';
   assert.ok(moves.steps.some(s=>s.changed),layout+' must navigate between games');
   for(const move of moves.steps) assert.deepEqual(move.sounds,move.changed?[moveCue]:[],layout);
   if(layout==='dashboard'){
    assert.ok(moves.steps.length===2&&moves.steps.every(s=>s.changed),'Home and Library both changed games');
    assert.ok(moves.muted.changed,'Muted navigation still moves');
   }
   assert.deepEqual(moves.muted.sounds,[],layout+' muted');
  }
  assert.deepEqual(await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Duality').values);
   setSoundScheme('dial');
   $('#appearance-presets').value='Mixtape';
   auditionAppearancePreset();
   const preview=soundScheme;
   finishAppearanceAudition(false);
   hideDialog('#settings-dialog');
   return [preview,soundScheme,$('#sound-scheme').value];
  }),['signal','dial','dial'],'ending a preview restores the chosen pack');
  assert.deepEqual(await page.evaluate(()=>{
   const preset=builtinAppearancePresets.find(p=>p.name==='Smitchish');
   applyAppearanceValues(preset.values);
   const first=soundScheme;
   kyotoTheme();
   const second=preset.values.soundScheme;
   setSoundScheme('prism');kyotoTheme();
   return [first,second,soundScheme];
  }),['pop','pop','prism'],'light and dark share a default and respect an override');
  const press=await page.evaluate(()=>{
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Homage').values);
   showcaseOpen(0);showcasePane='games';showcaseSelect(0);soundEnabled=true;
   const listen=fn=>{lastSoundAt=-Infinity;heard.length=0;fn();return [...heard]};
   return [listen(()=>controller('left')),listen(()=>controller('right')),
    listen(()=>controller('pageUp')),listen(()=>{controller('down');controller('down')}),
    listen(()=>$('#showcase-next').click()),listen(()=>$('#showcase-category-next').click()),
    listen(()=>controller('genrePrev')),listen(()=>showcaseSelect(showcasePager.index+1)),
    listen(()=>{soundEnabled=false;controller('genreNext');soundEnabled=true})];
  });
  assert.deepEqual(press,[[],['press-page'],['press-page'],['press-move'],['press-page'],['press-category'],['press-category'],['press-move'],[]]);
  await page.evaluate(()=>{
   const s=$('#sound-scheme');s.value='pulse';s.dispatchEvent(new Event('change'));
   setPresentation('kyoto');persist();
  });
  await page.reload();await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  assert.deepEqual(await page.evaluate(()=>[presentation,soundScheme,$('#sound-scheme').value]),['kyoto','pulse','pulse']);
  await page.evaluate(()=>{
   const v=JSON.parse(localStorage.view);
   v.soundScheme='soft';v.appearancePresets=[{name:'Saved Soft',values:{soundScheme:'soft'}}];
   sessionStorage.legacyFixture=JSON.stringify(v);
  });
  await page.reload();await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  assert.deepEqual(await page.evaluate(()=>[soundScheme,quietTerminal,appearancePresets[0].values.soundScheme,appearancePresets[0].values.quietTerminal,levels.at(-1)]),['standard',true,'standard',true,100]);
  assert.deepEqual(await page.evaluate(()=>{
   heard.length=0;
   sessionStorage.removeItem('legacyFixture');
   const volume=$('#effects-volume');
   volume.value='0';volume.dispatchEvent(new Event('change'));effect('launch');window.interactionFeedback.favorite('g1',true);
   const zero=heard.length;
   volume.value='40';volume.dispatchEvent(new Event('change'));
   const quiet=heard.at(-1);
   applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Folio Nova').values);
   persist();return [zero,quiet,levels.at(-1),effectsVolume,soundScheme,quietTerminal];
  }),[0,'soft-select',40,40,'vellum',false]);
  await page.reload();await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  assert.deepEqual(await page.evaluate(()=>[levels.at(-1),$('#effects-volume').value]),[40,'40']);
  console.log('PASS controller movement sounds across '+layouts.length+' layouts');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
