const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
   const url='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="red"/></svg>');
   window.Portal={view:()=>localStorage.view||'{}',saveView:v=>localStorage.view=v,backgroundSettings:()=>JSON.stringify({url,name:'Example'}),
    library:()=>JSON.stringify([{id:'g',title:'Example',genre:'Test',image:url,favorite:true,lastPlayed:100}]),appsPreferences:()=>'[]',setThemeColor:()=>{}};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  const results=await page.evaluate(()=>{
   const rows=[];
   $('#settings-dialog').showModal();
   for(const choice of ['mountain','custom','gradient','flat']){
    setPresentation('library');setAtmosphere(choice,selectionStyle);
    for(const {value:mode} of $('#presentation').options){
     setPresentation(mode);update();refreshApplicableAppearanceControls();syncPreviewBackdrop();
     const image=$('#custom-backdrop');
     rows.push({mode,choice,hidden:$('#backdrop').closest('.settings-row').hidden,active:document.body.dataset.backdrop,
      saved:backdrop,selected:$('#backdrop').value,src:image.getAttribute('src'),visible:!image.hidden,
      effects:!$('#custom-background-controls').hidden,preview:!!$('#appearance-backdrop')?.getAttribute('src')});
    }
   }
   return rows;
  });
  const fixed='flagstaff monterey osaka dashboard bend brussels cannes florence hongkong ithaca manhattan portland redmond rochester sanfrancisco seattle sedona sendai tacoma'.split(' ');
  for(const row of results){
   const {mode,choice}=row,hidden=fixed.includes(mode),active=hidden?'flat':choice;
   const image=['mountain','custom'].includes(active),msg=JSON.stringify(row);
   assert.equal(row.hidden,hidden,msg);
   assert.equal(row.active,active,msg);
   assert.equal(row.saved,choice,msg);
   assert.equal(row.selected,choice,msg);
   assert.equal(row.visible,image,msg);
   assert.equal(row.effects,image,msg);
   assert.equal(!!row.src,image,msg);
   if(hidden)assert.equal(row.preview,false,msg);
  }
  assert.deepEqual(await page.evaluate(()=>{
   setPresentation('taipei');setAtmosphere('mountain',selectionStyle);
   taipeiOptions.gridBackdrop='gradient';taipeiShelf=true;syncCustomBackground();
   const grid=document.body.dataset.backdrop;
   taipeiShelf=false;syncCustomBackground();
   return [grid,document.body.dataset.backdrop];
  }),['gradient','mountain']);
  assert.deepEqual(errors,[]);
  console.log(results.length+' layout/backdrop combinations passed, plus Taipei grid and categories');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
