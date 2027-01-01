const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../app/src/main/assets/www'),out=path.resolve(__dirname,'../output/sedona-audit');fs.mkdirSync(out,{recursive:true});
const fixture=Array.from({length:1200},(_,i)=>({id:'g'+i,title:i===0?'Monument Valley':'Title '+String(i).padStart(4,'0'),genre:['Puzzles','Story adventures','Racing','A very long user category name that must remain usable'][i%4],image:'audit.svg',package:'test.app',kind:'app',favorite:i<3}));
(async()=>{
 const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost').pathname;
 if(url==='/audit.svg'){res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#367c83"/><circle cx="300" cy="350" r="180" fill="#f4b5c2"/><text x="300" y="750" text-anchor="middle" font-size="50">MONUMENT VALLEY</text></svg>')}
 if(url==='/games.js'){res.setHeader('Content-Type','application/javascript');return res.end('window.GAMES='+JSON.stringify(fixture))}
 try{const file=path.join(root,url==='/'?'index.html':url);res.setHeader('Content-Type',file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.ttf')?'font/ttf':file.endsWith('.svg')?'image/svg+xml':'text/html');res.end(fs.readFileSync(file))}catch{res.statusCode=404;res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'msedge',headless:true}),errors=[];
 try{const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(g=>{window.auditGames=g;window.Portal={view:()=>localStorage.getItem('view')||'{}',saveView:v=>localStorage.setItem('view',v),library:()=>JSON.stringify(auditGames),sound:()=>{},hideKeyboard:()=>window.keyboardDismissals=(window.keyboardDismissals||0)+1,setThemeColor:c=>window.themeColor=c,appsPreferences:()=>'[]',launch:id=>window.launched=id,favorite:(id,on)=>{auditGames.find(g=>g.id===id).favorite=on;return '{"ok":true}'}}},fixture);
 await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);


 const layouts=await page.locator('#presentation option').evaluateAll(ns=>ns.map(n=>n.value));
 for(const layout of layouts){
 await page.evaluate(layout=>{query='';genre='';favoritesOnly=false;setPresentation(layout);update();if(layout==='portland')portlandOpen(null);else if(layout==='taipei')taipeiOpen('all');else if(layout==='osaka'||layout==='monterey')libraryOpenSection(0);else if(layout==='vienna')viennaOpen('genre:Puzzles',true);else if(layout==='prague')pragueOpen('genre:Puzzles',true);else if(layout==='ulm')ulmOpen('all',true);else if(layout==='cambridge')cambridgeOpen('all','games');else focusStartupGame()},layout);
 await page.waitForTimeout(100);
 const triggers=await page.evaluate(async()=>{
  const original=window.controller,events=[];
  window.controller=action=>{events.push(action);return original(action)};
  try{
   pageTrigger(1,true);pageTrigger(1,true);pageTrigger(1,false);
   const taps=events.slice();events.length=0;
   const jumping=libraryHoldsEnabled()&&libraryShelf().length>0;
   pageTrigger(-1,true);
   await new Promise(resolve=>setTimeout(resolve,650));
   const held=jumping?!!$(presentation==='sendai'?'#sendai-letter':presentation==='kyoto'?'#kyoto-letter':'#library-jump-badge').textContent:events.filter(a=>a==='pageUp').length>=2;
   pageTrigger(-1,false);
   const count=events.length;
   await new Promise(resolve=>setTimeout(resolve,240));
   return {taps,held,stopped:events.length===count&&!triggerHold};
  }finally{cancelPageTrigger();window.controller=original;}
 });
 assert.deepEqual(triggers,{taps:['pageDown'],held:true,stopped:true},layout+' trigger edges');
 const result=await page.evaluate(async()=>{let saves=0;const original=native.saveView;native.saveView=()=>saves++;const durations=[];for(const action of ['right','down','left','up','pageDown','pageUp'])for(let i=0;i<8;i++){const t=performance.now();controller(action);durations.push(performance.now()-t);await new Promise(r=>setTimeout(r,65))}await new Promise(r=>setTimeout(r,250));native.saveView=original;return {saves,max:Math.max(...durations),average:durations.reduce((a,b)=>a+b)/durations.length}});
 assert.ok(result.saves<12,layout+' navigation saves coalesced '+result.saves);assert.deepEqual(errors,[],layout);console.log(layout,JSON.stringify(result));
 }
 console.log('PASS all '+layouts.length+' layouts repeated directional and page navigation');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
