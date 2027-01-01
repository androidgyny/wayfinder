// Small tactile feedback for raised controls, without delaying their actions.
(()=>{
 const selectors={
  manhattan:'.manhattan-actions button',
  sedona:'.topbar button,#sedona-transport button,#sedona-selector>button,.sedona-tab',
  atlantis:'.topbar button,#atlantis-actions button',
  redmond:'#redmond-actions button,#settings-button',
  paloalto:'#paloalto-actions button,#paloalto-footer button'
 };
 // Animate only the face, never the focus outline, scrolling track or hit target.
 // [face selector, horizontal travel, vertical travel, compression, opacity at contact]
 const contact={
  // Paper, type and index cards.
  bath:['.game-title',0,1,1,.94],
  manhattan:['.game-title',1,1,1,.92],
  brussels:['.game-title',2,0,.99,.96],
  paloalto:['.game-title',1,1,1,.92],
  abbotsford:['.bbs-cursor',0,1,.8,.80],
  cambridge:['.cambridge-cursor',2,0,1,.84],
  ulm:['.game-title',1,0,1,.90],
  oxford:['.game-title',2,0,1,.94],
  // Desktop controls and transports.
  atlantis:['.atlantis-name',1,1,1,.93],
  redmond:['.redmond-name',0,1,1,.90],
  sanfrancisco:['.sf-chevron',2,0,.9,.94],
  sedona:['.sedona-number',0,1,.97,.88],
  ithaca:['.ithaca-clip',0,1,.995,.94],
  tacoma:['img,.tc-clip',0,0,.981,.94],
  // Sleeves, posters, cases and frames.
  taipei:['.cover img',0,0,1,.88],
  library:['.cover img',0,1,.99,.94],
  berlin:['.cover img',0,0,.98,.95],
  dashboard:['img',0,1,.984,.93],
  portland:['.cover img',0,2,.993,.95],
  flagstaff:['.fs-dot',0,0,.91,.85],
  monterey:['img',0,0,.978,.92],
  osaka:['.face',0,0,.98,.93],
  bend:['.bend-label',0,1,1,.86],
  cannes:['.cannes-plate',0,2,1,.93],
  florence:['.florence-label',0,1,.98,.96],
  rochester:['.rochester-label',1,0,.98,.91],
  // Shelves and horizontal presentations retain their owning card transform.
  cupertino:['.cover img',0,2,.988,.96],
  venice:['.cover img',0,1,.976,.98],
  sendai:['.sd-copy',1,0,.99,.93],
  kyoto:['.cover img',0,0,.972,.95],
  copenhagen:['.cover img',0,1,.985,.91],
  seattle:['img',0,0,.987,.91],
  hongkong:['.cover img,.game-title',2,0,1,.89],
  prague:['.cover img',1,0,.991,.95],
  vienna:['.cover img',0,1,.989,.97],
  milan:['.showcase-number',2,0,1,.91],
  bellevue:['.game-title',2,0,.993,.95]
 };
 function contactFrames(face,profile,opacity){
  const [,x,y,scale,shade]=profile;
  const rest={opacity},down={opacity:opacity*shade};
  if(!reduced.matches){
   Object.assign(rest,{translate:'0px 0px',scale:'1'});
   Object.assign(down,{translate:x+'px '+y+'px',scale:String(scale)});
  }
  return [rest,{...down,offset:.25},{...down,offset:.6},rest];
 }
 const presses=new WeakMap(),active=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let nativePaused=false,held=null;
 function release(cancel=false){
  const h=held;if(!h)return;held=null;
  const state=presses.get(h.button);
  if(state!==h.state)return;
  if(cancel){
   state.animation.cancel();state.glow?.cancel();state.cleanup?.();presses.delete(h.button);
  }else{
   state.animation.play();state.glow?.play();
   if(h.pointer!=null)state.pointerAt=performance.now();
  }
 }
 window.releaseInteractionPress=()=>release(true);
 function hold(button,pointer,key){
  if(!window.interactionFeedback?.enabled()||!button)return;
  const state=presses.get(button);if(!state)return;
  held={button,state,pointer,key};
  // Freeze at contact. The remaining 85 ms run only after release.
  for(const a of [state.animation,state.glow])if(a){a.pause();a.currentTime=45;}
 }
 window.interactionKey=(action,key,down)=>{
  if(!down){if(held?.key===key)release();return}
  if(!window.interactionFeedback?.enabled()||topDialog()||editingField())return;
  const focus=document.activeElement;
  const row=focus?.closest('#grid .game,#bx-games button[data-id],.dashboard-recent')||document.querySelector('#grid .game.presentation-selected');
  const star=document.getElementById(presentation+'-favorite');
  let button=action==='favorite'?(star?.getClientRects().length?star:row):focus;
  if(presentation==='sedona'&&(action==='genrePrev'||action==='genreNext'))button=$(action==='genrePrev'?'#sedona-lb':'#sedona-rb');
  if(action==='activate'&&focus===row&&presentation==='sedona')button=$('#sedona-play');
  if(!button?.matches('button,.game')||!buttonFor({target:button}))return;
  release(true);press(button);hold(button,null,key);
 };
 function pauseFlourishes(){const paused=nativePaused||document.hidden||!!document.querySelector('dialog[open]');document.body.classList.toggle('flourishes-paused',paused);window.pauseSedonaMarquee?.(paused);}
 const nativePause=window.onNativePause,nativeResume=window.onNativeResume;
 window.onNativePause=()=>{nativePause?.();nativePaused=true;window.cancelButtonPresses();pauseFlourishes();};
 window.onNativeResume=()=>{nativeResume?.();nativePaused=false;pauseFlourishes();};
 document.addEventListener('visibilitychange',pauseFlourishes);
 new MutationObserver(pauseFlourishes).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 window.cancelButtonPresses=()=>{
  release(true);
  for(const animation of active)animation.cancel();active.clear();window.cancelPaloaltoTurn?.();
  if(document.body.dataset.presentation==='bellevue')blades.stop();
  if(['bellevue','milan'].includes(document.body.dataset.presentation))for(const node of document.querySelectorAll('#grid,#showcase-art'))node.getAnimations().forEach(a=>a.cancel());
  if(document.body.dataset.presentation==='copenhagen')for(const card of document.querySelectorAll('#grid .game'))card.getAnimations().forEach(a=>a.cancel());
 };
 reduced.addEventListener('change',()=>{if(reduced.matches)window.cancelButtonPresses()});
 window.addEventListener('blur',window.cancelButtonPresses);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)window.cancelButtonPresses()});
 function buttonFor(event){
  const button=event.target.closest?.('button,.game');
  if(!button||button.disabled||button.getAttribute('aria-disabled')==='true'||button.closest('dialog')||!button.closest('#main,.topbar,#sidebar'))return null;
  if(['tacoma','ithaca'].includes(presentation)&&button.closest('#main')&&!window.interactionFeedback?.enabled())return null;
  return button;
 }
 function press(button,pointer=false){
  const old=presses.get(button);old?.animation?.cancel();old?.glow?.cancel();old?.cleanup?.();
  const raised=!!selectors[document.body.dataset.presentation]&&button.matches(selectors[document.body.dataset.presentation]);
  const profile=button.matches('.game,#bx-games button[data-id],.dashboard-recent')&&window.interactionFeedback?.enabled()?contact[presentation]:null;
  const inner=profile&&button.querySelector(profile[0]);
  const face=button.closest('#sedona-transport')?button.querySelector('b'):inner?.getClientRects().length?inner:!raised&&button.matches('.game')?(button.querySelector('img')||button):button;
  if(!face?.animate)return;
  const style=getComputedStyle(face),normal={transform:style.transform,filter:style.filter,boxShadow:style.boxShadow};
  const down={transform:reduced.matches?normal.transform:(normal.transform==='none'?'':normal.transform+' ')+'translate(1px, 1px)',filter:(normal.filter==='none'?'':normal.filter+' ')+'brightness(.88)',boxShadow:'inset 1px 2px 3px #0005'};
  // Fall back to opacity if this variant has no visible inner face.
  const opacity=Number(style.opacity),frames=profile&&face!==button?contactFrames(face,profile,opacity):raised?[normal,{...down,offset:.25},{...down,offset:.6},normal]:[{opacity},{opacity:opacity*.84,offset:.3},{opacity}];
  const animation=face.animate(frames,{duration:130,easing:'ease-out'});
  animation.id='layout-press';
  active.add(animation);animation.onfinish=animation.oncancel=()=>active.delete(animation);
  presses.set(button,{animation,pointerAt:pointer?performance.now():null});
  const layout=document.body.dataset.presentation;
  if(raised&&!reduced.matches&&(layout==='atlantis'||layout==='sedona'&&button.closest('#sedona-transport'))){
   const lamp=document.createElement('span');lamp.className='button-lamp';lamp.setAttribute('aria-hidden','true');
   Object.assign(lamp.style,{position:'absolute',inset:'2px',borderRadius:'inherit',pointerEvents:'none',background:layout==='sedona'?'radial-gradient(ellipse at center,#ffd36a66,transparent 75%)':'linear-gradient(#ffffff66,transparent 60%)'});
   const previousPosition=face.style.position,changedPosition=getComputedStyle(face).position==='static';
   if(changedPosition)face.style.position='relative';
   face.append(lamp);const glow=lamp.animate([{opacity:0},{opacity:1,offset:.25},{opacity:0}],{duration:180});
   let cleaned=false;const cleanup=()=>{if(cleaned)return;cleaned=true;lamp.remove();if(changedPosition)face.style.position=previousPosition;active.delete(glow)};
   active.add(glow);glow.onfinish=glow.oncancel=cleanup;
   Object.assign(presses.get(button),{glow,cleanup});
  }
 }
 document.addEventListener('pointerdown',event=>{if(event.button!==0||event.isPrimary===false)return;const button=buttonFor(event);if(button){release(true);press(button,true);hold(button,event.pointerId,null)}},true);
 document.addEventListener('pointermove',event=>{
  if(held?.pointer!==event.pointerId)return;
  const r=held.button.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)release(true);
 },true);
 document.addEventListener('pointerup',event=>{if(held?.pointer===event.pointerId)release()},true);
 document.addEventListener('lostpointercapture',event=>{if(held?.pointer===event.pointerId)release(true)},true);
 document.addEventListener('click',event=>{
  const button=buttonFor(event);if(!button)return;
  if(held?.button===button){if(held.key!=null)return;release()}
  const state=presses.get(button);
  // A normal touch/mouse click already received its feedback on pointerdown.
  if(event.detail>0&&state?.pointerAt!=null&&performance.now()-state.pointerAt<600){state.pointerAt=null;return;}
  press(button);
 },true);
 document.addEventListener('pointercancel',event=>{if(held?.pointer===event.pointerId)release(true);const button=buttonFor(event);if(button){const state=presses.get(button);state?.animation?.cancel();state?.glow?.cancel();state?.cleanup?.();presses.delete(button)}},true);
})();
