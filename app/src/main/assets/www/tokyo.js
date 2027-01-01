// Tokyo uses the shared game list, artwork, controller and modal commands.
const tokyoMarkup=`<header><div class="tk-nav"><button aria-label="Wayfinder menu" class="w">W</button><div class="line"></div><button class="tk-shelf"></button><button class="tk-sort"></button></div>
<div class="tk-status"><button aria-label="Find a game" class="tk-search"></button><button aria-label="Settings" class="tk-settings"></button><i class="line"></i>
</div></header>
<section class="tk-rail" aria-label="Game covers"></section>
<section class="tk-info"><div class="tk-genre"></div><h1></h1><div class="facts"></div><div class="tk-actions"><button class="tk-play"></button><button class="tk-more" aria-label="Options"></button></div></section>
<footer><div class="tk-cluster">
<button class="hint"><kbd>L1</kbd><kbd>R1</kbd>Categories</button>
<button class="hint"><kbd>LT</kbd><kbd>RT</kbd>Jump</button>
<button class="hint"><kbd class="round">X</kbd>Hold for options</button>
</div><div class="indicator"><span class="tk-index"></span><div class="track"><div class="tk-position"></div></div><span class="tk-total"></span></div></footer>
<section class="tk-deck" hidden><h3></h3><div class="tk-cards"></div></section><button class="tk-down"></button>`;

const tokyoFields={
 arrangement:['Cover arrangement',{marquee:'Marquee',horizon:'Horizon'}],
 enlargement:['Selected cover',{normal:'Standard',small:'Compact',large:'Large'}],
 ring:['Focus ring',{steady:'Steady',pulse:'Pulse'}],
 motion:['Transitions',{standard:'Standard',quick:'Quick',slow:'Gentle',off:'Off'}],
 hints:['Controller hints',{always:'Always',auto:'Auto-hide',off:'Hidden'}],
 discover:['Discover',{on:'On',off:'Off'}],
 immersive:['Immersive mode',{on:'On',off:'Off'}]
};
const afterglowFields={
 source:['Afterglow color',{art:'Selected game',scheme:'Color scheme',fixed:'Fixed color'}],
 fixed:['Fixed color','#3565d2'],
 intensity:['Afterglow intensity',{normal:'Standard',soft:'Subtle',high:'Vivid'}]
};
function tokyoValues(fields,value){
 const out={};
 for(const [key,[,options]] of Object.entries(fields)){
  const input=value?.[key];
  out[key]=typeof options==='string'?(/^#[0-9a-f]{6}$/i.test(input)?input:options):
   Object.hasOwn(options,input)?input:Object.keys(options)[0];
 }
 return out;
}
let tokyoOptions=tokyoValues(tokyoFields),afterglowOptions=tokyoValues(afterglowFields),tokyoRecent=false;
const tokyo={screen:null,idle:0,index:0};
const tk=selector=>tokyo.screen.querySelector(selector);
const tkIcon=content=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+content+'</svg>';
const tkPath=d=>tkIcon('<path d="'+d+'"/>');
const tkArrow=tkPath('M5 9l7 7 7-7');
function setTokyoOptions(value,lights){
 tokyoOptions=tokyoValues(tokyoFields,value);
 afterglowOptions=tokyoValues(afterglowFields,lights);
 for(const [group,options] of [['tokyo',tokyoOptions],['afterglow',afterglowOptions]]){
  for(const [key,v] of Object.entries(options))$('#'+group+'-'+key).value=v;
 }
 $('#afterglow-fixed').closest('label').hidden=afterglowOptions.source!=='fixed';
 if(presentation==='tokyo')sendaiClock();
}
function initTokyo(){
 for(const [name,fields] of [['tokyo',tokyoFields],['afterglow',afterglowFields]]){
  for(const [key,[label,options]] of Object.entries(fields)){
   const row=el('label','settings-row'),control=el(typeof options==='string'?'input':'select');
   control.id=name+'-'+key;
   if(typeof options==='string')control.type='color';
   else for(const [v,text] of Object.entries(options))control.add(new Option(text,v));
   row.append(el('span','',label),control);$('#'+name+'-options').append(row);
   control.onchange=()=>{
    (name==='tokyo'?tokyoOptions:afterglowOptions)[key]=control.value;
    setTokyoOptions(tokyoOptions,afterglowOptions);
    if(presentation==='tokyo')renderTokyo();
    syncCustomBackground();updateAppearancePreview();persist();
   };
  }
 }
 for(const id of ['backdrop','taipei-gridBackdrop']){
  const select=$('#'+id);
  select.add(new Option('Afterglow','afterglow'),select.querySelector('[value=custom]'));
 }
 new ResizeObserver(tokyoSize).observe($('#grid'));

 window.addEventListener('resize',tokyoSize);
 document.addEventListener('visibilitychange',tokyoPause);
 const observer=new MutationObserver(tokyoPause);
 for(const d of document.querySelectorAll('dialog'))observer.observe(d,{attributeFilter:['open']});
}
function tokyoPause(){
 if(presentation==='tokyo'&&tokyo.screen)tokyo.screen.classList.toggle('paused',document.hidden||!!topDialog());

}
function tokyoLeave(){
 if(tokyo.screen) $('.topbar').append($('#sendai-status'));
 tokyo.screen=null;tokyoRecent=false;clearTimeout(tokyo.idle);

}
function tokyoSize(){
 if(!tokyo.screen?.isConnected)return;
 const grid=$('#grid'),height=grid.clientHeight;
 const scale=Math.min(grid.clientWidth/1440,height/810);
 tokyo.screen.style.setProperty('--tk-scale',scale||1);

}
function tokyoWake(){
 if(!tokyo.screen)return;
 clearTimeout(tokyo.idle);
 tokyo.screen.classList.toggle('quiet',tokyoOptions.hints==='off');
 if(tokyoOptions.hints==='auto')tokyo.idle=setTimeout(()=>tokyo.screen?.classList.add('quiet'),3800);
}
function tokyoMount(){
 const root=tokyo.screen=el('div','tk-screen');
 root.innerHTML=tokyoMarkup;
 // Keep focus styling local. Global :has(:focus) invalidation stalls D-pad repeats.
 for(const group of root.querySelectorAll('header,.tk-actions')){
  group.addEventListener('focusin',()=>root.classList.add('tk-control-focus'));
  group.addEventListener('focusout',e=>{if(!group.contains(e.relatedTarget))root.classList.remove('tk-control-focus');});
 }
 tk('.tk-status').append($('#sendai-status'));
 tk('.tk-search').innerHTML=tkIcon('<circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/>');
 tk('.tk-settings').innerHTML=tkIcon('<circle cx="12" cy="12" r="3.2"/><path d="M10 2h4l.7 2.2 2 .9 2.2-1 2 2-1 2.2.9 2L23 11v3l-2.3.7-.9 2 1 2.2-2 2-2.2-1-2 .9L14 23h-4l-.7-2.2-2-.9-2.2 1-2-2 1-2.2-.9-2L1 14v-3l2.2-.7.9-2-1-2.2 2-2 2.2 1 2-.9Z"/>');
 tk('.tk-play').innerHTML=tkPath('M5 2.8q0-1 1-.5l16 9.2q1 .5 0 1L6 21.7q-1 .5-1-.5Z')+'Play';
 tk('.tk-more').innerHTML=tkIcon([5,12,19].map(x=>'<circle cx="'+x+'" cy="12" r="1.65"/>').join(''));
 initWayfinderMenu([tk('.w')]);
 tk('.tk-settings').onclick=()=>controller('menu');
 tk('.tk-search').onclick=()=>controller('search');
 tk('.tk-shelf').onclick=sendaiOverview;
 tk('.tk-sort').onclick=kyotoSort;
 tk('.tk-play').onclick=()=>play(presentationId,tk('.tk-play'));
 tk('.tk-more').onclick=()=>sendaiOptionsPanel('game');
 tk('.tk-down').onclick=()=>tokyoDiscover(tk('.tk-deck').hidden);
 const hints=root.querySelectorAll('.hint');
 hints[0].onclick=sendaiOverview;
 hints[1].onclick=()=>libraryChoices('Jump to',libraryJumpSections(filtered,libraryOrder()).map(s=>[s.label,()=>tokyoSelect(s.index),s]),libraryOrder()==='recent'?1:6);
 hints[2].onclick=tk('.tk-more').onclick;
 root.append(el('div','tk-empty'));
 let start=null,suppress=0;
 root.onpointerdown=e=>{tokyoWake();if(e.isPrimary)start=[e.clientX,e.clientY]};
 root.onpointercancel=()=>start=null;
 root.onpointerup=e=>{
  if(!start||topDialog())return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))<32)return;
  suppress=performance.now()+350;
  if(Math.abs(dx)>Math.abs(dy))return;
  else if(!tk('.tk-down').hidden)tokyoDiscover(dy<0);
 };
 root.addEventListener('click',e=>{if(e.detail&&performance.now()<suppress){e.stopImmediatePropagation();e.preventDefault()}},true);
 $('#grid').replaceChildren(root);
 tokyoSize();tokyoPause();
}
function tokyoOpen(section){
 tokyoRecent=!!section.recent;
 favoritesOnly=!!section.favorite;
 setGenre(section.genre||'',true);
 refreshApplicableAppearanceControls();tokyoFocus();persist();
}
function tokyoFocus(){
 controllerFocus(tk('.sel')||$('#grid .show-all-matches')||tk('.tk-shelf'),true);
}
function tokyoSelect(index){
 if(!filtered.length)return;
 const i=Math.min(filtered.length-1,Math.max(0,index));
 if(i!==tokyo.index)effect('move');
 presentationId=filtered[i].id;
 tokyoPaint(i);
 tokyoFocus();queueCarouselSave();
}
function renderTokyo(){
 if(!tokyo.screen?.isConnected)tokyoMount();
 tokyoSize();
 $('#load').hidden=$('#empty').hidden=true;
 const o=tokyoOptions,root=tokyo.screen;
 root.classList.toggle('compact',o.arrangement==='horizon');
 root.classList.toggle('pulse',o.ring==='pulse'&&o.motion!=='off');
 root.style.setProperty('--tk-speed',({standard:220,quick:135,slow:340,off:0})[o.motion]+'ms');
 const label=tokyoRecent?'Recently played':sectionLabel().replace(/^★ /,'');
 tk('.tk-shelf').innerHTML=tkArrow;
 tk('.tk-shelf').prepend(el('span','',label));
 tk('.tk-shelf').title=label;
 tk('.tk-sort').textContent=tokyoRecent?'Newest first':$('#sort').selectedOptions[0]?.text;
 tk('.tk-sort').disabled=tokyoRecent;
 tk('.tk-sort').hidden=!!query;
 tk('.tk-empty').hidden=!!filtered.length||!!query;
 tk('.tk-empty').textContent=tokyoRecent?'No games played yet':favoritesOnly?'No favorites yet':'No games in this category';
 for(const s of ['.tk-info','.indicator','.tk-cluster .hint:nth-child(2)','.tk-cluster .hint:nth-child(3)'])tk(s).hidden=!filtered.length;
 tokyoPaint(Math.max(0,filtered.findIndex(g=>g.id===presentationId)));
 sendaiClock(true);
}
function tokyoPaint(index){
 const root=tokyo.screen,rail=tk('.tk-rail'),game=filtered[index];
 tokyo.index=index;presentationId=game?.id||null;controllerGameId=presentationId;
 tokyoWake();tokyoDiscover(false,false);
 if(!game){rail.replaceChildren();queueCoverGlow();return}
 const compact=tokyoOptions.arrangement==='horizon';
 const width=(compact?{small:114,normal:134,large:150}:{small:246,normal:292,large:330})[tokyoOptions.enlargement];
 const sm=compact?100:92,gap=compact?18:17,anchor=compact?142:140;
 tk('.tk-info').style.setProperty('--tk-start',anchor+width+42+'px');
 const cache=new Map([...rail.children].map(n=>[n.dataset.id,n]));
 for(let j=Math.max(0,index-1);j<Math.min(filtered.length,index+13);j++){
  const offset=j-index,g=filtered[j];
  const x=offset<0?anchor-sm-gap-10:offset>0?anchor+width+28+(sm+gap)*(offset-1):anchor;
  if(x>=1440)break;
  let tile=cache.get(String(g.id));
  if(!tile){
   tile=el('button','game card');tile.dataset.id=g.id;
   const cover=el('div','cover'),img=el('img');
   img.alt='';img.decoding='async';img.draggable=false;
   img.onerror=()=>{
    img.hidden=true;
    if(!cover.querySelector('.tk-missing'))cover.append(el('span','tk-missing',tile.getAttribute('aria-label')));
   };
   cover.append(img);tile.append(cover);rail.append(tile);
   tile.oncontextmenu=e=>{e.preventDefault();tokyoSelect(tile.tkIndex);sendaiOptionsPanel('game')};
   tile.onclick=()=>tile.classList.contains('sel')?play(tile.dataset.id,tile):tokyoSelect(tile.tkIndex);
  }else cache.delete(String(g.id));
  const img=tile.querySelector('img');
  if(img.getAttribute('src')!==g.image){img.hidden=false;img.nextElementSibling?.remove();img.src=g.image||'';}
  tile.tkIndex=j;tile.tabIndex=offset?-1:0;
  tile.setAttribute('aria-label',g.title);
  tile.classList.toggle('sel',!offset);tile.classList.toggle('presentation-selected',!offset);
  tile.style.left=x+'px';tile.style.width=(offset?sm:width)+'px';tile.style.opacity=offset<0?.4:x+sm>1440?.25:offset?.89:1;
 }
 for(const n of cache.values())n.remove();
 const genreLabel=tk('.tk-genre');
 genreLabel.replaceChildren();
 if(game.favorite&&!favoritesOnly)genreLabel.innerHTML=tkPath('M12 1l3.3 7.2 7.7 1-5.6 5.5 1.5 7.8-6.9-3.8-6.9 3.8 1.5-7.8L1 9.2l7.7-1Z');
 if(game.genre&&game.genre!==genre)genreLabel.append(el('span','',game.genre));
 const title=tk('h1');title.textContent=game.title;
 // Avoid a forced layout on each repeated D-pad step for ordinary short names.
 const length=game.title.length;
 let size=compact?74:70;
 title.style.fontSize=size+'px';
 if((length>11||typography!=='clean')&&title.scrollHeight>size*1.23){
  size=50;title.style.fontSize='50px';
  while(size>34&&title.scrollHeight>size*2.25){size-=4;title.style.fontSize=size+'px'}
 }
 tk('.facts').textContent=game.lastPlayed?'Last played '+new Date(game.lastPlayed).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}):'Not played yet';
 tk('.tk-index').textContent=String(index+1).padStart(2,'0');
 tk('.tk-total').textContent=String(filtered.length).padStart(2,'0');
 tk('.tk-position').style.width=100*(index+1)/filtered.length+'%';
 queueCoverGlow();
}


function tokyoDiscover(open,focus=true){
 const root=tokyo.screen,cards=tk('.tk-cards'),deck=tk('.tk-deck'),down=tk('.tk-down');
 const wasOpen=!deck.hidden;
 down.hidden=tokyoOptions.discover==='off'||filtered.length<2;
 open=open&&!down.hidden;
 root.classList.toggle('discover',open);
 deck.hidden=!open;
 if(!down.firstChild||open!==wasOpen)down.innerHTML=tkArrow+(open?'Return':'Discover');
 if(wasOpen||open)cards.replaceChildren();
 if(open!==wasOpen&&!durangoMotion.matches&&tokyoOptions.motion!=='off'){
  const duration=({standard:300,quick:145,slow:405})[tokyoOptions.motion];
  const surface=open?deck:tk('.tk-info');
  surface.getAnimations().forEach(a=>a.cancel());
  surface.animate([{transform:'translateY(32px)',opacity:0},{transform:'none',opacity:1}],{duration,easing:'ease-out'});
 }
 if(!open){if(focus)tokyoFocus();return}
 const others=filtered.filter(g=>g.id!==presentationId);
 const recent=others.reduce((best,g)=>g.lastPlayed>(best?.lastPlayed||0)?g:best,null);
 const pick=pool=>pool[Math.floor(Math.random()*pool.length)];
 const fresh=pick(others.filter(g=>!g.lastPlayed));
 const random=pick(others.filter(g=>g!==recent&&g!==fresh));
 tk('.tk-deck h3').textContent='More from '+tk('.tk-shelf').title;
 for(const [label,g] of [['Recently played',recent],['Not played yet',fresh],['Random pick',random]]){
  if(!g)continue;
  const b=el('button'),img=el('img'),caption=el('span');
  img.alt='';img.src=g.image;
  caption.append(el('small','',label),document.createTextNode(g.title));
  b.append(img,caption);b.onclick=()=>librarySelectGame(g);
  b.onfocus=()=>{for(const c of cards.children)c.classList.toggle('active',b===c)};
  cards.append(b);
 }
 controllerFocus(cards.firstElementChild,true);
}
function tokyoBack(){
 if(!tk('.tk-deck').hidden){tokyoDiscover(false);return true}
 if(document.activeElement?.closest('.tk-actions,.tk-screen header,.tk-screen footer')&&filtered.length){
  tokyoFocus();return true;
 }
 return galleryBack();
}
function tokyoControl(action){
 if(!tokyo.screen)return false;
 tokyoWake();
 if(action==='genreNext'||action==='genrePrev'){
  const {active,list}=librarySections();
  effect('page');tokyoOpen(list[(active+list.length+(action==='genreNext'?1:-1))%list.length]);return true;
 }
 if(librarySearchFocused())return false;
 if(query&&action==='up'&&tk('.tk-deck').hidden&&!document.activeElement.closest('.tk-actions')){controller('search');return true;}
 if(document.activeElement?.matches('.show-all-matches')&&action==='activate')return false;
 if(action==='back'){nativeBack();return true}
 const node=document.activeElement;
 if(!['up','down','left','right','pageDown','pageUp','activate'].includes(action))return false;
 const inDeck=!tk('.tk-deck').hidden;
 const group=inDeck?tk('.tk-cards'):node?.closest('.tk-actions,.tk-screen header,.tk-screen footer');
 if(action==='activate'){
  if(node===tk('.tk-down'))node.click();
  else if(group&&group.contains(node))node.click();
  else if(inDeck)tk('.tk-cards button').click();
  else if(filtered.length)play(presentationId,tk('.sel'));
  else if($('#grid .show-all-matches'))$('#grid .show-all-matches').click();
  else sendaiOverview();
 }else if(action==='pageUp'||action==='pageDown'){
  tokyoSelect(tokyo.index+(action==='pageUp'?-8:8));
 }else if(action==='up'){
  if(inDeck)tokyoDiscover(false);
  else if(group&&group!==tk('header')&&filtered.length)tokyoFocus();
  else controllerFocus(tk('.tk-shelf'));
 }else if(action==='down'){
  if(group===tk('header'))tokyoFocus();
  else if(!inDeck&&filtered.length){
   if(group===tk('.tk-actions'))tokyoDiscover(true);
   else controllerFocus(tk('.tk-play'));
  }
 }else{
  const delta=action==='left'?-1:1;
  if(group){
   const buttons=[...group.querySelectorAll('button')].filter(focusableControl);
   controllerFocus(buttons[Math.max(0,Math.min(buttons.length-1,buttons.indexOf(node)+delta))]);
  }else tokyoSelect(tokyo.index+delta);
 }
 return true;
}

// Reuse the real geometry in Appearance. Never clone the library or live controls.
// Two stationary gradients crossfade only when the settled cover changes.
const afterglow={host:null,key:'',index:0};
function syncAfterglow(active,category,grid){
 $('#afterglow-options').hidden=category!=='afterglow'&&grid!=='afterglow';
 if(active==='afterglow'&&!afterglow.host){
  const host=afterglow.host=el('div','afterglow');
  host.setAttribute('aria-hidden','true');
  const stars=el('canvas');stars.width=1440;stars.height=810;
  const ctx=stars.getContext('2d');
  let seed=671;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let n=0;n<430;n++){
   const x=rnd()*1440,y=rnd()*810,r=.25+rnd()**5*1.7;
   ctx.fillStyle='rgba(235,251,255,'+(.06+.53*rnd())+')';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  host.append(el('div'),el('div'),stars);$('#custom-backdrop').after(host);
 }
 if(afterglow.host)afterglow.host.hidden=active!=='afterglow';
 if(!$('#afterglow-options').hidden)syncAfterglowColor();
}
function syncAfterglowColor(){
 if($('#afterglow-options').hidden||document.hidden)return;
 const style=getComputedStyle(document.body),opts=afterglowOptions;
 const hex=opts.source==='fixed'?opts.fixed:style.getPropertyValue('--accent').trim();
 const art=opts.source==='art'&&(libraryArtwork()||$('#grid .game img'));
 const img=art?.matches?.('img')?art:art?.querySelector?.('img');
 const color=img&&coverColor(img);
 const rgb=color?color.split(',').map(Number):opts.source==='art'?[45,107,194]:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const [r,g,b]=rgb,max=Math.max(...rgb),d=max-Math.min(...rgb);
 const h=d>12?Math.round(((max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)+6)%6*60):212;
 const j=h>=50&&h<=235?h+52:h-35;
 const intensity=({normal:1,soft:.55,high:1.3})[opts.intensity];
 const key=[h,intensity,opts.source,hex].join();
 const value='radial-gradient(ellipse 63% 102% at 12% 72%,hsl('+h+' 62% 38% / '+Math.min(1,.84*intensity)+'),transparent 73%),radial-gradient(ellipse 64% 68% at 94% 28%,hsl('+j+' 66% 40% / '+.65*intensity+'),transparent 77%),linear-gradient(138deg,hsl('+j+' 47% 15%),#101a32 53%,#091021)';
 const host=afterglow.host;
 if(host){
  host.style.setProperty('--fade',presentation==='tokyo'?({off:0,quick:260,standard:500,slow:750})[tokyoOptions.motion]+'ms':'500ms');
  if(afterglow.key!==key){
   const old=host.children[afterglow.index],next=host.children[afterglow.index^=1];
   next.style.background=value;old.classList.remove('on');next.classList.add('on');afterglow.key=key;
  }
 }
 document.body.style.setProperty('--afterglow-preview',value);
}
