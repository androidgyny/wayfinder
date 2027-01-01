// Native flings can carry the card focused on pointerdown out of the viewport.
// Track only user scrolling. Controller reveals and layout changes must not
// trigger another selection or swallow the next command.
let shelfScroll=null,shelfTimer;
function onShelf(){
 switch(presentation){
  case 'taipei':return taipeiShelf;
  case 'portland':return portlandShelf;
  case 'tacoma':return true;
  case 'ulm':return true;
  case 'dashboard':return !boxer.home;
  case 'abbotsford':case 'library':case 'atlantis':case 'berlin':case 'cambridge':
  case 'vienna':case 'prague':case 'hongkong':case 'oxford':case 'redmond':case 'sanfrancisco':return true;
  default:return false;
 }
}
function liveShelf(session){
 return session&&session.layout===presentation&&session.items===filtered&&
  session.scroller.isConnected&&onShelf()&&!topDialog();
}
function settleShelf(){
 clearTimeout(shelfTimer);
 const session=shelfScroll;shelfScroll=null;
 if(!session?.moving||!liveShelf(session))return;
 if(presentation==='tacoma')return tcSettle();
 if(presentation==='ulm')return ulmSettle();
 const grid=$('#grid'),scroller=session.scroller;
 if(presentation==='vienna'||presentation==='prague'){
  if(presentation==='vienna')settleViennaRow(scroller);
  else settlePragueList(scroller);
  // Virtualized rows can unmount the original touch target mid-fling.
  const active=scroller.querySelector('.game.presentation-selected');
  if(active){controllerGameId=active.dataset.id;active.focus({preventScroll:true})}
  return;
 }
 const page=scroller===document.scrollingElement;
 const view=(page?grid:scroller).getBoundingClientRect();
 const top=Math.max(view.top,page?$('.topbar').getBoundingClientRect().bottom:0);
 const bottom=Math.min(view.bottom,innerHeight);
 const left=Math.max(view.left,0),right=Math.min(view.right,innerWidth);
 const carousel=presentation==='hongkong'&&hongkongView==='carousel';
 const cols=presentation==='taipei'?taipeiGridMetrics().columns:
  presentation==='hongkong'&&hongkongView==='grid'?getComputedStyle(grid).gridTemplateColumns.split(' ').length:1;
 const selected=librarySelectedId(),prior=cols>1?Math.max(0,filtered.findIndex(g=>g.id===selected)):0;
 let best=Infinity,target=null;
 for(const node of (page?grid:scroller).querySelectorAll('.game')){
  const r=node.getBoundingClientRect();
  if(!r.width||r.bottom<=top||r.top>=bottom||r.right<=left||r.left>=right)continue;
  const full=r.top>=top-2&&r.bottom<=bottom+2&&r.left>=left-2&&r.right<=right+2;
  if(!carousel&&full&&node.dataset.id===selected){target=node;break}
  const distance=carousel?Math.abs(r.left+r.right-left-right):
   (full?0:innerHeight*6)+Math.abs(r.top+r.bottom-top-bottom)+
   (cols>1?(node.shelfIndex%cols!==prior%cols?innerHeight*2:0):Math.abs(r.left+r.right-left-right)*.1);
  if(distance<best){best=distance;target=node}
 }
 if(target)focusShelfCard(target);
}
function focusShelfCard(target){
 const input=document.body.dataset.input;
 const id=target.dataset.id;
 if(presentation==='seattle'||presentation==='library')controllerFocus(target,true);
 else{
  const at=filtered.findIndex(g=>g.id===id);
  if(at<0)return;
  if(presentation==='taipei')taipeiSelect(at);
  else if(presentation==='hongkong'){
   hongkongPane='games';document.body.dataset.hongkongPane='games';hongkongSelect(at,false);
   // A final native snap can land one card past the last D-pad selection.
   // Keep the browser focus ring on the centered cover as well.
   if(document.activeElement?.closest('#grid .game'))hongkongFocus(input==='controller');
   else hongkongReveal();
  }else{
   if(presentation==='dashboard')dashboard.pane='games';
   librarySelectGame(filtered[at]);
  }
 }
 if(input)document.body.dataset.input=input;
 else delete document.body.dataset.input;
}
let shelfBrake=null;
function releaseShelfBrake(){
 if(!shelfBrake)return;
 clearTimeout(shelfBrake.timer);
 shelfBrake.node.classList.remove('shelf-brake');
 shelfBrake=null;
}
function stopShelfScroll(action){
 const session=shelfScroll;
 if(!session)return false;
 if(!session.moving||!liveShelf(session)){shelfScroll=null;return false}
 // scrollTo alone leaves the WebView compositor flinging. Hold through compositor updates,
 // then reveal the final controller selection after the last queued offset.
 const node=session.scroller;
 releaseShelfBrake();
 node.classList.add('shelf-brake');
 void node.clientHeight;
 shelfBrake={node,timer:setTimeout(()=>{
  releaseShelfBrake();
  requestAnimationFrame(()=>{
   if(shelfScroll||!liveShelf(session))return;
   if(presentation==='hongkong')hongkongReveal();
   else if(presentation==='taipei')taipeiSelect(filtered.findIndex(g=>g.id===presentationId),false,true);
   else{
    const active=document.activeElement?.closest('#grid .game');
    if(active)active.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
   }
  });
 },150)};
 settleShelf();
 return ['activate','favorite','edit'].includes(action);
}
function initShelfScroll(){
 const grid=$('#grid');
 let block=false;
 // Chromium can send the previous fling's scrollend *after* the next
 // pointerdown. Keep tracking until the finger on the new gesture lifts.
 function scheduleSettle(){
  clearTimeout(shelfTimer);
  if(shelfScroll?.moving&&!shelfScroll.touching)shelfTimer=setTimeout(settleShelf,125);
 }
 function endTouch(e){
  if(!shelfScroll?.touching||e.touches.length)return;
  shelfScroll.touching=false;
  scheduleSettle();
 }
 document.addEventListener('touchend',endTouch,{capture:true,passive:true});
 document.addEventListener('touchcancel',endTouch,{capture:true,passive:true});
 function begin(target,touching=false){
  clearTimeout(shelfTimer);
  const scroller=presentation==='library'?document.scrollingElement:
   presentation==='seattle'?target.closest('.seattle-shelf')||document.scrollingElement:
   presentation==='prague'?target.closest('.prague-list'):
   presentation==='vienna'?target.closest('.vienna-row'):grid;
  if(!scroller)return;
  shelfScroll={items:filtered,layout:presentation,scroller,touching,fromTouch:touching,moving:false};
 }
 document.addEventListener('pointerdown',e=>{
  block=false;
  if(!e.isPrimary)return;
  releaseShelfBrake();
  // A fresh touch interrupts momentum natively. Don't lock out a second flick.
  if(shelfScroll?.moving&&liveShelf(shelfScroll)){
   block=grid.contains(e.target);
   settleShelf();
  }
  shelfScroll=null;
  if(grid.contains(e.target)&&onShelf()&&!topDialog())begin(e.target,e.pointerType==='touch');
 },true);
 grid.addEventListener('wheel',e=>{releaseShelfBrake();if(onShelf()&&!topDialog()&&!liveShelf(shelfScroll))begin(e.target)},{passive:true});
 document.addEventListener('scroll',e=>{
  const node=e.target===document?document.scrollingElement:e.target;
  // The Android keyboard resizes the carousel in several steps. Synthetic
  // scroll events during this resize must not replace the pre-search game.
  if(!shelfBrake&&node===grid&&presentation==='hongkong'&&!librarySearchFocused()&&hongkongView==='carousel'&&Math.abs(grid.scrollLeft-(grid.cogTarget||0))>2&&!liveShelf(shelfScroll))begin(grid);
  if(!shelfScroll||!liveShelf(shelfScroll))return;
  if(presentation==='seattle'&&node===document.scrollingElement)shelfScroll.scroller=node;
  if(shelfScroll.scroller!==node)return;
  noteBrowseMotion(true);
  shelfScroll.moving=true;scheduleSettle();
 },{capture:true,passive:true});
 document.addEventListener('scrollend',e=>{
  if(shelfScroll?.moving&&!shelfScroll.touching&&shelfScroll.scroller===(e.target===document?document.scrollingElement:e.target)){
   // A late scrollend from the previous fling can land just after finger-up.
   // Keep the existing quiet-period timer so A/X still brake the new swipe.
   if(!shelfScroll.fromTouch)settleShelf();
  }
 },true);
 grid.addEventListener('click',e=>{
  if((block||shelfScroll?.moving&&liveShelf(shelfScroll))&&e.detail){e.stopImmediatePropagation();e.preventDefault();settleShelf()}
  else shelfScroll=null;
 },true);
}
