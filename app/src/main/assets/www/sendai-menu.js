function usesShelfControls(){return presentation==='sendai'||presentation==='kyoto'}
const libraryGalleryOptions={interval:'5',galleryHints:'auto',galleryBg:'blur'};
function shelfGalleryOptions(){return presentation==='sendai'?sendaiOptions:presentation==='kyoto'?kyotoOptions:libraryGalleryOptions}
// Keep X immediate in dialogs, forms and controller control mode. A held X in the browser consumes its release.
let sendaiEditPress=null;
function cancelSendaiEdit() {
 clearTimeout(sendaiEditPress?.timer);
 sendaiEditPress=null;
}
function sendaiHoldEdit() {
 const press=sendaiEditPress;
 cancelSendaiEdit();
 if (press?.valid()) {
  if(press.fromSearch)return keyboardShelf.navigate('options');
  if(presentation==='osaka'&&osaka.home())osaka.options();else sendaiOptionsPanel('game');
 }
}
function sendaiEditKey(down,canceled=false) {
 if(down&&!canceled&&presentation==='seattle'&&rain.cancelMotion())return cancelSendaiEdit();
 if(down&&!canceled&&stopShelfScroll('edit'))return cancelSendaiEdit();
 if (canceled) return cancelSendaiEdit();
 if (!down) {
  const pending=sendaiEditPress;
  cancelSendaiEdit();
  if (pending?.valid()) controller('edit');
  return;
 }
 cancelSendaiEdit();
 // A picked search result owns X even though the IME keeps the input focused.
 const picked=keyboardShelf.picked();
 if(picked&&!topDialog()&&!controllerControlsScope){
  const valid=()=>!document.hidden&&!topDialog()&&!controllerControlsScope&&keyboardShelf.picked()===picked;
  sendaiEditPress={valid,fromSearch:true,timer:setTimeout(sendaiHoldEdit,460)};
  return;
 }
 if (!libraryHoldsEnabled()) {
  controller('edit');
  return;
 }
 const layout=presentation,id=librarySelectedId();
 const valid=()=>libraryHoldsEnabled() && layout===presentation && id===librarySelectedId();
 sendaiEditPress={valid,timer:setTimeout(sendaiHoldEdit,460)};
}

// A step changes the panel's game, without scrolling the obscured shelf.
function stepOptionGame(delta){
 const side=$('#sendai-side');
 if(!side.open||side.dataset.tab!=='game'||!side._game)return;
 const index=side._items.findIndex(g=>g.id===side._game.id);
 const game=side._items[index+delta];
 if(index<0||!game)return;
 side._game=game;
 sendaiOptionsPanel('game');
 effect('move')
}

function optionSummary(side,game){
 const slot=$('#option-cover'),nav=$('#option-nav');
 if(!game){slot.replaceChildren();return}
 const image=el('img');image.alt='';image.draggable=false;
 slot.replaceChildren(image);
 if(game.image||game.package)loadGameCover(image,game);
 else image.hidden=true;
 $('#option-category').textContent=game.genre||'Uncategorized';
 const date=Number(game.lastPlayed);
 $('#option-played').textContent=date>0&&Number.isFinite(new Date(date).getTime())
  ?'Last played '+new Date(date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Never played';
 const index=side._items.findIndex(g=>g.id===game.id);
 nav.hidden=index<0||side._items.length<2;
 nav.querySelector('span').textContent=(index+1).toLocaleString()+' / '+side._items.length.toLocaleString();
 $('#option-prev').disabled=index<=0;
 $('#option-next').disabled=index>=side._items.length-1
}

function focusedMenuSection(){
 if(presentation==='paloalto'&&stackDesk&&document.activeElement?.closest('#paloalto-tabs'))return stackDesk[stackCursor]?.key;
 if(presentation!=='library')return;
 const button=document.activeElement?.closest('#sidebar .genre');
 if(!button)return;
 return ({'favorites-section':'favorites','lb-recent':'recent','lb-never':'never'})[button.id]||
  (button.dataset.genre?'genre:'+button.dataset.genre:'all');
}
function sendaiOptionsPanel(tab,requested,trigger) {
 if(presentation==='dashboard'&&!topDialog()){
  if(dashboard.pane==='groups')return durangoShortcutMenu();
  if(['navigation','tools'].includes(dashboard.pane))return;
  durangoSide($('#sendai-side'));
 }
 const side=$('#sendai-side');
 window.getSelection()?.removeAllRanges();
 if(!side.open){
  side._focusedKey=requested?null:focusedMenuSection();
  const sections=side._focusedKey&&librarySections();
  const other=sections&&sections.list[sections.active]?.key!==side._focusedKey;
  const items=other?[]:libraryShelf(),id=librarySelectedId();
  side._game=requested||items.find(g=>g.id===id)||items[0];
  side._source=side._game?.id;
  if(presentation!=='dashboard'){
   side.classList.remove('bx-left');
   side.classList.toggle('options-left',categorySidebarOnLeft());
  }else side.classList.remove('options-left');
  side.dataset.hints=presentation==='sendai'?sendaiOptions.hints:'filled';
  if(!requested&&document.activeElement?.closest('#category-strip,.genre,.seattle-chip,.vienna-heading,.prague-heading,#sendai-rail-view,[id$="-tabs"],[id$="-categories"]'))tab='category';
  side._items=items;
 }
 const game=side._game;
 const {list,active}=librarySections();
 const section=(side._focusedKey&&list.find(s=>s.key===side._focusedKey))||list[active]||{label:'Library'};
 const key=sendaiCategoryKey(section);
 if (!game && tab==='game') tab='category';
 if (!side.open) {
  cancelPageTrigger();
  if(usesShelfControls())galleryFocus();
  showDialog('#sendai-side');
  if(trigger?.isConnected&&trigger.dataset.id===game?.id){side._returnFocus=trigger;side._returnGame=game.id}
 }
 side.dataset.tab=tab;
 optionSummary(side,tab==='game'?game:null);
 for (const button of side.querySelectorAll('[data-tab]')) {
  button.disabled=button.dataset.tab==='game'&&!game;
  button.setAttribute('aria-pressed',String(tab===button.dataset.tab));
 }
 const title=$('#sendai-side-title'), actions=$('#sendai-actions');
 const focusFirst=()=>{
  const first=actions.querySelector('button:enabled')||side.querySelector('.sd-dismiss');
  controllerFocus(first,true);
  actions.scrollTop=0;side.scrollTop=0;
 };
 function add(label,run,detail='',stay=false) {
  const button=el('button');
  button.append(el('span','',label));
  if (detail) button.append(el('small','',detail));
  button.onclick=()=>{
   if (!stay) {
    hideDialog('#sendai-side');
    if(usesShelfControls())galleryFocus();
   }
   run();
  };
  actions.append(button);
  return button;
 }
 function submenu(label) {
  title.textContent=label;
  actions.replaceChildren();
  side.dataset.submenu='true';
  add('‹  Category options',()=>sendaiOptionsPanel('category'),'',true);
 }
 delete side.dataset.submenu;
 actions.replaceChildren();
 if (tab==='game') {
  title.textContent=game.title;
  const row=()=>document.activeElement?.closest('.game')||$('#grid .presentation-selected');
  add('Play',()=>play(game.id,row())).dataset.optionPlay='true';
  if(presentation==='prague'){
   const fromFavorites=pragueKey==='favorites',key=pragueKey;
   if(game.favorite)add(fromFavorites?'Show in category':'Show in Favorites',()=>pragueLink(game,fromFavorites));
   if(pragueBoard.link)add('Return to previous columns',pragueReturn);
   add(pragueBoard.pin===key?'Unpin column':'Pin column',()=>praguePin(key));
  }
  if(presentation==='copenhagen'){
   if(!query&&copenhagenIds.some(id=>copenhagenKept.includes(id)))add(copenhagenReviewing()?'Return to table':'Review kept',copenhagenReview);
   if(!cph.home&&copenhagenIds.length>1)add('Move card',copenhagenMove);
  }

  add('View artwork',()=>sendaiShowGallery(side._items,game.id),'Gallery');
  if(presentation==='rochester')add(...rochesterViewAction());
  if(presentation==='sedona')add('Player controls',sedonaPlayer);
  if(presentation==='bath'&&!query&&game.id===presentationId){
   const ribbon=$('#note-ribbon'),at=filtered.findIndex(g=>g.id===ribbonId());
   if(at>=0&&filtered[at].id!==game.id)add('Return to bookmark',()=>ribbon.click(),filtered[at].title);
   else add(ribbon.title,()=>{ribbon.click();bathFocus()});
  }
  if(presentation==='bend')add('Video club card',bendClub);
  if(presentation==='tacoma')add('Jump to',tcJump);
  if(presentation==='seattle'){add('Game page',()=>rain.detail(game));add('Quick access',rain.quickMenu);add('Toggle category artwork',()=>rain.representative(game));add('Surprise me',rain.surprise)}
  if(presentation==='hongkong')add('Change view',cognateViewMenu,cognateViewName());
  add(game.favorite?'Remove from favorites':'Add to favorites',()=>toggleFavorite(game.id));
  if(game.lastPlayed>0)add('Remove from Recently Played',()=>clearRecent(game.id));
  add('Change category',()=>{
   const pad=document.body.dataset.input==='controller';
   editGame(game);
   controllerFocus($(pad?'#category-options':'#edit-genre'),true);
   if(pad)openControllerChoice($('#category-options'));
  });
  add('Edit game',()=>editGame(game));
  if(presentation==='library'){
   add(alexandria.label(game),()=>alexandria.browse(game)).id='lb-pivot';
   add('Change cover density',alexandria.cycle,alexandria.settings().density);
   add(alexandria.settings().pinned?'Unpin details pane':'Pin details pane',alexandria.toggle);
  }
  if(presentation==='dashboard')boxerActions(add,game);
 } else {
  title.textContent=section.label.replace(/^★ /,'');
  add('Category overview',()=>sendaiOverview(side._focusedKey));
  if(presentation==='library'){
   alexandria.pinAction(add,section.genre);
   add('Change cover density',alexandria.cycle,alexandria.settings().density);
   add(alexandria.settings().pinned?'Unpin details pane':'Pin details pane',alexandria.toggle);
  }
  if(presentation==='bellevue')add('Blade color',()=>{
   submenu('Blade color');
   for(const [label,value] of blades.choices(key))add(label,()=>blades.set(key,value),blades.selection(key)===value?'✓':'');
   focusFirst();
  },blades.name(key),true);
  if(presentation==='hongkong')add('Change view',cognateViewMenu,cognateViewName());
  if(presentation==='seattle'){add('Quick access',rain.quickMenu);add('Pin categories',rain.pins);add('Surprise me',rain.surprise)}
  if(presentation==='taipei')add('Surprise me',dawnSurprise);
  if(presentation==='dashboard')add('Customize Home',boxerCustomize);
  if(presentation!=='sendai'){
   if(!section.recent&&applicableAppearanceRows()['presentation-sort']&&libraryOrder()!=='display')add('Sort library',kyotoSort);
   if(game&&presentation==='kyoto')add('Random game',sendaiRandom);
   else if(game&&presentation!=='taipei'&&presentation!=='seattle')add('Random game in shelf',()=>{
    const pool=side._items.filter(g=>g!==game);
    librarySelectGame(pool[Math.floor(Math.random()*pool.length)]||game);
    queueCarouselSave();
   });
   add('Manage categories',()=>$('#manage-categories').click());
   focusFirst();return;
  }
  add('Change icon',()=>sendaiPickIcon(sendaiIndex()));
  add('Change color',()=>sendaiPickIcon(sendaiIndex(),true));
  if (!section.recent) {
   const options=[...$('#sort').options];
   add('Sort games',()=>{
    submenu('Sort this category');
    for (const option of [new Option('Use library order',''),...options]) {
     const active=(sendaiOrders.get(key)||'')===option.value;
     add(option.text,()=>{
      if (option.value) sendaiOrders.set(key,option.value);
      else sendaiOrders.delete(key);
      update();
      galleryFocus();
      persist();
     },active?'✓':'');
    }
    focusFirst();
   },options.find(o=>o.value===sendaiOrder())?.text,true);
  }
  if (game) add('Random game',sendaiRandom);
  if (section.genre) {
   add('Move category',()=>{
    $('#manage-categories').click();
    const row=[...$('#category-list').children].find(n=>n.dataset.category===section.genre);
    controllerFocus(row?.querySelector('[data-category-action="down"]:enabled,[data-category-action="up"]:enabled')||row?.querySelector('button'),true);
   },'All layouts');
   add('Hide from Sendai',()=>{
    sendaiHidden.add(section.genre);
    sendaiOpen(0);
    persist();
    toast('Hidden in Sendai. Restore from Category options.');
   });
  }
  const hidden=genres.filter(name=>sendaiHidden.has(name));
  if (hidden.length) add('Show hidden categories',()=>{
   submenu('Show on category rail');
   for (const name of hidden) add(name,()=>{
    sendaiHidden.delete(name);
    sendaiOpen(sendaiSections().findIndex(s=>s.genre===name));
    persist();
   });
   focusFirst();
  },String(hidden.length),true);
  add('Manage categories',()=>$('#manage-categories').click());
 }
 focusFirst();
}

function finishLibraryGallery(){
 const game=sendaiSlides.items.find(g=>g.id===sendaiSlides.id);
 sendaiSlides.items=[];
 if(!usesShelfControls()&&!topDialog()&&presentation===sendaiSlides.layout&&game&&game.id!==librarySelectedId()){
  librarySelectGame(game);
  queueCarouselSave();
 }
}
function sendaiShowGallery(items=libraryShelf(),id=librarySelectedId()) {
 const dialog=$('#sendai-gallery');
 if (!items.length) return;
 sendaiSlides.items=items;sendaiSlides.id=id;sendaiSlides.layout=presentation;
 sendaiSlides.playing=false;
 sendaiSlides.shuffle=false;
 sendaiSlides.history=[];
 sendaiSlides.position=-1;
 dialog.dataset.bg=shelfGalleryOptions().galleryBg;
 showDialog('#sendai-gallery');
 sendaiGalleryControls();
 sendaiGalleryStep(0);
 controllerFocus(dialog.querySelector(items.length>1?'.sd-play':'.sd-background'),true);
}
function sendaiGalleryStep(delta,automatic=false) {
 const items=sendaiSlides.items;
 const dialog=$('#sendai-gallery');
 if (!items.length) return hideDialog('#sendai-gallery');
 const current=Math.max(0,items.findIndex(g=>g.id===sendaiSlides.id));
 if (!dialog.open) return;
 let index=(current+delta+items.length)%items.length;
 if (sendaiSlides.shuffle && delta && items.length>1) {
  const state=sendaiSlides;
  if (delta<0 && state.position>0) state.position--;
  else if (delta>0 && state.position<state.history.length-1) state.position++;
  else {
   index=(current+1+Math.floor(Math.random()*(items.length-1)))%items.length;
   if (delta<0) state.history.unshift(index);
   else {state.history.push(index);state.position++;}
   if (state.history.length>items.length) {
    if (delta<0) state.history.pop(); else {state.history.shift();state.position--;}
   }
  }
  index=state.history[state.position]%items.length;
 }
 if (!automatic) sendaiGalleryControls();
 sendaiScheduleSlide();
 const game=items[index];
 if (sendaiSlides.id!==game.id) {
  sendaiSlides.id=game.id;
  if(usesShelfControls()){
   presentationId=game.id;
   if(presentation==='kyoto')renderPresentation();else sendaiRows();
   queueCarouselSave();
  }
  if (!automatic) effect('move');
 }
 // Back should focus the cover we reached, even if the old row was recycled.
 if(usesShelfControls()){dialog._returnFocus=$('#grid .presentation-selected');dialog._returnGame=game.id;}
 const frame=dialog.querySelector('figure');
 const fallback=el('span','','Artwork unavailable');
 frame.replaceChildren(fallback);
 dialog.querySelector('.sd-blur')?.remove();
 if (game.image) {
  const image=el('img');
  image.alt=game.title+' cover';
  image.onload=()=>{
   if (!image.isConnected) return;
   if (dialog.dataset.bg==='blur') {
    const blur=el('img','sd-blur');
    blur.alt='';
    blur.src=image.src;
    dialog.prepend(blur);
   }
   fallback.hidden=true;
   image.hidden=false;
   if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    image.animate([{opacity:.35},{opacity:1}],{duration:160});
   }
  };
  image.hidden=true;
  frame.append(image);
  image.src=game.image;
 }
 dialog.querySelector('footer span').textContent=game.title;
 dialog.querySelector('footer b').textContent=(index+1)+' / '+items.length;
 for (const button of dialog.querySelectorAll('.sd-prev,.sd-next')) button.hidden=items.length===1;
}

function sendaiMenuController(dialog,action) {
 if (dialog.id==='sd-overview') return sendaiOverviewController(action);
 if (!['sendai-side','sendai-gallery'].includes(dialog.id)) return false;
 if (action==='back') {nativeBack();return true;}
 const delta={left:-1,right:1,genrePrev:-1,genreNext:1,pageUp:-1,pageDown:1}[action];
 if (dialog.id==='sendai-gallery') {
  if (delta) sendaiGalleryStep(delta);
  else if (action==='activate') dialog.querySelector('.sd-play').click();
  else if (action==='edit') dialog.querySelector('.sd-shuffle').click();
  else if (action==='search') dialog.querySelector('.sd-background').click();
  else sendaiGalleryControls();
  return true;
 }
 if(dialog.dataset.tab==='game'&&['pageUp','pageDown'].includes(action)){
  stepOptionGame(delta);return true;
 }
 if(action==='favorite'&&dialog.dataset.tab==='game'){
  const game=dialog._game;hideDialog('#sendai-side');toggleFavorite(game.id);return true
 }
 if (delta) {
  if (dialog._game) sendaiOptionsPanel(dialog.dataset.tab==='game'?'category':'game');
 } else if (action==='up'||action==='down') {
  const buttons=[...dialog.querySelectorAll('#sendai-actions button:enabled')];
  const i=buttons.indexOf(document.activeElement);
  const next=(i+(action==='up'?-1:1)+buttons.length)%buttons.length;
  controllerFocus(buttons[next],true);
  effect('move');
 } else if (action==='activate') document.activeElement?.click();
 return true;
}

function initSendaiMenus() {
 const side=$('#sendai-side'), gallery=$('#sendai-gallery');
 $('#option-prev').onclick=()=>stepOptionGame(-1);
 $('#option-next').onclick=()=>stepOptionGame(1);
 // Android may reserve contextmenu for selectable text. Recognize touch
 // independently, cancel on a swipe and consume the release after a hold.
 const main=$('#main');
 let touch,heldPointer=null,releaseClick=false;
 // A WebView can retarget the compatibility click to the just-opened
 // dialog. Own only this gesture, never a subsequent deliberate tap.
 window.addEventListener('pointerdown',e=>{
  if(e.isPrimary){heldPointer=null;releaseClick=false;}
 },true);
 window.addEventListener('pointerup',e=>{
  if(heldPointer!==e.pointerId)return;
  heldPointer=null;
  releaseClick=true;
 },true);
 window.addEventListener('pointercancel',e=>{
  if(heldPointer===e.pointerId)heldPointer=null;
 },true);
 window.addEventListener('touchend',e=>{
  if(releaseClick&&e.cancelable)e.preventDefault();
 },{capture:true,passive:false});
 window.addEventListener('click',e=>{
  if(!releaseClick||!e.isTrusted||!e.detail)return;
  releaseClick=false;
  e.preventDefault();
  e.stopImmediatePropagation();
 },true);
 function clearHold() {
  clearTimeout(touch?.timer);
  touch=null;
 }
 main.addEventListener('pointerdown',e=>{
  clearHold();
  if (presentation==='copenhagen'||e.pointerType!=='touch'||!e.isPrimary||topDialog()) return;
  const target=e.target.closest(presentation==='dashboard'?'#bx-games button,#bx-groups button,#grid .game':presentation==='sendai'?'.sendai-category,.sendai-row,#sendai-art':'#grid .game[data-id]');
  if (!target) return;
  const layout=presentation,id=target.dataset.id;
  touch={pointer:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   if (!topDialog() && presentation===layout && !document.hidden && target.isConnected && id===target.dataset.id) {
    heldPointer=e.pointerId;
    if(target.dispatchEvent(new MouseEvent('contextmenu',{cancelable:true,bubbles:true}))&&id&&!topDialog())openGame(id,target);
   }
   clearHold();
  },460)};
 });
 main.addEventListener('pointermove',e=>{
  if (touch && Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>12) clearHold();
 });
 main.addEventListener('contextmenu',()=>{
  if(touch)heldPointer=touch.pointer;
  clearHold();
 },true);
 for (const event of ['pointerup','pointercancel']) main.addEventListener(event,clearHold,true);
 new MutationObserver(sendaiClock).observe(gallery,{attributes:true,attributeFilter:['open']});
 for (const dialog of [side,gallery]) {
  dialog.querySelector('.sd-dismiss').onclick=()=>hideDialog('#'+dialog.id);
  dialog.oncancel=event=>{event.preventDefault();nativeBack();};
 }
 for (const button of side.querySelectorAll('[data-tab]')) button.onclick=()=>sendaiOptionsPanel(button.dataset.tab);
 for(const panel of [side,$('#sd-overview')])panel.onclick=event=>{
  if(event.target!==panel)return;
  const rect=panel.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right)hideDialog('#'+panel.id);
 };
 gallery.querySelector('.sd-prev').onclick=()=>sendaiGalleryStep(-1);
 gallery.querySelector('.sd-next').onclick=()=>sendaiGalleryStep(1);
 gallery.querySelector('.sd-play').onclick=()=>{
  sendaiSlides.playing=!sendaiSlides.playing;
  sendaiGalleryControls();
  sendaiScheduleSlide();
 };
 gallery.querySelector('.sd-shuffle').onclick=()=>{
  sendaiSlides.shuffle=!sendaiSlides.shuffle;
  sendaiSlides.history=[Math.max(0,sendaiSlides.items.findIndex(g=>g.id===sendaiSlides.id))];
  sendaiSlides.position=0;
  if (sendaiSlides.shuffle) sendaiGalleryStep(1);
  sendaiGalleryControls();
 };
 gallery.querySelector('.sd-background').onclick=()=>{
  const modes=['blur','black','dim'];
  const mode=modes[(modes.indexOf(gallery.dataset.bg)+1)%modes.length];
  gallery.dataset.bg=mode;
  shelfGalleryOptions().galleryBg=mode;
  if(usesShelfControls())$(presentation==='kyoto'?'#kyoto-galleryBg':'#sendai-galleryBg').value=mode;
  sendaiGalleryStep(0);
  persist();
 };
 document.addEventListener('visibilitychange',sendaiScheduleSlide);
 gallery.addEventListener('close',()=>{
  if (gallery.open) return;
  clearTimeout(sendaiSlides.timer);
  clearTimeout(sendaiSlides.idle);
  sendaiSlides.playing=false;
  gallery.querySelector('figure').replaceChildren();
  gallery.querySelector('.sd-blur')?.remove();
 });
 let start;
 gallery.onpointerdown=e=>{
  if (e.isPrimary && !e.target.closest('button')) {
   start={x:e.clientX,y:e.clientY};
   gallery.setPointerCapture(e.pointerId);
  }
 };
 gallery.onpointercancel=()=>{start=null;};
 gallery.onpointerup=e=>{
  if (!start||!e.isPrimary) return;
  const x=e.clientX-start.x, y=e.clientY-start.y;
  start=null;
  if (Math.abs(x)>Math.max(36,Math.abs(y))) sendaiGalleryStep(x<0?1:-1);
  else sendaiGalleryControls();
 };
 window.addEventListener('blur',cancelSendaiEdit);
 document.addEventListener('keydown',event=>{
  const dialog=topDialog();
  if (dialog!==side && dialog!==gallery && dialog?.id!=='sd-overview') return;
  const action={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[event.key]||
   (['sd-overview','sendai-side'].includes(dialog.id)&&{PageUp:'pageUp',PageDown:'pageDown'}[event.key]);
  if (action) {
   event.preventDefault();
   event.stopImmediatePropagation();
   sendaiMenuController(dialog,action);
  }
 },true);
}


let sendaiBumperPress=null;
function cancelSendaiBumper() {
 if(sendaiBumperPress?.layout==='sedona')window.interactionKey?.(sendaiBumperPress.action,sendaiBumperPress.action,false);
 clearTimeout(sendaiBumperPress?.timer);
 sendaiBumperPress=null;
}
function sendaiHoldBumper() {
 if (!sendaiBumperPress || sendaiBumperPress.held) return;
 clearTimeout(sendaiBumperPress.timer);
 sendaiBumperPress.held=true;
 if (libraryHoldsEnabled()&&sendaiBumperPress.layout===presentation) sendaiOverview();
}
function sendaiBumper(action,down,repeat,canceled,longPress=false) {
 if (canceled) return cancelSendaiBumper();
 if (!down) {
  if (sendaiBumperPress?.action!==action) return;
  const held=sendaiBumperPress.held;
  cancelSendaiBumper();
  if (libraryHoldsEnabled() && !held) controller(action);
  return;
 }
 if (repeat) {if (longPress&&sendaiBumperPress?.action===action) sendaiHoldBumper();return;}
 if (!libraryHoldsEnabled()) {
  controller(action);
  return;
 }
 cancelSendaiBumper();
 if(presentation==='sedona')window.interactionKey?.(action,action,true);
 sendaiBumperPress={action,layout:presentation,timer:setTimeout(sendaiHoldBumper,440)};
}
window.addEventListener('blur',cancelSendaiBumper);
function sendaiOverview(key) {
 const dialog=$('#sd-overview'), grid=$('#sd-categories');
 cancelPageTrigger();
 const {list,active:openIndex}=librarySections();
 $('#pg-pin-hint').hidden=presentation!=='prague';
 const cursor=key?list.findIndex(s=>s.key===key):-1,active=cursor<0?openIndex:cursor;
 dialog.dataset.hints=presentation==='sendai'?sendaiOptions.hints:'filled';
 dialog.classList.toggle('category-left',categorySidebarOnLeft());
 const totals=new Map();
 let stars=0;
 const terms=normalize(query).trim().split(/\s+/).filter(Boolean);
 const matches=g=>terms.every(t=>searchableTitle(g).includes(t));
 for (const game of games) {
  if (!matches(game)) continue;
  if (game.favorite) stars++;
  totals.set(game.genre,(totals.get(game.genre)||0)+1);
 }
 grid.replaceChildren();
 list.forEach((section,index)=>{
  const item=el('button');
  const label=(presentation==='prague'&&pragueBoard.pin===section.key?'◆ ':'')+section.label.replace(/^★ /,'');
  const count=presentation==='library'&&section.key==='never'?games.filter(g=>!(g.lastPlayed>0)&&matches(g)).length:section.recent?(usesShelfControls()||presentation==='tokyo'?sendaiHistory():games.filter(g=>g.lastPlayed>0)).filter(matches).length:section.favorite?stars:
   section.genre?totals.get(section.genre)||0:searchSummary?.all??games.length;
  item.append(el('span','',label),el('small','',count.toLocaleString()));
  if(presentation==='bellevue')blades.lens(item.firstElementChild,section);
  item.title=label;
  item.setAttribute('aria-current',String(index===active));
  item.onclick=()=>{
   hideDialog('#sd-overview');
   libraryOpenSection(index);
  };
  grid.append(item);
 });
 dialog.querySelector('header button').onclick=()=>hideDialog('#sd-overview');
 dialog.oncancel=e=>{e.preventDefault();nativeBack();};
 if(usesShelfControls())galleryFocus();
 showDialog('#sd-overview');
 grid.scrollTop=0;
 const current=grid.children[active];
 controllerFocus(current||dialog.querySelector('header button'),true);
 if(current&&grid.scrollHeight>grid.clientHeight)current.scrollIntoView({block:'center',behavior:'instant'});
}
function sendaiOverviewController(action) {
 const grid=$('#sd-categories');

 const index=[...grid.children].indexOf(document.activeElement);
 if(action==='edit'&&presentation==='prague'&&index>=0){
  const key=librarySections().list[index]?.key;hideDialog('#sd-overview');praguePin(key);return true;
 }
 if (action==='back') nativeBack();
 else if (action==='activate') document.activeElement.click();
 else {
  const page=action==='pageUp'||action==='pageDown'
   ?Math.max(1,Math.floor(grid.clientHeight/((grid.children[1]?.offsetTop-grid.children[0]?.offsetTop)||45))):1;
  const step={left:-1,right:1,up:-1,down:1,pageUp:-page,pageDown:page}[action];
  if (step && grid.children.length) {
   const next=Math.max(0,Math.min(grid.children.length-1,index+step));
   if (next!==index) {controllerFocus(grid.children[next],true);effect('move');}
  }
 }
 return true;
}

const sendaiSlides={items:[],playing:false,shuffle:false,history:[],position:0};
function sendaiScheduleSlide() {
 clearTimeout(sendaiSlides.timer);
 if (!sendaiSlides.playing || document.hidden || sendaiSlides.items.length<2 || topDialog()?.id!=='sendai-gallery') return;
 sendaiSlides.timer=setTimeout(()=>sendaiGalleryStep(1,true),Number(shelfGalleryOptions().interval)*1000);
}
function sendaiGalleryControls() {
 const dialog=$('#sendai-gallery');
 const play=dialog.querySelector('.sd-play'), shuffle=dialog.querySelector('.sd-shuffle');
 play.disabled=shuffle.disabled=sendaiSlides.items.length<2;
 dialog.dataset.hints=shelfGalleryOptions().hints||'filled';
 play.querySelector('span').textContent=sendaiSlides.playing?'Pause':'Slideshow';
 shuffle.setAttribute('aria-pressed',String(sendaiSlides.shuffle));
 dialog.querySelector('.sd-background span').textContent=({blur:'Blur',black:'Black',dim:'Dim'})[dialog.dataset.bg];
 dialog.classList.remove('sd-quiet');
 clearTimeout(sendaiSlides.idle);
 if (shelfGalleryOptions().galleryHints==='auto') sendaiSlides.idle=setTimeout(()=>dialog.classList.add('sd-quiet'),3000);
}
