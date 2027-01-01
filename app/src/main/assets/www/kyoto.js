const kyotoDefaults={density:'classic',info:'both',ambient:'on',interval:'5',galleryBg:'blur',galleryHints:'auto'};
const kyotoOptions={...kyotoDefaults};
let kyotoRecent=false,kyotoTintTimer;
function setKyotoOptions(values){
 for(const [key,fallback] of Object.entries(kyotoDefaults)){
  const select=$('#kyoto-'+key);
  select.value=values?.[key]??fallback;
  if(!select.value)select.value=fallback;
  kyotoOptions[key]=select.value;
 }
}
function kyotoSections(){
 const list=sections();
 list.splice(2,0,{label:'Recent games',genre:'',favorite:false,recent:true});
 return list;
}
function kyotoIndex(){return kyotoRecent?2:sectionIndex()+(genre&&!favoritesOnly?1:0)}
function kyotoOpen(index){
 const list=kyotoSections(),next=list[(index+list.length)%list.length];
 kyotoRecent=!!next.recent;
 favoritesOnly=next.favorite;
 setGenre(next.genre,true);
 galleryFocus();
 queueCarouselSave();
}
function kyotoContext(id){
 if(topDialog())return;
 selectPresentation(id);
 sendaiOptionsPanel('game');
}
function kyotoJumpSections(now=Date.now()){return libraryJumpSections(filtered,libraryOrder(),now)}
function kyotoJump(){
 const items=kyotoJumpSections().map(section=>[
  section.label,()=>selectPresentation(section.id),section
 ]);
 libraryChoices('Jump to',items,kyotoRecent||sort==='recent'?1:6);
}
function kyotoSort(){
 const select=$('#sort');
 libraryChoices('Sort library',Array.from(select.options,o=>[(o.selected?'✓  ':'')+o.text,()=>{
  select.value=o.value;
  select.dispatchEvent(new Event('change'));
 }]));
}
function kyotoTheme(){
 smitchishDark=palette!=='graphite';
 const mode=smitchishMode(smitchishDark);
 setPalette(mode.palette);
 setAtmosphere(mode.backdrop,selectionStyle);
 setCoverGlow(mode.coverGlow);
 setLightAppearance(coverBorder,mode.interfaceContrast,titleWeight);
 renderPresentation();
 controllerFocus($('#grid .presentation-selected')||$('#grid .show-all-matches')||$('#category-current'),true);
 persist();
}
function kyotoCaption(game,index){
 const list=kyotoSections(),i=kyotoIndex();
 for(const [id,offset,label] of [['before',-1,'LB'],['after',1,'RB']]){
  const b=$('#category-'+id);
  b.classList.remove('search-no-match');
  b.textContent=label;
  b.setAttribute('aria-label',list[(i+offset+list.length)%list.length].label);
 }
 const current=$('#category-current');
 current.classList.remove('search-no-match');
 current.textContent=list[i].label.replace(/^★ /,'');
 current.setAttribute('aria-label',current.textContent+', '+gameCountLabel(filtered.length)+'. Open categories');
 current.append(el('small','',filtered.length.toLocaleString()));
 if(game)setLabelText($('#presentation-position'),sendaiDetail(game,kyotoOptions.info));
 else if(kyotoRecent&&!query){
  setLabelText($('#presentation-title'),'No recent games');
  setLabelText($('#presentation-position'),'Games you play will appear here');
 }
 setLabelText($('#kyoto-count'),(game?index+1:0).toLocaleString()+' / '+filtered.length.toLocaleString());
 setLabelText($('#kyoto-theme span'),palette==='graphite'?'Light':'Dark');
 clearTimeout(kyotoTintTimer);
 const stage=$('#main');
 if(!game||palette!=='graphite'||kyotoOptions.ambient==='off')stage.style.removeProperty('--kyoto-tint');
 else kyotoTintTimer=setTimeout(()=>{
  if(presentation!=='kyoto')return;
  const image=$('#grid .presentation-selected img');
  const rgb=image?.naturalWidth&&coverColor(image);
  if(rgb)stage.style.setProperty('--kyoto-tint',rgb);
  else stage.style.removeProperty('--kyoto-tint');
 },180);
}
function kyotoControl(action){
 if(librarySearchFocused()||controllerControlsScope)return false;
 const active=document.activeElement,nav=$('#kyoto-functions');
 if(action==='genreNext'||action==='genrePrev'){
  kyotoOpen(kyotoIndex()+(action==='genreNext'?1:-1));
  return true;
 }
 if(action==='up'&&active.closest('#category-strip')){controllerFocus($('.brand'),true);return true}
 if(active.matches('[data-wayfinder-menu]')){
  if(action==='activate')active.click();
  else if(action==='down'||action==='back')controllerFocus($('#category-current'),true);
  else return false;
  return true;
 }
 if(nav.contains(active)){
  if(action==='up'||action==='back'){if(filtered.length)galleryFocus();else controllerFocus($('#category-current'),true)}
  else if(action==='left'||action==='right'){
   const buttons=Array.from(nav.children);
   controllerFocus(buttons[(buttons.indexOf(active)+(action==='left'?-1:1)+buttons.length)%buttons.length],true);
  }else if(action==='activate')active.click();
  else return action==='down';
  return true;
 }
 if(action==='down'&&!active.closest('.topbar,#category-strip')){
  controllerFocus(nav.children[kyotoIndex()<3?kyotoIndex():0],true);
  return true;
 }
 if(action==='activate'&&active.closest('#category-strip')){active.click();return true}
 return false;
}
function initKyotoShelf(){
 for(const key of Object.keys(kyotoDefaults)){
  $('#kyoto-'+key).onchange=e=>{
   kyotoOptions[key]=e.target.value;
   sizePresentation();renderPresentation();persist();
  };
 }
 const nav=el('nav');nav.id='kyoto-functions';nav.setAttribute('aria-label','Shelf shortcuts');
 // A descendant :has(:focus) rule slows every focus change in Android WebView,
 // even while a different preset is active. Track only this shortcut bar.
 nav.addEventListener('focusin',()=>$('#main').classList.add('kyoto-shortcut-focus'));
 nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget))$('#main').classList.remove('kyoto-shortcut-focus');});
 const actions=[
  ['Home','#26bec3','M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',()=>kyotoOpen(0)],
  ['Favorites','#ff6278','M12 21 3.5 12C-2 5 7 0 12 7c5-7 14-2 8.5 5Z',()=>kyotoOpen(1)],
  ['Recent','#efa72d','M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2',()=>kyotoOpen(2)],
  ['Jump','#5c9bf6','M3 18 8 5l5 13M5 14h6M18 5v14m-3-3 3 3 3-3',kyotoJump],
  ['Random','#ac85ef','M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3',sendaiRandom],
  ['Dark','#7ac77c','M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',kyotoTheme],
  ['Settings','#888888',null,()=>$('#settings-button').click()]
 ];
 for(const [label,color,path,run] of actions){
  const button=el('button');
  if(run===kyotoTheme)button.id='kyoto-theme';
  button.style.setProperty('--icon',color);
  if(!path)button.append($('#settings-button svg').cloneNode(true));
  else button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
  button.append(el('span','',label));
  button.onclick=run;
  nav.append(button);
 }
 const letter=el('div');letter.id='kyoto-letter';
 $('#main').append(nav,letter);
 const count=el('span');count.id='kyoto-count';
 $('#kyoto-dock').append(count);
 initWayfinderMenu();
}
