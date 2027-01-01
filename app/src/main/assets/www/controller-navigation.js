// A common route to controls outside each layout's game/category navigation.
let controllerControlsScope=null,controllerControlsReturn=null,controllerHeaderReturn=null,controlsBoxerPane=null;
let stickTipTimer,stickTipDone=false;
function scheduleStickTip(){
 if(stickTipDone||stickTipTimer)return;
 try{stickTipDone=localStorage.getItem('wayfinder-stick-tip')==='shown'}catch{}
 if(stickTipDone)return;
 stickTipTimer=setTimeout(()=>{
  stickTipTimer=null;
  if(document.hidden||topDialog()||controllerControlsScope||editingField()||!$('#toast').hidden||
     document.body.dataset.input!=='controller')return;
  toast('L3  Apps     ·     R3  Controls',2500);
  stickTipDone=true;
  try{localStorage.setItem('wayfinder-stick-tip','shown')}catch{}
 },1200);
}
function focusControllerControl(node){
 if(!focusableControl(node))return;
 const focusStyle=getComputedStyle(node),focusPadding=Math.min(...['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(k=>parseFloat(focusStyle[k])||0));
 node.style.setProperty('--controller-focus-offset',focusPadding>=4?'-2px':'2px');
 controllerFocus(node,true);
 node?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 if(!node)return;
 // Compact hints need an outside ring, but tabs flush against a clipped strip
 // need it inside. Decide from the actual clipping boundaries, not the layout.
 const r=node.getBoundingClientRect(),s=getComputedStyle(node),edge=Math.max(0,parseFloat(s.outlineOffset)+parseFloat(s.outlineWidth));
 let clipped=r.left-edge<0||r.right+edge>innerWidth||r.top-edge<0||r.bottom+edge>innerHeight;
 for(let parent=node.parentElement;parent&&parent!==document.body&&!clipped;parent=parent.parentElement){
  const style=getComputedStyle(parent),box=parent.getBoundingClientRect();
  if(/auto|scroll|hidden|clip/.test(style.overflowX)&&(r.left-edge<box.left||r.right+edge>box.right))clipped=true;
  if(/auto|scroll|hidden|clip/.test(style.overflowY)&&(r.top-edge<box.top||r.bottom+edge>box.bottom))clipped=true;
 }
 if(clipped)node.style.setProperty('--controller-focus-offset','-2px');
 if(controllerControlsScope===document){
  const label=node.getAttribute('aria-label')||node.title||node.querySelector('canvas')?.getAttribute('aria-label')||node.placeholder||node.innerText?.trim().split('\n')[0]||'Controls';
  toast(label.split(' · ')[0]+'  ·  A Select  ·  B Return',1800);
 }
}
function controllerControlList(root=topDialog()||document){
 const controls=dialogControls(root).filter(n=>{
  if(n.closest('.game')||n.id==='load')return false;
  const rect=n.getBoundingClientRect();
  if(!rect.width||!rect.height)return false;
  const sidebar=n.closest('#sidebar');
  if(sidebar&&sidebar.getBoundingClientRect().right<=0)return false;
  for(let parent=n;parent&&parent!==root;parent=parent.parentElement)if(getComputedStyle(parent).opacity==='0')return false;
  return true;
 });
 // Visiting another settings tab changes the panel. Traverse its controls first.
 if(root.id==='settings-dialog')controls.sort((a,b)=>Number(!!a.closest('#settings-navigation'))-Number(!!b.closest('#settings-navigation')));
 return controls;
}
function leaveControllerControls(restore=false){
 if(controllerControlsScope===document)$('#toast').hidden=true;
 controllerControlsScope=null;delete document.body.dataset.controllerNavigation;
 if(restore&&controlsBoxerPane&&presentation==='dashboard'&&!topDialog()){
  dashboard.pane=controlsBoxerPane;boxerPane();
 }
 controlsBoxerPane=null;
 if(restore){if(focusableControl(controllerControlsReturn))controllerFocus(controllerControlsReturn,true);else focusStartupGame();}
}
function openControllerHeader(){
 controllerHeaderReturn=document.activeElement;
 if(presentation==='tacoma')tacomaHeader(true);
 const button=[...document.querySelectorAll('.app-actions button')].find(focusableControl);
 if(!button)return false;
 native?.hideKeyboard?.();controllerFocus(button,true);return true;
}
function controllerNavigation(action,modal){
 const scope=modal||document;
 if(controllerControlsScope&&controllerControlsScope!==scope)leaveControllerControls();
 if(!controllerControlsScope&&!modal&&presentation==='taipei'&&action==='down'&&document.activeElement?.closest('.topbar,#taipei-bar')){
  if(document.activeElement===$('#search'))native?.hideKeyboard?.();
  leaveControllerControls();controllerHeaderReturn=null;
  if(taipeiShelf&&filtered.length)taipeiSelect(Math.max(0,filtered.findIndex(g=>g.id===presentationId)),true);
  else taipeiFocus();
  return true;
 }
 if(!controllerControlsScope && !modal && presentation==='portland' && action==='down' && document.activeElement?.closest('.topbar,#portland-bar')){
  leaveControllerControls();controllerHeaderReturn=null;
  if(document.activeElement===$('#search'))native?.hideKeyboard?.();
  if(portlandShelf && filtered.length)portlandSelect(Math.max(0,filtered.findIndex(g=>g.id===presentationId)),true);
  else portlandFocus();
  return true;
 }
 if(action==='controls'){
  if(presentation==='dashboard'&&!modal)boxerHints(true);
  if(controllerControlsScope){leaveControllerControls(true);return true;}
  controllerControlsReturn=document.activeElement;
  controlsBoxerPane=!modal&&presentation==='dashboard'?dashboard.pane:null;
  if(!modal&&presentation==='tacoma')tacomaHeader(true);
  controllerControlsScope=scope;document.body.dataset.controllerNavigation='controls';
  // Keep each layout's established R3 entry point. The new mark remains
  // one step left when it precedes the first control in the header.
  const controls=controllerControlList(scope);
  focusControllerControl(controls.find(n=>!n.hasAttribute('data-wayfinder-menu'))||controls[0]);
  return true;
 }
 if(controllerControlsScope){
  if(action==='back'){leaveControllerControls(true);return true;}
  // X and Select belong to the game under normal browsing focus only.
  if(!modal&&(action==='favorite'||action==='edit'))return true;
  if(['up','down','left','right','pageUp','pageDown'].includes(action)){
   const controls=controllerControlList(scope),index=controls.indexOf(document.activeElement);
   if(controls.length){const delta=['up','left','pageUp'].includes(action)?-1:1;focusControllerControl(controls[(index+delta+controls.length)%controls.length]);}return true;
  }
  if(action==='activate'){
   const target=document.activeElement;leaveControllerControls();
   if(target?.tagName==='SELECT')openControllerChoice(target);else target?.click();return true;
  }
  leaveControllerControls();
 }
 if(modal)return false;
 if(presentation==='atlantis'&&atlantisBarControl(action))return true;
 const active=document.activeElement;
 if(active?.matches('[data-wayfinder-menu]')&&presentation!=='kyoto'&&presentation!=='tokyo'&&presentation!=='osaka'){
  if(action==='activate'){openWayfinderMenu();return true}
  if(['up','down','left','right','back'].includes(action)){focusStartupGame();return true}
 }
 if(active?.closest('.app-actions')){
  if(action==='left'||action==='right'){
   const controls=[...document.querySelectorAll('.app-actions button')].filter(focusableControl),i=controls.indexOf(active);
   controllerFocus(controls[Math.max(0,Math.min(controls.length-1,i+(action==='right'?1:-1)))],true);return true;
  }
  if(action==='activate'){active.click();return true;}
  if(action==='up')return true;
  if(action==='down'||action==='back'){
   const target=controllerHeaderReturn;controllerHeaderReturn=null;
   if(focusableControl(target)&&!target.closest('.app-actions')&&target!==$('#search'))controllerFocus(target,true);else focusStartupGame();return true;
  }
 }
 if(action==='up'){
  if(active===$('#search'))return openControllerHeader();
  if(active?.closest('#brussels-tabs,#rochester-tabs,#florence-tabs,#bend-tabs,#category-strip,#manhattan-tabs,#bath-tabs,#hongkong-tabs,#sedona-tabs,#showcase-tabs,#showcase-heading,#seattle-categories'))return openControllerHeader();
  const vertical=active?.closest('#cambridge-categories,#abbotsford-categories,#redmond-categories,#atlantis-categories,#sanfrancisco-categories,#dashboard-categories,aside');
  if(vertical&&dialogControls(vertical)[0]===active)return openControllerHeader();
 }
 return false;
}
document.addEventListener('pointerdown',()=>leaveControllerControls(),true);

// Android merges digital and analog trigger events before sending these edges.
// Preserve immediate paging everywhere except a list with a distinct long press.
let triggerHold=null,jumpFade;
function clearJumpBadges(){
 clearTimeout(jumpFade);jumpFade=null;
 for(const id of ['#picker-jump','#drawer-jump-badge','#library-jump-badge','#kyoto-letter','#sendai-letter']){
  const badge=$(id);if(badge?.textContent)badge.textContent='';
 }
}
function cancelPageTrigger(linger=false) {
 if (!triggerHold){if(jumpFade)clearJumpBadges();return}
 clearTimeout(triggerHold.timer);
 const show=linger===true&&triggerHold.jump&&triggerHold.repeated;
 triggerHold=null;
 if(show)jumpFade=setTimeout(clearJumpBadges,200);else clearJumpBadges();
}
function pageTrigger(direction,pressed) {
 const action=direction<0?'pageUp':'pageDown';
 if (!pressed) {
  if (triggerHold?.direction!==direction) return;
  const tap=triggerHold.jump && !triggerHold.repeated && triggerHold.valid();
  cancelPageTrigger(true);
  if (tap) controller(action);
  return;
 }
 if (triggerHold?.direction===direction) return;
 cancelPageTrigger();
 const layout=presentation, modal=topDialog(), controls=controllerControlsScope;
 const canJump=()=>libraryHoldsEnabled() && libraryShelf().length>0;
 const apps=modal?.id==='apps-drawer'&&!controls&&drawerHoldsEnabled()?drawerFiltered:null;
 const picker=modal?.id==='app-picker'&&!controls&&pickerApps.length?pickerApps:null;
 const jump=!!picker||!!apps||(!modal && !controls && canJump());
 const valid=()=>!document.hidden && layout===presentation && modal===topDialog() &&
  controls===controllerControlsScope && (!jump || (picker?picker===pickerApps:apps?hold.apps===drawerFiltered&&drawerHoldsEnabled():canJump()));
 const hold=triggerHold={direction,jump,valid,apps,repeated:false};
 function repeat() {
  if (triggerHold!==hold) return;
  if (!valid()) return cancelPageTrigger();
  const first=!hold.repeated;
  hold.repeated=true;
  if (!jump) controller(action);
  else if(picker)pickerJumpStep(direction,hold);
  else if(apps)drawerJumpStep(direction,hold);
  else libraryJumpStep(direction,hold);
  if (triggerHold===hold) hold.timer=setTimeout(repeat,jump?(first?430:265):175);
 }
 if (!jump) controller(action);
 if (triggerHold===hold) hold.timer=setTimeout(repeat,420);
}
window.addEventListener('blur',cancelPageTrigger);
document.addEventListener('visibilitychange',cancelPageTrigger);
