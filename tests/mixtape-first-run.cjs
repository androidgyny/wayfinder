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
 const reopen=async()=>{await p.reload();await p.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)}
 assert.equal(await p.evaluate(()=>presentation),'tacoma')
 assert.equal(await p.evaluate(()=>document.activeElement.matches('.tc-start-action')),true)
 await key('activate')
 await p.waitForSelector('#app-picker[open]')
 await key('back')
 await p.waitForSelector('#app-picker:not([open])',{state:'attached'})
 for(const [width,height] of [[640,360],[480,320],[800,600],[1097,592]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(300)
  assert.ok(await p.evaluate(()=>{const b=$('.tc-start-action'),r=b.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
 }
 await p.locator('.tc-start-action').tap()
 await p.locator('#app-list .installed-app').first().tap()
 await p.waitForSelector('#editor[open]')
 await p.locator('#edit-genre').fill('Arcade')
 await p.evaluate(()=>$('#edit-form').requestSubmit())
 await p.waitForSelector('#grid .presentation-selected',{timeout:3000})
 for(let i=0;i<2;i++){
  assert.deepEqual(await p.evaluate(()=>[presentation,tacomaPage,tacomaInside,filtered[0]?.title,presentationId===games[0]?.id]),['tacoma',2,true,'First Game',true])
  if(!i)await reopen()
 }
 await p.waitForSelector('#tacoma-art img[src^="icon/"]')
 assert.equal(await p.locator('#tacoma-art img').first().evaluate(img=>getComputedStyle(img).objectFit),'cover')
 await p.evaluate(()=>tacomaPageTo(0))
 await key('activate')
 assert.equal(await p.evaluate(()=>filtered[0]?.title),'First Game')
 await p.evaluate(()=>{applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Hyperstack').values);persist()})
 await reopen()
 assert.equal(await p.evaluate(()=>presentation),'paloalto')
 assert.deepEqual(errors,[])
 console.log('PASS Mixtape fresh launch, picker, first save, reload, empty favorites and existing preset')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
