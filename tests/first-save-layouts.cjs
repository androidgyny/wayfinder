const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const start=async()=>{
 const p=await browser.newPage({viewport:{width:480,height:320},hasTouch:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
 window.Portal={view:()=>localStorage.view||'{}',saveView:s=>localStorage.view=s,library:()=>localStorage.games||'[]',appsPreferences:()=>'[]',setThemeColor:()=>{},save:s=>{localStorage.games=JSON.stringify([JSON.parse(s)]);return JSON.stringify({ok:true})},installed:()=>nativeEvent('installed',{apps:[{title:'First Game',package:'demo.game',component:'demo.game/.MainActivity',isGame:true}]})}
 })
 await p.route('**/icon/demo.game',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><circle cx="48" cy="48" r="48"/></svg>'}))
 await p.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href)
 await p.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)

 return {p,errors}
 }
 const list=await start()
 const modes=await list.p.evaluate(()=>[...new Set(builtinAppearancePresets.map(v=>v.values.presentation))])
 await list.p.close()
 for(const mode of modes){
  const {p,errors}=await start()
  await p.evaluate(mode=>{
   document.activeElement.blur()
   applyAppearanceValues(builtinAppearancePresets.find(v=>v.values.presentation===mode).values)
   update();focusStartupGame()
  },mode)
  await p.evaluate(()=>controller('activate'))
  await p.waitForSelector('#app-picker[open]',{timeout:3500})
  await p.locator('#app-list .installed-app').first().tap()
  await p.waitForSelector('#editor[open]')
  await p.locator('#edit-genre').fill('Arcade')
  await p.evaluate(()=>$('#edit-form').requestSubmit())
  for(const stage of ['save','reload']){
   if(stage==='reload'){
    await p.reload()
    await p.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)
   }
   await p.waitForFunction(()=>{
    if(topDialog()||!filtered.length)return false
    const active=document.activeElement
    if(presentation==='monterey'&&monterey.isHome())return active.id==='mt-center'&&active.dataset.id===String(filtered[0].id)
    if(presentation==='osaka'&&active.matches('#os-screen .emblem.sel'))return !active.disabled&&active.offsetWidth>0
    return !!active.closest('#grid .game,#bx-games .chosen')
   },null,{timeout:3500}).catch(e=>{throw Error(mode+' '+stage+' focus: '+e.message)})
   assert.deepEqual(await p.evaluate(()=>[presentation,games.length,filtered.length,filtered[0]?.title]),[mode,1,1,'First Game'],mode+' after '+stage)
  }
  assert.deepEqual(errors,[],mode)
  await p.close()
 }
 console.log('PASS controller Add game, first save and reload across '+modes.length+' layouts')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
