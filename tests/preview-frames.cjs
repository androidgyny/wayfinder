const assert=require('node:assert/strict');
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true,args:['--disable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:1097,height:592}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
 const data=Array.from({length:20},(_,i)=>({id:'stress_'+i,title:'Synthetic game '+i,genre:'Category '+Math.floor(i/40),favorite:i%10===0,lastPlayed:i,image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+(320+i)+'" height="240"><rect width="100%" height="100%" fill="red"/></svg>')}));
 window.Portal={view:()=>'{}',saveView:()=>{},library:()=>JSON.stringify(data),setThemeColor:()=>{},appsPreferences:()=>'[]'};
 });
 await page.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/www/index.html')).href);
 await page.waitForFunction(()=>typeof restoring!=='undefined'&&!restoring);

 await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'});
 for(const width of [1097,800,640])for(const alternate of [false,true]){
 await page.setViewportSize({width,height:width===640?360:592});
 const result=await page.evaluate(async alternate=>{
 const differences=[];
 for(const opt of $('#presentation').options){
 const m=opt.value;
 applyAppearanceValues({...builtinAppearancePresets.find(p=>p.values.presentation===m).values,cambridgeArtwork:true,ulmArtwork:true});
 if(m==='dashboard')boxerView(false);if(m==='portland')portlandOpen(null);if(m==='taipei')taipeiOpen('all');
 if(m==='ulm')ulmOpen('all');if(m==='cambridge')cambridgeOpen('all','games');if(m==='ithaca')ithacaOpen('all');if(m==='prague')pragueOpen('genre:Category 0',true);if(m==='vienna')viennaOpen('genre:Category 0',true);
 if(alternate){setArtFit('contain');setCoverOptions('rounded','dimmed','selected');setLightAppearance('matte','crisp','regular');setAtmosphere('flat','glow');setCoverShadow('crisp');setCoverGlow(true);} focusStartupGame();showDialog('#settings-dialog');selectSettingsSection('appearance');
 updateAppearancePreview();
 const p=$('.appearance-sample img'),f=p.parentElement,r=f.parentElement;
 await Promise.all([p.decode().catch(()=>{}),document.fonts.ready]);await new Promise(requestAnimationFrame);
 updateAppearancePreview();
 if(['monterey','osaka','flagstaff'].includes(m)){
  // These previews show a 3D cube, a channel screen or the illustrated shelf.
  const selector={monterey:'#mt-cube',osaka:'#os-screen',flagstaff:'#fs-cover'}[m];
  const host=$('#layout-preview'),real=$(selector);
  for(let i=0;i<60&&(!host.classList.contains('scene-ready')||!host.querySelector('iframe')?.contentDocument.querySelector(selector)?.offsetWidth);i++)await new Promise(r=>setTimeout(r,20));
  const copy=host.querySelector('iframe')?.contentDocument.querySelector(selector);
  const sources=n=>Array.from(n.matches('img')?[n]:n.querySelectorAll('img'),im=>im.getAttribute('src'));
  if(!host.classList.contains('scene-ready')||!real?.offsetWidth||!copy?.offsetWidth||
     copy.offsetWidth!==real.offsetWidth||copy.offsetHeight!==real.offsetHeight||
     JSON.stringify(sources(real))!==JSON.stringify(sources(copy)))differences.push([m,'scene',real?.offsetWidth,copy?.offsetWidth,real?.offsetHeight,copy?.offsetHeight,host.className]);
  if(m==='flagstaff'&&(!p.offsetWidth||p.src!==real.src||getComputedStyle(p).objectFit!==getComputedStyle(real).objectFit))differences.push([m,'sample']);
  hideDialog('#settings-dialog');continue;
 }
 if(m==='tokyo'){
  for(let i=0;i<50&&!$('#layout-preview iframe')?.contentDocument.querySelector('.tk-rail .card.sel img')?.offsetWidth;i++)await new Promise(r=>setTimeout(r,20));
  const a=$('#grid .tk-rail .card.sel img'),b=$('#layout-preview iframe')?.contentDocument.querySelector('.tk-rail .card.sel img');
  if(!a||!b?.offsetWidth||a.src!==b.src||getComputedStyle(a).objectFit!==getComputedStyle(b).objectFit)differences.push([m,'marquee']);
  hideDialog('#settings-dialog');continue;
 }
 if(m==='taipei'){const a=$('#grid .presentation-selected .cover img'),b=$('.tp-preview-game.current img');if(!a||!b||a.src!==b.src||getComputedStyle(a).objectFit!==getComputedStyle(b).objectFit)differences.push([m,'grid']);hideDialog('#settings-dialog');continue;} if(m==='abbotsford'){if(!$('#appearance-preview').hidden)differences.push([m,'expected hidden']);hideDialog('#settings-dialog');continue;}
 const s=$('#grid .presentation-selected')||$('#grid .controller-selected')||$('#grid .game');
 let a=$('#'+m+'-cover');
 if(['milan','bellevue'].includes(m))a=$('#showcase-cover');if(m==='oxford')a=$('#catalogue-art');
 if(!a?.offsetWidth)a=s?.querySelector('img');
 const diff=[];
 if(!a||!a.offsetWidth||!p.offsetWidth||!f.offsetWidth){differences.push([m,'missing',a?.id,a?.offsetWidth,p.offsetWidth]);hideDialog('#settings-dialog');continue;}
 const tile=m==='seattle'?a.closest('.rc-art,.feature'):m==='bend'?a.closest('.game'):m==='brussels'?$('#brussels-print'):a.closest('.cover');
 const c=$('#appearance-preview>p').getBoundingClientRect(),rect=p.getBoundingClientRect(),ar=a.getBoundingClientRect();
 if(rect.bottom>c.top+1)diff.push('caption overlap '+Math.round(rect.bottom-c.top));
 if(Math.abs(rect.width/rect.height-ar.width/ar.height)>.015)diff.push('aspect '+(rect.width/rect.height).toFixed(2)+' vs '+(ar.width/ar.height).toFixed(2));
 if(a.src!==p.src)diff.push('different image');
 const cs=getComputedStyle,props=['borderTopWidth','borderRadius','boxShadow','outlineStyle','backgroundColor','filter','objectFit','objectPosition'];
 for(const prop of props){
 const real=cs(tile&& !['objectFit','objectPosition','filter'].includes(prop)?tile:a)[prop];
 const preview=cs((tile||m==='oxford')&&!['objectFit','objectPosition','filter'].includes(prop)?f:p)[prop];
 if(real!==preview)diff.push(prop+' '+real.slice(0,35)+' vs '+preview.slice(0,35));
 }
 const wrapper=cs(r,'::before');
 if(wrapper.boxShadow!=='none'||parseFloat(wrapper.borderWidth))diff.push('wrapper decoration');
 if(!tile&&m!=='oxford'&&(cs(f).boxShadow!=='none'||cs(f).outlineStyle!=='none'))diff.push('extra frame');
 if(diff.length)differences.push([m,...diff]);
 hideDialog('#settings-dialog');
 }
 return differences;
 },alternate);
 assert.deepEqual(result,[],width+'px '+(alternate?'alternate':'preset')+' '+JSON.stringify(result));
 }
 assert.deepEqual(errors,[]);
 console.log('PASS preview frames, artwork and caption spacing for all layouts');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})