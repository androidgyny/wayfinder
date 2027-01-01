// Durango's Home is a view of the live library. Keep personal choices out of presets.
const boxer={
 home:false,ready:false,games:[],id:null,tool:0,group:0,groups:[],timer:0,
 read(){try{return JSON.parse(localStorage.getItem('durango-home')||'{}')||{}}catch{return {}}},
 save(){try{localStorage.setItem('durango-home',JSON.stringify(this.prefs))}catch{toast('Unable to save Home choices')}}
};
boxer.prefs=boxer.read();
const boxerOptions={
 startup:['Start on',{home:'Home',library:'My library',last:'Last view'}],
 colors:['Background',{...skyEffects,...waveEffects,fixed:'Classic charcoal',custom:'Use Wayfinder wallpaper'}],
 animation:['Background animation',{off:'Off',subtle:'Subtle',standard:'Standard',expressive:'Expressive'}],
 source:['Background color',{green:'Xbox green',scheme:'Color scheme',accent:'Personal accent',cover:'Selected game'}],
 brightness:['Background brightness',{normal:'100%',dim:'65%',soft:'85%',bright:'120%',vivid:'140%'}],
 fit:['Fit complete library rows',{on:'On',off:'Off'}],
 dots:['Library game menu button',{touch:'Touch only',off:'Hidden',always:'Always'}],
 motion:['Interface motion',{on:'On',off:'Off'}],

 accent:['Accent',{green:'Xbox green',mint:'Emerald',cyan:'Aqua',blue:'Blue',purple:'Violet',pink:'Magenta',amber:'Amber',white:'White',custom:'Custom'}],
 immersive:['Immersive mode',{on:'On',off:'Off'}],
 hints:['Controller hints',{always:'Always',auto:'Hide after inactivity'}],
 tiles:['Home games',{auto:'Automatic',five:'5',seven:'7',nine:'9'}],
 sidebar:['Library sidebar',{off:'Hidden',on:'Visible'}],
 captions:['Game titles',{off:'Selected only',on:'Always visible'}]
};
function boxerSettings(group){
 for(const [key,[label,values]] of Object.entries(boxerOptions)){
  const row=el('div','settings-row'),select=el('select'),name=el('label','',label);
  name.htmlFor=select.id='bx-option-'+key;
  for(const [val,text] of Object.entries(values))select.add(new Option(text,val));
  select.onchange=()=>setDashboardOptions({...dashboardOptions,[key]:select.value});
  row.append(name,select);group.append(row);
 }
 const row=el('div','settings-row'),color=el('input'),label=el('label','','Custom accent');
 color.type='color';label.htmlFor=color.id='dashboard-custom';color.onchange=()=>setDashboardOptions({...dashboardOptions,custom:color.value,accent:'custom'});
 row.append(label,color);group.append(row);
 const edit=el('button','secondary','Customize Home shortcuts');edit.type='button';edit.onclick=boxerCustomize;group.append(edit);
}
function boxerApply(v,previous){
 if(v?.colors==='living'||v?.colors==='cover')v={...v,source:v.colors==='cover'?'cover':'green',animation:v.colors==='cover'?'off':'standard',colors:'orbit'};
 else if(v?.colors==='orbit'&&!v.animation)v={...v,animation:'off'};
 for(const [key,[,values]] of Object.entries(boxerOptions)){
  const val=Object.hasOwn(values,v?.[key])?v[key]:({startup:'library',colors:'fixed',animation:'standard',sidebar:'on',captions:'on',immersive:'off'}[key]||Object.keys(values)[0]);
  dashboardOptions[key]=val;
  const field=$('#bx-option-'+key);if(field)field.value=val;
 }
 dashboardOptions.custom=/^#[a-f0-9]{6}$/i.test(v?.custom)?v.custom:'#91ff99';
 if($('#dashboard-custom'))$('#dashboard-custom').value=dashboardOptions.custom;
 const body=document.body;
 for(const k of ['colors','captions','sidebar','immersive','hints','dots','motion','fit'])if(previous?.[k]!==dashboardOptions[k])body.dataset['boxer'+k[0].toUpperCase()+k.slice(1)]=dashboardOptions[k];
 body.style.setProperty('--bx-accent',({green:'#91ff99',mint:'#44e79b',cyan:'#77edff',blue:'#72baff',purple:'#bc9cff',pink:'#ff86e6',amber:'#ffc75b',white:'#ffffff'})[dashboardOptions.accent]||dashboardOptions.custom);
 body.style.setProperty('--bx-brightness',({normal:1,dim:.65,soft:.85,bright:1.2,vivid:1.4})[dashboardOptions.brightness]);
 const useImage=!!wallpaperKey(dashboardOptions.colors);
 body.dataset.boxerColors=useImage?'custom':dashboardOptions.colors;
 const wallpaper=!useImage&&!['fixed','custom'].includes(dashboardOptions.colors);
 for(const key of ['animation','source','brightness','fit']){
  const row=$('#bx-option-'+key)?.closest('.settings-row');
  if(row)row.hidden=key==='fit'?dashboardOptions.density==='showcase':key==='brightness'?useImage||dashboardOptions.colors==='custom':!wallpaper;
 }
 if(presentation==='dashboard'&&(previous?.colors!==dashboardOptions.colors||previous?.dots!==dashboardOptions.dots)){
  refreshApplicableAppearanceControls();syncCustomBackground();
 }
 durangoSky.sync();
 if(presentation==='dashboard'&&$('#sendai-time'))sendaiClock();
}
function boxerSetHome(on){
 const changed=boxer.home!==on;
 boxer.home=on;
 if(changed&&!restoring)durangoMotionIn(on?$('#bx-home'):$('#main'),'view');
 if(document.body.dataset.boxerHome!==String(on))document.body.dataset.boxerHome=String(on);
 dashboard.pane=on?'home':'games';
 if(!window.appearanceAudition&&boxer.prefs.home!==on){boxer.prefs.home=on;boxer.save()}
}
function boxerView(on){
 if(on&&query){query='';$('#search').value='';update()}
 $('#search').blur();document.body.classList.remove('search-focused');
 boxerSetHome(on);renderDashboard();
 if(!on&&filtered.length)dashboardSelect(Math.max(0,filtered.findIndex(g=>g.id===presentationId)),false);
 dashboardFocus();persist();
}
function boxerBtn(label,action,cls=''){
 const button=el('button',cls);button.type='button';button.title=label;button.setAttribute('aria-label',label);button.onclick=action;return button;
}
function initBoxer(){
 const nav=el('nav','dashboard-part');nav.id='bx-tools';nav.setAttribute('aria-label','Quick access');
 const defs=[
 ['Home','M3 10 12 3 21 10V21H15V14H9V21H3Z',()=>boxerView(true)],
 ['My library','M3 4V20M8 4V20M13 5L18 3 23 19 18 21Z',()=>boxerView(false)],
 ['Apps','M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',()=>openApps()],
 ['Search','M16 16L22 22M18 10A8 8 0 1 0 2 10A8 8 0 1 0 18 10',()=>controller('search')],
 ['Settings','M10 2H14L15 5 17 6 20 5 22 9 20 11V13L22 15 20 19 17 18 15 19 14 22H10L9 19 7 18 4 19 2 15 4 13V11L2 9 4 5 7 6 9 5ZM15.5 12A3.5 3.5 0 1 0 8.5 12A3.5 3.5 0 1 0 15.5 12',()=>$('#settings-button').click()]
 ];
 defs.forEach(([name,path,action],i)=>{
  const b=boxerBtn(name,action);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';b.append(el('span','',name));
  b.onfocus=()=>{dashboard.pane='tools';boxer.tool=i;boxerPane()};nav.append(b);
 });
 $('.topbar').append(nav);
 const light=el('div','dashboard-part');light.id='bx-light';light.setAttribute('aria-hidden','true');document.body.prepend(light);
 const home=el('section','dashboard-part');home.id='bx-home';
 for(const tag of ['title','games','groups']){const n=el('div');n.id='bx-'+tag;home.append(n)}
 $('#main').append(home);
 const manage=boxerBtn('Customize Home shortcuts',boxerCustomize);manage.id='bx-manage';manage.textContent='Customize';home.append(manage);
 const cat=$('#dashboard-categories');cat.after($('#dashboard-sort'));
 $('#dashboard-hints').querySelectorAll('button span')[2].textContent='Edit · Hold for options';
 const hint=$('#dashboard-hints');
 hint.addEventListener('click',e=>{
  if(hint.classList.contains('bx-idle')){e.preventDefault();e.stopImmediatePropagation();boxerHints(true)}
 },true);
 hint.addEventListener('focusin',()=>boxerHints(true));
 document.addEventListener('pointerdown',e=>{
  if(presentation==='dashboard'&&e.target.closest('#bx-home')&&!e.target.closest('button'))boxerHints(true);
 });

 const sync=()=>{if(presentation!=='dashboard'){boxer.ready=false;boxer.home=false;clearTimeout(boxer.timer);clearTimeout(boxer.tint);hint.classList.remove('bx-idle')}};
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-presentation']});
 durangoInit();boxerApply(dashboardOptions);
}
function boxerHints(wake=false){
 const hints=$('#dashboard-hints');clearTimeout(boxer.timer);
 if(wake||dashboardOptions.hints!=='auto')hints.classList.remove('bx-idle');
 if(dashboardOptions.hints==='auto')boxer.timer=setTimeout(()=>hints.classList.add('bx-idle'),5500);
}
function boxerPane(){
 const hints=$('#dashboard-hints');
 if(document.body.dataset.dashboardPane!==dashboard.pane)document.body.dataset.dashboardPane=dashboard.pane;
 if(hints.dataset.pane===dashboard.pane)return;
 hints.dataset.pane=dashboard.pane;
 const pane=dashboard.pane,groups=pane==='groups',playing=['games','home','recents'].includes(pane);
 const buttons=$('#dashboard-hints').children;
 buttons[0].querySelector('span').textContent=playing?'Play':'Open';
 buttons[2].querySelector('span').textContent=groups?'Shortcut options':pane==='categories'?'Category options':'Edit · Hold for options';
 buttons[2].hidden=!(playing||groups||pane==='categories');
 buttons[5].hidden=!playing;
}
function boxerTarget(){
 if(dashboard.pane==='tools')return $('#bx-tools').children[boxer.tool];
 if(dashboard.pane==='groups')return $('#bx-groups').children[boxer.group]||$('#bx-manage');
 if(boxer.home)return $('#bx-games .chosen')||$('#bx-games button')||$('#bx-groups button');
}
function boxerShortcutData(){
 const sectionsByKey=new Map(librarySections().list.map(s=>[s.key,{...s,count:0,art:[],items:[]}]));
 function add(group,g){
  if(!group)return;
  group.count++;
  group.items.push(g);
 }
 for(const g of games){add(sectionsByKey.get('genre:'+g.genre),g);if(g.favorite)add(sectionsByKey.get('favorites'),g)}
 const all=sectionsByKey.get('all');all.count=games.length;all.label='My library';
 const ranked=[...sectionsByKey.values()].filter(s=>s.genre&&s.count).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label));
 const defaults=['favorites',...ranked.map(s=>s.key)].filter(k=>sectionsByKey.get(k)?.count).slice(0,3);
 const keys=Array.isArray(boxer.prefs.groups)?boxer.prefs.groups:defaults;
 boxer.available=sectionsByKey;
 boxer.groups=[all,...keys.map(k=>sectionsByKey.get(k)).filter(s=>s?.count)];for(const group of boxer.groups)durangoArt(group);
}
function boxerRename(from,to){
 for(const map of [boxer.prefs.art,boxer.prefs.manual])if(map?.['genre:'+from]){map['genre:'+to]=map['genre:'+from];delete map['genre:'+from];boxer.save()}
 if(!Array.isArray(boxer.prefs.groups))return;
 boxer.prefs.groups=[...new Set(boxer.prefs.groups.map(k=>k==='genre:'+from?'genre:'+to:k))];boxer.save();
}
function boxerArt(src){
 const img=el('img');img.alt='';img.draggable=false;img.src=src;img.onerror=()=>{img.hidden=true};return img;
}
function boxerRenderGroups(){
 boxerShortcutData();
 const row=$('#bx-groups');
 const sig=JSON.stringify(boxer.groups.map(s=>[s.key,s.count,s.art]));
 if(row.dataset.sig===sig)return;
 row.dataset.sig=sig;row.classList.toggle('many-groups',boxer.groups.length>=5);
 row.replaceChildren(...boxer.groups.map((s,i)=>{
  const label=s.label.replace(/^★ /,'');
  const b=boxerBtn(label,()=>dashboardOpen(librarySections().list.findIndex(t=>t.key===s.key),'games'));
  b.onfocus=()=>{boxer.group=i;dashboard.pane='groups';boxerPane()};
  durangoTile(b,s);
  b.oncontextmenu=e=>{e.preventDefault();durangoShortcutMenu(i)};
  return b;
 }));
}
function boxerSelect(id,focus=false){
 const row=$('#bx-games'),game=boxer.games.find(g=>g.id===id);
 if(!game)return;
 boxer.id=id;const btn=[...row.children].find(b=>b.dataset.id===id);
 if(!btn?.classList.contains('chosen')){row.querySelector('.chosen')?.classList.remove('chosen');btn?.classList.add('chosen');durangoMotionIn(btn,'focus')}
 const title=$('#bx-title');title.replaceChildren(el('strong','',game.title+(game.favorite?' ★':'')),el('small','',game.genre||''));
 if(focus){dashboard.pane='home';dashboardFocus()}
 if(btn&&!focus)revealCategoryItem(row,btn,true);
 boxerTint();
}
function boxerRender(){
 if(!boxer.ready){
  boxer.ready=true;boxerSetHome(!query&&(dashboardOptions.startup==='home'||dashboardOptions.startup==='last'&&boxer.prefs.home===true));boxerHints(true);
 }
 if(query&&boxer.home)boxerSetHome(false);
 [...$('#bx-tools').children].forEach((b,i)=>b.setAttribute('aria-current',String(i===(boxer.home?0:1))));
 if(!boxer.home)return;
 const row=$('#bx-games'),prefs=boxer.prefs;
 const pins=(prefs.pins||[]).map(id=>games.find(g=>g.id===id)).filter(Boolean);
 let pool=games.filter(g=>g.lastPlayed>0&&g.lastPlayed!==(prefs.removed||{})[g.id]).sort((a,b)=>b.lastPlayed-a.lastPlayed);
 if(!pool.length)pool=games.filter(g=>g.favorite&&!Object.hasOwn(prefs.removed||{},g.id));
 if(!pool.length)pool=games.filter(g=>!Object.hasOwn(prefs.removed||{},g.id));
 boxer.games=[...new Set([...pins,...pool])].slice(0,20);
 row.style.setProperty('--tiles',({five:5,seven:7,nine:9})[dashboardOptions.tiles]||'var(--auto)');
 const sig=JSON.stringify(boxer.games.map(g=>[g.id,g.title,pins.includes(g)]));
 if(row.dataset.sig!==sig||boxer.games.some((g,i)=>row.children[i]?.querySelector('img')?.getAttribute('src')!==(g.image||undefined))){
  row.dataset.sig=sig;
  row.replaceChildren(...boxer.games.map(g=>{
   const button=boxerBtn(g.title,()=>{if(topDialog())return;boxerSelect(g.id);play(g.id,button)});
   button.dataset.id=g.id;button.append(el('span','',g.title));
   if(g.image)button.append(boxerArt(g.image));
   if(pins.includes(g)){button.classList.add('pinned');button.setAttribute('aria-label',g.title+', pinned')}
   button.onfocus=()=>{dashboard.pane='home';boxerPane();if(boxer.id!==g.id)boxerSelect(g.id)};
   button.oncontextmenu=e=>{e.preventDefault();boxerSelect(g.id,true);sendaiOptionsPanel('game')};
   return button;
  }));
 }
 if(!boxer.games.length)boxer.id=null;
 if(boxer.games.length)boxerSelect(boxer.games.find(g=>g.id===boxer.id)?.id||boxer.games[0].id);
 else{
  $('#bx-title').textContent=games.length?'My library':'Start your library';
  const add=boxerBtn(games.length?'Restore recent games':'Add game',()=>{if(!games.length)return $('#add-game').click();delete prefs.removed;boxer.save();renderDashboard()});
  add.textContent=add.title;row.replaceChildren(add);
 }
 boxerRenderGroups();boxerPane();
}
function boxerSelectedFrame(){
 if(boxer.home)return $('#bx-games .chosen');
 if(dashboard.pane==='recents')return [...$('#dashboard-recents').children].find(b=>b.dataset.id===dashboard.recentId);
 return $('#grid .presentation-selected .cover');
}
function boxerTint(){
 clearTimeout(boxer.tint);
 if(presentation!=='dashboard'||(dashboardOptions.source!=='cover'&&!coverGlow))return;
 const active=()=>boxerSelectedFrame()?.querySelector('img');
 const img=active();
 if(!img)return;
 const apply=()=>{
  if(img!==active()||presentation!=='dashboard')return;
  const tone=coverColor(img)||'31,103,82';
  if(coverGlow)$('#bx-games').style.setProperty('--cover-glow-rgb',tone);
  if(dashboardOptions.source==='cover')durangoSky.tint(tone.split(','));
 };
 boxer.tint=setTimeout(()=>{if(!img.complete)img.addEventListener('load',apply,{once:true});else apply()},200);
}
function boxerActions(add,g){
 const prefs=boxer.prefs,pins=(prefs.pins||[]).filter(id=>games.some(item=>item.id===id));
 const pinned=pins.includes(g.id);
 const update=()=>{boxer.save();renderDashboard();dashboardFocus()};
 add(pinned?'Unpin from Home':'Pin to Home',()=>{
  if(!pinned&&pins.length>=3)return toast('Unpin a game first. Home holds three pins.');
  prefs.pins=pinned?pins.filter(id=>id!==g.id):[...pins,g.id];
  if(!pinned&&prefs.removed)delete prefs.removed[g.id];update();
 });
 if(boxer.home&&!pinned)add('Remove from Home',()=>{(prefs.removed??={})[g.id]=g.lastPlayed||0;update()});
 if(g.genre){
  boxerShortcutData();
  const keys=boxer.groups.slice(1).map(s=>s.key),key='genre:'+g.genre;
  add(keys.includes(key)?'Remove category shortcut':'Pin category to Home',()=>{
   prefs.groups=keys.includes(key)?keys.filter(k=>k!==key):[key,...keys];update();
  },g.genre);
 }
 add('Customize Home',boxerCustomize);
}
function boxerControl(action){
 const active=document.activeElement;

 if(action==='search'){if(boxer.home)boxerView(false);return false}
 if(action==='menu'||action==='apps'||active?.matches('input,textarea,select'))return false;
 if(action==='genreNext'||action==='genrePrev'){
  const n=sections().length;
  dashboardOpen((sectionIndex()+(action==='genreNext'?1:-1)+n)%n,'games');return true;
 }
 const focusTool=i=>controllerFocus($('#bx-tools').children[i]);
 if(dashboard.pane==='tools'){
  if(action==='left'||action==='right')focusTool((boxer.tool+(action==='left'?4:1))%5);
  if(action==='activate')$('#bx-tools').children[boxer.tool].click();
  if(action==='down'||action==='back'){dashboard.pane=boxer.home?'home':'categories';dashboardFocus()}
  return true;
 }
 if(!boxer.home){
  if(dashboard.pane==='categories'&&action==='edit'){sendaiOptionsPanel('category');return true}
  if(dashboard.pane==='categories'&&action==='up'){focusTool(1);return true}
  if(action==='left'&&dashboardOptions.sidebar==='off'&&(
   dashboard.pane==='games'&&filtered.findIndex(g=>g.id===presentationId)%dashboard.columns===0||
   dashboard.pane==='categories'&&sectionIndex()===0)){sendaiOverview();return true}
  return false;
 }
 if(action==='back')return false;
 if(dashboard.pane==='groups'){
  if(action==='up'){dashboard.pane='home';dashboardFocus()}
  if(action==='left'||action==='right'||action==='down'){
   boxer.group=action==='down'?boxer.groups.length:Math.max(0,Math.min(boxer.groups.length,boxer.group+(action==='left'?-1:1)));dashboardFocus();
  }
  if(action==='activate')boxerTarget().click();
  if(action==='edit')durangoShortcutMenu();
  return true;
 }
 const game=boxer.games.find(g=>g.id===boxer.id);
 if(action==='up')focusTool(0);
 else if(action==='down'){dashboard.pane='groups';boxer.group=durangoNearest();dashboardFocus()}
 else if(action==='activate')boxerTarget()?.click();
 else if(game&&action==='edit')editGame(game);
 else if(game&&action==='favorite'){toggleFavorite(game.id);dashboardFocus()}
 else if(game){
  const row=$('#bx-games'),page=Math.max(1,Math.round(row.clientWidth/(row.firstElementChild.offsetWidth+15)));
  const step={left:-1,right:1,pageUp:-page,pageDown:page}[action];
  if(step)boxerSelect(boxer.games[Math.max(0,Math.min(boxer.games.length-1,boxer.games.indexOf(game)+step))].id,true);
 }
 return true;
}

// The Library draws its selection around the whole card, outside the cover.
function boxerPreviewShell(cover,frame){
 const game=cover.closest('.game'),title=game.querySelector('.game-title');
 if(!game.offsetWidth)return;
 const cs=getComputedStyle(game),shell=el('div');shell.id='bx-preview-shell';shell.setAttribute('aria-hidden','true');
 const scale=Math.min(102/game.offsetWidth,153/game.offsetHeight);
 const geometry={left:(102-game.offsetWidth*scale)/2+'px',transform:'scale('+scale+')',transformOrigin:'top left'};
 Object.assign(frame.style,geometry);
 Object.assign(shell.style,geometry,{position:'absolute',top:'0',width:game.offsetWidth+'px',height:game.offsetHeight+'px',background:cs.background,borderRadius:cs.borderRadius,outline:cs.outline,outlineOffset:cs.outlineOffset,boxShadow:cs.boxShadow,color:cs.color});
 if(title?.offsetHeight){
  const label=el('div','',title.textContent),style=getComputedStyle(title);
  Object.assign(label.style,{position:'absolute',bottom:'0',width:'100%',padding:style.padding,font:style.font,color:style.color,lineHeight:style.lineHeight,textAlign:style.textAlign,overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'});
  shell.append(label);
 }
 frame.before(shell);
}
