const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const records=Array.from({length:5000},(_,i)=>({
    id:'game'+i,title:'Title '+String(i).padStart(4,'0')+(i%7?'':' 漢字 & ★'),genre:'Group '+i%12,
    kind:'app',package:'example.app',image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="90"/>'),favorite:i%9===0
   }))
   window.Portal={library:()=>JSON.stringify(records),view:()=>'{}',saveView:()=>{},appsPreferences:()=>'[]',setThemeColor:()=>{}}
  })
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href)
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)
  for(const mode of ['abbotsford','cambridge']){
   await page.evaluate(mode=>{
    genre='';favoritesOnly=false;query=''
    setPresentation(mode)
    if(mode==='cambridge')cambridgeOpen('all','games')
    else{abbotsfordPane='games';abbotsfordOpenSection(0)}
   },mode)
   await page.setViewportSize({width:1097,height:592})
   const rail=await page.evaluate(()=>{
    leaveControllerControls()
    librarySelectGame(filtered[240])
    const first=presentationId
    controller('left')
    const field=presentation==='cambridge'?'#cambridge-path':'#abbotsford-status .bbs-summary'
    const label=$(field).firstChild
    const seen=new Set()
    for(let i=0;i<20;i++){
     controller(i<10?'down':'up',true)
     const current=document.activeElement
     if(!current.matches('.current')||!current.closest('#'+presentation+'-categories'))throw Error('category lost focus')
     seen.add(current)
    }
    controller('right')
    return [seen.size,first===presentationId,document.activeElement.dataset.id===first,label.isConnected]
   })
   assert.deepEqual(rail,[11,true,true,true],mode+' held category navigation, remembered game and stable label')
   for(const [width,height] of [[1097,592],[480,320],[800,600],[720,480]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    for(const i of [4999,0,2365]){
     await page.evaluate(i=>librarySelectGame(filtered[i]),i)
     await page.waitForFunction(i=>{
      const grid=$('#grid'),r=grid.getBoundingClientRect(),row=grid.querySelector('.presentation-selected')
      if(!row||row.dataset.id!==filtered[i].id||document.activeElement!==row)return false
      const box=row.getBoundingClientRect()
      return box.top>=r.top-1&&box.bottom<=r.bottom+1&&row.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
     },i,{timeout:2500})
     const [extent,rows,selected]=await page.evaluate(()=>{
      const grid=$('#grid'),row=grid.querySelector('.presentation-selected')
      return [grid.scrollHeight/row.offsetHeight,grid.querySelectorAll('.game').length,row.getAttribute('aria-posinset')]
     })
     assert.ok(Math.abs(extent-5000)<2,mode+' scroll extent '+extent)
     assert.ok(rows<60,mode+' mounted '+rows)
     assert.equal(Number(selected),i+1)
    }
    await page.evaluate(()=>{$('#grid').scrollTop=$('#grid').scrollHeight})
    await page.waitForSelector('#grid .game[aria-posinset="5000"]',{timeout:2500})
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.id), 'game2365')
    await page.locator('#grid .game[aria-posinset="4998"]').focus()
    assert.equal(await page.evaluate(()=>presentationId),'game4997')
    await page.evaluate(()=>controller('down'))
    assert.equal(await page.evaluate(()=>presentationId),'game4998')
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS 5,000 game text lists, distant jumps, focus, resize and native scrolling')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
