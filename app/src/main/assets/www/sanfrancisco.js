// Console directory: functional category pads, one cover, and contextual commands.
let sanfranciscoPane='games';
const sanfranciscoList=desktopGameList('sanfrancisco',43,g=>{
 const b=el('button','game sanfrancisco-row');
 b.dataset.id=g.id;b.tabIndex=-1;
 b.append(el('span','game-title',g.title));
 if(g.favorite)b.append(el('span','sf-star','★'));
 b.append(el('span','sf-chevron','›'));
 b.setAttribute('aria-label','Select '+g.title+(g.favorite?', favorite':''));
 b.onfocus=()=>{sanfranciscoPane='games';if(presentationId!==g.id)sanfranciscoSelect(g.id);syncSanfranciscoHints()};
 b.onclick=()=>{sanfranciscoPane='games';sanfranciscoSelect(g.id,true)};
 b.ondblclick=()=>play(g.id,b);
 b.oncontextmenu=e=>{e.preventDefault();sanfranciscoSelect(g.id);openGame(g.id,b)};
 return b;
});
function sanfranciscoDate(value){return desktopDateLabel(value)}
function syncSanfranciscoHints(){const a=$('#sf-command-activate'),b=$('#sf-command-back'),f=$('#sf-command-favorite');if(!a)return;const g=filtered.find(g=>g.id===presentationId);a.lastElementChild.textContent=sanfranciscoPane==='categories'?'Open':'Play';a.disabled=!g;$('#sf-command-edit').disabled=!g;f.disabled=!g;f.setAttribute('aria-pressed',String(!!g?.favorite));f.lastElementChild.textContent=g?.favorite?'Favorited':'Favorite';b.lastElementChild.textContent=query?'Clear search':'Categories';}
function sanfranciscoFocus(){
 const cats=$('#sanfrancisco-categories'),game=sanfranciscoList.current();
 const target=sanfranciscoPane==='categories'?cats.querySelector('.current'):game||$('#grid .show-all-matches')||cats.querySelector('.current');
 target?.focus({preventScroll:true});
 if(target&&target===game)sanfranciscoList.reveal();
 else revealCategoryItem(cats.contains(target)?cats:$('#grid'),target);
 syncSanfranciscoHints();
}
function sanfranciscoOpen(index,pane=sanfranciscoPane){const s=sections()[index];if(!s)return;sanfranciscoPane=pane;favoritesOnly=s.favorite;setGenre(s.genre,true);sanfranciscoPane=pane;sanfranciscoFocus();persist();}
function sizeSanfranciscoCover(){if(presentation!=='sanfrancisco')return;const space=$('#sanfrancisco-art'),w=Math.max(0,Math.min(space.clientWidth-4,(space.clientHeight-4)/1.5));Object.assign($('#sanfrancisco-cover').style,{width:w+'px',height:w*1.5+'px'});if($('#settings-dialog').open)updateAppearancePreview();}
function sanfranciscoPreview(){
 const index=filtered.findIndex(g=>g.id===presentationId),g=filtered[index],brand=$('#sf-brand');
 const sector=String(sectionIndex()+1).padStart(2,'0');
 brand.dataset.locator='SECTOR '+sector+(g?'  ·  TITLE '+String(index+1).padStart(3,'0'):'');
 brand.style.setProperty('--sf-depth',g?Math.ceil((index+1)*4/filtered.length)*25+'%':'0%');
 const img=$('#sanfrancisco-cover');img.hidden=!g;if(g){if(!gameImageMatches(img,g))loadGameCover(img,g);prepareIllustrations(filtered,index,0);img.alt=g.title+' cover';}else{clearIllustrations();img.removeAttribute('src');img.alt='';}$('#sf-game-title').textContent=g?.title||'No game selected';$('#sf-game-title').title=g?.title||'';$('#sf-metadata').textContent=g?((showFavoriteStatus(g)?'★ FAVORITE  ·  ':'')+'LAST PLAYED: '+sanfranciscoDate(g.lastPlayed).toUpperCase()):'';sizeSanfranciscoCover();syncSanfranciscoHints();}
function sanfranciscoSelect(id,focus=false){
 sanfranciscoList.select(id);
 sanfranciscoPreview();
 if(focus)sanfranciscoFocus();
 queueCarouselSave();
}
function renderSanfrancisco(){
 const cats=$('#sanfrancisco-categories'),list=sections(),counts=new Map();let favorites=0;for(const g of games){counts.set(g.genre,(counts.get(g.genre)||0)+1);if(g.favorite)favorites++;}
 const totals=list.map(s=>searchSummary?searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',0):s.favorite?favorites:s.genre?counts.get(s.genre)||0:games.length),signature=JSON.stringify(list.map((s,i)=>[s.label,totals[i]]));
 if(cats.dataset.signature!==signature){cats.dataset.signature=signature;cats.replaceChildren(...list.map((s,i)=>{const b=el('button','sf-category');b.style.setProperty('--pad-color',['var(--sf-peach)','var(--sf-lilac)','var(--sf-gold)'][i%3]);b.append(el('span','',s.label.replace('★ ','')),el('small','',String(totals[i])));b.title=s.label;b.classList.toggle('search-no-match',!!searchSummary&&!totals[i]);b.onfocus=()=>{sanfranciscoPane='categories';syncSanfranciscoHints()};b.onclick=()=>sanfranciscoOpen(i,'categories');return b;}));}
 [...cats.children].forEach((b,i)=>{const on=i===sectionIndex();b.classList.toggle('current',on);b.tabIndex=on?0:-1;b.setAttribute('aria-pressed',String(on));});$('#sf-section').textContent=sectionLabel().replace('★ ','');$('#sf-count').textContent=filtered.length.toLocaleString()+' TITLES';$('#sf-sort').textContent=({'az':'TITLE A–Z','za':'TITLE Z–A','recent':'RECENT','favorites':'FAVORITES FIRST'})[sort]||'TITLE A–Z';
 sanfranciscoList.render();
 sanfranciscoSelect(filtered.some(g=>g.id===presentationId)?presentationId:filtered[0]?.id);
 sanfranciscoList.reveal();
 revealCategoryItem(cats,cats.querySelector('.current'));
 $('#empty').hidden=true;$('#load').hidden=true;
}
function sanfranciscoBack(){if(query){query='';$('#search').value='';$('#search').blur();update();sanfranciscoFocus();persist();return true;}if(sanfranciscoPane==='games'){sanfranciscoPane='categories';sanfranciscoFocus();return true;}return false;}
function sanfranciscoController(action){
 if(['search','menu','apps'].includes(action))return false;
 if(document.activeElement?.matches('input,textarea,select')){if(['down','activate','back'].includes(action)){document.activeElement.blur();native?.hideKeyboard?.();sanfranciscoPane='games';sanfranciscoFocus();return true;}return false;}
 document.body.dataset.input='controller';
 const active=document.activeElement;if(action==='activate'&&active?.matches('button')&&!active.closest('#grid,#sanfrancisco-categories')){active.click();return true;}
 if(action==='back'){sanfranciscoBack();return true;}
 if(action==='left'){sanfranciscoPane='categories';sanfranciscoFocus();return true;}
 if(action==='right'||action==='activate'&&sanfranciscoPane==='categories'){sanfranciscoPane='games';sanfranciscoFocus();return true;}
 if(action==='genrePrev'||action==='genreNext'){const n=sections().length;sanfranciscoOpen((sectionIndex()+(action==='genreNext'?1:-1)+n)%n);return true;}
 if(['up','down','pageUp','pageDown'].includes(action)){
  sanfranciscoList.move(action,sanfranciscoPane==='categories'?$('#sanfrancisco-categories'):null,sanfranciscoOpen,sanfranciscoSelect,sanfranciscoFocus);
  return true;
 }
 const g=filtered.find(g=>g.id===presentationId);if(['activate','edit','favorite'].includes(action)){if(g&&(sanfranciscoPane==='games'||action==='edit'||action==='favorite')){if(action==='activate')play(g.id,sanfranciscoList.current());else if(action==='edit')editGame(g);else{toggleFavorite(g.id);sanfranciscoFocus();}}return true;}return false;
}
function initSanfrancisco(){
 const brand=el('div','sf-part');brand.id='sf-brand';brand.append(el('strong','','WAYFINDER'),el('span','','GAME LIBRARY'));$('.topbar').prepend(brand);
 const sidebar=el('nav','sf-part');sidebar.id='sf-sidebar';sidebar.setAttribute('aria-label','Game categories');const cats=el('div');cats.id='sanfrancisco-categories';sidebar.append(cats);
 const head=el('div','sf-part');head.id='sf-heading';const section=el('h1');section.id='sf-section';const count=el('span');count.id='sf-count';const order=el('button');order.id='sf-sort';order.title='Change game order';order.onclick=()=>{const modes=['az','za','recent','favorites'];sort=modes[(modes.indexOf(sort)+1)%modes.length];$('#sort').value=sort;update();refreshLayoutControls();persist()};head.append(section,count,order);
 const preview=el('section','sf-part');preview.id='sf-preview';const art=el('div');art.id='sanfrancisco-art';const image=el('img');image.id='sanfrancisco-cover';art.append(image);const title=el('h2');title.id='sf-game-title';const meta=el('p');meta.id='sf-metadata';preview.append(art,title,meta);
 const commands=el('div','sf-part');commands.id='sf-commands';for(const [key,text,action] of [['B','Categories','back'],['A','Play','activate'],['X','Edit','edit'],['★','Favorite','favorite'],['Y','Search','search']]){const b=el('button');b.id='sf-command-'+action;b.append(el('span','sf-key',key),el('span','',text));b.onclick=()=>{if(action==='activate'){if(sanfranciscoPane==='categories'){sanfranciscoPane='games';sanfranciscoFocus()}else if(presentationId)play(presentationId,sanfranciscoList.current());}else if(action==='edit'){controller('edit');}else if(action==='favorite'){if(presentationId)toggleFavorite(presentationId)}else if(action==='back')sanfranciscoBack();else controller(action)};if(action==='favorite')b.title='Toggle favorite · Select';commands.append(b);}
 $('#main').append(sidebar,head,preview,commands);new ResizeObserver(sizeSanfranciscoCover).observe(art);
}

