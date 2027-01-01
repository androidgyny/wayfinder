// Feedback follows physical contact or the current selection. Never schedule a second selection flash.
(()=>{
 const toggle=$('#interaction-enabled'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const enabled=()=>toggle.checked;
 // Tune the existing navigation sample by material. Never layer another sample on a move.
 const pitch={
  bath:.90,manhattan:.88,brussels:1.06,portland:.94,florence:.91,rochester:.96,bend:.89,cannes:.93,
  sedona:.86,ithaca:1.09,tacoma:.95,hongkong:1.14,abbotsford:1.12,ulm:1.01,cambridge:.98,oxford:.97,
  paloalto:1.05,redmond:1.03,sanfrancisco:.99,atlantis:1.08,dashboard:1.02,library:1,berlin:.96,
  taipei:1.04,cupertino:1.07,kyoto:1.11,venice:.92,copenhagen:.90,seattle:1.01,
  prague:.95,vienna:.93,milan:1.06,bellevue:1.10
 };
 function navigationSound(name){
  if(enabled()&&native?.navigationSound)native.navigationSound(name,pitch[presentation]||1);
  else native?.sound?.(name);
 }
 let stamp=null;
 function cancel(){
  stamp?.cancel();stamp=null;
 }
 function favorite(id,value){
  if(!enabled()||restoring)return;
  cancel();
  if(soundEnabled&&effectsVolume){
   const cue=schemeCue(value?'select':'back');
   if(cue)native?.sound?.(cue);
   else if(quietTerminal) native?.sendaiSound?.(value?'select':'back');
   else  native?.sound?.(value?'saved':'removed');
  }
  if(!value||reduced.matches||document.hidden||topDialog()||window.appearanceAudition)return;
  // Favorites-only lists can replace the saved row. Never animate its successor.
  const row=[document.activeElement?.closest('#grid .game'),$('#grid .game.presentation-selected'),$('#grid .game.controller-selected')]
   .find(n=>n?.dataset.id===String(id));
  const star=row?.querySelector('.favorite-badge,.sf-star,.hongkong-star');
  if(!star||!star.getClientRects().length)return;
  stamp=star.animate([{scale:'.72',rotate:'-7deg'},{scale:'1.06',rotate:'2deg',offset:.68},{scale:'1',rotate:'0deg'}],
   {duration:150,easing:'ease-out'});
  stamp.id='favorite-stamp';
  stamp.onfinish=stamp.oncancel=e=>{if(e.target===stamp)stamp=null};
 }
 function reset(){cancel();window.releaseInteractionPress?.()}
 function sync(){
  reset();document.body.classList.toggle('interaction-feedback',enabled());
 }
 window.interactionFeedback={enabled,cancel,favorite,navigationSound};
 toggle.onchange=()=>{sync();persist()};
 reduced.addEventListener('change',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 window.addEventListener('blur',reset);
 new MutationObserver(reset).observe(document.body,{attributes:true,attributeFilter:['data-presentation']});
 sync();
})();
