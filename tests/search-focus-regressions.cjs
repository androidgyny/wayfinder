const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

(async () => {
 const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
 try {
  const page = await browser.newPage({hasTouch:true}), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
   const dimensions = [[24,24],[128,128],[192,192],[512,512],[800,400],[400,800],[600,900]];
   const library = dimensions.map(([width,height],i) => ({id:'g'+i,title:'Artwork '+i,genre:'Test',favorite:true,lastPlayed:100+i,package:'test.game',image:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#cb4264"/></svg>`)}));
   window.Portal = {view:()=>'{}',hideKeyboard:()=>window.hides++,showKeyboard:()=>window.shows++,saveView:()=>{},library:()=>JSON.stringify(library),appsPreferences:()=>'[]',setThemeColor:()=>{}};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
  await page.waitForFunction(() => typeof restoring !== 'undefined' && !restoring);
  const layouts=await page.evaluate(()=>Array.from($('#presentation').options,o=>o.value));
  await page.setViewportSize({width:1097,height:592});
  const failures=[];
  for(const mode of layouts){
   failures.push(...await page.evaluate(async mode=>{
    const issues=[],tick=()=>new Promise(requestAnimationFrame);
    const check=(ok,message)=>{if(!ok)issues.push(mode+' '+message);};
    for(const action of ['down','activate','back','Escape','Enter','empty']){
     $('#search').value='';$('#ulm-search').value='';
     document.activeElement.blur();
     query='';genre='';favoritesOnly=false;
     const preset=builtinAppearancePresets.find(p=>p.values.presentation===mode);
     if(preset)applyAppearanceValues(preset.values);
     setPresentation(mode);
     if(mode==='portland')portlandOpen(null);
     if(mode==='taipei')taipeiOpen('all');
     if(mode==='cambridge'){cambridgeArtwork=true;cambridgeOpen('all','games');}
     if(mode==='prague')pragueOpen('genre:Test',true);
     if(mode==='vienna')viennaOpen('genre:Test',true);
     if(mode==='ulm'){ulmArtwork=true;ulmOpen('all');}
     if(mode==='ithaca')ithacaOpen('all');
     if(mode==='tacoma'){tacomaPageTo(2);tacomaOpenCategory('Test');}
     if(mode==='seattle')seattleBrowse=true;
     update();
     window.hides=window.shows=0;
     const key=key=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
     if(action==='Enter')key('/');else controller('search');
     const input=mode==='ulm'?$('#ulm-search'):$('#search');
     wayfinderKeyboardChanged(true);await tick();
     check(document.activeElement===input&&shows>0,action+' opens keyboard');
     input.value=action==='empty'?'Missing':action==='Escape'?'':'Artwork 1';
     input.dispatchEvent(new Event('input',{bubbles:true}));await tick();
     check(document.activeElement===input,action+' keeps focus while typing');
     if(action==='Enter'||action==='Escape')key(action);
     else controller(action==='empty'?'down':action);
     if(action==='down'&&document.body.classList.contains('ks-active')){
      const active=document.getElementById(input.getAttribute('aria-activedescendant'));
      check(document.activeElement===input&&active?.matches('.ks-picked'),'Down highlights a result without closing the keyboard');
      controller('activate');
     }
     check(!document.body.classList.contains('search-focused'),action+' releases header immediately');
     check(hides>0,action+' requests keyboard dismissal');
     wayfinderKeyboardChanged(false);await tick();await tick();
     const target=document.activeElement;
     check(target!==document.body&&target!==input&&focusableControl(target),action+' lost focus: '+target.tagName+'#'+target.id);
     if(action==='empty'){
      check(query==='Missing'&&!filtered.length,'empty query retained');
      controller('back');
     }else if(action==='back'||action==='Escape'){
      check(!query&&!input.value,action+' clears search');
     }else{
      check(query==='Artwork 1'&&target.closest('.game')?.dataset.id==='g1',action+' result '+target.id+' '+target.className);
     }
    }
    return issues;
   },mode));
  }
  await page.evaluate(()=>{query='';setPresentation('library');update();});
  await page.locator('#search').tap();
  await page.keyboard.type('Artwork 1');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.id),'g1','touch search and hardware Enter');
  await page.evaluate(()=>{games=[];rebuildGenres();query='';update();});
  for(const mode of layouts){
   const result=await page.evaluate(async mode=>{
    document.activeElement.blur();setPresentation(mode);update();controller('search');
    wayfinderKeyboardChanged(true);await new Promise(requestAnimationFrame);
    const input=document.activeElement;
    input.value='Missing';input.dispatchEvent(new Event('input',{bubbles:true}));
    nativeBack();wayfinderKeyboardChanged(false);
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    return !query&&input.matches('#search,#ulm-search')&&document.activeElement!==input&&document.activeElement!==document.body&&focusableControl(document.activeElement);
   },mode);
   if(!result)failures.push(mode+' Back with an empty library');
  }
  assert.deepEqual([...errors,...failures],[]);
  console.log(layouts.length+' layouts passed search focus checks');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
