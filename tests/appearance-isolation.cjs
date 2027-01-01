const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="36"><rect width="24" height="36" fill="red"/></svg>');
   const games=Array.from({length:8},(_,i)=>({id:'g'+i,title:'Example '+i,genre:'Test',image,favorite:true,lastPlayed:100+i}));
   window.Portal={view:()=>localStorage.view||'{}',saveView:v=>localStorage.view=v,library:()=>JSON.stringify(games),appsPreferences:()=>'[]',setThemeColor:()=>{}};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  const ready=()=>page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  await ready();
  const checks=await page.evaluate(async()=>{
   const modes=Array.from($('#presentation').options,o=>o.value);
   const a={palette:'daylight',typography:'caslon',coverBrightness:'dimmed',coverCorners:'rounded',coverGlow:true,coverShadow:'crisp',titleWeight:'bold',interfaceContrast:'crisp',menuButtons:'selected',coverBorder:'matte',artFit:'cover',selectionStyle:'underline'};
   const b={palette:'graphite',typography:'outfit',coverBrightness:'even',coverCorners:'square',coverGlow:false,coverShadow:'off',titleWeight:'regular',interfaceContrast:'soft',menuButtons:'all',coverBorder:'none',artFit:'contain',selectionStyle:'outline'};
   const failures=[];
   let hidden=0,available=0;
   const run=(mode,prefs,artwork)=>{
    applyAppearanceValues({...prefs,backdrop:'flat',presentation:'library',ulmArtwork:artwork,cambridgeArtwork:artwork});
    setPresentation(mode);
    const stored=JSON.parse(localStorage.view),rendered=document.body.dataset,values={};
    for(const [key,value] of Object.entries(prefs)){
     const row=$('#'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())).closest('.settings-row');
     if(stored[key]!==value)failures.push(mode+' overwrote '+key);
     if(row.hidden){
      hidden++;
      values[key]=rendered[key];
      if(key==='interfaceContrast'&&document.body.style.getPropertyValue('--line'))failures.push(mode+' contrast override');
     }else{
      available++;
      if(rendered[key]!==String(value))failures.push(mode+' ignored '+key);
     }
    }
    return values;
   };
   for(const mode of modes){
    for(const artwork of (['ulm','cambridge'].includes(mode)?[false,true]:[true])){
     const one=run(mode,a,artwork),two=run(mode,b,artwork);
     for(const key of Object.keys(one))if(one[key]!==two[key])failures.push(mode+' leaked '+key);
    }
   }
   run('sedona',a,true);
   if(document.body.dataset.coverBrightness!=='even'||document.body.dataset.selectionStyle!=='outline')failures.push('Sedona fallback');
   setTypography('ibmvga');
   if(document.body.dataset.titleWeight!=='regular')failures.push('pixel font weight');
   setTypography('caslon');
   if(document.body.dataset.titleWeight!=='bold')failures.push('restored weight');
   typography='custom';refreshApplicableAppearanceControls();
   for(const mode of ['brussels','portland','taipei','library']){
    setPresentation(mode);
    if($('#custom-font-controls').hidden!==(mode!=='library'))failures.push(mode+' custom font controls');
   }
   run('brussels',a,false);
   return {failures,hidden,available};
  });
  assert.deepEqual(checks.failures,[]);
  await page.reload();await ready();
  assert.deepEqual(await page.evaluate(()=>{
   const fixed=[presentation,document.body.dataset.palette,document.body.dataset.typography,document.body.dataset.interfaceContrast];
   setPresentation('library');
   return [...fixed,document.body.dataset.palette,document.body.dataset.typography,document.body.dataset.interfaceContrast];
  }),['brussels','notebook','clean','soft','daylight','caslon','crisp']);
  await page.evaluate(()=>{
   const change=(id,value)=>{
    const control=document.getElementById(id);
    control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));
   };
   const hidden=id=>document.getElementById(id).closest('.settings-row').hidden;
   for(const mode of ['library','berlin','cupertino','kyoto','venice']){
    setPresentation(mode);update();
    const borders=['none','hairline','matte'].map(v=>{
     change('cover-border',v);return getComputedStyle($('#grid .game .cover')).borderTopWidth
    });
    if(new Set(borders).size!==3)throw Error(mode+' borders '+borders);
   }
   setPresentation('cupertino');
   if(!hidden('menu-buttons'))throw Error('Cupertino has no per-card menu buttons');
   const light=['even','dimmed'].map(v=>{
    change('cover-brightness',v);
    return getComputedStyle($('#grid .game:not(.presentation-selected) .cover')).filter;
   });
   if(light[0]===light[1])throw Error('Stale Cupertino lighting');
   setPresentation('hongkong');
   for(const view of ['grid','list','carousel']){
    change('hongkong-view',view);
    if(hidden('hongkong-details')!==(view!=='list')||hidden('hongkong-mono')!==(view==='list'))throw Error('Cognate controls '+view);
   }
   for(const [mode,selector] of [['dashboard','#bx-title strong'],['copenhagen','#copenhagen-title']]){
    setPresentation(mode);update();
    const fonts=['clean','computer'].map(v=>{change('typography',v);return getComputedStyle($(selector)).fontFamily});
    if(fonts[0]===fonts[1])throw Error(mode+' title typeface');
   }
  });
  assert.deepEqual(errors,[]);
  console.log(checks.hidden+' hidden and '+checks.available+' selectable settings checked, including artwork toggles, fonts and cold start');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
