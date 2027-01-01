const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--disable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:1097,height:592}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
 const data=Array.from({length:1200},(_,i)=>({id:'stress_'+i,title:(i===1199?'Z':'A')+String(i).padStart(4,'0'),genre:'Category '+Math.floor(i/40),favorite:i%10===0,lastPlayed:i,image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="red"/></svg>')}));
 window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(data),setThemeColor:()=>{},appsPreferences:()=>'[]'};
 });
 await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
 await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);

 for(const layout of ['seattle','hongkong','ulm']){
  await page.evaluate(layout=>{
   genre=query='';favoritesOnly=false;sort='az';setPresentation(layout);
   if(layout==='seattle')seattleOpen();
   if(layout==='ulm')ulmOpen('all');
   update();focusStartupGame();
  },layout);
  for(const [width,height] of [[1097,592],[540,320],[1280,720]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(200);
   const issues=await page.evaluate(async layout=>{
    const problems=[],check=(ok,name)=>{if(!ok)problems.push(name)};
    const horizontal=layout==='seattle',list=$('#grid');
    const tick=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const axis=horizontal?'scrollLeft':'scrollTop',extent=horizontal?'scrollWidth':'scrollHeight';
    const inspect=i=>{
     const selected=list.querySelector('.presentation-selected');
     check(list.querySelectorAll('.game').length<64,'too many mounted');
     check(list.querySelectorAll('.presentation-selected').length===1,'unique '+i);
     check(selected?.dataset.id===filtered[i].id,'selected '+i);
     check(selected===document.activeElement,'focus '+i);
     if(!selected)return;
     const r=selected.getBoundingClientRect(),v=list.getBoundingClientRect();
     check(horizontal?r.left>=v.left-1&&r.right<=v.right+1:r.top>=v.top-1&&r.bottom<=v.bottom+1,'visible '+i);
    };
    check(filtered.length===1200,'full shelf');
    if(innerWidth!==1097)inspect(584);
    for(const i of [0,800,1199,0,552]){
     librarySelectGame(filtered[i]);await tick();inspect(i);
    }
    for(let i=553;i<586;i++){
     controller(horizontal?'right':'down');if(i%8===0)await tick();
    }
    await tick();inspect(585);
    if(horizontal){
     controller('down');inspect(585+Number(rainOptions.density));
     controller('up');inspect(585);
     controller('left');inspect(584);
     return problems;
    }
    const length=list[extent];
    for(const part of [.05,.75,.3,1]){
     list[axis]=length*part;await tick();
     check(Math.abs(list[extent]-length)<2,'scroll range changed');
     const v=list.getBoundingClientRect();
     check([...list.querySelectorAll('.game')].some(n=>{const r=n.getBoundingClientRect();return horizontal?r.left>=v.left&&r.right<=v.right:r.top>=v.top&&r.bottom<=v.bottom}),'empty viewport '+part);
     check(document.activeElement?.dataset.id===filtered[585].id,'lost pinned item');
    }
    controller(horizontal?'left':'up');await tick();inspect(584);
    return problems;
   },layout);
   assert.deepEqual(issues,[],layout+' '+width+' '+issues);
  }
  if(layout==='seattle'){
   await page.evaluate(()=>{seattleOpen('Category 5');seattleOpen()});
   await page.waitForTimeout(250);
   assert.equal(await page.evaluate(()=>$('#grid .presentation-selected')?.dataset.id),'stress_584','category return keeps deep selection');
   const home=await page.evaluate(()=>{
    drawerCatalog=[{package:'one',title:'First'},{package:'two',title:'Second'}];
    drawerPreferences=[{package:'one',pinned:true,order:2},{package:'two',pinned:true,order:1,title:'Custom'}];
    seattleDashboard();
    controller('genrePrev');
    const sample=()=>libraryShelf().map(g=>g.id);
    const before=sample();update();const after=sample();$('#grid .shuffle').click();
    const shuffled=sample();rain.menu();controller('back');
   return {before,after,shuffled,pins:[...document.querySelectorAll('.pinned-app span')].map(n=>n.textContent)};
   });
   assert.equal(home.before.length,48);
   assert.deepEqual(home.before,home.after,'stable discovery on refresh');
   assert.notDeepEqual(home.before,home.shuffled,'shuffle rotates the discovery queue');
   assert.deepEqual(home.pins,['Custom','First']);
  }
 }
 await page.evaluate(()=>{genre=query='';favoritesOnly=false;setPresentation('vienna');viennaOpen('genre:Category 1',true)});
 assert.equal(await page.evaluate(()=>{
  const [first,second,third]=viennaShelves;
  viennaOpen(first.key,true);
  const other=$('.vienna-section[data-shelf="'+third.key+'"] .vienna-preview');
  viennaOpen(second.key,true);
  return !!other&&other.isConnected&&document.querySelectorAll('.vienna-section').length===3&&$('.vienna-section.expanded').dataset.shelf===second.key;
 }),true,'unrelated Vienna shelves stay mounted');
 assert.deepEqual(errors,[]);
 console.log('PASS long shelves, scrolling, jumps, resize, held movement and Vienna shelf reuse');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
