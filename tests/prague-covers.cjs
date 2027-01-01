// Exercise real, delayed image requests on remounted Prague rows. A shared
// data URI would let every row reuse the first cover's decoded pixels.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const root=path.resolve(__dirname,'../app/src/main/assets/www');
  await page.route('https://appassets.androidplatform.net/**',async route=>{
   const name=new URL(route.request().url()).pathname.slice(1);
   if(!name.startsWith('user/'))return route.fulfill({path:path.join(root,name)});
   const index=Number(name.slice(5,-4));
   await new Promise(done=>setTimeout(done,20+index%5*25));
   await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="'+(100+index)+'" height="150"><rect width="100%" height="100%" fill="teal"/></svg>'});
  });
  await page.addInitScript(()=>{
   const games=Array.from({length:1200},(_,i)=>({id:String(i),title:'Title '+String(i).padStart(4,'0'),
    genre:'Group '+String(Math.floor(i/30)).padStart(2,'0'),favorite:i%31===0,image:'user/'+i+'.jpg'}));
   window.Portal={view:()=>JSON.stringify({presentation:'prague'}),saveView:()=>{},library:()=>JSON.stringify(games),setThemeColor:()=>{},appsPreferences:()=>'[]'};
  });
  await page.goto('https://appassets.androidplatform.net/index.html');
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);
  await page.evaluate(()=>pragueOpen('genre:Group 00',true));
  await page.waitForFunction(()=>pragueParked.size===192,null,{timeout:8000});
  for(const delay of [65,20,0]){
   await page.evaluate(async delay=>{
    for(const dir of ['right','left'])for(let i=0;i<12;i++){
     controller(dir);
     if(delay)await new Promise(done=>setTimeout(done,delay));
    }
   },delay);
   // No more input or manual decode calls. Covers must finish by themselves.
   await page.waitForFunction(()=>{
    const images=[...document.querySelectorAll('.prague-list .game img')];
    return images.length>20&&images.every(img=>img.complete&&img.naturalWidth===100+Number(img.closest('.game').dataset.id));
   },null,{timeout:10000});
   const result=await page.evaluate(()=>({
    key:pragueKey,count:document.querySelectorAll('.prague-list .game').length,
    deferred:document.querySelectorAll('.prague-list img[loading=lazy]').length,
    selected:document.querySelector('.prague-column.expanded .presentation-selected')?.dataset.id
   }));
   assert.equal(result.key,'genre:Group 00');assert.equal(result.selected,'0');
   assert.ok(result.count<120,'only nearby cards mounted');assert.equal(result.deferred,0);
   assert.ok(await page.evaluate(()=>pragueParked.size<=192&&[...document.querySelectorAll('.prague-list img')].every(i=>i.src.endsWith('?size=list'))));
  }
  await page.evaluate(()=>setPresentation('seattle'));
  assert.equal(await page.evaluate(()=>pragueParked.size),0);
  assert.deepEqual(errors,[]);
  console.log('PASS Prague covers loaded after 72 horizontal moves with delayed artwork');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
