document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelSendaiBumper();cancelSendaiEdit()}
});
// Native button holds operate on the active library surface, never on an open dialog.
function libraryHoldsEnabled(){
 return !document.hidden&&!topDialog()&&!controllerControlsScope&&!librarySearchFocused()&&
  !document.activeElement?.matches('input,textarea,select,[contenteditable=true]');
}
// In list layouts the focused row and its artwork can be on opposite sides.
function libraryArtwork(){
 switch(presentation){
  case 'sendai':return sendaiOptions.view==='list'?$('#sendai-art'):$('#grid .presentation-selected .sendai-thumbnail');
  case 'oxford':return $('#catalogue-art');
  case 'dashboard':return boxerSelectedFrame();
  case 'monterey':return monterey.artwork();
  case 'osaka':return osaka.artwork();
  case 'flagstaff':return $('#fs-cover');
  case 'brussels':return $('#brussels-cover');
  case 'tacoma':if(tacomaPage===2)return $('#tacoma-art img');break;
  case 'hongkong':if(hongkongView==='list')return $('#hongkong-cover');break;
  case 'ithaca':case 'sedona':case 'manhattan':case 'bath':case 'atlantis':
  case 'sanfrancisco':case 'redmond':case 'paloalto':case 'cambridge':case 'ulm':
   return $('#'+presentation+'-cover');
 }
 if(isShowcase())return $('#showcase-cover');
 return $('#grid .presentation-selected img')||$('#grid .controller-selected img');
}

function categorySidebarOnLeft(){
 if(presentation==="redmond"&&xpFilm)return false;
 const artwork=libraryArtwork();
 if(artwork&&focusableControl(artwork)){
  const {left,right,top,bottom}=artwork.getBoundingClientRect();
  if(right>0&&left<innerWidth&&bottom>0&&top<innerHeight&&right>left&&bottom>top)
   return left+right>innerWidth;
 }
 const focused=document.activeElement;
 const target=presentation==='dashboard'?dashboardTarget():
  focused?.closest('#main,aside,.topbar')?focused:libraryFocusTarget(presentationId);
 const rect=target?.getBoundingClientRect();
 return !!rect&&rect.left+rect.right>innerWidth;
}

function librarySections(){
 const keyed=sections().map(s=>({...s,key:s.favorite?'favorites':s.genre?'genre:'+s.genre:'all'}));
 const recent={label:'Recently played',recent:true,key:'recent',genre:'',favorite:false};
 let list=keyed,active=sectionIndex();
 if(presentation==='osaka')return osaka.sectionsForWall(keyed);
 switch(presentation){
  case 'bend':case 'paloalto':case 'redmond':case 'atlantis':list.splice(2,0,recent);active=desktopRecent?2:active>1?active+1:active;break;
  case 'library':list.splice(2,0,recent,{key:'never',label:'Never played',genre:'',favorite:false});active=alexandria.extraKey()==='recent'?2:alexandria.extraKey()==='never'?3:active>1?active+2:active;break;
  case 'monterey':list.splice(2,0,recent);active=monterey.isMenu()?list.findIndex(s=>s.genre===monterey.state().channel):monterey.history()?2:active>1?active+1:active;break;
  case 'tokyo':list.splice(2,0,recent);active=tokyoRecent?2:active>1?active+1:active;break;
  case 'sendai':return {list:sendaiSections(),active:sendaiIndex()};
  case 'kyoto':return {list:kyotoSections(),active:kyotoIndex()};
  case 'hongkong':return {list:hongkongSections(),active:hongkongSectionIndex()};
  case 'seattle':return {list:seattleSections(),active:seattleSectionIndex()};
  case 'portland':
   list=keyed.filter(s=>!s.favorite);
   active=list.findIndex(s=>s.genre===(portlandCategory||''));break;
  case 'taipei':list.splice(2,0,recent);active=list.findIndex(s=>s.key===taipeiCategory);break;
  case 'vienna':case 'prague':{
   const rows=presentation==='vienna'?viennaShelves:pragueColumns;
   list=rows.map(row=>keyed.find(s=>s.key===row.key)).filter(Boolean);
   active=list.findIndex(s=>s.key===(presentation==='vienna'?viennaKey:pragueKey));break;
  }
  case 'ulm':case 'cambridge':case 'ithaca':case 'tacoma':{
   list.splice(2,0,recent);
   const key=presentation==='ulm'?(ulmLevel==='games'?ulmSection:ulmCategoryKey):
    presentation==='cambridge'?cambridgeSection:presentation==='ithaca'?ithacaScope:
    tacomaPage===0?'favorites':tacomaPage===1?'recent':tacomaCategory?'genre:'+tacomaCategory:'all';
   active=list.findIndex(s=>s.key===key);break;
  }
 }
 return {list,active:Math.max(0,active)};
}

function libraryOpenSection(index){
 const section=librarySections().list[index];
 if(presentation==='monterey')return monterey.open(section);
 if(presentation==='osaka')return osaka.open(section);
 if(!section)return;
 switch(presentation){
  case 'bend':bendPane='games';bendOpen(index);bendFocus();return;
  case 'paloalto':return stackOpenAt(index);
  case 'redmond':return redmondBrowser.openFolder(index,'games');
  case 'atlantis':return atlantisBrowser.openFolder(index,'games');
  case 'library':return alexandria.open(section);
  case 'tokyo':return tokyoOpen(section);
  case 'sendai':return sendaiOpen(index);
  case 'kyoto':return kyotoOpen(index);
  case 'portland':return portlandOpen(section.genre||null);
  case 'taipei':return taipeiOpen(section.key);
  case 'ulm':return ulmOpen(section.key);
  case 'cambridge':return cambridgeOpen(section.key,'games');
  case 'vienna':return viennaOpen(section.key,true);
  case 'prague':return pragueOpen(section.key,true);
  case 'ithaca':return ithacaOpen(section.key);
  case 'tacoma':
   if(section.favorite||section.recent)return tacomaPageTo(section.favorite?0:1);
   tacomaPage=2;tacomaOpenCategory(section.genre);refreshApplicableAppearanceControls();return;
  case 'dashboard':return dashboardOpen(index,'games');
  case 'seattle':seattleChooseSection(section);break;
  case 'hongkong':hongkongPane='games';hongkongOpen(index);break;
  default:
   libraryGamesPane();
   favoritesOnly=section.favorite;
   setGenre(section.genre,true);
 }
 const target=$('#grid .presentation-selected')||$('#grid .game')||libraryFocusTarget();
 if(target)controllerFocus(target,true);
 persist();
}

function libraryGamesPane(){
 switch(presentation){
  case 'redmond':redmondBrowser.state.pane='games';break;
  case 'atlantis':atlantisBrowser.state.pane='games';break;
  case 'paloalto':paloaltoPane='index';break;
  case 'abbotsford':abbotsfordPane='games';break;
  case 'sanfrancisco':sanfranciscoPane='games';break;
  case 'cambridge':cambridgePane='games';break;
  case 'bath':bathPane='games';break;
  case 'bend':bendPane='games';break;
  case 'brussels':brusselsPane='games';break;
  case 'manhattan':manhattanPane='games';break;
  case 'florence':florencePane='games';break;
  case 'rochester':rochesterPane='games';break;
  case 'sedona':sedonaPane='games';break;
  case 'hongkong':hongkongPane='games';break;
  case 'milan':case 'bellevue':showcasePane='games';break;
 }
}

// Some layouts render multiple shelves, a shuffled hand, or a directory above the game list.
function libraryShelf(){
 if(presentation==='monterey')return monterey.shelf();
 if(presentation==='osaka'&&osaka.home())return [];
 if(presentation==="paloalto"&&paloaltoPane==="tabs")return [];
 switch(presentation){
  case 'vienna':return viennaCurrent()?.items||[];
  case 'prague':return pragueCurrent()?.items||[];
  case 'portland':if(!portlandShelf)return [];break;
  case 'taipei':if(!taipeiShelf)return [];break;
  case 'ithaca':if(ithacaLevel!=='games')return [];break;
  case 'tacoma':if(tacomaDirectory())return [];break;
  case 'ulm':if(ulmLevel!=='games')return [];break;
  case 'dashboard':if(boxer.home)return boxer.games;if(dashboard.pane==='recents')return dashboard.recents;break;
  case 'copenhagen':return copenhagenIds.map(id=>filtered.find(g=>g.id===id)).filter(Boolean);
  case 'seattle':return rain.shelf();
 }
 return filtered;
}
function librarySelectedId(){
 if(presentation==='monterey')return monterey.chosen()?.id;
 if(presentation==='seattle')return presentationId;
 if(presentation==='dashboard'&&boxer.home)return boxer.id;
 if(presentation==='dashboard'&&dashboard.pane==='recents')return dashboard.recentId;
 if(presentation==='library')return currentGame()?.id||presentationId;
 return presentationId;
}
function libraryOrder(){
 if(monterey.history())return 'recent';
 if(desktopRecent)return "recent";
 if(presentation==='seattle')return rain.order();
 if(presentation==='oxford')return 'az';
 if(presentation==='sendai')return sendaiRecent?'recent':sendaiOrder();
 if((presentation==='kyoto'&&kyotoRecent||presentation==='tokyo'&&tokyoRecent)||(presentation==='hongkong'&&hongkongRecent||dawnRecent())||
    presentation==='cambridge'&&cambridgeSection==='recent'||presentation==='ulm'&&ulmSection==='recent'||
    presentation==='tacoma'&&tacomaPage===1||presentation==='ithaca'&&ithacaScope==='recent'||
    presentation==='dashboard'&&(boxer.home||dashboard.pane==='recents'))return 'recent';
 if(presentation==='copenhagen')return 'display';
 return sort;
}
function librarySelectGame(game){
 if(presentation==='monterey')return monterey.chooseGame(game);
 if(presentation==='seattle')return rain.select(game);
 const id=game.id,index=filtered.findIndex(g=>g.id===id);
 if(presentation==='dashboard'&&boxer.home)return boxerSelect(id,true);
 if(presentation==='dashboard'&&dashboard.pane==='recents'){
  dashboard.recentId=id;dashboardFocus();return;
 }
 if(index<0)return;
 libraryGamesPane();
 switch(presentation){
  case 'tokyo':return tokyoSelect(index);
  case 'vienna':return viennaSelect(id);
  case 'prague':return pragueSelect(id);
  case 'cambridge':return cambridgeSelect(id,true);
  case 'ulm':return ulmSelect(id,true);
  case 'abbotsford':return abbotsfordSelect(id,true);
  case 'redmond':return redmondSelect(id,true);
  case 'sanfrancisco':return sanfranciscoSelect(id,true);
  case 'atlantis':return atlantisSelect(id,true);
  case 'dashboard':return dashboardSelect(index);
  case 'portland':return portlandSelect(index,true);
  case 'taipei':return taipeiSelect(index,true);
  case 'ithaca':return ithacaSelect(index,true);
  case 'tacoma':tacomaSelect(index);tacomaFocus();return;
  case 'paloalto':return paloaltoSelect(index,true);
  case 'bath':return bathSelect(index);
  case 'bend':return bendSelect(index);
  case 'osaka':return osaka.select(index);
  case 'flagstaff':return flagstaff.select(index);
  case 'brussels':return brusselsSelect(index);
  case 'cannes':return cannesSelect(index);
  case 'florence':return florenceSelect(index);
  case 'hongkong':return hongkongSelect(index);
  case 'manhattan':return manhattanSelect(index);
  case 'rochester':return rochesterSelect(index);
  case 'sedona':return sedonaSelect(index);
  case 'milan':case 'bellevue':return showcaseSelect(index);
  case 'library':{
   if(presentation==='library'&&index>=visible){
    const fragment=document.createDocumentFragment();
    for(const item of filtered.slice(visible,index+1))fragment.append(libraryCard(item));
    visible=index+1;$('#grid').append(fragment);$('#load').hidden=visible>=filtered.length;
    $('#shown').textContent='Showing '+visible.toLocaleString()+' of '+filtered.length.toLocaleString()+' games';
   }
   const selector='.game[data-id="'+CSS.escape(String(id))+'"]';
   const target=$('#grid').querySelector(selector);
   if(target){controllerFocus(target,true);target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})}
   return;
  }
  default:
   stopCarouselMotion();presentationId=id;
   if(presentation==='sendai')sendaiRows();else renderPresentation();
   galleryFocus();
 }
}


function libraryDateLabel(now){
 // Compare local calendar boundaries, including days with a clock change.
 const date=new Date(now);
 const midnight=day=>new Date(date.getFullYear(),date.getMonth(),day).getTime();
 const today=midnight(date.getDate()),yesterday=midnight(date.getDate()-1);
 const week=midnight(date.getDate()-(date.getDay()+6)%7),month=midnight(1);
 return game=>{
  const time=game.lastPlayed;
  if(!(time>0))return 'Never played';
  if(time>=today)return 'Today';
  if(time>=yesterday)return 'Yesterday';
  if(time>=week)return 'This week';
  if(time>=month)return 'This month';
  return 'Older';
 };
}
function libraryJumpSections(items,order,now=Date.now()){
 // Walk the displayed shelf once. Its order already reflects sort, search and category.
 const byDate=order==='recent';
 const labelFor=byDate?libraryDateLabel(now):sendaiLetter;
 const mixed=order==='favorites'&&items.some(g=>g.favorite===true)&&items.some(g=>g.favorite!==true);
 const sections=[];
 let last;
 for(const [index,game] of items.entries()){
  const group=mixed?(game.favorite===true?'Favorites':'Non-favorites'):'';
  const label=labelFor(game);
  if(!last||last.label!==label||last.group!==group){
   last={group,label,index,count:0,id:game.id};
   sections.push(last);
  }
  last.count++;
 }
 return sections;
}

function libraryJumpStep(direction,hold){
 const items=libraryShelf(),order=libraryOrder();
 if(presentation==='copenhagen'&&items.length){
  const index=Math.max(0,items.findIndex(g=>g.id===librarySelectedId()));
  const next=Math.max(0,Math.min(items.length-1,index+direction));
  if(next!==index){librarySelectGame(items[next]);queueCarouselSave();effect('page')}
  const badge=$('#library-jump-badge');badge.classList.add('wide');badge.textContent='Card '+(next+1)+' / '+items.length;
  return;
 }
 if(!items.length)return cancelPageTrigger();
 if(hold.shelf!==items||hold.order!==order){
  hold.entries=libraryJumpSections(items,order);
  hold.shelf=items;hold.order=order;
 }
 const id=librarySelectedId();
 const index=Math.max(0,items.findIndex(game=>game.id===id));
 const current=hold.entries.findIndex(s=>index>=s.index&&index<s.index+s.count);
 if(current<0)return;
 const next=hold.entries[current+direction];
 const section=next||hold.entries[current];
 if(next){
  librarySelectGame(items[next.index]);
  queueCarouselSave();
  effect('page');
 }
 const badge=$(presentation==='kyoto'?'#kyoto-letter':presentation==='sendai'?'#sendai-letter':'#library-jump-badge');
 badge.classList.toggle('wide',!!section.group||section.label.length>1);
 badge.textContent=[section.group,section.label].filter(Boolean).join(' · ');
 if(presentation==='library')alexandria.jump(section,next?next.index:index);
 if(presentation==='bath'){
  const page=Math.floor((next?next.index:index)/8);
  badge.textContent+=' · Page '+(page+1)+' · '+items[page*8].title;
  badge.classList.add('wide');
 }
}

function libraryChoices(title,items,columns=1){
 // Describe the dialog directly. Relational selectors targeting generic divs and
 // buttons make WebView recheck unrelated library rows on every DOM change.
 $('#kyoto-index div').classList.remove('os-icons','os-pins','os-letters');
 delete $('#kyoto-index').dataset.cards;
 delete $('#kyoto-index').dataset.dawnDraw;
 $('#kyoto-index').classList.toggle('bend-club',presentation==='bend'&&title==='Video club card');
 delete $('#kyoto-index').dataset.rain;
 delete $('#kyoto-index').dataset.tacoma;
 const dialog=$('#kyoto-index'),list=dialog.querySelector('div');
 $('#kyoto-index-title').textContent=title;
 list.replaceChildren();
 list.style.gridTemplateColumns='repeat('+columns+',1fr)';
 list.dataset.columns=columns;
 let group='',row=-1,column=columns;
 for(const [label,run,section] of items){
  if(section?.group&&section.group!==group){
   group=section.group;
   list.append(el('strong','kyoto-group',group));
   column=columns;
  }
  if(column===columns){row++;column=0}
  const button=el('button','secondary',label);
  button.dataset.row=row;
  button.dataset.column=column++;
  if(section){
   button.classList.add('kyoto-jump');
   button.append(el('small','',section.count.toLocaleString()));
   button.setAttribute('aria-label',[group,label,section.count+(section.count===1?' game':' games')].filter(Boolean).join(', '));
  }
  button.onclick=()=>{hideDialog('#kyoto-index');if(presentation==='kyoto')galleryFocus();run()};
  list.append(button);
 }
 if(!items.length)return toast('No games in this shelf');
 dialog.querySelector('header button').onclick=()=>hideDialog('#kyoto-index');
 showDialog('#kyoto-index');
 controllerFocus(list.querySelector('button'),true);
}
function libraryChoiceControl(action){
 const list=$('#kyoto-index div'),buttons=[...list.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(document.activeElement);
 if(action==='back')return list.classList.contains('os-letters')?buttons[0].click():hideDialog('#kyoto-index');
 if(list.classList.contains('os-pins')&&(action==='pageUp'||action==='pageDown')){
  const commands=list.querySelectorAll('.os-command');
  if(commands.length===4)commands[action==='pageUp'?0:2].click();
  return
 }
 if(action==='activate')return document.activeElement.click();
 if(index<0)return controllerFocus(buttons[0],true);
 const active=buttons[index];
 if(action==='up'||action==='down'){
  if($('#kyoto-index').dataset.tacoma){
   const d=action==='up'?-1:1;
   const nearest=buttons.filter(b=>(Number(b.dataset.row)-Number(active.dataset.row))*d>0)
    .sort((a,b)=>d*(a.dataset.row-b.dataset.row)||Math.abs(a.dataset.column-active.dataset.column)-Math.abs(b.dataset.column-active.dataset.column))[0];
   if(nearest)controllerFocus(nearest,true);
   return
  }
  const row=Number(active.dataset.row)+(action==='up'?-1:1);
  const targets=buttons.filter(b=>Number(b.dataset.row)===row);
  if(targets.length)controllerFocus(targets[Math.min(targets.length-1,Number(active.dataset.column))],true);
 }else if(action==='left'||action==='right'){
  controllerFocus(buttons[index+(action==='left'?-1:1)]||active,true);
 }
}

function openWayfinderMenu(){
 if(presentation==='seattle'&&!topDialog())return rain.menu();
 if(topDialog())return;
 libraryChoices('Wayfinder',[
  ...(presentation==='rochester'?[rochesterViewAction()]:[]),
  ...(presentation==='sedona'?[['Player controls',sedonaPlayer]]:[]),
  ...(presentation==='bend'?[['Video club card',bendClub]]:[]),
  ['Apps',()=>$('#open-apps').click()],
  ['Add game',()=>$('#add-game').click()],
  ['Library settings',()=>$('#settings-button').click()],
  ['Category options',()=>sendaiOptionsPanel('category')]
 ]);
}

// Bind to the mark itself, including wordmarks painted by layout-specific CSS.
// This keeps each header's geometry and leaves hidden logos out of focus order.
function initWayfinderMenu(marks=document.querySelectorAll('.topbar .brand,#sf-brand,#atlantis-brand,#abbotsford-banner')){
 for(const mark of marks){
  mark.dataset.wayfinderMenu='';
  mark.tabIndex=0;
  mark.setAttribute('role','button');
  mark.setAttribute('aria-label','Wayfinder menu');
  mark.setAttribute('aria-haspopup','dialog');
  mark.title='Wayfinder menu · Apps, Add game, Library settings, Category options';
  mark.addEventListener('click',openWayfinderMenu);
  mark.addEventListener('keydown',event=>{
   if(event.key!=='Enter'&&event.key!==' ')return;
   event.preventDefault();event.stopPropagation();
   if(!event.repeat)openWayfinderMenu();
  });
 }
}
