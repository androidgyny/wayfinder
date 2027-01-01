// A paged card catalogue. Only the current cover and eight title rows are rendered.
let paloaltoPane='index',paloaltoPageKey='';
let paloaltoTurnState=null,paloaltoTurnAnimation=null;
window.cancelPaloaltoTurn=()=>{paloaltoTurnAnimation?.cancel();paloaltoTurnAnimation=null;};
// Original proportional lettering for short labels. Arbitrary titles and other
// typefaces keep native text shaping and accessibility.
const stackLettering=(()=>{
 // Small proportional bitmap letters drawn specifically for the Macintosh menu.
const letters={
 W:'c3 c3 c3 c3 db db ff e7 c3',A:'1c 36 63 63 63 7f 63 63 63',S:'3e 63 60 30 1c 06 03 63 3e',G:'3e 63 60 60 67 63 63 63 3e',F:'3f 30 30 30 3e 30 30 30 30',P:'3e 33 33 33 3e 30 30 30 30',O:'3e 63 63 63 63 63 63 63 3e',B:'3e 33 33 33 3e 33 33 33 3e',H:'63 63 63 63 7f 63 63 63 63',I:'f 6 6 6 6 6 6 6 f',C:'3e 63 60 60 60 60 60 63 3e',T:'ff 18 18 18 18 18 18 18 18',L:'30 30 30 30 30 30 30 30 3f',R:'3e 33 33 33 3e 36 33 33 33',N:'63 73 73 7b 6b 6f 67 67 63',M:'c3 e7 ff db db c3 c3 c3 c3',D:'3e 33 33 33 33 33 33 33 3e',E:'3f 30 30 30 3e 30 30 30 3f',V:'63 63 63 63 63 36 36 1c 8',
 a:'0 0 0 1e 03 1f 33 33 1f',b:'30 30 30 3e 33 33 33 33 3e',c:'0 0 0 0f 18 18 18 18 0f',d:'03 03 03 1f 33 33 33 33 1f',e:'0 0 0 1e 33 3f 30 30 1e',f:'7 c c 1e c c c c c',g:'0 0 0 1f 33 33 33 33 1f 03 1e',h:'30 30 30 3e 33 33 33 33 33',i:'3 0 0 3 3 3 3 3 3',j:'3 0 0 3 3 3 3 3 3 3 e',k:'30 30 30 33 36 3c 3c 36 33',l:'3 3 3 3 3 3 3 3 3',m:'0 0 0 1fe 1b3 1b3 1b3 1b3 1b3',n:'0 0 0 3e 33 33 33 33 33',o:'0 0 0 1e 33 33 33 33 1e',p:'0 0 0 3e 33 33 33 33 3e 30 30',q:'0 0 0 1f 33 33 33 33 1f 3 3',r:'0 0 0 1b 1c 18 18 18 18',s:'0 0 0 1f 18 0e 03 03 1e',t:'0 c c 1f c c c c 7',u:'0 0 0 33 33 33 33 33 1f',v:'0 0 0 33 33 33 33 1e c',w:'0 0 0 c3 c3 db db ff 66',x:'0 0 0 33 1e c c 1e 33',y:'0 0 0 33 33 33 33 33 1f 3 1e',z:'0 0 0 3f 6 c 18 30 3f',' ':'0','.':'0 0 0 0 0 0 0 3 3'
};
Object.assign(letters,{
 J:'f 3 3 3 3 3 33 33 1e',K:'63 66 6c 78 78 6c 66 63 63',Q:'3e 63 63 63 63 63 6b 67 3e 3',U:'63 63 63 63 63 63 63 63 3e',X:'63 63 36 1c 1c 36 63 63 63',Y:'63 63 63 36 1c c c c c',Z:'3f 3 3 6 c 18 30 30 3f',
 0:'1e 33 33 33 33 33 33 33 1e',1:'2 6 e 6 6 6 6 6 f',2:'1e 33 3 6 c 18 30 30 3f',3:'1e 33 3 3 e 3 3 33 1e',4:'6 e 1e 36 66 7f 6 6 6',5:'3f 30 30 3e 3 3 3 33 1e',6:'f 18 30 30 3e 33 33 33 1e',7:'3f 3 6 6 c c 18 18 18',8:'1e 33 33 33 1e 33 33 33 1e',9:'1e 33 33 33 1f 3 3 6 3c',
 "'":'3 3 2',':':'0 0 0 3 3 0 0 3 3','-':'0 0 0 0 0 1f','!':'3 3 3 3 3 3 0 3 3','&':'38 6c 6c 38 70 5b ce cc 7b'
});
// Compute the proportional advances once, so wrapping follows the actual glyphs.
Object.assign(letters,{
 ',':'0 0 0 0 0 0 0 3 3 2 4','?':'1e 33 3 6 c c 0 c c',
 '/':'1 1 2 2 4 8 8 10 10','+':'0 0 0 c c 3f c c 0',
 '(':'3 6 c c c c c 6 3',')':'c 6 3 3 3 3 3 6 c',
 '’':'3 3 2 4','–':'0 0 0 0 0 ff','—':'0 0 0 0 0 fff'
});
const glyphs=new Map(Object.entries(letters).map(([c,hex])=>{
 const bits=hex.split(' ').map(n=>parseInt(n,16)),width=c===' '?3:Math.max(...bits).toString(2).length;
 const runs=[];
 bits.forEach((bits,y)=>{
  const row=bits.toString(2).padStart(width,'0');
  for(const run of row.matchAll(/1+/g))runs.push([run.index,y,run[0].length]);
 });
 return [c,{advance:width+1,runs}];
}));
function wrap(chars,width){
 const advance=c=>glyphs.get(c).advance;
 const total=chars.reduce((sum,c)=>sum+advance(c),0);
 if(!width||total<=width)return [chars];
 // Balance both lines at a word boundary. Split an unbroken name only if necessary.
 let cut=1,best=Infinity,prefix=0;
 for(let i=1;i<chars.length;i++){
  prefix+=advance(chars[i-1]);
  const score=Math.abs(total/2-prefix)+(chars[i]===' '?0:total*.24);
  if(score<best){best=score;cut=i}
 }
 return [chars.slice(0,cut),chars.slice(cut+(chars[cut]===' '?1:0))];
}
return (node,text,measuredWidth)=>{
 const title=node.id==='paloalto-title';
 const width=title?(measuredWidth??node.clientWidth):0;
 const limit=title?width*11/Math.min(innerWidth*.031,innerHeight*.05):0;
 const chars=Array.from(text);
 const bitmap=document.body.dataset.typography==='clean'&&chars.every(c=>glyphs.has(c));
 if(title)node.classList.toggle('long',!bitmap&&text.length>25);
 if(!bitmap){node.textContent=text;return}
 const lines=wrap(chars,limit);
 let path='',max=0;
 lines.forEach((line,i)=>{
  let x=0;
  // Keep extremely long metadata legible and expose the complete title to accessibility.
  const cap=width?width*11/Math.max(14,innerHeight*.03):Infinity;
  for(let j=0;j<line.length;j++){
   const truncate=x+glyphs.get(line[j]).advance>cap-9&&j<line.length-1;
   for(const c of truncate?'...':line[j]){
    const {advance,runs}=glyphs.get(c);
    for(const [dx,y,n] of runs)path+='M'+(x+dx)+' '+(i*12+y)+'h'+n+'v1h-'+n+'Z';
    x+=advance;
   }
   if(truncate)break;
  }
  max=Math.max(max,x);
 });
 const make=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
 const svg=make('svg'),label=make('title'),ink=make('path');
 svg.setAttribute('class',lines.length===2?'pix wrapped':'pix');
 svg.setAttribute('role','img');svg.setAttribute('aria-label',text);
 svg.setAttribute('viewBox','0 0 '+max+' '+(lines.length===2?23:11));
 svg.setAttribute('preserveAspectRatio','xMinYMid meet');
 svg.style.width=max/11+'em';
 label.textContent=text;ink.setAttribute('d',path);svg.append(label,ink);node.replaceChildren(svg);
};
})();
let stackTrail=[],stackTimer,stackCursor=0,stackChoices=new Map(),stackDesk=null,stackLastTurn=0;
function stackHints(desk){
 const [a,b,x]=$('#paloalto-hints').children;
 a.lastElementChild.textContent=desk?'Open':'Play';b.lastElementChild.textContent=desk?'Back':query?'Clear':'Stacks';
 const vacant=!desk&&!filtered.length;
 a.style.display=x.style.display=vacant?'none':'';
 $('#paloalto-actions').style.display=vacant?'none':'';
 a.disabled=vacant;x.lastElementChild.textContent=desk?'Visited':'Edit';x.disabled=!desk&&!filtered.length;
 $('#paloalto-hints small').textContent=desk?'LT/RT Page':'LB/RB Categories · LT/RT Page';
}
function stackLeave(){
 clearTimeout(stackTimer);window.cancelPaloaltoTurn();paloaltoPane='index';stackDesk=null;
 document.body.removeAttribute('data-stack-desk');$('#paloalto-tabs')?.replaceChildren();
}
function stackOpenAt(i,id){
 const s=librarySections().list[i];if(!s)return;
 stackLeave();desktopRecent=!!s.recent;favoritesOnly=s.favorite;
 setGenre(s.genre,true);
 if(id){const target=filtered.findIndex(g=>g.id===id);if(target>=0)paloaltoSelect(target);}
 paloaltoFocus();persist();
}
function stackStep(d){
 const {list,active}=librarySections();
 stackOpenAt((active+d+list.length)%list.length);
}
function stackShowDesk(){
 if(stackDesk){stackPaintDesk();return}
 rememberCategoryPlace();
 const {list,active}=librarySections();
 stackCursor=active;clearTimeout(stackTimer);window.cancelPaloaltoTurn();
 paloaltoPane='tabs';stackDesk=list.map(s=>({...s,items:[]}));
 const genresByKey=new Map(stackDesk.map(s=>[s.genre,s]));
 for(const g of games){
  stackDesk[0].items.push(g);
  if(g.favorite)stackDesk[1].items.push(g);
  if(g.lastPlayed>0)stackDesk[2].items.push(g);
  if(g.genre)genresByKey.get(g.genre)?.items.push(g);
 }
 // Take fresh samples for the three mixed collections only on entry.
 // Prefer a different cover per collection and avoid repeating its last card.
 const used=new Set();
 for(const s of stackDesk){
  const pool=s.items;
  if(s.genre){
   const key=['all','favorites'].includes(s.genre)?{genre:s.genre}:s.genre;
   const id=categoryPlaces[JSON.stringify(['paloalto',key,''])]?.id;
   s.pick=pool.find(g=>g.id===id)||pool[0];
  }else if(pool.length){
   const prev=stackChoices.get(s.key);
   const other=pool.filter(g=>g.id!==prev),fresh=other.filter(g=>!used.has(g.id));
   const choices=fresh.length?fresh:other.length?other:pool;
   s.pick=choices[Math.floor(Math.random()*choices.length)];
   stackChoices.set(s.key,s.pick.id);used.add(s.pick.id);
  }
  s.count=s.items.length;delete s.items;
 }
 document.body.dataset.stackDesk='on';stackPaintDesk();
}
function stackPaintDesk(){
 if(!stackDesk)return;
 const tabs=$('#paloalto-tabs'),start=Math.floor(stackCursor/12)*12;
 const items=stackDesk.slice(start,start+12);
 if(tabs.dataset.page!==String(start)||!tabs.children.length){
  tabs.dataset.page=start;
  tabs.replaceChildren(...items.map((s,n)=>{
   const b=el('button','paloalto-tab'),cover=el('span','stack-mini'),body=el('span','stack-copy');
   if(s.pick){const img=el('img');img.alt='';loadGameCover(img,s.pick);cover.append(img);}
   else cover.textContent='▱';
   const label=s.label.replace('★ ','');
   body.append(el('strong','',label),el('small','',s.count.toLocaleString()+(s.count===1?' card':' cards')));
   b.append(cover,body);b.title=label;b.onclick=()=>stackOpenAt(start+n);return b;
  }));
 }
 [...tabs.children].forEach((b,i)=>{const on=start+i===stackCursor;b.classList.toggle('current',on);b.tabIndex=on?0:-1;b.setAttribute('aria-current',String(on))});
 $('#paloalto-stack-name').textContent='Stacks';
 $('#paloalto-count').textContent=stackDesk.length+' stacks';$('#paloalto-position').textContent='';
 stackHints(true);
 stackPages(Math.floor(stackCursor/12),Math.ceil(stackDesk.length/12));
 paloaltoFocus();
}
function stackGoPage(page){
 if(paloaltoPane==='tabs'&&stackDesk){
  stackCursor=Math.max(0,Math.min(stackDesk.length-1,page*12));stackPaintDesk();
 }else if(filtered.length)paloaltoSelect(page*8,true);
}
function stackPages(page,total){
 const marks=$('#stack-marks'),n=Math.min(14,total);
 $('#paloalto-prev').disabled=!page;$('#paloalto-next').disabled=page>=total-1;
 const pageLabel=total?'Page '+(page+1)+' of '+total:'No pages';
 $('#stack-page').textContent=pageLabel+' ▾';$('#stack-page').disabled=!total;
 if(marks.dataset.pages!==String(total)){
  marks.dataset.pages=total;marks.replaceChildren();
  for(let j=0;j<n;j++){
   const p=Math.round(j/Math.max(1,n-1)*(total-1)),b=el('button');
   b.setAttribute('aria-label','Page '+(p+1));b.onclick=()=>stackGoPage(p);marks.append(b);
  }
 }
 const on=Math.round(page/Math.max(1,total-1)*(n-1));
 [...marks.children].forEach((b,i)=>b.classList.toggle('ink',i===on));
}
function stackPageMenu(){
 const items=[];
 for(let i=0;i<filtered.length;i+=8)items.push([(1+i/8)+'  ·  '+filtered[i].title,()=>stackGoPage(i/8)]);
 if(items.length)libraryChoices('Go to page',items);
}
function stackRemember(g,key){
 clearTimeout(stackTimer);
 if(!g||query||topDialog()||paloaltoPane!=='index'||document.hidden)return;
 stackTimer=setTimeout(()=>{
  if(presentation!=='paloalto'||document.hidden||topDialog()||query||paloaltoPane!=='index'||presentationId!==g.id)return;
  stackTrail=[{id:g.id,key},...stackTrail.filter(t=>t.id!==g.id)].slice(0,12);
 },650);
}
function stackVisited(){
 const {list}=librarySections(),byId=new Map(games.map(g=>[g.id,g]));
 const cards=[];
 for(const {key,id} of stackTrail){
  const game=byId.get(id),i=list.findIndex(s=>s.key===key),s=list[i];
  if(!game||!s||s.favorite&&!game.favorite||s.genre&&game.genre!==s.genre||s.recent&&!game.lastPlayed)continue;
  cards.push({game,i,label:s.label.replace('★ ','')});
 }
 if(!cards.length)return toast('Pause on a card to see it here.');
 libraryChoices('Cards visited',cards.map(({game,i})=>[game.title,()=>{
  query='';$('#search').value='';stackOpenAt(i,game.id);
 }]),Math.min(cards.length,innerWidth<540?1:innerWidth<900?2:3));
 $('#kyoto-index').dataset.cards=cards.length;
 $('#kyoto-index').toggleAttribute('data-many-cards',cards.length>=10);
 stackLettering($('#kyoto-index-title'),'Cards visited');
 const buttons=$('#kyoto-index div').querySelectorAll('button');
 cards.forEach(({game,label},i)=>{
  const img=el('img'),caption=el('span');caption.append(el('strong','',game.title));buttons[i].title=game.title;img.alt='';img.decoding='async';loadGameCover(img,{...game,image:listArtwork(game.image)});
  caption.append(el('small','',label));buttons[i].classList.add('stack-visited');buttons[i].replaceChildren(img,caption);
 });
 controllerFocus(buttons[cards.length>1&&cards[0].game.id===presentationId?1:0],true);
}
function stackGo(){
 libraryChoices('Go',[
  ['Stacks',stackShowDesk],['Cards visited',stackVisited],['Recently played',()=>stackOpenAt(2)],
  ['Go to page…',()=>{if(stackDesk)paloaltoBack();stackPageMenu()}],['Choose a category…',sendaiOverview]
 ]);
}
function paloaltoTurn(page){
 const next={page,genre,favoritesOnly,query,desktopRecent},old=paloaltoTurnState;paloaltoTurnState=next;
 if(!old||old.query!==query||!filtered.length||document.querySelector('dialog[open]')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 if(old.page===page&&old.genre===genre&&old.favoritesOnly===favoritesOnly&&old.desktopRecent===desktopRecent)return;
 window.cancelPaloaltoTurn();
 const now=performance.now(),rapid=now-stackLastTurn<190;stackLastTurn=now;
 if(!rapid)paloaltoTurnAnimation=$('#grid').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:105,easing:'steps(6,end)'});
}
function sizePaloaltoCover(){if(presentation!=='paloalto')return;const panel=$('#paloalto-art'),width=Math.max(0,Math.min(panel.clientWidth-20,(panel.clientHeight-20)/1.5));Object.assign($('#paloalto-cover').style,{width:width+'px',height:width*1.5+'px'});}
function paloaltoFocus(){
 const target=paloaltoPane==='tabs'?$('#paloalto-tabs .current'):$('#grid .presentation-selected')||$('#grid .show-all-matches')||$('#paloalto-tabs .current');
 controllerFocus(target||$('#paloalto-hints button:nth-child(2)'),true);
 if(paloaltoPane==='tabs')target?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function paloaltoOpen(index){stackOpenAt(index>1?index+1:index)}
function paloaltoSelect(index,focus=false){
 const g=filtered[Math.max(0,Math.min(filtered.length-1,index))];presentationId=g?.id||null;controllerGameId=presentationId;
 renderPaloalto(true);if(focus)paloaltoFocus();queueCarouselSave();
}
function paloaltoMove(delta,focus=true){paloaltoSelect(Math.max(0,filtered.findIndex(g=>g.id===presentationId))+delta,focus)}
function syncPaloaltoCover(){
 if(presentation!=='paloalto')return;
 const img=$('#paloalto-cover'),rgb=img.complete&&img.naturalWidth?coverColor(img):null;
 img.style.setProperty('--cover-glow-rgb',rgb||'128,128,128');
 if(backdrop==='gradient')$('#soft-gradient').style.setProperty('--backdrop-rgb',rgb||'128,128,128');
}
function renderPaloalto(selectionOnly=false){
 // Measure before updating labels. The resize observer also rewraps on resize.
 const titleWidth=selectionOnly?$('#paloalto-title').clientWidth:undefined;
 if(!$('#grid .paloalto-row')){paloaltoTurnState=null;window.cancelPaloaltoTurn();}
 if(stackDesk&&(query||paloaltoPane!=='tabs'))stackLeave();
 const {list,active}=librarySections();
 if(!selectionOnly){
 $('#stack-menu').classList.toggle('empty-library',!games.length);
 $('#paloalto-stack-name').textContent=list[active].label.replace('★ ','');
 const prev=$('#stack-prev-stack'),next=$('#stack-next-stack');
 prev.textContent='◀  '+list[(active+list.length-1)%list.length].label.replace('★ ','');
 next.textContent=list[(active+1)%list.length].label.replace('★ ','')+'  ▶';
 for(const [id,text] of [['#stack-home','Stacks'],['#stack-go','Go'],['#stack-find','Find'],['#stack-options','Options'],['#stack-visited','Visited'],['#paloalto-play','Play'],['#paloalto-details','Options...']]){
  const b=$(id);if(b.dataset.face!==document.body.dataset.typography){stackLettering(b,text);b.dataset.face=document.body.dataset.typography}
 }
 }
 let index=filtered.findIndex(g=>g.id===presentationId);if(index<0)index=0;
 const g=filtered[index];presentationId=g?.id||null;controllerGameId=presentationId;
 const page=Math.floor(index/8),items=filtered.slice(page*8,page*8+8),grid=$('#grid');
 const key=JSON.stringify([favoritesOnly,items.map(g=>[g.id,g.title,!!g.favorite])]);
 if(paloaltoPageKey!==key||!grid.querySelector('.paloalto-row')){
  paloaltoPageKey=key;grid.replaceChildren(...items.map((game,i)=>{
   const b=el('button','game paloalto-row');b.dataset.id=game.id;b.append(el('span','game-title',game.title));syncFavoriteCard(b,game);
   b.setAttribute('aria-label','Select '+game.title);b.onclick=()=>{paloaltoPane='index';paloaltoSelect(page*8+i,true)};
   b.onfocus=()=>{paloaltoPane='index';if(presentationId!==game.id)paloaltoSelect(page*8+i)};
   b.ondblclick=()=>play(game.id,b);b.oncontextmenu=e=>{e.preventDefault();paloaltoSelect(page*8+i);openGame(game.id,b)};return b;
  }));
  if(!g)grid.append(el('p','paloalto-empty',query?'No matching titles.':!games.length?'Your library is empty. Choose Options → Add game to begin.':favoritesOnly?'No favorites yet.':'No games in this category.'));
 }
 for(const row of grid.querySelectorAll('.game')){const on=row.dataset.id===presentationId;row.classList.toggle('presentation-selected',on);row.classList.remove('controller-selected');row.tabIndex=on?0:-1;}
 const cover=$('#paloalto-cover');cover.hidden=!g;if(g){if(!gameImageMatches(cover,g))loadGameCover(cover,g);cover.alt='';}else{cover.removeAttribute('src');cover.alt='';}
 stackLettering($('#paloalto-title'),g?.title||'Empty stack',titleWidth);
 $('#paloalto-genre').textContent=g?((g.genre&&genre!==g.genre?g.genre+'  ·  ':'')+'Card '+(index+1)+' of '+filtered.length.toLocaleString()):'';
 $('#paloalto-count').textContent='';$('#paloalto-position').textContent='';
 grid.classList.toggle('stack-short',items.length<=4);
 stackPages(page,Math.ceil(filtered.length/8));stackRemember(g,list[active]?.key);
 for(const button of document.querySelectorAll('[data-paloalto-game]'))button.disabled=!g;
 setFavoriteButton($('#paloalto-favorite'),g);$('#empty').hidden=true;$('#load').hidden=true;if(!selectionOnly)sizePaloaltoCover();syncPaloaltoCover();
 if(stackDesk)stackPaintDesk();else {stackHints(false);paloaltoTurn(page)}
}
function paloaltoBack(){
 if(query){query='';$('#search').value='';$('#search').blur();update();paloaltoFocus();persist();return true;}
 if(stackDesk){stackLeave();renderPaloalto();paloaltoFocus();}else stackShowDesk();
 return true;
}
function paloaltoController(action){
 if(action==='search'&&stackDesk){stackLeave();renderPaloalto()}
 if(['search','menu','apps'].includes(action))return false;
 if(document.activeElement?.matches('input,textarea,select')){
  if(['down','activate','back'].includes(action)){document.activeElement.blur();native?.hideKeyboard?.();paloaltoPane='index';paloaltoFocus();return true;}return false;
 }
 document.body.dataset.input='controller';
 const active=document.activeElement;
 if(action==='activate'&&active?.matches('button')&&!active.closest('#grid,#paloalto-tabs,#paloalto-hints')){active.click();return true;}
 if(action==='back'){paloaltoBack();return true;}
 if(action==='genrePrev'||action==='genreNext'){stackStep(action==='genreNext'?1:-1);return true;}
 if(paloaltoPane==='tabs'&&stackDesk){
  if(action==='activate'){stackOpenAt(stackCursor);return true;}
  if(action==='edit'){stackVisited();return true;}
  const slot=stackCursor%12,start=stackCursor-slot,end=Math.min(start+11,stackDesk.length-1);
  if(action==='up'&&slot<4)return true;
  if(action==='down'&&Math.floor(stackCursor/4)===Math.floor(end/4))return true;
  const d={left:-1,right:1,up:-4,down:4,pageUp:-12,pageDown:12}[action];
  if(d!==undefined){
   if(action==='pageUp'&&!start||action==='pageDown'&&end===stackDesk.length-1)return true;
   stackCursor=Math.max(0,Math.min(action==='down'?end:stackDesk.length-1,stackCursor+d));
   stackPaintDesk();
  }
  return true;
 }
 const index=Math.max(0,filtered.findIndex(g=>g.id===presentationId));
 if(!filtered.length&&action==='activate'&&active.closest('#paloalto-hints')){paloaltoBack();return true}
 if(action==='up'&&index===0){stackShowDesk();return true;}
 const delta={up:-1,down:1,left:-4,right:4,pageUp:-8,pageDown:8}[action];
 if(delta!==undefined){paloaltoPane='index';if(filtered.length)paloaltoMove(delta);else paloaltoFocus();return true;}
 const g=filtered.find(g=>g.id===presentationId);
 if(['activate','edit','favorite'].includes(action)){if(g){if(action==='activate')play(g.id,$('#grid .presentation-selected'));else if(action==='edit')editGame(g);else toggleFavorite(g.id);}return true;}
 return false;
}
function initPaloalto(){
 const main=$('#main');
 const bar=el('div','paloalto-part');bar.id='paloalto-bar';const title=el('button');title.id='paloalto-stack-name';bar.append(title);
 const tabs=el('nav','paloalto-part');tabs.id='paloalto-tabs';tabs.setAttribute('aria-label','Categories');
 const art=el('div','paloalto-part');art.id='paloalto-art';const img=el('img');img.id='paloalto-cover';art.append(img);img.addEventListener('load',syncPaloaltoCover);
 const heading=el('div','paloalto-part');heading.id='paloalto-heading';const name=el('h1');name.id='paloalto-title';const genre=el('p');genre.id='paloalto-genre';heading.append(name,genre);
 const label=el('div','paloalto-part','In this stack');label.id='paloalto-index-label';
 const actions=el('div','paloalto-part');actions.id='paloalto-actions';
 for(const [id,text,fn] of [['play','Play',()=>{if(presentationId)play(presentationId,$('#grid .presentation-selected'))}],['details','Options',()=>{if(presentationId)openGame(presentationId,$('#grid .presentation-selected'))}],['favorite','☆',()=>toggleFavorite(presentationId)]]){const b=el('button','secondary',text);b.id='paloalto-'+id;b.dataset.paloaltoGame='true';b.onclick=fn;actions.append(b);}
 const footer=el('div','paloalto-part');footer.id='paloalto-footer';const count=el('span');count.id='paloalto-count';const position=el('span');position.id='paloalto-position';footer.append(count,position);
 for(const [id,text,delta] of [['prev','◀',-1],['next','▶',1]]){const b=el('button','secondary',text);b.id='paloalto-'+id;b.setAttribute('aria-label',delta<0?'Previous page':'Next page');b.onclick=()=>{if(stackDesk)stackGoPage(Math.floor(stackCursor/12)+delta);else paloaltoMove(delta*8)};footer.append(b);}
 const hints=el('nav','paloalto-part');hints.id='paloalto-hints';hints.setAttribute('aria-label','Game controls');
 for(const [key,text,action] of [['A','Play','activate'],['B','Stacks','back'],['X','Edit','edit'],['Y','Find','search']]){const b=el('button');const badge=el('span','paloalto-key '+key.toLowerCase(),key);b.append(badge,el('span','',text));b.onclick=()=>controller(action);if(action==='activate'||action==='edit')b.dataset.paloaltoGame='true';hints.append(b);}
 hints.append(el('small','','LB/RB Categories · LT/RT Page'));
 main.append(bar,tabs,art,heading,label,actions,footer,hints);
 const top=el('nav','paloalto-part');top.id='stack-menu';
 const make=(id,text,run)=>{const b=el('button','',text);b.id='stack-'+id;b.onclick=run;return b};
 top.append(make('home','Stacks',stackShowDesk),make('go','Go',stackGo),make('find','Find',()=>controller('search')),make('options','Options',openWayfinderMenu),make('visited','Visited',stackVisited));
 top.setAttribute('aria-label','Hyperstack');
 top.querySelector('#stack-options').title='Apps, Add game, Library settings, Category options';
 $('.topbar .brand').after(top);
 $('#search').addEventListener('focus',()=>{if(stackDesk){stackLeave();renderPaloalto()}});
 const home=make('desk','⌂',()=>stackDesk?paloaltoBack():stackShowDesk);home.title='Stacks';
 const folders=make('folders','▤',sendaiOverview);folders.title='Choose a category';
 bar.prepend(home);bar.append(folders);title.onclick=home.onclick;
 label.replaceChildren(el('span','','Index'),make('page','',stackPageMenu));
 footer.prepend(make('prev-stack','',()=>stackStep(-1)),make('next-stack','',()=>stackStep(1)));
 const marks=el('span');marks.id='stack-marks';$('#paloalto-next').before(marks);
 art.onclick=()=>{if(presentationId)openGame(presentationId,art)};
 let swipe;
 tabs.addEventListener('touchstart',e=>swipe=e.touches[0]?.clientX,{passive:true});
 tabs.addEventListener('touchend',e=>{
  const dx=swipe-e.changedTouches[0]?.clientX;
  if(stackDesk&&Math.abs(dx)>45){e.preventDefault();stackGoPage(Math.max(0,Math.min(Math.ceil(stackDesk.length/12)-1,Math.floor(stackCursor/12)+Math.sign(dx))))}
 },{passive:false});
 new ResizeObserver(sizePaloaltoCover).observe(art);
 let lastWidth=0;
 new ResizeObserver(([entry])=>{
  const width=entry.contentRect.width;
  if(!width||width===lastWidth||presentation!=='paloalto')return;
  lastWidth=width;stackLettering(name,filtered.find(g=>g.id===presentationId)?.title||'Empty stack');
 }).observe(heading);
}
