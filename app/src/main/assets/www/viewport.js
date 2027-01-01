// Android resizes the WebView for the IME; visualViewport also covers browsers
// that resize only the visible area. Focus alone must not change normal layouts.
(()=>{
 const root=document.documentElement;
 let baselineHeight=innerHeight,viewportWidth=innerWidth,viewportHeight=innerHeight,frame=0,compact=false,keyboardVisible=null;
 // Native IME visibility survives focus moving to a button and page reloads
 // while the keyboard is already open. Browsers use the resize fallback below.
 window.wayfinderKeyboardChanged=visible=>{keyboardVisible=!!visible;schedule();};
 try{if(window.Portal?.keyboardVisible)keyboardVisible=!!window.Portal.keyboardVisible();}catch{}
 const editable=e=>e?.matches('textarea,[contenteditable=true],input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])');
 function update(){
  frame=0;
  const wasCompact=compact;
  const height=Math.round(Math.min(innerHeight,window.visualViewport?.height||innerHeight));
  const resized=viewportWidth!==innerWidth||viewportHeight!==height;
  viewportHeight=height;
  if(viewportWidth!==innerWidth){viewportWidth=innerWidth;baselineHeight=height;compact=false;}
  baselineHeight=Math.max(baselineHeight,height);
  if(keyboardVisible!==null)compact=keyboardVisible;
  else{
   const reduced=baselineHeight-height>Math.max(80,baselineHeight*.15);
   compact=(!!editable(document.activeElement)||compact)&&reduced;
   if(!compact&&!editable(document.activeElement))baselineHeight=height;
  }
  root.style.setProperty('--visible-height',height+'px');
  document.body.classList.toggle('input-compact',compact);
  syncSearchHeader(document.activeElement);
  keyboardShelf.sync();
  // Between IME dismissal and the final resize the grid can briefly
  // have no visible rows. Never pull focus from another control or a dialog.
  const mode=document.body.dataset.presentation;
  if(!compact&&(wasCompact||resized)&&['dashboard','portland','florence'].includes(mode)&&document.body.dataset.input==='controller'){
   requestAnimationFrame(()=>{
    if(mode!==presentation||compact||document.activeElement!==document.body||
       document.body.dataset.input!=='controller'||topDialog()||!filtered.length)return;
    if(mode==='dashboard'&&!boxer.home&&dashboard.pane==='games')dashboardFocus();
    if(mode==='portland'&&portlandShelf)portlandFocus();
    if(mode==='florence')florenceFocus()
   })
  }
  // Launchbiz scrolls the document. A changed column count or a restored
  // header can move the active card outside the viewport. Respect touch scroll.
  if(!compact&&document.body.dataset.presentation==='library'&&
     (wasCompact||(resized&&document.body.dataset.input==='controller'))){
   const card=document.activeElement?.closest('#grid .game');
   card?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  // Scroll only an occluded field, never the carousel or the whole document.
  const field=document.activeElement,dialog=editable(field)?field.closest('dialog[open]'):null;
  if(compact&&dialog){
   const scroller=field.closest('.app-section-dialog-body,#settings-content')||dialog;
   const r=field.getBoundingClientRect(),d=scroller.getBoundingClientRect();
   const top=Math.max(d.top,0)+12,bottom=Math.min(d.bottom,height)-12;
   if(r.bottom>bottom)scroller.scrollTop+=r.bottom-bottom;
   else if(r.top<top)scroller.scrollTop-=top-r.top;
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update);}
 addEventListener('resize',schedule);
 window.visualViewport?.addEventListener('resize',schedule);
 // Keep visibility in sync during focus transfers, before the next resize frame.
 function syncSearchHeader(target){
  document.body.classList.toggle('search-focused',!!target?.closest?.('.topbar .search'));
 }
 document.addEventListener('focusin',e=>{syncSearchHeader(e.target);schedule();});
 document.addEventListener('focusout',e=>{syncSearchHeader(e.relatedTarget);schedule();});
 addEventListener('orientationchange',()=>{baselineHeight=innerHeight;schedule();});
 schedule();
})();
