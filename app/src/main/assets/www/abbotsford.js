// ANSI directory: normal library filters and history, with text rows and real cover details.
let abbotsfordPane='games',abbotsfordRows;
let terminalPalette='ansi';
const terminalPalettes={ansi:'ANSI Classic',green:'Green Screen',amber:'Amber Terminal',ice:'Ice Blue',paper:'Paper Terminal',grayscale:'Grayscale'};
function setTerminalPalette(value,save=true){
 terminalPalette=Object.prototype.hasOwnProperty.call(terminalPalettes,value)?value:'ansi';
 document.body.dataset.terminalPalette=terminalPalette;$('#terminal-palette').value=terminalPalette;
 if(presentation==='abbotsford'){updateBackgroundPalette();syncSystemBarColor();}
 if(save)persist();
}
function abbotsfordSections(){return sections().map(s=>({...s,label:s.favorite?'Favorites':s.label,count:searchSectionCount(s.favorite?'favorites':s.genre?'genre:'+s.genre:'all',s.favorite?games.filter(g=>g.favorite).length:s.genre?counts[s.genre]:games.length)}));}
function abbotsfordFrame(label){
 const frame=el('div','bbs-frame');frame.dataset.label=label;frame.setAttribute('aria-hidden','true');
 for(const edge of ['top','bottom','left','right'])frame.append(el('span','bbs-edge bbs-'+edge));return frame;
}
function renderAnsi(bytes,art){
 // The bundled screen uses only SGR color changes, CR/LF and these CP437 cells.
 const glyphs={176:'░',177:'▒',178:'▓',219:'█',220:'▄',223:'▀',249:'∙',250:'·'};
 const text=Array.from(bytes,b=>glyphs[b]||String.fromCharCode(b)).join('').replaceAll('\r','');
 let fg=7,bg=0,bold=false;
 const colors=['var(--bbs-banner)','var(--bbs-coral)','var(--text)','var(--bbs-coral)','var(--sky-ink)','var(--sky-ridge)','var(--accent)','var(--text)','var(--muted)','var(--bbs-coral)','var(--text)','var(--bbs-gold)','var(--sky-star)','var(--bbs-pink)','var(--accent)','var(--text)'];
 art.replaceChildren();
 for(const chunk of text.split(/(\x1b\[[\d;]*m)/)){
  if(!chunk)continue;
  if(chunk.startsWith('\x1b[')){
   for(const n of chunk.slice(2,-1).split(';').map(Number)){
    if(n===0){fg=7;bg=0;bold=false}
    else if(n===1)bold=true;
    else if(n>=30&&n<=37)fg=n-30;
    else if(n>=40&&n<=47)bg=n-40;
   }
  }else{
   const span=el('span','',chunk);span.style.color=colors[fg+(bold?8:0)];span.style.backgroundColor=colors[bg];art.append(span);
  }
 }
}
function abbotsfordIndex(){
 const order=libraryOrder(),sections=libraryJumpSections(filtered,order);
 if(sections.length)libraryChoices('Board index',sections.map(s=>[s.label,()=>librarySelectGame(filtered[s.index]),s]),order==='recent'?1:6);
}
function abbotsfordStatus(){
 const cats=abbotsfordPane==='categories',i=filtered.findIndex(g=>g.id===presentationId),g=filtered[i];
 const status=$('#abbotsford-status');
 if(!status.firstChild)status.append(el('span'),el('span','bbs-summary'),el('small'));
 const [position,title,info]=status.children;
 position.hidden=cats;
 setLabelText(position,(i+1)+' / '+filtered.length.toLocaleString());
 setLabelText(title,cats?$('#abbotsford-categories .current .bbs-name')?.textContent||'Directory':g?.title||'No titles in this section');
 setLabelText(info,cats?'→ Browse titles':!g?'':g.lastPlayed?'Last played '+desktopDateLabel(g.lastPlayed):'Not played yet');

 for(const b of document.querySelectorAll('#abbotsford-footer [data-game-action]'))b.disabled=cats||!g;
 const open=$('#abbotsford-footer .bbs-key-details').parentElement;
 open.lastChild.textContent=cats?' Open':' Options';open.disabled=!filtered.length&&!$('#grid .show-all-matches');
}
function sizeAbbotsford(){
 if(presentation!=='abbotsford')return;
 for(const frame of document.querySelectorAll('.bbs-frame')){
  if(!frame.clientWidth||!frame.clientHeight)continue;
  let probe=frame.querySelector('.bbs-probe');if(!probe){probe=el('span','bbs-probe','M');frame.append(probe)}
  const cell=probe.getBoundingClientRect();if(!cell.width||!cell.height)continue;
  const cols=Math.max(4,Math.floor(frame.clientWidth/cell.width)),rows=Math.max(2,Math.floor(frame.clientHeight/cell.height));
  const signature=[frame.clientWidth,frame.clientHeight,cell.width,cell.height].join(':');
  const resized=frame.dataset.size!==signature;
  if(!resized&&frame.dataset.drawn===frame.dataset.label)continue;
  frame.dataset.drawn=frame.dataset.label;
  frame.dataset.size=signature;
  const label='[ '+frame.dataset.label+' ]',heading=label.length<=cols-4?'═'+label:'═'.repeat(cols-2);
  setLabelText(frame.querySelector('.bbs-top'),'╔'+heading+'═'.repeat(Math.max(0,cols-2-heading.length))+'╗');
  if(!resized)continue;
  setLabelText(frame.querySelector('.bbs-bottom'),'╚'+'═'.repeat(cols-2)+'╝');
  for(const side of ['left','right'])frame.querySelector('.bbs-'+side).textContent=Array(rows-2).fill('║').join('\n');
  // Center the whole character grid, including any fractional-cell remainder.
  const x=(frame.clientWidth-cols*cell.width)/2,y=(frame.clientHeight-rows*cell.height)/2;
  frame.style.setProperty('--bbs-edge-x',x+'px');frame.style.setProperty('--bbs-edge-y',y+'px');
  frame.style.setProperty('--bbs-edge-right',(x+(cols-1)*cell.width)+'px');frame.style.setProperty('--bbs-edge-bottom',(y+(rows-1)*cell.height)+'px');
 }
}
function abbotsfordFocus(){
 const target=abbotsfordPane==='categories'?$('#abbotsford-categories .current'):abbotsfordRows.current()||$('#grid .show-all-matches');
 const next=target||$('#abbotsford-categories .current');if(!target)abbotsfordPane='categories';
 document.body.dataset.abbotsfordPane=abbotsfordPane;next?.focus({preventScroll:true});abbotsfordStatus();revealCategoryItem(next?.closest('#grid,#abbotsford-categories'),next,abbotsfordPane==='categories'&&innerWidth<=520);
}
function abbotsfordSelect(id,focus=false){
 abbotsfordRows.select(id);
 if(!focus)abbotsfordStatus();
 document.body.dataset.abbotsfordPane=abbotsfordPane;if(focus)abbotsfordFocus();queueCarouselSave();
}
function abbotsfordOpenSection(index,focus=true){const section=abbotsfordSections()[index];if(!section)return;favoritesOnly=section.favorite;setGenre(section.genre,true);if(focus)abbotsfordFocus();queueCarouselSave();}
function renderAbbotsford(){
 const cats=$('#abbotsford-categories'),list=abbotsfordSections(),signature=JSON.stringify(list);
 if(cats.dataset.signature!==signature){cats.dataset.signature=signature;cats.replaceChildren(...list.map((s,i)=>{const b=el('button','bbs-category');b.append(el('span','bbs-cursor','>'),el('span','bbs-name',s.label),el('small','',s.count.toLocaleString()));b.onclick=()=>{abbotsfordPane='categories';abbotsfordOpenSection(i)};b.onfocus=()=>{abbotsfordPane='categories';document.body.dataset.abbotsfordPane=abbotsfordPane;abbotsfordStatus();};return b;}));}
 const activeIndex=sectionIndex();
 for(const [i,b] of [...cats.children].entries()){const current=i===activeIndex;b.classList.toggle('current',current);b.classList.toggle('search-no-match',!!query&&!list[i].count);b.setAttribute('aria-pressed',String(current));b.tabIndex=current?0:-1;}
 $('#abbotsford-list-frame').dataset.label=(favoritesOnly?'Favorites':genre||'All games').toUpperCase();
 abbotsfordRows.render();
 abbotsfordSelect(filtered.find(g=>g.id===presentationId)?.id||filtered[0]?.id||null);
 abbotsfordRows.reveal();revealCategoryItem(cats,cats.querySelector('.current'),innerWidth<=520);
 $('#empty').hidden=true;$('#load').hidden=true;sizeAbbotsford();
}
function abbotsfordBack(){
 if(document.activeElement===$('#search')){$('#search').blur();native?.hideKeyboard?.();}
 if(query){query='';$('#search').value='';update();abbotsfordFocus();persist();return true;}
 if(abbotsfordPane==='games'){abbotsfordPane='categories';abbotsfordFocus();return true;}
 if(genre||favoritesOnly){abbotsfordOpenSection(0);return true;}return false;
}
function abbotsfordController(action){
 const active=document.activeElement;
 if(active?.matches('input,textarea,select')){if(action==='down'||action==='activate'){active.blur();native?.hideKeyboard?.();abbotsfordPane='games';abbotsfordFocus();return true;}return false;}
 if(action==='search'||action==='menu'||action==='apps')return false;
 // Top bar and footer buttons keep ordinary controller activation and geometric navigation.
 const inDirectory=active?.closest('#abbotsford-categories,#grid')||active===document.body;
 if(!inDirectory&&!['genrePrev','genreNext','pageUp','pageDown'].includes(action))return false;
 document.body.dataset.input='controller';
 if(action==='back'){abbotsfordBack();return true;}
 if(action==='left'){abbotsfordPane='categories';abbotsfordFocus();return true;}
 if(action==='right'&&abbotsfordPane==='games'){abbotsfordIndex();return true;}
 if(action==='right'||action==='activate'&&abbotsfordPane==='categories'){abbotsfordPane='games';abbotsfordFocus();return true;}
 if(action==='genrePrev'||action==='genreNext'){const list=abbotsfordSections();abbotsfordOpenSection((sectionIndex()+(action==='genreNext'?1:-1)+list.length)%list.length);effect('page');return true;}
 if(['up','down','pageUp','pageDown'].includes(action)){
  const categories=abbotsfordPane==='categories',panel=categories?$('#abbotsford-categories'):$('#grid'),items=categories?abbotsfordSections():filtered;
  const index=categories?sectionIndex():Math.max(0,filtered.findIndex(g=>g.id===presentationId)),row=panel.querySelector('button'),step=action.startsWith('page')?Math.max(1,Math.floor(panel.clientHeight/(row?.offsetHeight||36))-1):1;
  const next=Math.max(0,Math.min(items.length-1,index+(action==='up'||action==='pageUp'?-step:step)));
  if(items.length&&next!==index){if(categories)abbotsfordOpenSection(next);else abbotsfordSelect(items[next].id,true);effect(action.startsWith('page')?'page':'move');}return true;
 }
 if(action==='activate'){if(active?.matches('.show-all-matches'))active.click();else if(presentationId)openGame(presentationId,abbotsfordRows.current());return true;}
 if(['edit','favorite'].includes(action)){if(abbotsfordPane==='games'){const g=filtered.find(g=>g.id===presentationId);if(g){if(action==='edit')editGame(g);else toggleFavorite(g.id);}}return true;}return false;
}
function initAbbotsford(){
 abbotsfordRows=desktopGameList('abbotsford',null,(g,i)=>{
  const b=el('button','game bbs-row');b.dataset.id=g.id;b.tabIndex=-1;
  b.append(el('span','bbs-cursor','>'),el('span','num',String(i+1).padStart(Math.max(3,String(filtered.length).length),'0')),el('span','game-title',g.title));syncFavoriteCard(b,g);
  if(!genre&&g.genre)b.append(el('span','bbs-genre',g.genre));
  b.setAttribute('aria-label','Options for '+g.title+(g.favorite?' · Favorite':''));
  b.onfocus=()=>{abbotsfordPane='games';if(presentationId!==g.id)abbotsfordSelect(g.id);else abbotsfordStatus();document.body.dataset.abbotsfordPane=abbotsfordPane};
  b.onclick=()=>{abbotsfordPane='games';abbotsfordSelect(g.id);openGame(g.id,b)};
  b.oncontextmenu=e=>{e.preventDefault();b.click()};
  return b
 },'bbs-empty');
 const paletteSelect=el('select');paletteSelect.id='terminal-palette';paletteSelect.setAttribute('aria-label','Terminal palette');
 for(const [value,label] of Object.entries(terminalPalettes))paletteSelect.add(new Option(label,value));
 const paletteRow=el('div','settings-row'),copy=el('div');copy.append(el('h3','','Terminal palette'),el('p','','Coordinated colors for aBBotSford.'));paletteRow.append(copy,paletteSelect);
 $('#palette').closest('.settings-row').before(paletteRow);paletteSelect.onchange=()=>{setTerminalPalette(paletteSelect.value);effect('select')};
 const banner=el('header');banner.id='abbotsford-banner';
 const art=el('pre','ansi-art');art.setAttribute('aria-label','Wayfinder');art.setAttribute('role','img');
 banner.append(art,el('strong','bbs-small-logo','░▒▓ WAYFINDER ▓▒░'));
 $('.topbar').before(banner);
 let started=false;
 new ResizeObserver(()=>{
  if(!banner.clientWidth)return;
  art.style.transform='scale('+banner.clientWidth/1056+','+banner.clientHeight/96+')';
  if(started||location.protocol==='file:')return;
  started=true;
  if(native?.terminalBanner){
   const data=native.terminalBanner();
   if(data)renderAnsi(Uint8Array.from(atob(data),ch=>ch.charCodeAt(0)),art);
   return;
  }
  fetch('wayfinder.ans').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
   .then(bytes=>{renderAnsi(new Uint8Array(bytes),art);if(presentation==='abbotsford')layoutPreview()}).catch(()=>{art.replaceChildren()});
 }).observe(banner);
 const directory=el('section');directory.id='abbotsford-directory';const cats=el('nav');cats.id='abbotsford-categories';cats.setAttribute('aria-label','Categories');directory.append(abbotsfordFrame('DIRECTORY'),cats);
 const frame=abbotsfordFrame('ALL GAMES');frame.id='abbotsford-list-frame';const status=el('div');status.id='abbotsford-status';
 const footer=el('nav');footer.id='abbotsford-footer';footer.setAttribute('aria-label','Library controls');
 for(const [letter,label,action] of [['A','Options','details'],['B','Back','back'],['X','Edit','edit'],['Y','Search','search'],['★','Favorite','favorite'],['→','Index','index']]){const b=el('button');b.append(el('span','bbs-key bbs-key-'+action,'['+letter+']'),document.createTextNode(' '+label));if(['index','edit','favorite'].includes(action))b.dataset.gameAction=action;b.onclick=()=>{if(action==='index')abbotsfordIndex();else if(action==='details'&&abbotsfordPane==='categories'){abbotsfordPane='games';abbotsfordFocus()}else if(action==='details'&&presentationId)openGame(presentationId,abbotsfordRows.current());else if(action==='favorite')toggleFavorite(presentationId);else if(action==='edit'){const g=filtered.find(g=>g.id===presentationId);if(g)editGame(g);}else if(action==='back')nativeBack();else if(action==='search')controller('search');};footer.append(b);}
 footer.append(el('span','bbs-page-hints','LB/RB Category · LT/RT Page'));
 $('#main').append(directory,frame,status,footer);
 const observer=new ResizeObserver(()=>{sizeAbbotsford();if(presentation==='abbotsford')revealCategoryItem(cats,cats.querySelector('.current'),innerWidth<=520)});for(const n of [directory,frame])observer.observe(n);
 document.fonts.ready.then(sizeAbbotsford);
}
