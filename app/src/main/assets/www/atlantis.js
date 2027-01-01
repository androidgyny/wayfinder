// Atlantis appearance for the shared desktop browser.
const atlantisBrowser=createDesktopBrowser({id:'atlantis',folderColor:'#70b8f2',
 shelf:true,brand:'WAYFINDER'});
const {focus:atlantisFocus,open:atlantisOpen,sizeCover:sizeAtlantisCover,edit:atlantisEdit,
 targetLabel:atlantisTarget,select:atlantisSelect,render:renderAtlantis,back:atlantisBack,
 controller:atlantisController,init:initAtlantis}=atlantisBrowser;

// Keep the current column and selection while the controller visits the menu bar.
function atlantisBarFocused(){
 return document.activeElement?.matches('.topbar .search')||!!document.activeElement?.closest('#atlantis-titlebar,#atlantis-toolbar,.topbar .app-actions');
}
function atlantisBarControl(action){
 const active=document.activeElement;
 if(active?.matches('input,textarea,select')||document.body.hasAttribute('data-aqua-zoom'))return false;
 const cats=atlantisBrowser.state.pane==='categories';
 if(atlantisBarFocused()){
  if(action==='down'||action==='back'){atlantisFocus();return true}
  if(action==='activate'){if(active.matches('.search'))controller('search');else active.click();return true}
  if(action==='up'){controllerFocus($('#atlantis-fold'),true);return true}
  if(action==='left'||action==='right'){
   const items=[...document.querySelectorAll('#atlantis-brand,#atlantis-toolbar button,.topbar .search,.topbar .app-actions button,#atlantis-fold')].filter(focusableControl);
   // The title-bar oval sits above the far right of the toolbar.
   const fold=items.indexOf($('#atlantis-fold'));
   if(fold>=0)items.push(items.splice(fold,1)[0]);
   const next=items.indexOf(active)+(action==='right'?1:-1);
   const target=items[next];
   // Crossing Search should not raise the keyboard until the user presses A.
   if(target?.matches('.search')){
    target.tabIndex=-1;target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
   }
   if(target)controllerFocus(target,true);
   return true;
  }
  return false;
 }
 const atTop=action==='up'&&(cats?active===$('#atlantis-categories button'):filtered[0]?.id===presentationId);
 if(!atTop&&!(cats&&action==='left'))return false;
 controllerFocus($(aquaFold?'#atlantis-fold':cats?'#atlantis-folders':'#atlantis-games'),true);
 return true;
}
