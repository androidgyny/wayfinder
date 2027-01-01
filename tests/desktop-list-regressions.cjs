// Native scrolling, controller focus and list ordering in the desktop browsers.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1097,height:592},hasTouch:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="180"><rect width="120" height="180" fill="teal"/></svg>');
   const games=Array.from({length:5000},(_,i)=>({
    id:'id'+i,title:'Game '+((i*499)%5000),genre:'Group '+(i%20),image,package:'test.example',
    favorite:i%5===0,lastPlayed:i%8===0?i:0
   }));
   window.Portal={
    view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(games),
    appsPreferences:()=>'[]',setThemeColor:()=>{},launch:id=>window.launch=id,
    favorite:()=>JSON.stringify({ok:true})
   };
   window.paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(()=>!restoring);
  for(const layout of ['atlantis','redmond','sanfrancisco']){
   await page.evaluate(async layout=>{
    genre='';favoritesOnly=false;query='';sort='az';
    games=JSON.parse(Portal.library());rebuildGenres();setPresentation(layout);update();
    libraryOpenSection(0);librarySelectGame(filtered[0]);await paint();
   },layout);
   if(layout==='atlantis'||layout==='redmond'){
    // Hold the next cover request open while returning to the painted one.
    const url='https://fixture.invalid/'+layout+'.svg';
    let release;
    const gate=new Promise(r=>{release=r});
    await page.route(url,async route=>{
     await gate;
     await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="70" height="105"/>'});
    });
    await page.waitForFunction(()=>document.querySelector('#'+presentation+'-cover').naturalWidth===120);
    const request=page.waitForRequest(url);
    await page.evaluate(url=>{filtered[1].image=url;librarySelectGame(filtered[1])},url);
    await request;
    const visible=await page.evaluate(()=>{
     const img=document.querySelector('#'+presentation+'-cover');
     const held=img.naturalWidth===120&&img.getAttribute('src')===filtered[0].image;
     librarySelectGame(filtered[0]);return held;
    });
    const delivered=page.waitForResponse(url);
    release();await (await delivered).finished();await page.evaluate(()=>paint());
    assert.ok(visible,layout+' keeps the painted cover until its replacement loads');
    assert.equal(await page.locator('#'+layout+'-cover').evaluate(n=>n.naturalWidth),120,layout+' ignores late arrivals');
    await page.evaluate(()=>librarySelectGame(filtered[1]));
    await page.waitForFunction(()=>document.querySelector('#'+presentation+'-cover').naturalWidth===70);
    await page.evaluate(()=>{filtered[1].image=filtered[0].image;librarySelectGame(filtered[0])});
    await page.waitForFunction(()=>document.querySelector('#'+presentation+'-cover').naturalWidth===120);
   }
   for(const [width,height] of [[1097,592],[640,360],[1920,1080],[800,600]]){
    await page.setViewportSize({width,height});
    const result=await page.evaluate(async()=>{
     const grid=$('#grid'),issues=[];
     await paint();
     const first=grid.querySelector('.game'),pitch=first.offsetHeight;
     const selected=grid.querySelector('.presentation-selected');
     const selectedId=presentationId;
     for(const fraction of [0,.51,.74,.13,1,.98,0]){
      grid.scrollTo({top:fraction*grid.scrollHeight,behavior:'instant'});await paint();
      const rows=[...grid.querySelectorAll('.game')],bounds=grid.getBoundingClientRect();
      const report=msg=>issues.push([fraction,msg]);
      if(grid.scrollHeight!==pitch*filtered.length)report('scroll extent');
      if(rows.length>Math.ceil(grid.clientHeight/pitch)+12)report('unbounded list');
      for(const row of rows){
       const i=Number(row.getAttribute('aria-posinset'))-1;
       if(row.dataset.id!==filtered[i]?.id)report('wrong record');
       if(Math.abs(row.getBoundingClientRect().top-bounds.top-grid.clientTop+grid.scrollTop-i*pitch)>1)report('row displacement');
       if(presentation==='atlantis'&&row.classList.contains('atlantis-even')!==(i%2===1))report('stripe');
      }
      const min=Math.floor(grid.scrollTop/pitch),max=Math.ceil((grid.scrollTop+grid.clientHeight)/pitch);
      for(let i=min;i<Math.min(max,filtered.length);i++){
       if(!grid.querySelector('.game[aria-posinset="'+(i+1)+'"]'))report('missing visible row '+i);
      }
      if(!selected.isConnected||selected.dataset.id!==selectedId||presentationId!==selectedId)report('lost selection');
     }
     return issues.slice(0,5);
    });
    assert.deepEqual(result,[],layout+' native scrolling at '+width);
   }
   const edges=await page.evaluate(async()=>{
    controller('left');await paint();
    const grid=$('#grid'),entry=filtered,first=grid.querySelector('.game');
    for(let i=0;i<12;i++)controller('pageUp');
    const top=entry===filtered&&first===grid.querySelector('.game');
    for(let i=0;i<8;i++)controller('pageDown');
    const end=filtered;
    for(let i=0;i<12;i++)controller('down');
    return [top,sectionIndex()===sections().length-1,end===filtered];
   });
   assert.deepEqual(edges,[true,true,true],layout+' both sidebar boundaries');
   await page.evaluate(async()=>{
    libraryOpenSection(0);librarySelectGame(filtered.at(-1));await paint();
   });
   const selected=()=>page.evaluate(()=>[presentationId,document.activeElement.dataset.id,$('#grid .presentation-selected')?.dataset.id]);
   const last=await page.evaluate(()=>filtered.at(-1).id);
   assert.deepEqual(await selected(),[last,last,last],layout+' final game reachable');
   await page.evaluate(()=>{controller('down');controller('activate')});
   assert.equal(await page.evaluate(()=>window.launch),last,layout+' final game launches');
   await page.evaluate(async()=>{
    const grid=$('#grid');grid.scrollTop=grid.scrollHeight*.43;await paint();
   });
   const row=await page.evaluate(()=>{
    const b=$('#grid').getBoundingClientRect();
    return document.elementFromPoint(b.x+b.width*.45,b.y+b.height*.55).closest('.game')?.dataset.id;
   });
   assert.ok(row&&row!==last);
   await page.locator('#grid .game[data-id="'+row+'"]').tap();
   assert.deepEqual(await selected(),[row,row,row],layout+' tap after deep scroll');
   const order=await page.evaluate(()=>{
    const issues=[];
    for(const key of ['az','za','recent','favorites']){
     sort=key;update();
     const verify=label=>{
      const expected=games.slice().sort((a,b)=>key==='recent'?b.lastPlayed-a.lastPlayed||a.title.localeCompare(b.title):
       (key==='favorites'?Number(b.favorite)-Number(a.favorite):0)||(key==='za'?-1:1)*compareTitles(a.title,b.title));
      if(expected.some((g,i)=>filtered[i]!==g))issues.push(key+' '+label);
     };
     libraryOpenSection(2);libraryOpenSection(0);verify('return');
     games[0].title=key==='za'?'AAA':'ZZZ';update();verify('rename');
     games[1].favorite=!games[1].favorite;update();verify('favorite');
     nativeEvent('launched',{id:games[3].id});verify('recent');
     games[7]={...games[7],title:games[5].title};update();verify('replace');
     [games[7],games[5]]=[games[5],games[7]];update();verify('input order');
     const removed=games.pop();update();verify('remove');
     games.push(removed);update();verify('add');
    }
    return issues;
   });
   assert.deepEqual(order,[],layout+' sort and invalidation');
   const sizes=await page.evaluate(async()=>{
    const original=JSON.parse(Portal.library()),issues=[];
    for(const count of [40,48,49,100,300]){
     games=original.slice(0,count);rebuildGenres();
     genre='';favoritesOnly=false;sort='az';update();libraryOpenSection(0);
     const grid=$('#grid'),last=filtered.at(-1);
     librarySelectGame(last);await paint();
     const top=grid.scrollTop;
     controller('left');controller('down');controller('up');controller('right');await paint();
     const row=grid.querySelector('.presentation-selected'),box=grid.getBoundingClientRect();
     if(!row||presentationId!==last.id||document.activeElement!==row||
        Math.abs(grid.scrollTop-top)>1||row.getBoundingClientRect().bottom>box.bottom+1||
        grid.scrollHeight!==count*row.offsetHeight)issues.push(count);
    }
    return issues;
   });
   assert.deepEqual(sizes,[],layout+' category memory across small and windowed lists');
   console.log('PASS',layout,'5,000 games, 4 sizes, both boundaries, touch, launch and ordering');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
