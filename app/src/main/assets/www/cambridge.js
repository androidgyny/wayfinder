let cambridgeArtwork=true,cambridgeSection='all',cambridgePane='games',cambridgePositions={},cambridgeRows;
function cambridgeSections(){return [{key:'all',label:'All games',count:searchSectionCount('all',games.length)},...ulmSections().filter(s=>s.key!=='all')]}
function cambridgeApplyFilter(){if(presentation!=='cambridge')return;if(!cambridgeSections().some(s=>s.key===cambridgeSection))cambridgeSection='all';genre=cambridgeSection.startsWith('genre:')?cambridgeSection.slice(6):'';favoritesOnly=cambridgeSection==='favorites';}
function setCambridgeArtwork(value,save=true){cambridgeArtwork=value!==false;document.body.dataset.cambridgeArtwork=String(cambridgeArtwork);$('#cambridge-artwork').value=cambridgeArtwork?'on':'off';refreshApplicableAppearanceControls();if(presentation==='cambridge')cambridgePreview();if(save)persist();}
function cambridgeCommands(){
 const categories=cambridgePane==='categories',game=filtered.find(g=>g.id===presentationId);
 const path=$('#cambridge-path').textContent;
 setLabelText($('#cambridge-heading .command'),categories?'W:\\> '+path.slice(3):path+'> '+(game?.title||''));
 const footer=$('#cambridge-footer');
 footer.querySelector('[data-cmd=activate]').lastChild.textContent=categories?'Titles':'Launch';
 footer.querySelector('[data-cmd=activate]').disabled=!game&&!$('#grid .show-all-matches');
 footer.querySelector('[data-cmd=back]').lastChild.textContent=categories||query?'Back':'Folders';
 for(const button of footer.querySelectorAll('[data-cmd=edit],[data-cmd=right],[data-cmd=favorite]'))button.hidden=categories||!game;
}
function cambridgeGallery(){
 if(presentationId&&filtered.length)sendaiShowGallery(filtered,presentationId);
}
function cambridgePreview(){const g=filtered.find(g=>g.id===presentationId),img=$('#cambridge-cover');$('#cambridge-preview').hidden=!cambridgeArtwork;img.hidden=!g;$('#cambridge-cover-frame').hidden=!g;if(cambridgeArtwork&&g){if(!gameImageMatches(img,g))loadGameCover(img,g);img.alt=g.title+' cover'}else img.removeAttribute('src');setLabelText($('#cambridge-title'),g?.title||'');$('#cambridge-genre').title=g?.genre||'';setLabelText($('#cambridge-genre'),g?.genre);syncCambridgeCover();}
function sizeCambridgeCover(){if(presentation!=='cambridge'||!cambridgeArtwork)return;const panel=$('#cambridge-preview'),w=Math.max(0,Math.floor(Math.min(panel.clientWidth-40,(panel.clientHeight-90)/1.5)));$('#cambridge-cover').style.width=w+'px';$('#cambridge-cover').style.height=w*1.5+'px';}
function syncCambridgeCover(){const img=$('#cambridge-cover'),rgb=cambridgeArtwork&&img.hasAttribute('src')&&img.complete&&img.naturalWidth?coverColor(img):null;img.style.setProperty('--cover-glow-rgb',rgb||'150,160,150');if(presentation==='cambridge'&&backdrop==='gradient')$('#soft-gradient').style.setProperty('--backdrop-rgb',rgb||'128,128,128');}
function cambridgeFocus(){
 if(cambridgePane==='games'&&!cambridgeRows.current()&&!$('#grid .show-all-matches'))cambridgePane='categories';
 document.body.dataset.cambridgePane=cambridgePane;
 const cats=$('#cambridge-categories'),current=cats.querySelector('.current');
 revealCategoryItem(cats,current);
 const row=cambridgePane==='categories'?current:(cambridgeRows.current()||$('#grid .show-all-matches'));
 row?.focus({preventScroll:true});
 if(row&&row!==current)revealCategoryItem($('#grid'),row);
 cambridgeCommands();
}
function cambridgeSelect(id,focus=false){presentationId=id;controllerGameId=id;if(id)cambridgePositions[cambridgeSection]=id;rememberCategoryIndex(filtered,id,'cambridge:'+cambridgeSection);cambridgeRows.select(id);document.body.dataset.cambridgePane=cambridgePane;setLabelText($('#cambridge-position'),filtered.length?`${Math.max(0,filtered.findIndex(g=>g.id===id))+1} / ${filtered.length}`:'0 / 0');cambridgePreview();if(focus)cambridgeFocus();else cambridgeCommands();queueCarouselSave();}
function cambridgeOpen(key,pane='categories'){cambridgeSection=key;cambridgePane=pane;presentationId=cambridgePositions[key]||null;update();cambridgeFocus();queueCarouselSave();}
function renderCambridge(){
 const sections=cambridgeSections(),cats=$('#cambridge-categories'),signature=JSON.stringify(sections);if(cats.dataset.signature!==signature){cats.dataset.signature=signature;cats.replaceChildren(...sections.map(s=>{const b=el('button','cambridge-category');b.dataset.key=s.key;b.append(el('span','',s.label),el('small','',s.count.toLocaleString()));b.onclick=()=>cambridgeOpen(s.key);return b}))}
 for(const b of cats.children){const active=b.dataset.key===cambridgeSection;b.classList.toggle('current',active);b.tabIndex=active?0:-1;b.setAttribute('aria-pressed',String(active));}setLabelText($('#cambridge-path'),'W:\\'+(sections.find(s=>s.key===cambridgeSection)?.label||'All games'));
 cambridgeRows.render();
 const id=filtered.some(g=>g.id===presentationId)?presentationId:filtered.some(g=>g.id===cambridgePositions[cambridgeSection])?cambridgePositions[cambridgeSection]:rememberedCategoryGame(filtered,cambridgePositions[cambridgeSection],'cambridge:'+cambridgeSection)?.id||null;cambridgeSelect(id);cambridgeRows.reveal();revealCategoryItem(cats,cats.querySelector('.current'));$('#empty').hidden=true;$('#load').hidden=true;
}
function cambridgeBack(){if(query){query='';$('#search').value='';update();cambridgeFocus();persist();return true}if(cambridgePane==='games'){cambridgePane='categories';document.body.dataset.cambridgePane=cambridgePane;cambridgeFocus();persist();return true}return false;}
function cambridgeController(action){
 if(document.activeElement?.matches('input,textarea,select')){if(action==='down'||action==='activate'||action==='back'){document.activeElement.blur();native?.hideKeyboard?.();if(action!=='back'&&(filtered.length||$('#grid .show-all-matches')))cambridgePane='games';cambridgeFocus();persist();return true}return false}document.body.dataset.input='controller';if(action==='search'||action==='menu')return false;
 if(action==='right'&&cambridgePane==='games'){cambridgeGallery();return true}
 if(action==='activate'&&document.activeElement?.matches('.show-all-matches')){document.activeElement.click();return true}
 if(action==='back'){cambridgeBack();return true}if(action==='left'){cambridgePane='categories';document.body.dataset.cambridgePane=cambridgePane;cambridgeFocus();persist();return true}if(action==='right'||action==='activate'&&cambridgePane==='categories'){cambridgePane='games';document.body.dataset.cambridgePane=cambridgePane;cambridgeFocus();persist();return true}
 const categories=cambridgePane==='categories',list=categories?cambridgeSections():filtered,id=categories?cambridgeSection:presentationId;
 if(['up','down','pageUp','pageDown','genrePrev','genreNext'].includes(action)){if(action==='genrePrev'||action==='genreNext'){const cats=cambridgeSections(),i=cats.findIndex(s=>s.key===cambridgeSection);cambridgeOpen(cats[(i+(action==='genreNext'?1:-1)+cats.length)%cats.length].key,cambridgePane);effect('page');return true}const panel=categories?$('#cambridge-categories'):$('#grid'),row=categories?panel.firstElementChild:panel.querySelector('.game'),page=Math.max(1,Math.floor(panel.clientHeight/(row?.offsetHeight||40))-1),delta=(action==='up'||action==='pageUp'?-1:1)*(action.startsWith('page')?page:1),field=categories?'key':'id',i=Math.max(0,list.findIndex(item=>item[field]===id)),next=list[Math.max(0,Math.min(list.length-1,i+delta))]?.[field];if(next&&next!==id){if(categories)cambridgeOpen(next);else cambridgeSelect(next,true);effect(action.startsWith('page')?'page':'move')}return true}
 if(['activate','edit','favorite'].includes(action)){if(!categories&&presentationId){const g=filtered.find(g=>g.id===presentationId);if(action==='activate')play(g.id,cambridgeRows.current());else if(action==='edit')editGame(g);else{toggleFavorite(g.id);cambridgeFocus()}}return true}return false;
}
function initCambridge(){
 cambridgeRows=desktopGameList('cambridge',null,g=>{
  const b=el('button','game cambridge-row');b.dataset.id=g.id;b.tabIndex=-1;
  b.append(el('span','cambridge-cursor','>'),el('span','game-title',g.title));syncFavoriteCard(b,g);
  b.onfocus=()=>{if(presentationId!==g.id||cambridgePane!=='games'){cambridgePane='games';cambridgeSelect(g.id)}};
  b.onclick=()=>{cambridgePane='games';cambridgeSelect(g.id);play(g.id,b)};
  b.oncontextmenu=e=>{e.preventDefault();cambridgePane='games';cambridgeSelect(g.id);openGame(g.id,b)};
  return b
 });
 const head=el('div');head.id='cambridge-heading';head.append(el('span','','W:\\'));const path=el('strong');path.id='cambridge-path';head.append(path,el('span','command'));const cats=el('nav');cats.id='cambridge-categories';cats.setAttribute('aria-label','Categories');const preview=el('div');preview.id='cambridge-preview';const img=el('img');img.id='cambridge-cover';const title=el('div');title.id='cambridge-title';const genre=el('small');genre.id='cambridge-genre';const frame=el('div');frame.id='cambridge-cover-frame';frame.append(img);preview.append(frame,title,genre);const footer=el('div');footer.id='cambridge-footer';
 const pos=el('span','pos');pos.id='cambridge-position';head.append(pos);
 for(const [key,label,action] of [['A','Launch','activate'],['B','Folders','back'],['X','Edit','edit'],['Y','Find','search'],['→','View','right'],['★','Favorite','favorite'],['⇅','Sort','sort']]){
  const button=el('button');button.dataset.cmd=action;
  button.append(el('b','',key),document.createTextNode(label));
  button.onclick=()=>{
   if(action==='sort')kyotoSort();
   else if(action==='search')controller('search');
   else if(action==='back')nativeBack();
   else cambridgeController(action);
  };
  footer.append(button);
 }
 preview.onclick=cambridgeGallery;
 preview.setAttribute('title','Inspect artwork');
 $('#main').append(head,cats,preview,footer);img.addEventListener('load',syncCambridgeCover);new ResizeObserver(sizeCambridgeCover).observe(preview);
 new ResizeObserver(()=>{if(presentation==='cambridge')revealCategoryItem(cats,cats.querySelector('.current'))}).observe(cats);
 $('#cambridge-artwork').onchange=e=>setCambridgeArtwork(e.target.value==='on');}
