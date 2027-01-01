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
  await page.evaluate(()=>{setPresentation('library');focusStartupGame()})
  for(const [width,height] of [[480,320],[640,360],[800,450],[1097,592]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>{controller('search');wayfinderKeyboardChanged(true)})
   await page.waitForSelector('body.input-compact #search:focus')
   await page.fill('#search','Title 00')
   await page.waitForFunction(()=>query==='Title 00'&&filtered.length>0&&filtered.length<games.length)
   await page.evaluate(()=>{controller('activate');wayfinderKeyboardChanged(false)})
   await page.waitForFunction(()=>!document.body.classList.contains('input-compact')&&document.activeElement.matches('#grid .game'))
   const {top,bottom,header,gap}=await page.evaluate(()=>{
    const r=document.activeElement.getBoundingClientRect()
    return {top:r.top,bottom:r.bottom,header:$('.topbar').getBoundingClientRect().bottom,gap:$('.search').getBoundingClientRect().left-$('.mark').getBoundingClientRect().right}
   })
   assert.ok(top>=header-1&&bottom<=height+1,JSON.stringify({width,height,top,bottom,header}))
   assert.ok(gap>=0,'wordmark clear of search at '+width)
   await page.evaluate(()=>controller('back'))
  }
  await page.evaluate(()=>{
   query='';$('#search').value='';genre='';favoritesOnly=false;update();
   librarySelectGame(filtered[104]);onNativePause()
  })
  for(const width of [800,1097]){
   await page.setViewportSize({width,height:576})
   await page.evaluate(()=>onNativeResume())
   await page.waitForFunction(()=>{
    const card=document.activeElement?.closest('#grid .game'),r=card?.getBoundingClientRect()
    return card?.dataset.id===filtered[104].id&&r.top>=$('.topbar').getBoundingClientRect().bottom-1&&r.bottom<=innerHeight+1
   },null,{timeout:3000})
  }
  const redraw=await page.evaluate(()=>{
   const grid=$('#grid')
   games=Array.from({length:1200},(_,i)=>({...games[0],id:'deep'+i,title:'Deep '+String(i).padStart(4,'0'),favorite:false}))
   genre=query='';favoritesOnly=false;sort='az';rebuildGenres();update()
   librarySelectGame(filtered[604])
   const selected=document.activeElement,original=[...grid.children]
   update()
   const retained=original.every((node,i)=>node===grid.children[i])&&selected===document.activeElement
   const changed=filtered[2]
   changed.title+=' edited';changed.favorite=true
   update()
   const edited=grid.children[2]
   const fresh=edited.textContent.includes('edited')&&!!edited.querySelector('.favorite-badge')
   const keptFocus=selected===document.activeElement&&selected.dataset.id===filtered[604].id
   sort='za';update()
   const sorted=[...grid.children].every((node,i)=>node.dataset.id===filtered[i].id)
   return {retained,fresh,keptFocus,sorted}
  })
  assert.deepEqual(redraw,{retained:true,fresh:true,keptFocus:true,sorted:true})
  assert.deepEqual(errors,[])
  console.log('PASS Launchbiz search results remain visible after keyboard dismissal and column changes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
