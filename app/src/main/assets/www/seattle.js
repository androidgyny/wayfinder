// Seattle: one launcher, three surfaces. Numeric tile offsets are frame-local.
// Persist game IDs and category names, never indices into the Android library.
const rainFields={
 immersive:['Immersive mode',{on:'On',off:'Off'}],
 start:['Home shelf',{0:'Categories',1:'Favorites',2:'Discover'}],
 favorites:['Favorites shelf',{on:'Show',off:'Hide'}],
 discover:['Discover shelf',{on:'Show',off:'Hide'}],
 density:['Library covers per row',{8:'8',9:'9',10:'10'}],
 color:['Adaptive color',{normal:'Normal',subtle:'Subtle',strong:'Strong',off:'Off'}],
 motion:['Transitions',{normal:'Standard',fast:'Quick',off:'Off'}],
 launch:['A on a game',{page:'Game page',direct:'Direct play'}]
};
const rainDefaults={immersive:'on',start:'0',favorites:'on',discover:'on',density:'8',color:'normal',motion:'normal',launch:'page'};
let rainOptions={...rainDefaults};
function rainShelfChoices(){
 return Object.entries(rainFields.start[1]).filter(([i])=>i==='0'||rainOptions[i==='1'?'favorites':'discover']==='on');
}
function setRainOptions(value){
 for(const [k,[,choices]] of Object.entries(rainFields)){
  const v=String(value?.[k]);
  rainOptions[k]=Object.hasOwn(choices,v)?v:rainDefaults[k];
  const c=$('#rain-'+k);if(c)c.value=rainOptions[k];
 }
 const choices=rainShelfChoices(),start=$('#rain-start');
 if(!choices.some(([v])=>v===rainOptions.start))rainOptions.start='0';
 if(start){
  start.replaceChildren(...choices.map(([v,label])=>new Option(label,v)));
  start.value=rainOptions.start;
  start.closest('.settings-row').hidden=choices.length===1;
 }
}
const rain=(()=>{
 let state,history=[],memory=new Map(),stored=null,personal={pins:[],art:[]};
 let art=[],byId=new Map(),all=[],recent=[],played=[],favs=[],discovery=[],sortedGenres=[],groups=new Map(),pool=[],shelfTitle='';
 let density,quick,epoch=0,paintKey='',seed=0,backTimer,backVersion=0,lastPick,blockUntil=0;
 const favorites=()=>favs,inGenre=g=>groups.get(g)||[];
 const tabs=['Categories','Favorites','Discover'];
 const enabled=i=>i===0||i===1&&rainOptions.favorites==='on'||i===2&&rainOptions.discover==='on';
 const sep='<span class="sep">·</span>';
 const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
 const recentDate=g=>g.lastPlayed>0?'Last played '+date.format(g.lastPlayed):'Not played yet';
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const clamp=(v,n)=>Math.max(0,Math.min(n-1,v||0));
 const root=()=>$('#grid .rc');
 const selectedNode=()=>$('#grid .rc .on');
 function homeState(){return {page:'home',row:0,index:0,tab:+rainOptions.start,j:0}}
 function libraryState(tab=0,name=''){return {page:'library',tab,genre:name,index:0,top:0}}
 function currentScope(){
  if(query)return libraryState(favoritesOnly?1:genre?3:0,genre);
  if(!seattleBrowse&&!favoritesOnly&&!genre)return homeState();
  return libraryState(favoritesOnly?1:genre?3:0,genre)
 }
 function scope(s){return JSON.stringify([s.page,s.page==='library'?s.tab:null,s.genre||'',s.query||''])}
 function save(){
  return {personal,state,history:history.slice(-12),places:[...memory].slice(-60)}
 }
 function restore(data){
  stored=data?.state||null;history=Array.isArray(data?.history)?data.history.slice(-12):[];
  memory=new Map((data?.places||[]).filter?.(p=>Array.isArray(p)&&p.length===2)||[]);
  if(Array.isArray(data?.personal?.pins)&&Array.isArray(data.personal.art))personal=data.personal;
 }
 let nextPageImages=[],pagePrep=0;
 function primePage(direction){
  cancelAnimationFrame(pagePrep);
  pagePrep=requestAnimationFrame(()=>{
   if(presentation!=='seattle'||!state||state.page!=='library'||directory()||topDialog()||document.hidden)return;
   const {cols,rows,start,list}=libGrid(),length=cols*rows;
   const offset=Math.max(0,start+direction*length);
   nextPageImages=list.slice(offset,offset+length).flatMap(i=>{
    const src=art[i]?.image;
    if(!src)return [];
    const img=new Image();img.fetchPriority='low';img.decoding='async';img.src=src;return [img]
   })
  })
 }
 function leave(){cancelAnimationFrame(pagePrep);nextPageImages=[];drag=null;state=null;history=[];paintKey='';clearTimeout(backTimer);backVersion++;cancelMotion()}
 function remember(){
  if(state&&!state.query&&state.page!=='detail'){
   const key=scope(state);memory.delete(key);memory.set(key,{...state,up:false});
  }
 }
 function indexGames(){
  epoch++;paintKey='';
  art=games;groups=new Map();byId=new Map();played=[];favs=[];all=[];
  for(let i=0;i<art.length;i++){
   const g=art[i];byId.set(g.id,i);all.push(i);
   if(!groups.has(g.genre))groups.set(g.genre,[]);
   groups.get(g.genre).push(i);
   if(g.favorite)favs.push(i);
   if(g.lastPlayed>0)played.push(i);
  }
  played.sort((a,b)=>art[b].lastPlayed-art[a].lastPlayed);
  sortedGenres=[...new Set([...personal.pins.filter(g=>groups.has(g)),...genres.filter(g=>groups.has(g))])];
  recent=(played.length?played:favs.length?favs:all).slice(0,12);
  shelfTitle=played.length?'Recent Games':favs.length?'Favorites':'Your Games';
  // Round robin across genres in each tier. Shuffle ties without letting a
  // giant genre occupy every slot or changing the order on each keypress.
  discovery=[];
  if(rainOptions.discover==='on'){
   const rank=i=>{let x=seed;for(const c of String(art[i].id))x=Math.imul(31,x)+c.charCodeAt(0)|0;return Math.imul(x^(x>>>16),0x45d9f3b)>>>0};
   const buckets=sortedGenres.map(name=>inGenre(name).map(i=>({i,rank:rank(i),time:art[i].lastPlayed||0})).sort((a,b)=>a.time-b.time||a.rank-b.rank));
   const now=Date.now();
   for(const cutoff of [1,now-30*864e5,Infinity]){
    const tier=buckets.map(b=>b.filter(v=>v.time<cutoff));
    for(let n=0;discovery.length<48;n++){
     let added=false;
     for(let k=0;k<tier.length&&discovery.length<48;k++){
      const v=tier[(k+seed)%tier.length][n];
      if(v){discovery.push(v.i);added=true}
     }
     if(!added)break;
    }
    for(let k=0;k<buckets.length;k++)buckets[k]=buckets[k].filter(v=>v.time>=cutoff);
    if(discovery.length>=48)break;
   }
  }
  pool=filtered.map(g=>byId.get(g.id)).filter(i=>i!=null);
 }
 function directory(){return state.page==='library'&&state.tab===3&&!state.genre&&!query}
 function libraryItems(){return directory()?sortedGenres:state.tab===2&&!query?played:pool}
 function lower(){return state.tab===0?sortedGenres:state.tab===1?favs:discovery}
 function related(id){
  const near=inGenre(art[id].genre).filter(i=>i!==id);
  return near.length?near:recent.filter(i=>i!==id)
 }
 function activeList(){
  if(!state)return [];
  if(state.page==='library')return directory()?[]:libraryItems();
  if(state.page==='detail')return state.row?related(state.id):[state.id,...related(state.id)];
  return state.row?(state.tab?lower():[]):recent
 }
 function currentId(){
  if(state.page==='detail')return state.row?related(state.id)[state.j]:state.id;
  if(directory()||state.page==='home'&&state.row&&!state.tab)return null;
  if(state.page==='library')return libraryItems()[state.index];
  return state.row?lower()[state.j]:recent[state.index]
 }
 function reconcile(){
  const s=state;
  if(s.page==='detail'){
   s.id=byId.get(s.game);
   if(s.id==null){state=history.pop()||currentScope();return reconcile()}
   if(!related(s.id).length)s.row=0;
  }
  if(s.page==='home'){
   if(!enabled(s.tab))s.tab=0;
   s.index=clamp(recent.includes(byId.get(s.lead))?recent.indexOf(byId.get(s.lead)):s.index,recent.length)
  }
  const a=directory()?sortedGenres:s.page==='home'&&s.row?lower():activeList();
  const slot=s.row?'j':'index';
  if(s.page!=='detail'||s.row){
   const pos=a.indexOf(directory()||s.page==='home'&&s.row&&!s.tab?s.category:byId.get(s.chosen));
   s[slot]=clamp(pos>=0?pos:s[slot],a.length);
  }
  if(s.page==='home'&&s.row&&!a.length)s.row=0;
 }
 function updateSelection(){
  const s=state;
  const id=art[currentId()]?.id||null;
  s.chosen=presentationId=controllerGameId=id;
  if(s.page==='home')s.lead=art[recent[s.index]]?.id;
  if(directory()||s.page==='home'&&s.row&&!s.tab)s.category=sortedGenres[s.row?s.j:s.index];
 }

const icons={
 search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5.2 5.2"/>',
 library:'<path d="M3 3v18M7 3v18M11 3v18M15 4l5 16"/>',
 home:'<path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
 right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
 heart:'<path d="M12 21 3.8 12C-2 5.3 6.8-.5 12 6c5.2-6.5 14-.7 8.2 6Z"/>',
 star:'<path d="m12 2 3.1 6.55 7 1-5 4.9 1.2 7L12 18l-6.3 3.45 1.2-7-5-4.9 7-1Z"/>',
 battery:'<rect x="1.3" y="5" width="27" height="14" rx="2"/><path d="M31 10v4"/><rect x="4" y="7.7" width="18" height="8.6" rx=".8" fill="currentColor" stroke="none"/>',
 more:'<g fill="currentColor"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></g>',
 play:'<path fill="currentColor" d="M6 3v18l14-9Z"/>',
 tune:'<path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
 sort:'<path d="M3 5h18M3 11h12M3 17h7"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="3"/><path stroke-width="3" d="M8 8h.1m4 4h.1m4 4h.1"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
};
const ico=n=>'<svg aria-hidden="true" class="'+(n==='battery'?n:'')+'" viewBox="0 0 '+(n==='battery'?33:24)+' 24">'+icons[n]+'</svg>';
const img=i=>'<img draggable="false" alt="" data-art="'+i+'">';
function btn(cmd,label,cls='',title=''){return '<button class="'+cls+'" data-cmd="'+cmd+'" '+(title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':'')+'>'+label+'</button>'}
const cover=(i,cmd,on=false,cls='')=>btn(cmd,img(i),'rc-art '+(on?'on ':'')+cls,art[i].title);
const hint=(k,s,c,cls='')=>btn(c,'<kbd class="'+cls+'">'+k+'</kbd>'+s,'hint');
function footer(){
 const home=state.page==='home',detail=state.page==='detail',cat=home&&state.row&&state.tab===0||state.page==='library'&&state.tab===3&&!state.genre;
 let a=!games.length?'Add game':state.up?'Library':detail&&!state.row?['Play','Favorite','Options'][state.index]:cat?'Browse':quick?'Play':'Select';
 return '<footer>'+hint('WAYFINDER','Menu','menu','menu')+hint(ico('more'),'Quick access','quick','wide')+
 '<div class="spacer"></div>'+(cat?'':hint('X','Hold for options','options'))+hint('Y','Search','search')+(!home||state.row?hint('B','Back','back'):'')+hint('A',a,'enter')+'</footer>';
}
const tones=['#174456','#4d3055','#334465','#406151','#633f32','#234669','#383a59','#1f5956'];
function groupArt(name){
 const ids=inGenre(name),pinned=personal.art.find(pair=>pair[0]===name)?.[1]||[];
 return [...new Set([...pinned.map(id=>byId.get(id)).filter(i=>ids.includes(i)),ids[0],ids[Math.floor(ids.length/2)],ids.at(-1)])].slice(0,3);
}
// Bumpers cycle Home tabs or the four library views. Predict the actual
// destination, including a remembered library page and its thumbnail sizes.
function adjacentTabArt(direction){
 if(!state||state.page==='detail'||!art.length)return [];
 const covers=ids=>ids.map(i=>art[i]?.image).filter(Boolean);
 const fans=names=>names.flatMap(name=>covers(groupArt(name)).map(src=>listArtwork(src)));
 if(state.page==='home'){
  let tab=state.tab;
  do{tab=(tab+direction+3)%3}while(!enabled(tab));
  return tab?covers((tab===1?favs:discovery).slice(0,12)):fans(sortedGenres.slice(0,4))
 }
 const tab=((state.genre?3:state.tab)+direction+4)%4;
 const saved=memory.get(scope(libraryState(tab)));
 const cols=tab===3?4:density,first=(saved?.top||0)*cols;
 if(tab===3)return fans(sortedGenres.slice(first,first+12));
 if(tab===2)return covers(played.slice(first,first+cols*2));
 return orderGames(tab===1?art.filter(g=>g.favorite):art.slice(),sort)
  .slice(first,first+cols*2).map(g=>g.image).filter(Boolean)
}
function groupTile(name,k,cmd,on=false){
 const ids=inGenre(name),pics=groupArt(name);
 return '<div style="--tone:'+tones[k%tones.length]+'">'+btn(cmd,'<span class="fan">'+pics.map(img).join('')+'</span><span class="text"><b>'+esc(name)+'</b><small>'+ids.length+(ids.length===1?' game':' games')+'</small></span>','collection'+(on?' on':''))+'</div>';
}
// Moving along Home changes only the seven covers and the title. Preserve
// the other shelf, footer, focused button and decoded overlapping artwork.
function slideHomeRail(body,x){
 const rail=body.querySelector('.rail'),end=rail.querySelector('.end');
 const mounted=new Map([...rail.querySelectorAll('[data-cmd^="pick:"]')].map(b=>[Number(b.dataset.cmd.slice(5)),b]));
 const start=Math.max(0,x-1),limit=Math.min(recent.length,x+7);
 for(const [i,b] of mounted)if(i<start||i>=limit)b.remove();
 let cursor=rail.firstElementChild;
 for(let i=start;i<limit;i++){
  let b=mounted.get(i);
  if(!b){
   (cursor||end).insertAdjacentHTML('beforebegin',cover(recent[i],'pick:'+i,false));
   b=(cursor||end).previousElementSibling;
   fillImages(b)
  }else cursor=b.nextElementSibling;
  b.classList.toggle('prior',i<x);
  b.classList.toggle('lead',i===x);
  b.classList.toggle('on',i===x);
  if(i!==x){b.tabIndex=-1;b.classList.remove('presentation-selected','controller-selected','glow-selected')}
 }
 const game=art[recent[x]];
 body.querySelector('.byline h1').textContent=game.title;
 body.querySelector('.byline p').replaceChildren(game.genre,el('span','sep','·'),recentDate(game))
}
function homeScreen(){
 if(!art.length)return emptyState();
 const {index:x,tab:t,row,j}=state,list=lower(),g=art[recent[x]],k=Math.min(Math.max(0,j-1),Math.max(0,list.length-(t?12:4)));
 return '<div class="hdr"><h2>'+shelfTitle+'</h2>'+btn('library','View Library '+ico('right'),state.up?'mini on':'mini')+'</div>'+
 '<div class="rail">'+(x?cover(recent[x-1],'pick:'+(x-1),false,'prior'):'')+recent.slice(x,x+7).map((id,i)=>cover(id,'pick:'+(i+x),!row&&!i&&!state.up,i?'':'lead')).join('')+
 btn('library',ico('library')+'View library','rc-art end')+'</div>'+
 '<div class="byline"><h1 class="one">'+esc(g.title)+'</h1><p>'+esc(g.genre)+sep+recentDate(g)+'</p></div>'+
 '<nav class="tabs">'+(row&&t&&list[j]!=null?'<span class="subname one">'+esc(art[list[j]].title)+'</span>':'')+(t===2?btn('shuffle','Shuffle '+ico('dice'),'shuffle mini'):'')+tabs.map((s,i)=>!enabled(i)?'':btn('tab:'+i,s,i===t?'active':'')).join('')+'</nav>'+
 '<div class="bottom '+(t?'posters':'')+'">'+list.slice(k,k+(t?14:5)).map((item,i)=>t?cover(item,'tile:'+(k+i),row&&i+k===j):groupTile(item,k+i,'tile:'+(k+i),row&&i+k===j)).join('')+'</div>';
}
const libTabs=['All Games','Favorites','Recently Played','Categories'];
function libGrid(){
 const list=libraryItems(),groups=state.tab===3&&!state.genre,cols=groups?4:density,rows=groups?3:2;
 state.index=Math.max(0,Math.min(state.index,list.length-1));
 const line=Math.floor(state.index/cols),end=Math.max(0,Math.ceil(list.length/cols)-rows);
 state.top=Math.min(end,Math.max(0,Math.min(line,Math.max(state.top||0,line-rows+1))));
 return {list,groups,cols,rows,line,end,start:state.top*cols};
}
function fillImages(body){
  for(const image of body.querySelectorAll('img[data-art]')){
   const game=art[+image.dataset.art],button=image.closest('.rc-art');
   if(button){
    button.classList.add('game');button.dataset.id=game.id;
    button.tabIndex=-1;
   }
   if(game.image){const fan=!!image.closest('.fan');if(fan)image.decoding='async';image.src=fan?listArtwork(game.image):game.image;image.onerror=()=>{image.hidden=true;if(button)button.textContent=game.title}}
   else if(button)button.textContent=game.title
  }
}
// Keep the header, selected title and controls fixed while rows glide.
function gridSlide(horizontal){
 const catalog=$('#grid .rc-catalog');
 if(!catalog||state.page!=='library')return;
 const {cols,rows,list,end,start,groups}=libGrid();
 if(!end)return;
 drag=null;
 const s=state,top=s.top,slot=s.index-start;
 const zoom=+root().style.getPropertyValue('--zoom');
 const stride=catalog.children[cols].offsetTop-catalog.firstElementChild.offsetTop;
 const width=catalog.offsetWidth;
 const pitch=horizontal?width+16:stride;
 const step=horizontal?rows:1;
 const min=-Math.ceil(top/step),max=Math.ceil((end-top)/step);
 const at=n=>Math.max(0,Math.min(end,top+n*step));
 const clip=el('div','rc-scroll');
 clip.style.cssText='position:absolute;overflow:clip;inset:'+(catalog.offsetTop-7)+'px '+(catalog.offsetLeft-7)+'px auto;height:'+(catalog.offsetHeight+14)+'px';
 catalog.before(clip);
 const track=el('div','rc-track');
 track.style.cssText='position:absolute;inset:7px;will-change:transform';
 clip.append(track);
 track.append(catalog);
 catalog.style.cssText+=';inset:0 0 auto';
 const extra=new Map();
 function add(n){
  if(!n||extra.has(n)||n<min||n>max)return;
  const row=catalog.cloneNode(false);
  row.inert=true;
  const from=horizontal?at(n)*cols:(top+n+(n>0?rows-1:0))*cols;
  row.innerHTML=list.slice(from,from+cols*(horizontal?rows:1)).map((item,i)=>catalogTile(item,from+i,groups,-1)).join('');
  fillImages(row);
  row.style.transform=horizontal?'translateX('+n*pitch+'px)':'translateY('+((n>0?n+rows-1:n)*stride)+'px)';
  track.append(row);extra.set(n,row)
 }
 return {min,max,pitch:pitch*zoom,reduced:!duration(),
  valid:()=>clip.isConnected&&s===state,
  draw(value){
   const needed=Math.ceil(Math.abs(value));
   for(let i=Math.max(1,needed-rows);i<=needed;i++)add(i*Math.sign(value));
   track.style.transform=horizontal?'translateX('+(-value*pitch)+'px)':'translateY('+(-value*pitch)+'px)'
  },
  finish(n){
   if(!clip.isConnected)return;
   clip.replaceWith(catalog);catalog.style.removeProperty('inset');
   if(!n||s!==state)return;
   s.top=at(n);s.index=clamp(s.top*cols+slot,list.length);delete s.col;
   paint(true)
  }
 }
}
function catalogTile(item,pos,groups,index){
 if(groups)return groupTile(item,pos,'grid:'+pos,pos===index);
 const favorite=art[item].favorite&&!favoritesOnly?'<span class="fav">'+ico('star')+'</span>':'';
 return btn('grid:'+pos,img(item)+favorite,'rc-art'+(pos===index?' on':''),art[item].title)
}
function libraryScreen(){
 const {list,groups,cols,rows,line,end,start}=libGrid(),{index,tab,genre,query}=state;
 const counts=[all.length,favorites().length,played.length,genres.length];
 const head=query?'Search results for “'+query+'”':genre||libTabs[tab];
 const switcher='<nav class="tabs">'+btn('prev','<kbd class="wide">LB</kbd>','shoulder','Previous section')+libTabs.map((t,i)=>btn('libtab:'+i,t+'<small>'+counts[i]+'</small>',i===tab?'active':'')).join('')+btn('next','<kbd class="wide">RB</kbd>','shoulder','Next section')+'</nav>';
 const selection=list[index],active=groups?selection:art[selection]?.title;
 const h='<div class="hdr">'+(genre?btn('back',ico('back'),'mini','Back to Categories'):'')+'<h2 class="one">'+esc(head)+'</h2>'+(genre||query?'<span class="num">'+list.length+'</span>':'')+'<div class="spacer"></div>'+
 (query?btn('back',ico('close')+'Clear','mini'):'')+
 (!groups&&tab!==2?btn('sort',ico('sort')+(esc($('#sort').selectedOptions[0]?.textContent||'Sort')),'mini'):'')+
 (!groups&&list.length>5?btn('density',ico('grid')+'Size','mini'):'')+'</div>';
 const body='<div class="rc-catalog '+(!groups&&list.length<=5?'small':'')+'" style="--cols:'+cols+'">'+list.slice(start,start+cols*rows).map((item,i)=>catalogTile(item,start+i,groups,index)).join('')+'</div>';
 const pct=100*rows/(rows+end);
 return switcher+h+(!list.length?emptyState():body)+(end?'<div class="progress"><div style="height:'+pct+'%;top:'+(100-pct)*(state.top/end)+'%"></div></div>':'')+
 '<div class="pos"><b class="one">'+esc(active||'No matching games')+'</b><span>'+(list.length?index+1+' / '+list.length:'')+'</span></div>';
}
function detailScreen(){
 const {id,index,row,j}=state,g=art[id],near=related(id),start=Math.min(Math.max(0,j-3),Math.max(0,near.length-11));
 const action=(n,label,cmd,extra,title)=>btn(cmd,label,(!row&&index===n?'on ':'')+extra,title);
 return '<div class="maininfo">'+btn('genre',esc(g.genre)+ico('right'),'genre')+'<h1 style="font-size:'+(g.title.length>31?48:g.title.length>20?54:64)+'px">'+esc(g.title)+'</h1>'+
 '<div class="rc-actions">'+action(0,ico('play')+'Play','play','','Play')+action(1,ico('star'),'favorite',g.favorite?'faved':'','Toggle favorite')+action(2,ico('more'),'options','','Options')+
 '<span class="flex last">'+ico('clock')+recentDate(g)+'</span></div></div>'+
 '<div class="feature">'+img(id).replace('<img','<img class="poster"')+'</div>'+
 '<div class="related"><div class="section one">'+(!near.length?'':art[near[0]]?.genre===g.genre?'More in '+esc(g.genre):'Recent Games')+'</div><div class="smallrow">'+near.slice(start,start+12).map((i,k)=>cover(i,'related:'+(k+start),row&&k+start===j)).join('')+'</div></div>';
}
function emptyState(){
 if(query&&searchSummary?.all&&!filtered.length)return '<div class="rc-empty search-empty"><h2>No matches here</h2>'+btn('expand',allMatchesLabel(searchSummary.all),'mini on show-all-matches')+'</div>';
 const label=!games.length?'Add your first game':query?'No games match this search':state.tab===2?'Play a game to start this shelf':state.tab===1?'No favorites yet':'No games here';
 return '<div class="rc-empty'+(query?' search-empty':'')+'"><h2>'+esc(label)+'</h2>'+btn(!games.length?'add':query?'back':'library',!games.length?'Add game':query?'Clear search':'All Games','mini on')+'</div>'
}
function scale(){
 const node=root();if(!node)return;
 const zoom=Math.min(innerWidth/1280,innerHeight/720);
 node.style.setProperty('--zoom',zoom);
 node.style.setProperty('--margin',Math.max(0,(innerWidth/zoom-1280)/2)+'px');
}
function focus(){
 const n=selectedNode();
 if(!n||topDialog()||librarySearchFocused()||controllerControlsScope)return;
 if(document.activeElement!==n)n.focus({preventScroll:true});
}
function backdropFor(id){
 const host=$('#grid .rc-back');
 if(!host)return;
 const version=++backVersion;
 clearTimeout(backTimer);
 const photo=rainOptions.color!=='off'&&art[id]?.image;
 host.style.opacity=photo?({subtle:.35,normal:.7,strong:.95}[rainOptions.color]):0;
 if(!photo||host.dataset.photo===photo)return;
 const apply=()=>{
  if(version!==backVersion||!host.isConnected)return;
  const frame=new Image();frame.className='rc-photo';frame.alt='';
  frame.onload=()=>{
   if(version!==backVersion||!host.isConnected)return;
   host.dataset.photo=photo;
   const old=host.lastElementChild;
   host.replaceChildren(...(old?[old]:[]),frame);
   if(!old||!duration()){old?.remove();return}
   frame.animate([{opacity:0},{opacity:1}],{duration:duration()*2}).onfinish=()=>old.remove();
  };
  frame.src=photo;
 };
 if(!host.firstChild||topDialog())apply();else backTimer=setTimeout(apply,85)
}
function duration(){return durangoMotion.matches||rainOptions.motion==='off'?0:rainOptions.motion==='fast'?78:142}
function paint(focusing=false){
 if(presentation!=='seattle')return;
 document.body.dataset.rcHome=String(state.page==='home');document.body.dataset.rcFull=rainOptions.immersive;
 const grid=$('#grid'),s=state;
 let screen=root();
 if(!screen){
  grid.replaceChildren();screen=el('div','rc');
  screen.innerHTML='<div class="rc-back"></div><div class="veil"></div><div class="rc-body"></div>';
  grid.append(screen);paintKey='';scale()
 }
 const fast=s.page==='library'&&libGrid();
 const rail=s.page==='home'&&!s.row&&!s.up&&recent.length;
 const key=fast?[epoch,s.page,s.top,density,s.tab,s.genre,s.query].join('|'):rail?[epoch,'home',s.tab,s.j].join('|'):'';
 const body=screen.querySelector('.rc-body');
 const last=selectedNode();
 const before=last?.dataset.cmd;
 const oldId=last?.dataset.id;
 const retain=!!last&&last===document.activeElement;
 const soft=fast&&key===paintKey&&body.querySelector('[data-cmd="grid:'+s.index+'"]');
 if(rail&&key===paintKey)slideHomeRail(body,s.index);
 else if(soft){
  if(last)last.tabIndex=-1;
  last?.classList.remove('on','presentation-selected','controller-selected');
  soft.classList.add('on');
  const list=libraryItems(),val=list[s.index];
  body.querySelector('.pos b').textContent=directory()?val:art[val].title;
  body.querySelector('.pos span').textContent=(s.index+1)+' / '+list.length
 }else{
  screen.className='rc '+s.page;
  screen.dataset.fit=artFit;
  screen.style.setProperty('--rc-time',duration()+'ms');
  const content=s.page==='home'?homeScreen():s.page==='library'?libraryScreen():detailScreen();
  body.innerHTML=content+footer();
  fillImages(body);
  paintKey=key
 }
 updateSelection();
 const next=selectedNode();
 if(next){
  next.tabIndex=0;next.classList.add('presentation-selected');
  if(s.page==='detail'&&!s.row)next.dataset.id=presentationId;
  if(focusing||retain)focus();
  if((oldId!==next.dataset.id||before!==next.dataset.cmd)&&duration()&&!topDialog()&&!motion){
   if(s.page==='home'&&!s.row&&!s.up&&oldId)next.animate([{transform:'scale(.92)'},{transform:'scale(1)'}],{duration:duration(),easing:'ease-out'});
   else if(soft)next.animate([{filter:'brightness(1.16)'},{filter:'brightness(1)'}],{duration:duration()})
  }
 }
 backdropFor(s.page==='detail'?s.id:s.page==='home'?recent[s.index]:currentId());
 if(focusing)queueCarouselSave();
}
function render(){
 releaseGameStrip();
 $('#load').hidden=true;$('#empty').hidden=true;
 indexGames();density=+rainOptions.density;quick=rainOptions.launch==='direct';
 if(!state){
  state=stored||currentScope();stored=null;
  if(state.page==='library'&&!state.chosen&&presentationId)state.chosen=presentationId;
 }
 if(query){
  if(!state.query){remember();history.push({...state})}
  if(state.query!==query||state.page==='library'&&(state.genre!==genre||(state.tab===1)!==favoritesOnly))state={...currentScope(),query}
 }else if(state.query){
  state=history.pop()||currentScope();
 }else if(state.page!=='detail'){
  const desired=currentScope();
  if(state.page!==desired.page||state.page==='library'&&((state.genre||'')!==genre||(state.tab===1)!==favoritesOnly)){
   remember();state=memory.get(scope(desired))||desired;
  }
 }
 if(!enabled(state.tab)&&state.page==='home'){state.tab=0;state.row=0}
 reconcile();paint();sendaiClock(true)
}
function refresh(s,focusAfter=true){
 state={...s,up:false};paintKey='';
 if(s.page==='detail'){reconcile();paint(focusAfter);return}
 seattleBrowse=s.page==='library';
 genre=seattleBrowse?s.genre||'':'';
 favoritesOnly=seattleBrowse&&s.tab===1;
 query=s.query||'';$('#search').value=query;
 update();if(focusAfter)focus();persist()
}
function push(){
 remember();history.push({...state,up:false});
 if(history.length>12)history.shift()
}
function home(){
 remember();history=[];refresh(memory.get(scope(homeState()))||homeState())
}
function library(tab=0,name='',save=true){
 if(save)push();else remember();
 const s=libraryState(tab,name);
 refresh(memory.get(scope(s))||s)
}
function detail(id){
 if(id==null||!art[id])return;
 push();refresh({page:'detail',query,id,game:art[id].id,row:0,j:0,index:0})
}
function back(){
 if(cancelMotion())return true;
 if(state.page==='home'&&state.row||state.up){state.row=0;state.up=false;paint(true)}
 else if(history.length){remember();refresh(history.pop())}
 else if(state.page==='library'&&state.genre)library(3,'',false);
 else if(state.page!=='home')home();
 else menu();
 return true
}
function select(g){
 const i=byId.get(g?.id);if(i==null)return;
 if(state.page==='library'&&!directory()){
  const n=libraryItems().indexOf(i);
  if(n<0)return;
  state.index=n;delete state.col
 }else if(state.page==='home'){
  if(state.row&&state.tab&&lower().includes(i))state.j=lower().indexOf(i);
  else if(recent.includes(i)){state.index=recent.indexOf(i);state.row=0}
  else{library(0);state.index=pool.indexOf(i)}
 }else return detail(i);
 state.up=false;paint(true)
}
function surprise(){
 const candidates=state.page==='library'&&!directory()?libraryItems():
  state.page==='home'&&state.row?(state.tab?lower():inGenre(sortedGenres[state.j])):
  state.page==='detail'&&history.at(-1)?.page==='library'?(history.at(-1).tab===2?played:pool):all;
 if(!candidates.length)return toast('No games in this view');
 let options=candidates.filter(i=>i!==currentId()&&i!==lastPick);
 if(!options.length)options=candidates.filter(i=>i!==currentId());
 lastPick=options[Math.floor(Math.random()*options.length)]??candidates[0];
 detail(lastPick)
}
function move(dx,dy){
 const s=state;
 if(!games.length)return;
 if(s.page==='home'){
  if(s.up){if(dy>0)s.up=false}
  else if(dy<0){if(s.row)s.row=0;else s.up=true}
  else if(dy>0){if(lower().length)s.row=1;else toast('This shelf is empty')}
  else if(s.row)s.j=clamp(s.j+dx,lower().length);
  else if(s.index===recent.length-1&&dx>0)s.up=true;
  else s.index=clamp(s.index+dx,recent.length)
 }else if(s.page==='library'){
  const {cols,list}=libGrid();
  if(dy){
   s.col??=s.index%cols;
   const next=clamp(Math.floor(s.index/cols)+dy,Math.ceil(list.length/cols));
   s.index=clamp(next*cols+s.col,list.length);
  }else{s.index=clamp(s.index+dx,list.length);delete s.col}
 }else{
  if(dy)s.row=dy>0&&related(s.id).length?1:0;
  else if(s.row)s.j=clamp(s.j+dx,related(s.id).length);
  else s.index=clamp(s.index+dx,3)
 }
 paint(true)
}
function step(d){
 const s=state;
 if(s.page==='home'){
  do{s.tab=(s.tab+d+3)%3}while(!enabled(s.tab));
  s.row=lower().length?1:0;s.j=0;s.up=false;paint(true)
 }else if(s.page==='detail')move(d,0);
 else library(((s.genre?3:s.tab)+d+4)%4,'',false);
}

function drawer(title,items,left=false){
 libraryChoices(title,items);
 $('#kyoto-index').dataset.rain=left?'left':'right';
}
function menu(){
 renderPinnedApps();
 const apps=[...document.querySelectorAll('#seattle-apps .pinned-app')];
 drawer('Wayfinder',[
  ['Home',home],['Library',()=>library()],['Categories',()=>library(3)],['Favorites',()=>library(1)],['Recent games',()=>library(2)],
  ['Search',()=>controller('search')],['Surprise me',surprise],
  ...(apps.length?[['Pinned apps',()=>drawer('Pinned apps',apps.map(b=>[b.textContent,()=>b.click()]),true)]]:[]),
  ['Apps',openApps],['Add game',()=>$('#add-game').click()],['Library settings',()=>controller('menu')],['Category options',()=>sendaiOptionsPanel('category')]
 ],true)
}
function change(k,v){
 setRainOptions({...rainOptions,[k]:v});
 if(k==='start'){const s=state.page==='home'?state:memory.get(scope(homeState()));if(s){s.tab=+v;s.j=0;s.row=0}}
 if(k==='density'){delete state.col;state.top=0}
 render();sendaiClock();updateAppearancePreview();persist()
}
function pins(){
 if(!sortedGenres.length)return toast('No categories yet');
 drawer('Pin categories',sortedGenres.map(name=>[(personal.pins.includes(name)?'✓  ':'')+name,()=>{
  personal.pins=personal.pins.includes(name)?personal.pins.filter(n=>n!==name):[...personal.pins,name];
  render();persist();pins()
 }]))
}
function representative(g){
 const entry=personal.art.find(pair=>pair[0]===g.genre);
 const ids=entry?.[1]||[];
 const next=ids.includes(g.id)?ids.filter(id=>id!==g.id):[g.id,...ids].slice(0,3);
 personal.art=personal.art.filter(pair=>pair[0]!==g.genre);
 if(next.length)personal.art.push([g.genre,next]);
 render();persist();toast(next.includes(g.id)?'Added to category art':'Removed from category art')
}
function quickMenu(){
 const items=[];
 if(state.page==='library'&&!directory()&&state.tab!==2)items.push(['Sort library',kyotoSort]);
 for(const key of ['density','color','launch','motion','start','favorites','discover']){
  const [label,opts]=rainFields[key];
  const choices=key==='start'?rainShelfChoices():Object.entries(opts);
  if(choices.length===1)continue;
  items.push([label+'  ·  '+opts[rainOptions[key]],()=>drawer(label,choices.map(([v,text])=>[(v===rainOptions[key]?'✓  ':'')+text,()=>change(key,v)]))])
 }
 items.push(['Pin categories',pins],['Surprise me',surprise]);
 drawer('Quick access',items)
}
function favorite(){const g=art[currentId()];if(g)toggleFavorite(g.id)}
function startGame(id){
 const game=art[id];if(!game)return;
 play(game.id,selectedNode())
}
function activate(){
 if(!games.length)return $('#add-game').click();
 const s=state;
 if(s.up)return library();
 if(s.page==='home'&&s.row&&!s.tab)return library(3,lower()[s.j]);
 if(directory())return library(3,sortedGenres[s.index]);
 if(s.page==='detail'&&!s.row)return act(['play','favorite','options'][s.index]);
 const id=currentId();
 if(id==null)return query?(searchSummary?.all?showAllSearchMatches():back()):library();
 if(quick)startGame(id);else detail(id)
}
function act(raw){
 const [cmd,v]=raw.split(':'),n=Number(v),s=state;
 switch(cmd){
  case 'add':return $('#add-game').click();
  case 'expand':return showAllSearchMatches();
  case 'back':return back();
  case 'menu':return menu();
  case 'library':return library();
  case 'enter':return activate();
  case 'play':return startGame(s.id);
  case 'genre':return library(3,art[s.id].genre);
  case 'search':return controller('search');
  case 'options':return sendaiOptionsPanel('game');
  case 'quick':return quickMenu();
  case 'sort':return kyotoSort();
  case 'density':return change('density',String(density===10?8:density+1));
  case 'favorite':return toggleFavorite(art[s.id].id);
  case 'shuffle':seed++;s.j=0;s.chosen=null;render();return focus();
  case 'next':return step(1);
  case 'prev':return step(-1);
  case 'libtab':return library(n,'',false);
  case 'tab':s.tab=n;s.row=lower().length?1:0;s.j=0;s.up=false;break;
  case 'pick':
   if(!s.row&&s.index===n&&!s.up)return activate();
   s.index=n;s.row=0;s.up=false;break;
  case 'tile':
   if(!s.tab)return library(3,sortedGenres[n]);
   if(s.row&&s.j===n)return activate();
   s.row=1;s.j=n;s.up=false;break;
  case 'grid':
   if(directory()){s.index=n;return library(3,sortedGenres[n])}
   if(s.index===n)return activate();
   s.index=n;delete s.col;break;
  case 'related':
   if(s.row&&s.j===n)return activate();
   s.row=1;s.j=n;break;
 }
 paint(true)
}
function control(action){
 if(librarySearchFocused()){
  if(action==='down'||action==='activate'){$('#search').blur();native?.hideKeyboard?.();focus();return true}
  return false;
 }
 if(cancelMotion()&&['activate','favorite','edit'].includes(action))return true;
 const directions={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
 if(directions[action]){move(...directions[action]);return true}
 if(action==='pageUp'||action==='pageDown'){
  const d=action==='pageUp'?-1:1;
  if(state.page==='library'){move(0,d*libGrid().rows);primePage(d)}else move(6*d,0);
  return true
 }
 if(action==='activate'){activate();return true}
 if(action==='favorite'){favorite();return true}
 if(action==='edit'){const g=art[currentId()];if(g)editGame(g);else quickMenu();return true}
 if(action==='genrePrev'||action==='genreNext'){step(action==='genreNext'?1:-1);return true}
 return false
}
// Quantize direct manipulation to tiles. A new touch or a controller action
// always interrupts the fling before it can launch or edit the next game.
let drag=null,motion=0,brakePointer;
function cancelMotion(){
 if(!motion)return false;
 cancelAnimationFrame(motion);motion=0;return true
}
function gestures(grid){
 const time=()=>performance.now();
 grid.addEventListener('pointerdown',e=>{
  if(presentation!=='seattle'||!e.isPrimary||topDialog()||!e.target.isConnected)return;
  if(brakePointer===e.pointerId){brakePointer=undefined;return}
  blockUntil=cancelMotion()?time()+400:0;
  drag={x:e.clientX,y:e.clientY,t:time(),target:e.target.closest('[data-cmd]')?.dataset.cmd||'',units:0};
 },true);
 window.addEventListener('pointermove',e=>{
  if(!drag||!e.isPrimary||presentation!=='seattle')return;
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
  if(!drag.axis){
   if(Math.max(Math.abs(dx),Math.abs(dy))<10)return;
   drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
   if(drag.axis==='x'&&state.page!=='library'){
    state.row=Number(/^tile|^related/.test(drag.target));state.up=false;
   }
  }
  const vertical=drag.axis==='y',dist=vertical?dy:dx;
  const size=vertical?innerHeight/(state.page==='library'?3.7:2.2):innerWidth/(state.row?10:7);
  const target=Math.round(dist/size),delta=target-drag.units;
  if(delta){move(vertical?0:delta,vertical?delta:0);drag.units=target}
  drag.dist=dist;drag.unit=size;blockUntil=time()+380;
 },{passive:true});
 window.addEventListener('pointercancel',()=>{drag=null});
 window.addEventListener('pointerup',e=>{
  const d=drag;drag=null;
  if(!d||presentation!=='seattle'||topDialog())return;
  // WebView can drop the synthetic click immediately following a flick.
  if(!d.axis){
   if(e.pointerType==='touch'&&d.target&&time()>=blockUntil&&time()-d.t<500&&
      Math.hypot(e.clientX-d.x,e.clientY-d.y)<10){
    blockUntil=time()+400;act(d.target)
   }
   return
  }
  blockUntil=time()+350;
  const vertical=d.axis==='y';
  const speed=Math.abs(d.dist)/Math.max(35,time()-d.t);
  let left=Math.min(18,Math.round(speed*175/d.unit));
  if(!d.units&&Math.abs(d.dist)>24)left=Math.max(left,1);
  if(vertical&&state.page!=='library')left=d.units?0:Math.min(1,left);
  let last=0;
  function tick(t){
   if(!left||topDialog()||presentation!=='seattle'){motion=0;return}
   if(t-last>=36){
    const delta=Math.sign(d.dist)*Math.max(1,Math.ceil(left/5));left-=Math.abs(delta);
    move(vertical?0:delta,vertical?delta:0);last=t
   }
   motion=requestAnimationFrame(tick)
  }
  if(left)motion=requestAnimationFrame(tick);
 });
 grid.addEventListener('touchend',e=>{
  if(presentation==='seattle'&&time()<blockUntil&&e.cancelable)e.preventDefault()
 },{passive:false});
 grid.addEventListener('click',e=>{
  if(presentation!=='seattle')return;
  const item=e.target.closest('[data-cmd]');if(!item)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.detail&&time()<blockUntil)return;
  act(item.dataset.cmd)
 },true);
 grid.addEventListener('contextmenu',e=>{
  if(presentation!=='seattle')return;
  e.preventDefault();const tile=e.target.closest('.game');
  if(tile){select(art[byId.get(tile.dataset.id)]);sendaiOptionsPanel('game')}
 },true);
 grid.addEventListener('wheel',e=>{
  if(presentation!=='seattle')return;
  cancelMotion();e.preventDefault();
  const d=Math.sign(e.deltaY||e.deltaX);
  if(state.page==='library'&&!e.deltaX)move(0,d);else move(d,0)
 },{passive:false})
}
function init(){
 const group=$('#rain-options');
 for(const [k,[label,choices]] of Object.entries(rainFields)){
  const row=el('label','settings-row'),control=el('select');
  control.id='rain-'+k;
  for(const [v,text] of Object.entries(choices))control.add(new Option(text,v));
  control.value=rainOptions[k];control.onchange=()=>change(k,control.value);
  row.append(el('span','',label),control);group.append(row)
 }
 setRainOptions(rainOptions);
 const shortcut=el('button','icon');shortcut.id='rain-quick';shortcut.innerHTML=ico('tune');shortcut.setAttribute('aria-label','Quick access');shortcut.onclick=quickMenu;
 const bar=$('.topbar');bar.append(shortcut);
 const homeBtn=$('#seattle-home');homeBtn.textContent='Home';homeBtn.onclick=home;bar.append(homeBtn);
 gestures($('#grid'));window.addEventListener('resize',()=>{if(presentation==='seattle')scale()})
}
return {adjacentTabArt,gridSlide,stopDrag(id){brakePointer=id;drag=null;blockUntil=performance.now()+400},init,render,leave,save,restore,back,home,select,step,library,detail:g=>detail(byId.get(g.id)),control,menu,quickMenu,surprise,focus,representative,pins,cancelMotion,
 shelf:()=>activeList().map(i=>art[i]),order:()=>state?.page==='library'?(state.tab===2?'recent':sort):'display',
 recent:()=>state?.page==='library'&&state.tab===2,chosen:()=>art[currentId()]};
})();
function renderSeattle(){rain.render()}
function seattleDashboard(){rain.home()}
function seattleOpen(g='',favorite=false){rain.library(favorite?1:g?3:0,g)}
function seattleSections(){return [{label:'Home',home:true},...sections()]}
function seattleSectionIndex(){return !seattleBrowse&&!genre&&!favoritesOnly&&!query?0:sectionIndex()+1}
function seattleChooseSection(section){if(section.home)seattleDashboard();else seattleOpen(section.genre,section.favorite)}
function seattleStepSection(delta){rain.step(delta)}
function seattleCategoryController(action){return rain.control(action)}
function scrollSeattleSelection(){}
function seattleMove(start,action){rain.control(action)}
