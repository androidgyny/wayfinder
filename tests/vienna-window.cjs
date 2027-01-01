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
    id:'game'+i,title:'Title '+String(i).padStart(4,'0')+(i%7?'':' 漢字 & ★'),genre:'Arcade',
    kind:'app',package:'example.app',image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="90"/>'),favorite:i%9===0
   }))
   window.Portal={library:()=>JSON.stringify(records),view:()=>'{}',saveView:()=>{},appsPreferences:()=>'[]',setThemeColor:()=>{}}
  })
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href)
  await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)
  await page.evaluate(()=>{setPresentation('vienna');viennaOpen('genre:Arcade',true)})
  for(const [width,height] of [[1097,592],[480,320],[800,600],[1280,540]]){
   await page.setViewportSize({width,height})
   for(const i of [4999,0,2457,2400]){
    await page.evaluate(i=>viennaSelect('game'+i),i)
    await page.waitForFunction(i=>{
     const row=$('.vienna-row'),b=row.querySelector('.presentation-selected')
     if(!b||document.activeElement!==b||b.dataset.id!=='game'+i||categoryTrackMotion.has(row))return false
     const r=b.getBoundingClientRect()
     return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1
    },i,{timeout:3000})
    const [cards,selected]=await page.evaluate(()=>[$('.vienna-row').querySelectorAll('.game').length,$('.vienna-row').querySelectorAll('.presentation-selected').length])
    assert.ok(cards<55,'mounted '+cards)
    assert.equal(selected,1)
   }
   await page.evaluate(()=>{viennaOpen('favorites',true);viennaOpen('genre:Arcade',true)})
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.id),'game2400')
  }
  await page.evaluate(()=>setPresentation('library'))
  assert.equal(await page.evaluate(()=>activeStrip),null)
  assert.deepEqual(errors,[])
  console.log('PASS Vienna 5,000 games, distant selections, resize and shelf restore')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
