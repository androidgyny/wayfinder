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
  for(const [width,height] of [[1097,592],[800,600],[640,320],[960,280]]){
   await page.setViewportSize({width,height});
   const problems=await page.evaluate(()=>{
    drawerCatalog=Array.from({length:12},(_,i)=>({package:'test.app'+i,title:'Utility '+i}));
    const issues=[];
    for(const {value:mode} of $('#presentation').options){
     applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===mode)?.values||{presentation:mode});
     openApps();
     $('#manage-app-sections').click();
     for(const selector of ['#add-app-section','#app-section-editor button[type=submit]']){
      const button=$(selector),dialog=topDialog(),d=dialog.getBoundingClientRect(),r=button.getBoundingClientRect();
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      const style=getComputedStyle(dialog);
      if(!button.contains(hit)||r.bottom>d.bottom+1||r.top<d.top-1||!r.width)issues.push([mode,selector,'unreachable']);
      if(!style.fontFamily.includes('WayfinderClean')||style.getPropertyValue('--bg')!==getComputedStyle($('#apps-drawer')).getPropertyValue('--bg'))issues.push([mode,selector,'theme']);
      if(selector==='#add-app-section')button.click();
     }
     while(topDialog())nativeBack();
    }
    return issues;
   });
   assert.deepEqual(problems,[],width+'x'+height+' Apps section controls');
  }
  assert.deepEqual(errors,[]);
  console.log('Apps section manager and editor controls accessible in every layout at four viewport sizes');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
