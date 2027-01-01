// Bounded, action-driven accents; no animation runs while browsing is idle.
(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),active=new Set();
 function allowed(){return !reduced.matches&&!document.hidden&&!document.body.classList.contains('flourishes-paused')&&!document.querySelector('dialog[open]');}
 function animate(node,frames,options={},cleanup=()=>{}){if(!node)return;const a=node.animate(frames,{duration:150,easing:'ease-out',...options});a.id='recent-layout-polish';active.add(a);a.onfinish=a.oncancel=()=>{active.delete(a);cleanup()};return a;}
 function cancel(){for(const a of [...active])a.cancel()}
 // Selection changes can end the cover compression, never the launch itself.
 window.queueRecentPolish=cancel;
 window.animateBrusselsLaunch=()=>{
  const layout=document.body.dataset.presentation;if(layout!=='brussels'||!allowed())return false;
  cancel();const target=document.querySelector('#brussels-cover')?.parentElement;
  if(!target)return false;
  const normal=getComputedStyle(target).transform,base=normal==='none'?'':normal+' ';
  animate(target,[{transform:normal},{transform:base+'scale(.975)',offset:.45},{transform:normal}],{duration:110});
 };
 const oldCancel=window.cancelButtonPresses;window.cancelButtonPresses=()=>{oldCancel?.();cancel()};
 reduced.addEventListener('change',cancel);
 new MutationObserver(cancel).observe(document.body,{attributes:true,attributeFilter:['data-presentation']});
 new MutationObserver(()=>{if(document.querySelector('dialog[open]'))cancel()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
})();
