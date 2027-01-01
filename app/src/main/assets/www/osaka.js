// Osaka / Channel Surf. Channel identities are library keys, never display names.
const osaka=(()=>{
 const size=12,integer=n=>n.toLocaleString(),node=(...args)=>el(...args),reduced=durangoMotion;
 let sky='pearl',quick=false,still=false,order=[],custom=new Map(),key='all',wall=true,detail=false;
 let stage,screen,groups=[],pageKey='',previewTimer,clockTimer,neighbors=[],move=null,drag=null,block=false;
 const part=id=>document.getElementById('os-'+id);
 const showing=()=>presentation==='osaka';
 const home=()=>wall&&!query;
 const prefs=()=>({sky,quick,still});
 const snapshot=()=>({key,wall,detail});
 const state=()=>({key,wall,order,custom:[...custom]});
 function restore(v={}){
  if(!v||typeof v!=='object')return;
  key=typeof v.key==='string'?v.key:'all';
  wall=v.wall!==false;
  order=Array.isArray(v.order)?v.order.filter(k=>typeof k==='string'):[];
  custom=new Map(Array.isArray(v.custom)?v.custom.filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&a[1]&&typeof a[1]==='object'):[])
 }
 function configure(v={}){
  sky=v?.sky==='evening'?'evening':'pearl';quick=v?.quick===true;still=v?.still===true;
  document.body.dataset.osakaSky=sky;
  if(part('sky')){part('sky').value=sky;part('launch').value=quick?'quick':'banner';part('motion').value=still?'still':'fan'}
 }
 function resume(v){if(v){key=v.key;wall=v.wall;detail=v.detail}}
 function rename(from,to){
  if(key===from)key=to;
  order=order.map(k=>k===from?to:k);
  if(custom.has(from)){custom.set(to,custom.get(from));custom.delete(from)}
 }
 function sectionsForWall(list){
  const map=new Map(list.map(g=>[g.key,g])),ordered=[];
  for(const k of move?.order||order)if(map.has(k)){ordered.push(map.get(k));map.delete(k)}
  const all=ordered.concat([...map.values()]);
  const current=home()?key:favoritesOnly?'favorites':genre?'genre:'+genre:'all';
  return {list:all,active:Math.max(0,all.findIndex(g=>g.key===current))}
 }
 let iconIndex;
 function collect(){
  iconIndex??=new Map(Object.keys(designs).map((name,i)=>[normalize(name),i]));
  const {list,active}=librarySections();
  groups=list.map((s,i)=>{
   const title=s.label.replace(/^★ /,''),id=iconIndex.get(normalize(title))??-1;
   let hash=0;for(const c of title)hash=(hash*31+c.charCodeAt(0))>>>0;
   const hue=[200,44,163,6,268,211,335,88,24,228,130,294][(id<0?hash:id)%12];
   return {...s,title,hue,id,rows:[]}
  });
  if(home()){
   key=groups[active]?.key||'all';
   const byKey=new Map(groups.map(g=>[g.key,g]));
   byKey.get('all').rows=games;
   for(const g of games){byKey.get('genre:'+g.genre)?.rows.push(g);if(g.favorite)byKey.get('favorites').rows.push(g)}
  }else if(!query)key=groups[active]?.key||'all'
 }
 const at=()=>Math.max(0,home()?groups.findIndex(g=>g.key===key):filtered.findIndex(g=>g.id===presentationId));
 const items=()=>home()?groups:filtered;
 const current=()=>items()[at()];
 const page=()=>Math.floor(at()/size);
 function setting(group){return custom.get(group.key)||{}}
 function emblem(group,i){
  const t=node('button','tile emblem'),face=node('div','face');
  t.dataset.channel=group.id;t.style.setProperty('--h',group.hue);
  t.setAttribute('aria-label',group.title+', '+integer(group.rows.length)+' games');
  const choice=setting(group).icon||Object.keys(designs)[group.id]||group.title;
  const ident=node('div','ident');ident.innerHTML=logo(group.title,i,group.hue,choice);
  face.append(ident);
  face.append(node('div','label',group.title));t.append(face);
  return t
 }
 function art(g,full=false){
  const img=node('img');img.alt='';img.draggable=false;img.decoding='async';
  loadGameCover(img,full?g:{...g,image:listArtwork(g.image||'')});return img
 }
 // Measure words once per title in em units. CSS can then fit the line to the
 // space beside the cover, even while the keyboard or preview is resizing.
 const measure=document.createElement('canvas').getContext('2d'),widths=new Map();
 function wordWidth(title){
  if(!measure)return '1';
  let width=widths.get(title);
  if(width===undefined){
   measure.font='880 100px Nunito, sans-serif';
   width=Math.max(1,...title.split(/\s+/).map(word=>measure.measureText(word).width/100));
   if(widths.size>=512)widths.clear();
   widths.set(title,width)
  }
  return width.toFixed(3)
 }
 function titleLabel(title){
  const label=node('div','label',title);
  label.style.setProperty('--word',wordWidth(title));return label
 }
 // Reuse the decoded image itself when a bumper opens a neighboring channel.
 const channelArt=new Map();
 function game(g){
  const ready=channelArt.get(g.id);
  channelArt.delete(g.id);
  const t=node('button','tile row game'),face=node('div','face'),image=ready?.game===g&&ready.source===g.image?ready.image:art(g);
  t.dataset.id=g.id;t.setAttribute('aria-label',g.title);
  const tint=()=>{
   const color=coverColor(image);if(color)face.style.setProperty('--wash',color)
  };
  if(image.complete&&image.naturalWidth)tint();
  else image.onload=()=>{if(t.isConnected)tint()};
  face.append(image,titleLabel(g.title));
  if(g.favorite&&(!favoritesOnly||query))face.append(node('span','fave','★'));
  t.append(face);return t
 }
 function broadcast(group){
  const pool=group.rows,choice=setting(group);
  if(!pool.length)return [];
  if(choice.mode==='last'){
   const recent=pool.reduce((a,b)=>(b.lastPlayed||0)>(a.lastPlayed||0)?b:a);
   return recent.lastPlayed?[recent]:[]
  }
  if(choice.mode==='pins'){
   const pinned=(choice.ids||[]).map(id=>pool.find(g=>g.id===id)).filter(Boolean);
   if(pinned.length)return pinned
  }
  const d=new Date(),day=group.key+' '+d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate();
  let seed=0;for(const c of day)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  const result=[],copy=pool.slice();
  while(copy.length&&result.length<3){seed=(Math.imul(seed,1664525)+1013904223)>>>0;result.push(copy.splice(seed%copy.length,1)[0])}
  return result
 }
 function deferFan(tile,group){
  if(still||reduced.matches||move||!group.rows.length)return;
  previewTimer=setTimeout(()=>{
   if(!tile.isConnected||document.hidden||topDialog()||!home())return;
   const fan=node('div','fan'),face=tile.firstElementChild,images=broadcast(group).map(g=>art(g));
   if(!images.length)return;
   fan.append(...images);face.querySelector('.ident').prepend(fan);
   Promise.all(images.map(im=>im.decode().catch(()=>{}))).then(()=>{
    if(!fan.isConnected||topDialog()||document.hidden||!tile.classList.contains('sel'))return;
    for(const image of images)if(image.complete&&!image.naturalWidth)image.remove();
    if(fan.childElementCount)face.classList.add('showcase')
   })
  },780)
 }
// Original channel emblems, a common 100 x 72 view box. No console artwork.
const designs={
 'All games':`<g stroke="#176faf" stroke-width="2.5"><rect x="14" y="6" width="72" height="49" rx="11" fill="url(#a)"/><rect x="19" y="11" width="62" height="39" rx="7" stroke="#c6f5ff" fill="#99e7fa"/><path d="M23 40Q38 16 54 34T78 28V45H23Z" stroke="none" fill="#40bde9"/><circle fill="#fff" cx="66" cy="22" r="6" stroke="none"/><path d="M31 43Q36 34 44 37H56Q68 31 72 46L76 61Q74 72 60 59L56 56H44L40 60Q25 73 25 60Z" fill="url(#s)"/><path d="M39 42V53M33.5 47.5H44.5" stroke-width="4"/><circle cx="59" cy="49" r="2" fill="#134e88"/><circle cx="66" cy="44" r="2" fill="#134e88"/></g>`,
 Favorites:`<path d="m15 17 2 6 7 2-7 3-2 7-3-7-6-3 6-2ZM78 6l3 9 9 3-9 3-3 9-3-9-8-3 8-3ZM85 41l2 6 7 2-7 2-2 6-2-6-7-2 7-2Z" fill="#ffae18"/><path d="M49 4Q52 4 59 24L80 27Q84 29 68 44L70 63Q69 68 49 56L31 65Q26 66 30 44L16 30Q14 26 38 24Z" fill="url(#a)" stroke="#de8b05" stroke-width="2.5" stroke-linejoin="round"/><path d="M49 10 55 28 71 30Q42 33 32 51L34 42 23 31 41 28Z" fill="#fff4a8"/>`,
 'Puzzle platformers':`<g stroke="#168e81" stroke-width="2.3" stroke-linejoin="round"><path d="M5 53h62v14H5Zm62-10h27v24H67Z" fill="#42c8aa"/><path d="M5 56H66M69 46H94" stroke="#b6ffe8" stroke-width="4"/><path d="M24 21H37C28-1 59-1 51 21H64V32C83 21 83 49 64 42V52H24V41C43 50 43 24 24 31Z" fill="url(#a)" transform="rotate(-13 45 30) translate(0 -4)"/></g><path d="M28 21 34 19M39 18 43 17" stroke="white" stroke-width="3"/>`,
 Racing:`<path d="M46 8Q80-1 95 11L81 36Q63 23 35 35Z" fill="white"/><path fill="#474f60" d="M45 8l11-2-4 8-11 2ZM52 14l10-1-4 8-10 1ZM66 5h10l-4 8H62ZM72 13l10 1-4 8-10-1ZM86 7l10 4-4 7-10-4ZM44 23l4-1-4 8-8 2ZM58 21h10l-4 8h-10ZM78 22l10 4-6 8-9-4Z"/><g transform="skewX(-12) translate(9 0)" stroke="#b52029" stroke-width="2"><path d="M13 43 24 25Q45 19 65 25L74 38 89 43V56H12Z" fill="url(#a)"/><path d="m23 39 7-11h29l9 10Z" fill="#f3fcff"/><path d="M44 27v12"/><g fill="#545461" stroke="#383943"><circle cx="29" cy="56" r="10"/><circle cx="71" cy="56" r="10"/></g><path d="M25 56h8m34 0h8" stroke="#effaff" stroke-width="7" stroke-linecap="round"/></g><path d="M1 43H16M6 36H19" stroke="#ff474b" stroke-width="3"/>`,
 'Action RPGs':`<g stroke="#656494" stroke-width="2.2"><path d="m14 3 16 6 46 46-9 9-46-46Zm72 0-16 6-46 46 9 9 46-46Z" fill="url(#s)"/><path d="M19 44 37 62M81 44 63 62" stroke="#d6a13e" stroke-width="7"/><path d="M50 11 75 23Q78 54 50 69 22 54 25 23Z" fill="#ffd866"/><path d="M50 17 69 27Q69 51 50 62 31 51 31 27Z" fill="url(#a)"/><path d="m50 28 8 12-8 12-8-12Z" fill="white" stroke="#be9bff"/></g>`,
 Metroidvanias:`<circle cx="51" cy="33" r="31" fill="#adf0ff"/><circle cx="64" cy="20" r="12" fill="#fff"/><path d="m5 55 15-8V30l-4-1 11-16 9 16-4 1v9l10-4V19h-4L49 2l10 17h-4v17l9 6v-8h-4l12-16 10 16h-5v17l16 7-24 6H28Z" fill="url(#a)" stroke="#223a76" stroke-width="2"/><path d="M43 63V52Q49 39 55 52V63M26 32v6m22-16v6m22 8v6" stroke="#fff4bd" stroke-width="3" fill="#fff4bd"/><path d="m3 18 6 1 5-5-3 8ZM83 11l4 1 5-4-4 7Z" fill="#223a76"/>`,
 'Pinball & brick breakers':`<g stroke="#c43687" stroke-width="2"><rect x="11" y="8" width="22" height="12" rx="3" fill="#fca6ce"/><rect x="37" y="8" width="22" height="12" rx="3" fill="#ee5b91"/><rect x="63" y="8" width="22" height="12" rx="3" fill="#ffd36e" transform="rotate(14 70 14)"/><rect x="22" y="23" width="22" height="12" rx="3" fill="#ffd36e"/><path d="m21 43 21 15q5 8-3 8L13 56C1 49 9 34 21 43Zm58 0L58 58q-5 8 3 8L87 56C99 49 91 34 79 43Z" fill="url(#a)"/></g><circle cx="58" cy="37" r="12" fill="url(#s)" stroke="#798692" stroke-width="2"/><circle fill="#fff" cx="54" cy="33" r="4"/>`,
 'Arcade & reflex':`<path d="m13 43 24-14 49 10v18L62 68l-49-9Z" fill="url(#a)" stroke="#42801f" stroke-width="2"/><path d="M14 43 38 31 84 39 62 53Z" fill="#f9fff2"/><path d="M39 43V20" stroke="#4f5968" stroke-width="7"/><circle cx="39" cy="18" r="14" fill="#fc4858" stroke="#c92940" stroke-width="2"/><ellipse cx="35" cy="13" rx="6" ry="4" fill="#ffcbcf"/><ellipse cx="57" cy="43" rx="6" ry="4" fill="#ff4251"/><ellipse cx="69" cy="39" rx="6" ry="4" fill="#ffab09"/>`,
 'Fighting & beat em ups':`<g transform="rotate(-13 50 36)" stroke="#c6451c" stroke-width="2.5"><path d="M28 54Q18 44 20 25C20 9 31 4 50 4Q78 4 74 28L68 47 58 55Z" fill="url(#a)"/><path d="M39 37Q44 24 58 31C54 12 75 12 75 25Q79 42 61 51" fill="url(#a)"/><rect x="28" y="49" width="38" height="18" rx="5" fill="#ff9639"/><path d="M30 23Q30 12 50 13" fill="none" stroke="#fff2cf" stroke-width="6" stroke-linecap="round"/><path d="M38 56H55" stroke="white" stroke-width="5"/></g>`,
 SHMUPS:`<path d="M8 48 39 30 49 2 60 30 91 48V63L61 54 59 65 49 57 39 65 36 54 8 63Z" fill="url(#a)" stroke="#303f94" stroke-width="2.5" stroke-linejoin="round"/><path d="M36 50 49 7 62 50 49 43Z" fill="white"/><path d="m49 21 5 16H44Z" fill="#21cbec"/><path d="m18 8 1 22m63-22-1 22" stroke="#fe6955" stroke-width="3"/><path d="M19 34v11m62-11v11" stroke="#484c8c" stroke-width="5"/>`,
 Sports:`<path d="M5 57Q49 28 95 58Q50 77 5 57Z" fill="#65d277"/><g transform="rotate(-18 50 32)"><circle cx="50" cy="32" r="29" fill="url(#s)" stroke="#465468" stroke-width="2"/><path d="m50 21 11 8-4 12H43l-4-12ZM39 6l11-3 11 3-11 6ZM21 29l6-13 3 10-6 10ZM79 29l-6-13-3 10 6 10ZM28 50l10 1 5 9ZM72 50l-10 1-5 9Z" fill="#364256"/><path d="M50 21V8M39 29l-12-4M61 29l12-4M43 41l-6 10M57 41l6 10" fill="none" stroke="#364256" stroke-width="2"/></g>`,
 'Rhythm & music':`<path d="M20 48V35a30 30 0 0 1 60 0v13" fill="none" stroke="#9d48bf" stroke-width="7"/><g fill="url(#a)" stroke="#7b3089" stroke-width="2"><rect x="12" y="31" width="17" height="29" rx="8"/><rect x="71" y="31" width="17" height="29" rx="8"/></g><path d="M47 53V26l16-5v11l-12 3v20c0 11-21 13-19 3Q34 50 47 53Z" fill="#df50bd"/>`
}
function logo(title,id,hue,kind=title){
 const a='a'+id
 const icon=Object.hasOwn(designs,kind)?designs[kind]:'<circle cx="50" cy="36" r="30" fill="url(#a)"/><text x="50" y="48" font-family="Nunito" font-size="35" font-weight="900" text-anchor="middle" fill="#fff">'+(title.match(/[\p{L}\p{N}\p{Extended_Pictographic}]/u)?.[0]||'✦')+'</text>'
 return '<svg class="os-mark" viewBox="0 0 100 72" aria-hidden="true"><defs><linearGradient id="'+a+'" x1="0" x2=".22" y2="1"><stop stop-color="hsl('+hue+' 96% 76%)"/><stop offset="1" stop-color="hsl('+hue+' 84% 47%)"/></linearGradient><linearGradient id="s'+id+'" x2=".4" y2="1"><stop stop-color="#e8fbff"/><stop offset=".35" stop-color="#fff"/><stop offset="1" stop-color="#a2bdcd"/></linearGradient></defs>'+icon.replaceAll('#a)','#'+a+')').replaceAll('#s)','#s'+id+')')+'</svg>'
}
const more={
 'Action & adventure':'<circle cx="50" cy="36" r="31"/><circle cx="50" cy="36" r="24" fill="#fff"/><path d="M27 53 45 30 73 17 56 42Z"/><path d="M27 53 45 30 56 42Z" fill="#fe5769"/>',
 'Story adventures':'<path d="M8 11Q31 3 50 17Q69 3 92 11V60Q69 52 50 66Q31 52 8 60Z"/><path d="M14 6Q31 1 50 13Q69 1 86 6V53Q69 47 50 59Q31 47 14 53Z" fill="white"/><path d="M50 14V59M22 20 42 24M22 29 42 33M22 38 42 42M76 20 58 24M76 29 58 33M76 38 58 42"/>',
 'Strategy & tactics':'<path d="M26 7H37V14H45V7H55V14H63V7H74V25L66 33 70 52 78 55V66H22V55L30 52 34 33 26 25Z"/><path d="M33 33H67M29 52H70M26 59H74" stroke="#fff"/>',
 Puzzles:'<path d="M13 12H43V21C60 9 60 40 43 30V40H32C42 59 13 59 23 40H13Z"/><path transform="translate(4 2)" fill="#ffc949" d="M52 32H62C50 14 81 14 71 32H82V60H52V51C32 62 32 34 52 42Z"/>',
 'Roguelikes & dungeon crawlers':'<path d="M14 18 49 3 85 18V54L49 69 14 54Z"/><path d="M14 18 49 33 85 18M49 33V69M14 18 49 54 85 18M49 3V33" fill="none" stroke="white"/>',
 Platformers:'<path d="M5 49H33V65H5ZM36 36H64V52H36ZM67 23H95V39H67Z"/><circle cx="19" cy="32" r="11" fill="#ffd548"/><path d="M80 22V3L96 9 80 14Z" fill="#ff5969"/>',
 RPGs:'<path d="M50 6 77 22 67 60 50 69 33 60 23 22Z"/><path d="M50 6 40 25 50 69 60 25Z" fill="#fff9"/><path d="M24 22H76M9 24V36M3 30H15M90 4V20M82 12H98"/>',
 'First & third person shooters':'<circle cx="50" cy="36" r="27"/><circle cx="50" cy="36" r="20" fill="white"/><circle cx="50" cy="36" r="6" fill="#ff4f51"/><path d="M50 2V22M50 50V70M16 36H36M64 36H84" stroke-width="5"/>',
 'Word & matching puzzles':'<g transform="rotate(-11 32 32)"><rect x="8" y="8" width="49" height="49" rx="8"/><path d="M21 45 32 20 43 45M26 36H38" stroke="white" stroke-width="5" fill="none"/></g><g transform="rotate(9 70 42)"><rect x="53" y="23" width="39" height="39" rx="7" fill="#feb34e"/><path d="M66 35H79L66 51H79" stroke="#fff" stroke-width="4" fill="none"/></g>',
 'Simulation & sandbox':'<path d="M14 24 51 5 86 24 51 46ZM14 24V49L51 69V45ZM86 24V49L51 69V45Z"/><path d="m14 24 37-19 35 19-35 21Z" fill="#a8db59"/><path d="m14 33 37 20 35-20" fill="none" stroke="#eaffc9" stroke-width="4"/>',
 'Run & gun':'<path d="M12 50 39 42 32 18 52 7Q60 39 81 43L90 48 88 60H22Z"/><path d="M19 53H87M48 29 59 23M53 36 65 30" stroke="white" stroke-width="4"/><path d="M6 19H25M12 28H29M5 37H23"/>',
 'Deckbuilders & card games':'<rect x="15" y="14" width="40" height="52" rx="6" transform="rotate(-19 35 40)"/><rect x="43" y="7" width="42" height="57" rx="6" fill="white" transform="rotate(12 64 36)"/><path d="M68 18 76 38 60 52 52 32Z" fill="#ff456a" stroke="none"/>',
 'Tower defense':'<path d="M16 59V21H28V30H39V21H46V61ZM49 61V8H60V17H70V8H82V61Z"/><path d="M28 59V47Q33 40 38 47V59M60 31H70M60 42H70" fill="white" stroke="white"/>',
 'Visual novels & choices':'<path d="M9 10H78Q90 10 90 22V44Q90 55 78 55H44L25 68V55H19Q8 55 8 44Z"/><path d="M27 26H69M27 38H54" stroke="white" stroke-width="6"/>',
 'Arena & twin-stick shooters':'<path d="M10 48H91V61H10Z"/><path d="M29 48 20 20M71 48 80 20" stroke-width="7"/><circle cx="20" cy="20" r="12"/><circle cx="80" cy="20" r="12" fill="#ff6767"/>',
 'Flight & space combat':'<path d="M49 3Q68 12 68 43L79 61 58 54 50 67 41 54 20 61 31 43Q31 14 49 3Z"/><circle cx="50" cy="29" r="10" fill="white"/><path d="M42 55 50 68 57 55" fill="#ffac48"/>',
 'Collections & game libraries':'<rect x="10" y="8" width="18" height="54" rx="4"/><rect x="32" y="13" width="19" height="49" rx="4" fill="#ffc558"/><path d="M53 14 72 8 89 57 70 63Z"/><path d="M16 17H22M38 24H45M62 22 72 19" stroke="white" stroke-width="4"/>'
}
for(const [name,graphic] of Object.entries(more))designs[name]='<g fill="url(#a)" stroke="#415572" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4">'+graphic+'</g>'

 function bindSwipe(surface){
  surface.onpointerdown=down;surface.onpointermove=slide;
  surface.onpointercancel=surface.onpointerup=up
 }
 function mount(){
  stage=node('div');stage.id='os-stage';
  stage.innerHTML=`<div id="os-screen" aria-label="Channels"></div>

<button class="arrow" id="os-prev" aria-label="Previous page" disabled></button><button class="arrow" id="os-next" aria-label="Next page"></button>
<div id="os-dock">
<svg class="trim" viewBox="0 0 1100 116" preserveAspectRatio="none"><defs><linearGradient id="os-silver" x2="0" y2="1"><stop stop-color="#fbfcfd"/><stop offset=".12" stop-color="#e7ebef"/><stop offset=".65" stop-color="#c8ced3"/><stop offset="1" stop-color="#bac2ca"/></linearGradient></defs><path d="M-2 6H231C287 6 279 34 337 34H763C821 34 813 6 869 6H1102V120H-2" fill="url(#os-silver)" stroke="#14baf9" stroke-width="4"/><path d="M0 10H231C287 10 279 38 337 38H763C821 38 813 10 869 10H1100" fill="none" stroke="#fff" stroke-width="2"/></svg>
<button class="orb" id="os-brand" title="Wayfinder" aria-label="Wayfinder"><b>W</b></button>
<div id="os-hintsL" class="hints"></div><div id="os-hintsR" class="hints"></div><div class="time"><strong></strong><small></small></div>
<button class="orb" id="os-apps" title="Search"><svg viewBox="0 0 36 36" stroke="currentColor" stroke-width="3.6" fill="none" stroke-linecap="round"><circle cx="15" cy="15" r="10"/><path d="M23 23 32 32"/></svg></button>
</div><div id="os-dots"><i class="on"></i><i></i><i></i></div>
<section id="os-banner" hidden><div class="splash"><div class="aura"></div><div class="stamp"></div><div class="bubbles"></div></div><div id="os-boxart"></div><div class="copy"><div class="eyebrow"></div><div id="os-title"></div><div id="os-meta"></div></div><nav><button id="os-back">Back</button><button id="os-start">Start</button></nav></section>
`;
  $('#grid').replaceChildren(stage);screen=part('screen');
  for(const b of stage.querySelectorAll('.arrow'))b.innerHTML='<svg viewBox="0 0 42 62"><path d="M9 4Q4 1 4 8V54Q4 61 9 58L37 34Q41 31 37 28Z" fill="#20c0fc" stroke="#fff" stroke-width="2.5"/></svg>';
  part('prev').onclick=()=>turn(-1);part('next').onclick=()=>turn(1);
  part('brand').onclick=()=>home()&&!move?openWayfinderMenu():back();
  part('apps').onclick=()=>{if(move)finish(true);else if(query)back();else controller('search')};
  part('start').onclick=launch;part('back').onclick=back;
  part('boxart').oncontextmenu=e=>{e.preventDefault();if(!block&&current())openGame(presentationId,part('boxart'))};
  for(const surface of [screen,part('boxart'),stage.querySelector('.copy'),stage.querySelector('.splash')])bindSwipe(surface);
  pageKey=''
 }
 function time(){
  clearTimeout(clockTimer);
  if(move||!showing()||!home()||!stage?.isConnected||document.hidden)return;
  const date=new Date(),clock=stage.querySelector('.time');
  if(!topDialog()||window.appearanceAudition||$('#settings-dialog').open){
   clock.replaceChildren(node('strong','',date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})),node('small','',date.toLocaleDateString([],{weekday:'short',month:'numeric',day:'numeric'})))
  }
  clockTimer=setTimeout(time,60500-date.getSeconds()*1000)
 }
 function footer(){
  const total=items().length,count=Math.ceil(total/size),i=page();
  part('prev').disabled=detail?at()<=0:i===0;
  part('next').disabled=detail?at()>=total-1:i>=count-1;
  const dots=part('dots');dots.replaceChildren();
  if(count>7)dots.append(node('span','',integer(i+1)+' / '+integer(count)));
  else if(count>1)for(let j=0;j<count;j++)dots.append(node('i',j===i?'on':''));
  const clock=stage.querySelector('.time');
  if(home()&&!move)time();
  else clock.replaceChildren(node('b','',move?'Arrange channels':query?'Search results':sectionLabel().replace(/^★ /,'')),node('small','',move?'Move with D-pad or drag':integer(total)+(total===1?' game':' games')));
  part('brand').toggleAttribute('data-wayfinder-menu',home()&&!move);
  part('brand').title=move?'Cancel':home()?'Wayfinder':'Channel wall';
  part('brand').setAttribute('aria-label',part('brand').title);
  part('brand').firstElementChild.textContent=move?'×':home()?'W':'‹';
  part('hintsL').innerHTML=move?'<kbd>A</kbd> Save　<kbd>B</kbd> Cancel':home()&&!games.length?'<kbd>A</kbd> Add game':home()?'<kbd>A</kbd> Open　<button id="os-edit"><kbd>X</kbd> Channel</button>':'<kbd>A</kbd> '+(quick?'Play':'Preview')+'　<kbd>B</kbd> Back';
  if(part('edit'))part('edit').onclick=options;
  part('hintsR').innerHTML='<kbd>LT</kbd> <kbd>RT</kbd> Page';
  const search=part('apps');
  search.title=move?'Save':query?'Clear search':'Search';search.setAttribute('aria-label',search.title);
  search.firstElementChild.style.display=move||query?'none':'';
  search.dataset.sign=move?'✓':query?'×':''
 }
 function decorate(){
  clearTimeout(previewTimer);
  const tile=screen.children[at()%size],item=current();
  screen.querySelectorAll('.tip,.fan').forEach(n=>n.remove());
  screen.querySelectorAll('.showcase').forEach(n=>n.classList.remove('showcase'));
  for(const b of screen.querySelectorAll('button')){
   const on=b===tile;b.classList.toggle('sel',on);b.classList.toggle('presentation-selected',on);
   b.tabIndex=on?0:-1;b.setAttribute('aria-current',String(on))
  }
  if(!tile||!item||detail)return;
  const label=tile.querySelector('.label');
  const text=home()?integer(item.rows.length)+' games':integer(at()+1)+' / '+integer(items().length);
  const tip=node('span','tip'+(at()%size>=8?' above':''),text);
  tile.append(tip);
  // Check overflow after focus has laid out the new page. Reading scrollHeight
  // before appending the count used to force a second full layout on every turn.
  requestAnimationFrame(()=>{
   if(!tip.isConnected||tile.parentNode!==screen)return;
   if(label.scrollHeight>label.clientHeight+Math.max(2,label.clientHeight*.09)){
    tip.textContent=item.title;tip.classList.add('full')
   }
  });
  if(home())deferFan(tile,item)
 }
 function banner(){
  const g=current();
  const panel=part('banner');panel.hidden=!detail;stage.classList.toggle('detail',detail);screen.inert=detail;
  if(!detail||!g){part('boxart').replaceChildren();return}
  const group=groups.find(s=>s.genre===g.genre);
  // Keep a decoded thumbnail in place until the full-size image is ready.
  // Compare the node identity as well as the game to reject late decodes.
  const box=part('boxart'),preview=art(g),full=art(g,true);
  const light=image=>{
   const color=coverColor(image);
   if(color)panel.style.setProperty('--art-light',color)
  };
  panel.style.removeProperty('--art-light');
  preview.onload=()=>{if(box.firstChild===preview)light(preview)};
  box.replaceChildren(preview);
  full.onload=()=>full.decode().catch(()=>{}).then(()=>{
   if(box.firstChild!==preview||!full.naturalWidth)return;
   light(full);box.replaceChildren(full)
  });
  panel.style.setProperty('--h',group?.hue||197);
  part('title').textContent=g.title;part('title').classList.toggle('long',g.title.length>26);
  part('title').style.setProperty('--word',wordWidth(g.title));
  part('title').classList.toggle('epic',g.title.length>63);
  panel.querySelector('.eyebrow').classList.toggle('long',(g.genre||'').length>32);
  part('meta').textContent=(showFavoriteStatus(g)?'★   ':'')+integer(at()+1)+' / '+integer(items().length);
  panel.querySelector('.eyebrow').textContent=g.genre;
  panel.querySelector('.stamp').innerHTML=logo(g.genre,301,group?.hue||197,group&&setting(group).icon||g.genre);
  part('start').classList.add('primary');part('back').classList.remove('primary')
 }
 function warmChannels(){
  channelArt.clear();
  if(home()||query||document.hidden||groups.length<2)return;
  const at=groups.findIndex(g=>g.key===key);
  for(const delta of [-1,1]){
   const s=groups[(at+delta+groups.length)%groups.length];
   const rows=orderGames(games.filter(g=>s.favorite?g.favorite:!s.genre||s.genre===g.genre),sort);
   const shelf=s.favorite?'favorites':['all','favorites'].includes(s.genre)?{genre:s.genre}:s.genre||'all';
   const place=categoryPlaces[JSON.stringify(['osaka',shelf,''])];
   const i=place?Math.max(0,rows.findIndex(g=>g.id===place.id)):0;
   const start=Math.floor(i/size)*size;
   for(const g of rows.slice(start,start+size)){
    if(channelArt.has(g.id))continue;
    const image=art(g);
    image.fetchPriority='low';
    channelArt.set(g.id,{game:g,source:g.image,image})
   }
  }
 }
 function warm(){
  neighbors=[];
  if(home()||document.hidden)return;
  const start=page()*size;
  for(const i of [start-size,start+size]){
   if(i<0)continue;
   for(const g of filtered.slice(i,i+size)){
    const image=new Image();image.fetchPriority='low';image.decoding='async';image.src=listArtwork(g.image||'')||'icon/'+g.package;neighbors.push(image)
   }
  }
 }
 function fill(target,start){
  const rows=items();
  for(let i=0;i<size;i++){
   const pos=start+i,g=rows[pos];
   if(!g){
    const blank=node('div','tile empty');blank.append(node('div','face'));blank.setAttribute('aria-hidden','true');target.append(blank);continue
   }
   const t=home()?emblem(g,pos):game(g);t.dataset.pos=pos;
   if(target!==screen)t.classList.remove('game');
   if(g.title.length>(home()?19:30))t.classList.add('long');
   t.onclick=()=>{if(block||topDialog())return;if(move){reorder(pos);return}place(pos);accept()};
   t.oncontextmenu=e=>{e.preventDefault();if(block||topDialog()||move)return;drag=null;place(pos);if(home())options();else openGame(g.id,t)};
   target.append(t)
  }
  if(!rows.length)target.replaceChildren(node('div','nohits',query?'':favoritesOnly?'No favorites yet.':'No games in this channel.'));
 }
 // An inert neighbour follows a swipe. Hand its already decoded tiles to the
 // live grid at release, keeping only that grid in the controller focus order.
 let peek=null,lastTurn=-Infinity;
 // Retain just two detached game pages for direction reversals. Never cache
 // category buttons, whose callbacks refer to the current channel order.
 const pages=new Map();
 function neighbour(){
  const sheet=node('div','os-out');sheet.inert=true;sheet.setAttribute('aria-hidden','true');
  screen.before(sheet);return sheet
 }
 function stopSlide(keep){
  screen.getAnimations().forEach(a=>a.cancel());
  for(const n of stage.querySelectorAll('.os-out')){
   n.getAnimations().forEach(a=>a.cancel());
   if(n!==keep)n.remove()
  }
  peek=null;screen.style.transform=''
 }
 const shift=x=>'translateX('+x+'px)';
 function glide(n,from,to,remove=false,duration=237){
  const a=n.animate([{transform:shift(from)},{transform:shift(to)}],{duration,easing:'cubic-bezier(.22,.74,.2,1)'});
  if(remove)a.onfinish=()=>{if(n!==screen&&a.playState==='finished')n.remove()}
 }
 function draw(direction=0){
  if(!stage?.isConnected)mount();
  if(detail)pageSlot=null;
  const rows=items(),start=page()*size;
  if(home()||!rows.length)detail=false;
  stage.dataset.view=home()?'home':query?'search':'shelf';
  stage.classList.toggle('arrange',!!move);
  const token=JSON.stringify([home(),start,rows.slice(start,start+size).map(g=>home()?[g.key,g.title,g.rows.length,setting(g).icon]:[g.id,g.title,g.image,g.favorite]),favoritesOnly]);
  if(pageKey!==token){
   const slide=direction&&!reduced.matches&&!detail&&!move;
   const distance=slide?direction*innerWidth*.94:0;
   const incoming=slide&&peek?.start===start?peek:null;
   // During a run of button repeats the old page would still be moving
   // when the next arrives. Keep the directional cue but draw one sheet.
   const now=performance.now(),rapid=slide&&!incoming&&now-lastTurn<270;
   lastTurn=slide?now:-Infinity;
   const offset=incoming?.offset||0;
   const next=incoming?.el||pages.get(token);
   pages.delete(token);
   stopSlide(next);
   if(slide){
    const out=screen;
    out.id='';out.className=rapid?'os-out instant':'os-out';out.inert=true;
    out.querySelector('.presentation-selected')?.classList.remove('presentation-selected');
    for(const b of out.querySelectorAll('.game'))b.classList.remove('game');
    if(!home()){
     pages.set(pageKey,out);
     if(pages.size>2)pages.delete(pages.keys().next().value)
    }
    glide(out,offset,-distance,true);
    screen=next||node('div');screen.className='';screen.id='os-screen';screen.inert=false;
    screen.removeAttribute('aria-hidden');screen.style.transform='';
    bindSwipe(screen);
    if(!screen.isConnected)out.after(screen);
    if(next){
     for(const b of screen.querySelectorAll('.row'))b.classList.add('game')
    }else fill(screen,start);
    if(rapid)glide(screen,distance*.095,0,false,165);
    else glide(screen,distance+offset,0)
   }else{
    screen.replaceChildren();fill(screen,start)
   }
   pageKey=token;
   warm()
  }else if(detail)stopSlide();
  footer();decorate();banner()
 }
 function render(){
  pages.clear();pageSlot=null;collect();
  if(!filtered.some(g=>g.id===presentationId))presentationId=filtered[0]?.id??null;
  $('#empty').hidden=$('#load').hidden=true;draw();warmChannels()
 }
 function focus(){
  const b=detail?part('start'):screen?.querySelector('.sel')||$('#grid .show-all-matches')||part('brand');
  if(b&&!topDialog()&&!editingField()&&document.activeElement!==b){
   if(b.parentNode===screen){
    if(!home())controllerGameId=presentationId;
    b.focus({preventScroll:true})
   }else controllerFocus(b,true)
  }
 }
 // Keep the preferred tile when the last page has fewer than twelve games.
 let pageSlot=null;
 function place(i,paging=false){
  if(!paging)pageSlot=null;
  if(!items().length)return;
  const old=page(),g=items()[Math.max(0,Math.min(items().length-1,i))];
  if(home())key=g.key;
  else presentationId=controllerGameId=g.id;
  if(page()!==old||detail)draw(Math.sign(page()-old));else decorate();
  focus();queueCarouselSave()
 }
 function select(i){
  if(wall||!stage?.isConnected){wall=false;draw()}
  place(i)
 }
 function open(s){
  if(!s)return;
  pageSlot=null;key=s.key;wall=false;detail=false;move=null;query=$('#search').value='';
  desktopRecent=false;favoritesOnly=s.favorite;setGenre(s.genre,true);focus();persist()
 }
 function turn(d){
  if(detail)return place(at()+d);
  if(page()+d<0||(page()+d)*size>=items().length)return;
  if(move)reorder(Math.max(0,Math.min(groups.length-1,at()+d*size)));
  else{
   pageSlot??=at()%size;
   place((page()+d)*size+pageSlot,true)
  }
 }
 function launch(){if(!topDialog()&&!home()&&current())play(presentationId,detail?part('start'):screen.querySelector('.sel'))}
 function accept(){
  if(move)return finish(true);
  if(home()&&!games.length)return appPicker();
  if(!current())return;
  if(detail)return document.activeElement===part('back')?back():launch();
  if(!home()&&quick)return launch();
  effect('select');
  const b=screen.querySelector('.sel').getBoundingClientRect();
  if(home())open(current());else{detail=true;draw();focus()}
  if(!reduced.matches){
   const target=detail?part('banner'):screen;
   target.style.transformOrigin=(b.x+b.width/2-target.getBoundingClientRect().left)+'px '+(b.y+b.height/2-target.getBoundingClientRect().top)+'px';
   target.animate([{opacity:.18,transform:'scale(.52)'},{opacity:1,transform:'scale(1)'}],{duration:295,easing:'cubic-bezier(.16,.74,.18,1)'})
  }
 }
 function back(){
  pageSlot=null;
  if(move)finish(false);
  else if(detail){detail=false;draw();focus()}
  else if(query||librarySearchFocused()){native?.hideKeyboard?.();$('#search').blur();query=$('#search').value='';update();focus();persist()}
  else if(!wall){wall=true;render();focus();persist()}
  else openWayfinderMenu();
  return true
 }
 function edit(group,patch){
  custom.set(group.key,{...setting(group),...patch});render();focus();persist()
 }
 function icons(group){
  const choices=Object.keys(designs);
  libraryChoices('Icon · '+group.title,[...choices.map(icon=>[icon,()=>edit(group,{icon})]),['Automatic',()=>edit(group,{icon:null})]],6);
  const list=$('#kyoto-index div');list.classList.add('os-icons');
  list.querySelectorAll('button').forEach((b,i)=>{
   if(!choices[i])return;
   b.title=b.textContent;b.setAttribute('aria-label',b.title);
   b.innerHTML=logo('',i+100,group.hue,choices[i])
  });
  controllerFocus(list.children[Math.max(0,choices.indexOf(setting(group).icon||Object.keys(designs)[group.id]))],true)
 }
 function pinPicker(group,ids){
  const pool=orderGames(group.rows.slice(),'az');
  if(!pool.length){toast('No games in this channel yet');return}
  const chosen=ids.filter(id=>pool.some(g=>g.id===id)).slice(0,3);
  const letters=new Map();
  pool.forEach((g,i)=>{const l=sendaiLetter(g);if(!letters.has(l))letters.set(l,i)});
  const pages=Math.ceil(pool.length/size);
  function show(at=0){
   const from=at-at%size,rows=pool.slice(from,from+size);
   const page=from/size;
   const jump=()=>{
    const entries=[['Back',()=>show(at)],...Array.from(letters,([letter,index])=>[letter,()=>show(index)])];
    const pins=chosen.map(id=>pool.findIndex(g=>g.id===id));
    libraryChoices('Jump to letter',[...entries,...pins.map(i=>[pool[i].title,()=>show(i)])],6);
    const list=$('#kyoto-index div');list.classList.add('os-letters');
    pins.forEach((index,i)=>{
     const b=list.children[entries.length+i],g=pool[index];
     b.dataset.row=Math.ceil(entries.length/6);b.dataset.column=i*2;
     b.style.gridColumn=(i*2+1)+' / span 2';
     b.classList.add('os-bookmark');b.replaceChildren(art(g),node('span','',g.title));b.title=g.title
    })
   };
   const previous=()=>show((page+pages-1)%pages*size),next=()=>show((page+1)%pages*size);
   const save=()=>edit(group,{mode:chosen.length?'pins':'daily',ids:chosen});
   const actions=pages>1?[['‹ Previous',previous],['Jump A–Z',jump],['Next ›',next]]:[];
   actions.push(['Save',save]);
   libraryChoices('Pin up to three · '+group.title,[...rows.map(g=>[g.title,()=>{}]),...actions],4);
   const list=$('#kyoto-index div'),buttons=[...list.children],done=buttons.at(-1);
   list.classList.add('os-pins');
   if(pages>1){
    const count=node('small','',integer(page+1)+' / '+integer(pages));
    buttons[rows.length+1].append(count);
    buttons[rows.length].style.gridColumnStart='1'
   }else done.style.gridColumn='1/-1';
   const renderPins=()=>{
    rows.forEach((g,i)=>{
     const position=chosen.indexOf(g.id),b=buttons[i];
     b.setAttribute('aria-pressed',String(position>=0));
     b.dataset.pin=position>=0?position+1:''
    });
    done.textContent='Save '+chosen.length+' / 3'
   };
   rows.forEach((g,i)=>{
    const b=buttons[i];b.classList.add('os-pick');b.title=g.title;
    b.replaceChildren(art(g),node('span','',g.title));
    // Toggle without closing the sheet or sending focus back to the first tile.
    b.onclick=()=>{
     const index=chosen.indexOf(g.id);
     if(index>=0)chosen.splice(index,1);
     else if(chosen.length<3)chosen.push(g.id);
     else{toast('Unpin one game first');return}
     renderPins()
    }
   });
   buttons.slice(rows.length).forEach((b,i)=>{
    b.dataset.row=Math.ceil(rows.length/4);b.dataset.column=i;
    b.classList.add('os-command')
   });
   renderPins();controllerFocus(buttons[at-from],true)
  }
  show(Math.max(0,pool.findIndex(g=>g.id===chosen[0])))
 }
 function options(){
  if(!home()||!current())return;
  const g=current(),pref=setting(g);
  libraryChoices(g.title,[
   ['Channel icon',()=>icons(g)],
   ['Arrange channels',()=>{move={order:groups.map(s=>s.key)};draw();focus()}],
   [(pref.mode==='last'||pref.mode==='pins'?'':'✓ ')+'Daily selection',()=>edit(g,{mode:'daily'})],
   [(pref.mode==='last'?'✓ ':'')+'Last played',()=>edit(g,{mode:'last'})],
   [(pref.mode==='pins'?'✓ ':'')+'Pin covers…',()=>pinPicker(g,pref.ids||[])],
   ['Use library order',()=>{order=[];render();focus();persist()}]
  ],2)
 }
 function reorder(i){
  if(!move||i<0||i>=groups.length||at()===i)return;
  const old=page(),[g]=groups.splice(at(),1);groups.splice(i,0,g);
  move.order=groups.map(g=>g.key);draw(Math.sign(page()-old));focus()
 }
 function finish(save){
  if(save)order=move.order;
  move=null;render();focus();if(save)persist()
 }
 function down(e){
  if(!e.isPrimary||e.button!==0||topDialog())return;
  block=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId};
  if(move&&e.target.closest('[data-pos]')){
   key=groups[Number(e.target.closest('[data-pos]').dataset.pos)].key;decorate()
  }
 }
 function slide(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!block){
   if(move?Math.hypot(dx,dy)<11:Math.abs(dx)<Math.max(11,Math.abs(dy)))return;
   block=true;clearTimeout(previewTimer);stopSlide();e.currentTarget.setPointerCapture(e.pointerId)
  }
  if(move){
   const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-pos]');
   if(slot)reorder(Number(slot.dataset.pos));return
  }
  if(reduced.matches||detail)return;
  const dir=dx<0?1:-1,start=(page()+dir)*size,span=innerWidth*.94;
  if(peek&&peek.start!==start){peek.el.remove();peek=null}
  if(!peek&&start>=0&&start<items().length){
   peek={el:neighbour(),start};fill(peek.el,start)
  }
  // Resist dragging past an end, and keep both pages under the finger.
  drag.offset=-dir*Math.min(Math.abs(dx)*(peek?1:.18),peek?span:span*.07);
  screen.style.transform=shift(drag.offset);
  if(peek){peek.offset=drag.offset;peek.el.style.transform=shift(drag.offset+dir*span)}
 }
 function up(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,offset=drag.offset||0;drag=null;
  if(!block||move)return;
  if(e.type!=='pointercancel'&&Math.abs(dx)>Math.min(68,innerWidth*.08)){
   const old=page();turn(dx<0?1:-1);
   if(page()!==old||detail)return
  }
  if(offset){
   if(peek)glide(peek.el,offset-Math.sign(offset)*innerWidth*.94,-Math.sign(offset)*innerWidth*.94,true);
   peek=null;screen.style.transform='';glide(screen,offset,0)
  }
  if(home())decorate()
 }
 function control(action){
  if(librarySearchFocused())return false;
  if(action==='back')return back();
  if(action==='menu'||action==='apps')return false;
  if(action==='search'){
   if(move)return true;
   if(detail){detail=false;draw()}
   $('#search').focus({preventScroll:true});native?.showKeyboard?.();return true
  }
  if(action==='activate'){
   if(document.activeElement?.matches('.show-all-matches,#os-brand,#os-apps,#os-edit,#os-prev,#os-next'))document.activeElement.click();
   else accept();
   return true
  }
  if(action==='edit'&&home()){if(!move)options();return true}
  if(action==='favorite'&&home())return true;
  if(action==='pageDown'||action==='pageUp'){turn(action==='pageDown'?1:-1);return true}
  if(action==='genreNext'||action==='genrePrev'){
   const d=action==='genreNext'?1:-1;
   if(move)reorder(at()+d);
   else if(home())place((at()+d+groups.length)%groups.length);
   else open(groups[(groups.findIndex(g=>g.key===key)+d+groups.length)%groups.length]);
   return true
  }
  const delta={up:-4,down:4,left:-1,right:1}[action];
  if(!delta)return false;
  if(detail){
   if(Math.abs(delta)===1){
    const start=delta===1;part('start').classList.toggle('primary',start);part('back').classList.toggle('primary',!start);
    controllerFocus(part(start?'start':'back'),true)
   }
   return true
  }
  if(move){reorder(at()+delta);return true}
  if(document.activeElement?.closest('#os-dock')){
   if(action==='up')focus();
   else if(Math.abs(delta)===1)controllerFocus(part(delta>0?'apps':'brand'),true);
   return true
  }
  if(action==='down'&&(at()%size>=8||at()-at()%4+4>=items().length)){controllerFocus(part('brand'),true);return true}
  if(action==='up'&&at()%size<4){openWayfinderMenu();return true}
  place(at()+delta);return true
 }
 function leave(){
  clearTimeout(previewTimer);clearTimeout(clockTimer);
  lastTurn=-Infinity;pages.clear();channelArt.clear();stage=null;screen=null;peek=null;pageSlot=null;drag=move=null;neighbors=[];groups=[];detail=false
 }
 function init(){
  document.fonts.ready.then(()=>{widths.clear()});
  const group=node('div');group.id='os-options';group.hidden=true;
  for(const [id,title,values] of [
   ['sky','Channel finish',[['pearl','Pearl'],['evening','Evening']]],
   ['launch','Opening a game',[['banner','Start screen'],['quick','Quick launch']]],
   ['motion','Channel artwork',[['fan','Reveal covers'],['still','Still emblems']]]
  ]){
   const row=node('div','settings-row'),label=node('label','',title),select=node('select');
   label.htmlFor=select.id='os-'+id;
   for(const [val,name] of values)select.add(new Option(name,val));
   select.onchange=()=>{
    configure({sky:part('sky').value,quick:part('launch').value==='quick',still:part('motion').value==='still'});
    if(quick)detail=false;
    syncAppearanceStyles();syncSystemBarColor();render();updateAppearancePreview();layoutPreview();persist()
   };
   row.append(label,select);group.append(row)
  }
  $('#fs-options').after(group);
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){clearTimeout(previewTimer);clearTimeout(clockTimer)}
   else if(showing()&&stage&&home()){time();decorate()}
  })
 }
 return {render,init,configure,prefs,state,restore,snapshot,resume,rename,sectionsForWall,open,focus,home,select,back,control,options,leave,
  artwork:()=>detail?part('boxart')?.firstChild:home()?null:screen?.querySelector('.sel img')}
})();
