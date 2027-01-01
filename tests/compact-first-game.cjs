const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
 window.Portal={view:()=>localStorage.view||'{}',saveView:s=>localStorage.view=s,library:()=>localStorage.games||'[]',appsPreferences:()=>'[]',setThemeColor:()=>{},save:s=>{localStorage.games=JSON.stringify([JSON.parse(s)]);return JSON.stringify({ok:true})},installed:()=>nativeEvent('installed',{apps:[{title:'First Game',package:'demo.game',component:'demo.game/.MainActivity',isGame:true}]})}
 })
 await p.route('**/icon/demo.game',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><circle cx="48" cy="48" r="48"/></svg>'}))
 await p.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href)
 await p.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)

 const key=a=>p.evaluate(a=>controller(a),a)

 const switchTo=async mode=>{
  await p.evaluate(mode=>{
   document.activeElement.blur()
   const preset=builtinAppearancePresets.find(v=>v.values.presentation===mode)
   applyAppearanceValues(preset.values)
   update();focusStartupGame()
  },mode)
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 }
 const available=selector=>p.evaluate(selector=>{
  const n=document.querySelector(selector),r=n?.getBoundingClientRect()
  return !!r&&r.width>0&&r.height>0&&r.top>=-1&&r.bottom<=innerHeight+1&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
 },selector)
 for(const [width,height] of [[480,320],[640,360],[800,600],[1097,592]]){
  await p.setViewportSize({width,height})
  for(const mode of ['bath','tokyo','milan','bellevue','taipei','cupertino','kyoto','copenhagen','oxford','berlin','venice','library']){
   await switchTo(mode)
   assert.ok(await available('.first-game-action,.dawn-open'),mode+' first game '+width)
   assert.ok(await p.evaluate(()=>document.activeElement.matches('.first-game-action,.dawn-open')),mode+' initial focus')
   await key('activate')
   await p.waitForSelector('#app-picker[open]')
   await key('back')
   await p.waitForSelector('#app-picker:not([open])',{state:'attached'})
  }
 }
 await p.evaluate(()=>{
  games=Array.from({length:24},(_,i)=>({id:String(i),title:'An exceptionally long title '+i,image:'icon/demo.game',genre:'A long category name for the handheld library',kind:'app',package:'demo.game'}))
  rebuildGenres();update()
 })
 for(const [width,height] of [[480,320],[640,360],[720,480],[1097,592]]){
  await p.setViewportSize({width,height})
  for(const mode of ['abbotsford','paloalto','manhattan','redmond','sanfrancisco','atlantis']){
   await switchTo(mode)
   assert.equal(await p.locator('#first-game').count(),0)
   if(mode==='manhattan'){
    for(const sel of ['.topbar .brand','#open-apps','#add-game','#settings-button'])assert.ok(await available(sel),sel+' at '+width)
   }
   if(mode==='abbotsford'||mode==='paloalto'){
    await key('down')
    await p.waitForFunction(()=>!document.querySelector('#paloalto-page-flash')?.getAnimations().length)
    assert.ok(await available('#grid .presentation-selected'),mode+' selection '+width)
    assert.ok(await p.locator('#grid .presentation-selected').evaluate(n=>n.getBoundingClientRect().height>=20),mode+' row height '+width)
   }
   if(mode==='paloalto')assert.ok(await available('#paloalto-hints button'),mode+' hints '+width)
   if(mode==='redmond')assert.ok(await p.locator('#redmond-sidebar h2').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>n.clientHeight<40)))
   if(mode==='sanfrancisco'||mode==='atlantis')assert.ok(await available(mode==='atlantis'?'#atlantis-brand':'#sf-brand'),mode+' menu '+width)
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS empty library, first-game picker and compact controls across four sizes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
