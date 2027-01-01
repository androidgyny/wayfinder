const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const records=Array.from({length:120},(_,i)=>({
    id:'game'+i,title:'Title '+String(i).padStart(4,'0')+(i%7?'':' 漢字 & ★'),genre:'Group '+i%12,
    kind:'app',package:'example.app',image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="90"/>'),favorite:i%9===0
   }))
   window.Portal={library:()=>JSON.stringify(records),view:()=>'{}',saveView:()=>{},appsPreferences:()=>'[]',setThemeColor:()=>{}}
  })
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href)
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)
  for(const [width,height] of [[480,320],[1097,592]]){
   await page.setViewportSize({width,height})
   for(const mode of ['manhattan','brussels','sendai','taipei','rochester']){
    await page.evaluate(mode=>{
     query='';genre='';favoritesOnly=false;$('#search').value=''
     applyAppearanceValues(builtinAppearancePresets.find(v=>v.values.presentation===mode).values)
     if(mode==='taipei')taipeiOpen('all')
     update();focusStartupGame();controller('search')
    },mode)
    await page.fill('#search','No such game 111abc')
    await page.waitForSelector('#grid .search-empty',{timeout:2500})
    await page.evaluate(()=>controller('activate'))
    await page.waitForFunction(()=>!librarySearchFocused()&&!document.body.classList.contains('search-focused'))
    const blocked=await page.evaluate(()=>{
     const problems=[]
     const buttons=document.querySelectorAll('#sendai-rail-view button,#sendai-footer button,.brussels-tab,.brussels-hint,.app-actions button')
     for(const n of buttons){
      const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      if(!r.width||!r.height||n.disabled||x<0||x>=innerWidth||y<0||y>=innerHeight)continue
      const hit=document.elementFromPoint(x,y)
      if(hit?.closest('.search-empty,.search'))problems.push(n.id||n.className)
     }
     return problems
    })
    assert.deepEqual(blocked,[],mode+' at '+width)
    if(mode==='taipei')assert.equal(await page.locator('#dawn-position').innerText(),'0 / 0')
    if(mode==='rochester')assert.equal(await page.locator('#grid .search-empty').evaluate(e=>getComputedStyle(e).color),'rgb(48, 52, 54)')
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS empty search controls, status and light table text at two sizes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
