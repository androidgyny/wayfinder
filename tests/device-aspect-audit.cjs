const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const adb=process.env.ADB||'adb';
const serial=process.argv[2];if(!serial)throw Error('Device serial required');const cmd=(...args)=>execFileSync(adb,['-s',serial,...args],{encoding:'utf8'});
(async()=>{
 cmd('shell','am','start','-n','com.androidgyny.wayfinder.audit/com.androidgyny.wayfinder.MainActivity');await new Promise(r=>setTimeout(r,1800));
 const pid=cmd('shell','pidof','com.androidgyny.wayfinder.audit').trim();
 if(!/^\d+$/.test(pid))throw Error('No unique Wayfinder Audit process');
 const port=cmd('forward','tcp:0','localabstract:webview_devtools_remote_'+pid).trim();
 if(!/^\d+$/.test(port))throw Error('No test WebView port');
 let ws;
 try{
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json')).json(),target=targets.find(p=>p.type==='page'&&p.url.startsWith('https://appassets.androidplatform.net/'));if(!target)throw Error('No Wayfinder page');ws=new WebSocket(target.webSocketDebuggerUrl);const pending=new Map();let sequence=0;await new Promise(r=>ws.addEventListener('open',r));ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}});const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method+' '+(params.expression||'').slice(0,80)))},15000);pending.set(id,result=>{clearTimeout(timer);resolve(result)});ws.send(JSON.stringify({id,method,params}))});
 const page={evaluate:async (fn,arg)=>{const r=await send('Runtime.evaluate',{expression:'('+fn.toString()+')('+JSON.stringify(arg??null)+')',returnByValue:true,awaitPromise:true});if(r.error||r.result.exceptionDetails)throw Error(JSON.stringify(r));return r.result.result.value},waitForTimeout:ms=>new Promise(r=>setTimeout(r,ms))};
 for(let i=0;i<40;i++){if(await page.evaluate(()=>typeof Portal!=='undefined'&&typeof restoring!=='undefined'&&!restoring))break;await page.waitForTimeout(250)}



if(await page.evaluate(()=>document.hidden))throw Error('Open Wayfinder Audit with the screen awake');
if(!await page.evaluate(()=>games.length===1200&&games.every(g=>g.package?.startsWith('audit.synthetic.game'))))throw Error('Run aspect-seed in the isolated test app first');
await page.evaluate(()=>document.fonts.ready.then(()=>true));
const output=path.resolve('output/dmg-device-audit');fs.mkdirSync(output,{recursive:true});const rows=[];
const layouts=await page.evaluate(()=>[...$('#presentation').options].map(o=>o.value));
if(!layouts.includes('library'))throw Error('Layout selector was not populated');
for(const layout of layouts){
 await page.evaluate(layout=>{while(topDialog())nativeBack();document.activeElement.blur();query='';$('#search').value='';const p=builtinAppearancePresets.find(p=>p.values.presentation===layout);if(p)applyAppearanceValues(p.values);setPresentation(layout);genre='';favoritesOnly=false;update();
 const index=librarySections().list.findIndex(s=>s.genre==='Puzzles'||s.key==='genre:Puzzles'||s.label==='Puzzles');
 if(index<0)throw Error('Missing Puzzles in '+layout);
 libraryOpenSection(index);window.scrollTo(0,0)},layout);
 await page.waitForTimeout(800);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
 rows.push(await page.evaluate(()=>({layout:presentation,width:innerWidth,height:innerHeight,games:games.length,shelf:libraryShelf().length,category:libraryShelf().every(g=>g.genre==='Puzzles'),overflow:document.documentElement.scrollWidth-innerWidth})));
 const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(output,layout+'.png'),Buffer.from(shot.result.data,'base64'));
}
await page.evaluate(()=>{query='';$('#search').value='';setPresentation('berlin');genre='Puzzles';favoritesOnly=false;update();persist()});
fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));if(rows.some(r=>r.overflow>1||!r.shelf||!r.category))throw Error("Check layout, overflow and shelf in report.json");
 }finally{ws?.close();cmd("forward","--remove","tcp:"+port)}})().catch(e=>{console.error(e);process.exit(1)});
