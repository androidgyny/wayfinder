const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const records=Array.from({length:6},(_,i)=>({
    id:'game'+i,title:'Title '+String(i).padStart(4,'0')+(i%7?'':' 漢字 & ★'),genre:'Group '+i%12,
    kind:'app',package:'example.app',image:'user/old-'+i+'.jpg',favorite:true
   }))
   window.Portal={library:()=>JSON.stringify(records),view:()=>'{}',saveView:()=>{},appsPreferences:()=>'[]',setThemeColor:()=>{}}
  })
  const broken=[]
  await page.route('**/user/old-*.jpg',r=>{broken.push(r.request().url());return r.abort()})
  await page.route('**/icon/example.app',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="orange"/></svg>'}))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href)
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)
  for(const mode of ['tacoma','cupertino','library']){
   await page.evaluate(mode=>{
    applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===mode).values)
    if(mode==='tacoma'){tacomaPageTo(2);tacomaOpenCategory('')}
    update();focusStartupGame()
   },mode)
   const sel=mode==='tacoma'?'#tacoma-art img:not(.tc-outgoing)':'#grid .game img'
   await page.waitForFunction(s=>document.querySelector(s)?.naturalWidth===128,sel,{timeout:2500})
   for(const fit of ['cover','contain','cover']){
    await page.evaluate(fit=>setArtFit(fit),fit)
    assert.deepEqual(await page.locator(sel).first().evaluate(im=>[im.getAttribute('src'),getComputedStyle(im).objectFit]),['icon/example.app',fit],mode)
   }
   assert.ok(await page.evaluate(()=>games.every(g=>g.image.startsWith('user/old-'))),'keep original URLs')
   if(mode==='cupertino'){
    await page.waitForFunction(()=>[...document.querySelectorAll('#grid .game img')].every(img=>img.naturalWidth===128))
    const before=broken.length
    await page.evaluate(()=>{controller('right');controller('left')})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    assert.equal(broken.length,before,'do not refetch broken files on each step')
    await page.evaluate(()=>{games[0].image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180"/>');update()})
    await page.waitForFunction(()=>document.querySelector('#grid .game img').naturalWidth===120,null,{timeout:2500})
    await page.evaluate(()=>{games[0].image='user/old-0.jpg'})
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS missing covers fall back to icons and edited artwork takes priority')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
