// An inert view of the rendered library at its real viewport size. Keep IDs and
// viewport units local to the miniature. Never start a second copy of the app.
const layoutPreview=(()=>{
 let frame,host,timer,motion,stylesReady,opening,release;
 const visible=()=>$('#settings-dialog').open&&!$('#settings-appearance').hidden;
 const resize=new ResizeObserver(scale);
 function scale(){
  if(!frame||!visible())return;
  frame.width=innerWidth;frame.height=innerHeight;
  host.style.aspectRatio=innerWidth+'/'+innerHeight;
  frame.style.transform='scale('+host.clientWidth/innerWidth+')';
 }
 function mount(){
  host=$('#layout-preview');
  frame=el('iframe');frame.inert=true;frame.tabIndex=-1;
  // Chromium suppresses canvas output in script-sandboxed frames. Block
  // executable content via CSP instead, before importing any visual nodes.
  frame.title='Library preview';
  host.append(frame);
  const doc=frame.contentDocument;
  doc.open();doc.write('<!doctype html><html><head></head><body></body></html>');doc.close();
  const policy=doc.createElement('meta');
  policy.httpEquiv='Content-Security-Policy';
  policy.content="script-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'";
  doc.head.append(policy);
  const base=doc.createElement('base');base.href=document.baseURI;doc.head.append(base);
  const sheets=[];
  for(const node of document.head.querySelectorAll('link[rel=stylesheet],style')){
   const copy=doc.importNode(node,true);
   if(copy.tagName==='LINK')sheets.push(new Promise(resolve=>{
    copy.addEventListener('load',resolve,{once:true});
    copy.addEventListener('error',resolve,{once:true})
   }));
   doc.head.append(copy)
  }
  stylesReady=Promise.all(sheets);
  const style=doc.createElement('style');
  style.textContent='*,*::before,*::after{transition:none!important;animation:none!important}html{scrollbar-width:none}';
  doc.head.append(style);
  $('#settings-dialog').addEventListener('close',onClose);
 }
 // Reuse the same paint functions and logical dimensions while the library is paused.
 function animate(body){
  const sky=body.querySelector('#live-backdrop:not([hidden])');
  const wave=body.querySelector('.sendai-wave:not([hidden])');
  const boxer=presentation==='dashboard'&&body.querySelector('#bx-light canvas');
  if(!sky&&!wave&&!boxer)return;
  const start=performance.now(),initialPhase=liveBackdrop.phase;
  function next(){
   if(!visible()||!body.isConnected)return;
   if(!document.hidden&&topDialog()===$('#settings-dialog')){
    const time=(performance.now()-start)/1000;
    if(sky)liveBackdrop.preview(sky,sky.dataset.scene,initialPhase+time);
    else if(wave)sendaiBackground.preview(wave,time);
    else if(!durangoSky.preview(boxer,time))return;
   }
   if(!durangoMotion.matches)motion=setTimeout(next,80);
  }
  next();
 }
 function draw(){
  if(!visible())return;
  if(!frame)mount();
  resize.observe(host);
  scale();
  const doc=frame.contentDocument;
  doc.documentElement.style.cssText=document.documentElement.style.cssText;
  if(customFontFace&&!doc.fonts.has(customFontFace))doc.fonts.add(customFontFace);
  const body=doc.importNode(document.body,false);
  for(const layer of document.body.children){
   if(!layer.matches('.shell,.topbar,#abbotsford-banner,#lb-bar,#lb-peek,#lb-track,svg,#soft-gradient,#custom-backdrop,#live-backdrop,.afterglow,#bx-light,#atlantis-titlebar,#redmond-titlebar'))continue;
   body.append(doc.importNode(layer,true));
  }
  body.querySelectorAll('script,iframe,dialog,object,embed').forEach(n=>n.remove());
  for(const image of body.querySelectorAll('#grid img'))image.loading='lazy';
  doc.body.replaceWith(body);
  for(const canvas of body.querySelectorAll('canvas')){
   if(presentation==='sedona'&&canvas.id==='sedona-scope'){
    // A held peak makes the color and monochrome choices legible while paused.
    sedonaMeter(Math.max(0,filtered.findIndex(g=>g.id===presentationId)),canvas);continue
   }
   const source=canvas.id?document.getElementById(canvas.id):document.querySelector(
    canvas.matches('.sendai-wave')?'.sendai-wave':canvas.closest('#bx-light')?'#bx-light canvas':'.afterglow canvas');
   if(source?.width&&source.height)canvas.getContext('2d').drawImage(source,0,0);
  }
  animate(body);
  // Restore native and virtual scroll positions after the frame has its CSS.
  const restore=()=>{
   if(!body.isConnected)return;
   for(const node of document.querySelectorAll('.shell,.shell [id],.shell nav,.shell section,.shell .seattle-shelf,.shell .vienna-row,.shell .prague-list')){
    if(!node.scrollTop&&!node.scrollLeft)continue;
    const path=[];
    let n=node;
    while(!n.id){path.unshift(Array.prototype.indexOf.call(n.parentElement.children,n));n=n.parentElement}
    let copy=doc.getElementById(n.id);
    for(const i of path)copy=copy?.children[i];
    copy?.scrollTo({top:node.scrollTop,left:node.scrollLeft,behavior:'instant'});
   }
   doc.scrollingElement.scrollTop=scrollY;
   if(presentation==='library')alexandria.preview(doc);
  };
  restore();
  // The blank iframe can already be 'complete' before its dynamically
  // inserted styles arrive. Until then the grid has no scroll range.
  stylesReady.then(()=>{
   if(!body.isConnected||frame?.contentDocument!==doc)return;
   restore();
   // The first paint must include the styled, scrolled scene. Don't wait
   // for offscreen lazy covers or let a slow image hold Settings hostage.
   const ready=doc.fonts.ready.then(restore);
   if(host.classList.contains('scene-ready'))return;
   const assets=[ready];
   const sample=$('.appearance-sample img');
   if(sample?.getAttribute('src')&&!sample.complete)assets.push(sample.decode());
   for(const img of body.querySelectorAll('#grid img')){
    if(assets.length>=13)break;
    const r=img.getBoundingClientRect();
    if(r.width&&r.height&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth)assets.push(img.decode())
   }
   Promise.race([Promise.allSettled(assets),new Promise(done=>setTimeout(done,160))]).then(()=>{
    requestAnimationFrame(()=>{
     if(!visible()||frame?.contentDocument!==doc||doc.body!==body)return;
     restore();host.classList.add('scene-ready');reveal()
    })
   })
  });
 }
 let safety;
 function reveal(){
  clearTimeout(safety);
  $('#settings-dialog').classList.remove('scene-pending')
 }
 schedule.beginOpening=()=>{
  // A close event can arrive after a quick reopen. Invalidate the previous
  // scene synchronously so it cannot satisfy the new opening.
  clearTimeout(safety);
  host?.classList.remove('scene-ready');
  const doc=frame?.contentDocument;
  if(doc?.body.childElementCount)doc.body.replaceWith(doc.createElement('body'));
  $('#settings-dialog').classList.add('scene-pending');
  // Never block access to Settings on a failed or unusually slow preview.
  safety=setTimeout(reveal,350)
 };
 function onClose(){
  if(!visible())schedule()
 }
 function schedule(){
  clearTimeout(timer);clearTimeout(motion);cancelAnimationFrame(opening);
  if(!visible()){
   reveal();
   if(!frame)return;
   resize.disconnect();host.classList.remove('scene-ready');
   // Keep only the stylesheet shell for quick reopens. Release the scene,
   // including its canvases, while the user is back in the library.
   const doc=frame.contentDocument;
   if(doc.body.childElementCount)doc.body.replaceWith(doc.createElement('body'));
   release??=setTimeout(()=>{
    $('#settings-dialog').removeEventListener('close',onClose);
    frame.remove();frame=null;stylesReady=null;release=null
   },30000);
   return
  }
  clearTimeout(release);release=null;
  if(!frame?.contentDocument.body.childElementCount){
   $('#layout-preview').style.aspectRatio=innerWidth+'/'+innerHeight;
   opening=requestAnimationFrame(draw)
  }else timer=setTimeout(draw,50)
 }
 // Some layouts derive colors asynchronously from decoded artwork.
 new MutationObserver(changes=>{
  if(!visible())return;
  const copy=frame?.contentDocument?.body;
  // Touching Settings changes input mode, not the library being previewed.
  if(changes.some(({attributeName:name})=>name!=='data-input'&&copy?.getAttribute(name)!==document.body.getAttribute(name)))schedule();
 }).observe(document.body,{attributes:true});
 document.addEventListener('change',schedule);
 document.addEventListener('input',schedule);
 return schedule;
})();
