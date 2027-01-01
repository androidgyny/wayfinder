const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'../app/src/main/assets/www'),assert=require('node:assert/strict')
const errors=[]
;(async()=>{
const b=await chromium.launch({channel:'msedge',headless:true})
try{
const p=await b.newPage({viewport:{width:1097,height:592},hasTouch:true,userAgent:"Mozilla/5.0 (Linux; Android 10; Portal) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"})
p.on('pageerror',e=>errors.push(e.message))
await p.route('http://wayfinder.test/**',async r=>{
 const name=decodeURIComponent(new URL(r.request().url()).pathname.slice(1))
 if(!name.startsWith('user/'))return r.fulfill({path:path.join(root,name)})
 const i=Number(name.slice(5,-4))
 await new Promise(done=>setTimeout(done,275+(i%4)*20))
 return r.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180"><rect width="120" height="180" fill="teal"/><text y="50">${i}</text></svg>`}).catch(()=>{})
})
await p.addInitScript(()=>{
const data=Array.from({length:1255},(_,i)=>({id:String(i),title:String(i).padStart(4,'0')+' An unusually long title for checking column separation',kind:'app',package:'sample.game',image:'user/'+i+'.jpg',genre:'Group '+Math.floor(i/80),lastPlayed:i<25?Date.now()-i*10000:0,favorite:i%13===0}))
window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(data),appsPreferences:()=>'[]',setThemeColor:()=>{},batteryPercent:()=>82,launch:id=>window.launched=id}
})
await p.goto('http://wayfinder.test/index.html')
await p.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring)
await p.evaluate(()=>{
 applyAppearanceValues(builtinAppearancePresets.find(x=>x.name==='iTomes').values)
 setGenre('');librarySelectGame(filtered[100]);focusStartupGame()
})
await p.waitForFunction(()=>[...document.querySelectorAll('#grid .game img')].length>5&&[...document.querySelectorAll('#grid .game img')].every(im=>im.complete&&im.naturalWidth))
await p.waitForTimeout(450)
for(const mode of ['gallery','index']){
 const samples=await p.evaluate(async mode=>{
  if(mode==='index')controller('down')
  const firstRow=document.querySelector('.flow-row')
  const start=filtered.findIndex(g=>g.id===presentationId)
  let misses=0,peak=0,flat=false
  for(let i=0;i<52;i++){
   controller(mode==='index'?(i<32?'down':'up'):(i<32?'right':'left'))
   const selected=$('#grid .presentation-selected')
   if(document.activeElement!==selected||!selected.classList.contains('controller-selected')||
      selected.tabIndex!==0||selected.dataset.id!==presentationId||
      document.querySelectorAll('#grid .game[tabindex="0"]').length!==1)throw Error('Lost focus at step '+i)
   await new Promise(r=>setTimeout(r,65))
   for(const im of document.querySelectorAll('#grid .game img')){
    const r=im.getBoundingClientRect()
    if(r.left<innerWidth&&r.right>0&&(!im.complete||!im.naturalWidth))misses++
   }
   if($('#grid').classList.contains('flow-repeat')){
    const card=$('#grid .presentation-selected')
    flat=getComputedStyle(card).willChange==='auto'&&getComputedStyle(card).transitionDuration==='0s'&&getComputedStyle(card.querySelector('.cover')).filter==='none'
   }
   peak=Math.max(peak,flowAhead.size)
  }
  return {flat,misses,peak,delta:filtered.findIndex(g=>g.id===presentationId)-start,stable:document.querySelector('.flow-row')===firstRow}
 },mode)
 assert.deepEqual(samples,{flat:true,misses:0,peak:20,delta:12,stable:true},mode+' held movement')
 await p.waitForFunction(()=>!$('#grid').classList.contains('flow-repeat'))
 assert.notEqual(await p.locator('#grid .presentation-selected .cover').evaluate(c=>getComputedStyle(c).filter),'none')
}
await p.evaluate(()=>{controller('back');librarySelectGame(filtered.at(-1))})
for(const width of [480,640,1097]){
 await p.setViewportSize({width,height:Math.max(320,Math.round(width*.55))})
 await p.waitForTimeout(350)
 assert.ok(await p.evaluate(()=>$('#presentation-seek-position').getBoundingClientRect().right<$('#presentation-prev').getBoundingClientRect().left),'count clearance '+width)
}
await p.evaluate(()=>{controller('down');applyAppearanceValues(builtinAppearancePresets.find(x=>x.name==='Field Notes').values)})
assert.ok(await p.evaluate(()=>!flowAhead.size&&!document.body.classList.contains('flow-index')&&!$('#flow-list').childElementCount))
assert.deepEqual(errors,[])
console.log('PASS iTomes gallery, Index, rapid reversals, edge counters and preset cleanup')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
