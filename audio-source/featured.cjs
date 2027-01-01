// Rebuild the original sound packs with node audio-source/featured.cjs.
// Each contact uses [start ms, fundamental Hz, end Hz, duration ms, strength].
// A short attack and a tapered release keep repeated moves quiet on small speakers.
const fs=require('node:fs'),path=require('node:path');
const packs={
 // Aperture: a felt-lined carrier, two stops on advance, then a shutter
 // with a delayed return. The short move has no sustained pitch.
 aperture:{
  partials:[[1,1],[1.69,.36],[3.8,.18]],attack:.45,decay:6.6,
  move:[[0,398,190,43,.245],[3,1450,790,15,.078]],
  page:[[0,483,200,48,.21],[37,266,126,67,.27],[63,930,446,31,.12]],
  select:[[0,705,520,27,.18],[12,330,210,56,.28]],
  back:[[0,331,184,54,.26],[26,482,329,36,.12]],
  launch:[[0,514,186,54,.25],[9,1577,910,32,.12],[18,226,139,85,.21],[90,678,355,40,.2],[99,273,195,92,.26],[124,1312,772,35,.09]],
  brush:{
   move:[[0,23,870,3400,.092],[3,41,300,1170,.085]],
   page:[[0,59,400,2100,.2],[37,21,1400,5500,.23],[59,24,570,3900,.155]],
   select:[[0,19,2200,7300,.2],[8,28,420,3200,.22]],
   back:[[0,31,760,2400,.22],[21,45,490,1500,.16]],
   launch:[[0,21,1830,6650,.28],[8,51,620,4550,.31],[24,74,240,1600,.17],[89,28,1900,5600,.26],[97,41,320,3400,.27],[119,32,680,4600,.14]]
  }
 },
 // Detent. Short switch contacts and a bright two-note power-on sound.
 detent:{
  partials:[[1,1],[3,.16],[5,.055]],attack:.55,decay:5.2,
  move:[[0,1220,897,21,.18],[3,390,280,28,.22]],
  page:[[0,480,275,46,.26],[21,1220,950,33,.2],[25,590,440,59,.19]],
  select:[[0,390,190,40,.32],[13,980,960,74,.24]],
  back:[[0,710,560,55,.21],[18,280,220,52,.22]],
  launch:[[0,420,170,46,.29],[16,660,660,101,.24],[64,990,990,170,.23]],
  brush:{move:[[0,8,970,5300,.08]],page:[[0,15,500,4300,.1]],select:[[0,13,830,4500,.12]],back:[[0,12,590,3400,.1]],launch:[[0,19,690,4100,.12]]}
 },
 // Checkout. A light plastic detent, a hollow case latch and a short
 // scanner chirp on launch. Leave enough silence between move repeats.
 checkout:{
  partials:[[1,1],[2.71,.28],[4.15,.08]],attack:.85,decay:5.1,
  move:[[0,747,422,28,.25],[2,301,210,38,.23],[10,1130,540,16,.09]],
  page:[[0,681,280,49,.26],[47,392,216,67,.38],[55,1140,627,29,.18]],
  select:[[0,826,417,33,.31],[19,423,243,62,.36],[21,1335,672,26,.13]],
  back:[[0,457,320,47,.36],[33,325,174,66,.27]],
  launch:[[0,562,232,61,.3],[32,733,429,37,.24],[77,1490,1490,130,.22],[84,745,745,110,.12]],
  brush:{move:[[0,15,860,4500,.115]],page:[[2,52,490,2400,.18],[43,24,1100,4700,.17]],
   select:[[0,21,1100,5300,.15]],back:[[3,32,740,3510,.13]],launch:[[0,38,510,3600,.2]]}
 },
 // Carbon: a dry switch with a lighter return on page turns.
 carbon:{
  partials:[[1,1],[3,.11],[5,.04]],attack:1.2,decay:6.2,
  move:[[0,1340,420,25,.28],[0,275,100,34,.39]],
  page:[[0,1340,420,25,.33],[0,275,100,34,.39],[34,860,280,35,.33]],
  select:[[0,980,420,48,.38],[10,490,265,59,.38]],
  back:[[0,780,330,39,.4],[12,240,105,45,.37]],
  launch:[[0,920,490,54,.32],[38,620,400,61,.35],[88,784,786,152,.36]]
 },
 // Pointer: a soft key contact and a short confirming interval.
 pointer:{
  partials:[[1,1],[2,.16],[2.98,.036]],attack:1.6,decay:6,
  move:[[0,590,430,56,.4],[0,1630,1000,20,.16]],
  page:[[0,590,430,56,.4],[38,975,822,95,.34]],
  select:[[0,590,520,72,.41],[50,880,876,122,.32]],
  back:[[0,870,420,80,.46]],
  launch:[[0,554,550,126,.34],[60,830,831,155,.3],[118,1108,1108,212,.27]]
 },
 // Ripple: rounded pitch sweeps without a looping tail.
 ripple:{
  partials:[[1,1],[2.01,.08]],attack:2.1,decay:5.8,
  move:[[0,570,1020,89,.29],[0,330,435,73,.21]],
  page:[[0,570,1020,89,.29],[43,945,1280,126,.25]],
  select:[[0,470,850,110,.36],[52,718,980,140,.26]],
  back:[[0,1020,495,102,.3],[0,330,293,122,.23]],
  launch:[[0,330,660,184,.29],[70,525,785,205,.25],[133,747,1047,235,.22]]
 },
 // Vellum uses short, hollow wooden contacts. The shelf has a second, softer stop.
 vellum:{
  partials:[[1,1],[2.66,.34],[4.96,.13]],attack:1.25,decay:5.9,
  move:[[0,380,350,46,.38],[2,228,200,19,.1]],
  page:[[0,388,365,55,.36],[59,293,271,76,.31]],
  select:[[0,483,451,95,.42],[3,238,229,50,.12]],
  back:[[0,289,242,69,.39],[4,163,136,34,.12]],
  launch:[[0,349,349,174,.37],[76,523,523,215,.33]],
 },
 // Damped, paired resonances. A second tap marks a page of rows.
 pebble:{
  partials:[[1,1],[2.74,.22],[4.1,.07]],attack:2.4,decay:5.6,
  move:[[0,504,423,39,.52],[5,967,713,18,.13]],
  page:[[0,470,432,64,.53],[42,646,581,65,.39]],
  select:[[0,587,582,84,.51],[44,880,873,108,.45]],
  back:[[0,659,644,66,.51],[41,440,423,93,.42]],
  launch:[[0,440,439,143,.43],[59,659,654,161,.39],[117,880,875,189,.36]]
 },
 // Airy paired oscillators, a restrained high overtone, and a suspended
 // chord that opens out only on launch. Keep repeated focus changes dry.
 prism:{
  partials:[[1,.68],[1.006,.32],[2.005,.14],[3.003,.048]],attack:7,decay:4.4,
  move:[[0,754,698.46,74,.48]],
  page:[[0,349.23,392,132,.38],[34,523.25,587.33,146,.25]],
  select:[[0,523.25,523.25,171,.36],[56,783.99,783.99,212,.29],[101,1046.5,1046.5,186,.13]],
  back:[[0,698.46,659.25,143,.33],[51,392,349.23,168,.34]],
  launch:[[0,261.63,261.63,346,.30],[44,392,392,357,.25],[89,587.33,587.33,394,.22],[141,783.99,783.99,416,.16]]
 },
 // A card edge, a short drag over cloth, and the next card 105 ms later.
 // The entire deal is one sample so an interrupted deal leaves no timers.
 felt:{
  partials:[[1,.84],[1.79,.26],[3.11,.18]],attack:1.15,decay:6.2,
  move:[[0,429,209,41,.54]],
  page:[[0,347,170,75,.44],[105,424,204,62,.37]],
  select:[[0,301,195,79,.56],[18,608,387,42,.25]],
  back:[[0,560,262,67,.40],[55,284,164,80,.39]],
  launch:[[0,227,156,119,.59],[73,428,247,98,.43],[153,510,325,128,.38]],
  // Start, length, filter cutoffs and level for each brush of noise.
  brush:{
   move:[[0,36,1150,4800,.33]],
   page:[[0,94,670,4300,.49],[105,82,1070,5200,.38]],
   select:[[0,54,740,3920,.44]],
   back:[[0,116,660,2530,.42]],
   launch:[[0,132,800,4100,.46],[128,142,1200,4890,.34]]
  }
 },
 // Small mechanical detent. Close contacts fuse into one precise tick,
 // well inside the 65 ms repeat interval of the fastest shelf motion.
 dial:{
  partials:[[1,.87],[2.36,.31],[3.79,.14]],attack:.85,decay:5.2,
  move:[[0,1240,716,24,.53],[6,582,417,22,.39]],
  page:[[0,1040,760,26,.42],[23,914,652,29,.41],[49,761,530,44,.47]],
  select:[[0,952,807,31,.42],[11,574,560,94,.46],[38,1150,1120,63,.18]],
  back:[[0,822,681,46,.43],[25,481,368,76,.42]],
  launch:[[0,1024,930,38,.38],[16,380,374,173,.39],[58,568,560,157,.30],[101,1135,1120,139,.18]]
 },
 // Springy upward pitch bends, with an inverted contour for Back.
 // Rounded fundamental and a small octave keep the dock unobtrusive.
 pop:{
  partials:[[1,1],[2,.16],[3,.055]],attack:3.4,decay:4.8,
  move:[[0,505,990,55,.51]],
  page:[[0,335,598,80,.48],[48,511,910,81,.39]],
  select:[[0,516,780,87,.44],[49,779,1104,123,.38]],
  back:[[0,749,432,84,.45],[39,483,272,99,.40]],
  launch:[[0,349,500,124,.44],[59,523,694,127,.37],[111,698,854,176,.35],[159,1046,1109,194,.22]]
 }
};
const rate=44100;
const out=path.join(__dirname,'../app/src/main/assets/sounds');
for(const [name,pack] of Object.entries(packs)){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue;
 for(const cue of ['move','page','select','back','launch']){
  const notes=pack[cue],n=Math.ceil(rate*Math.max(...notes.map(([s,,,d])=>s+d),...(pack.brush?.[cue]||[]).map(([s,d])=>s+d))/1000);
  const pcm=Buffer.alloc(44+2*n);
  pcm.write('RIFF');pcm.writeUInt32LE(36+2*n,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
  pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(rate,24);
  pcm.writeUInt32LE(2*rate,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);
  pcm.write('data',36);pcm.writeUInt32LE(2*n,40);
  // Difference of two low-pass filters gives each stroke a paper-like band.
  let seed=241;
  const strokes=(pack.brush?.[cue]||[]).map(([start,d,lo,hi,gain])=>{
   let a=0,b=0;
   const k=1-Math.exp(-2*Math.PI*lo/rate),l=1-Math.exp(-2*Math.PI*hi/rate);
   return ms=>{
    const x=(ms-start)/d;
    if(x<0||x>=1)return 0;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const r=seed/2147483648-1;
    a+=k*(r-a);b+=l*(r-b);
    return (b-a)*gain*Math.sin(Math.PI*x)**.65;
   };
  });
  for(let i=0;i<n;i++){
   let signal=0;
   for(const [start,f,end,d,gain] of notes){
    const t=1000*i/rate-start;
    if(t<0||t>=d)continue;
    const x=t/d,angle=2*Math.PI*t*(f+(end-f)*x/2)/1000;
    const envelope=Math.sin(Math.PI/2*Math.min(1,t/pack.attack))*Math.exp(-pack.decay*x)*Math.min(1,(d-t)/6);
    for(const [multiple,level] of pack.partials){
     signal+=gain*level*envelope*Math.sin(angle*multiple)*Math.exp(-Math.max(0,multiple-1)*x);
    }
   }
   for(const stroke of strokes)signal+=stroke(i*1000/rate);
   pcm.writeInt16LE(Math.round(27000*Math.tanh(signal)),44+2*i);
  }
  fs.writeFileSync(path.join(out,name+'-'+cue+'.wav'),pcm);
 }
}
