// Rebuild the original Glide effects with node audio-source/glide.cjs.
// Frequencies sweep exponentially. The blade combines a filtered air sound with two quiet contacts.
const fs=require('node:fs'),path=require('node:path'),rate=44100;
const cues={
 move:[[0,890,470,.041,.82],[0,1320,1020,.023,.27]],
 page:[[0,530,350,.065,.74],[.026,830,650,.054,.25]],
 category:[[.092,360,210,.100,.47],[.116,810,690,.073,.22]],
 select:[[0,480,740,.082,.63],[.04,790,870,.089,.33]],
 back:[[0,730,380,.082,.63],[.04,390,300,.089,.33]],
 launch:[[0,350,490,.16,.48],[.065,540,740,.18,.39],[.126,870,1080,.19,.26]]
};
for(const [name,notes] of Object.entries(cues)){
 const n=Math.ceil(rate*Math.max(...notes.map(([s,,,d])=>s+d))),pcm=Buffer.alloc(44+2*n);
 pcm.write('RIFF');pcm.writeUInt32LE(36+n*2,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
 pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(rate,24);
 pcm.writeUInt32LE(2*rate,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);
 pcm.write('data',36);pcm.writeUInt32LE(2*n,40);
 let seed=42,low=0,band=0;
 for(let i=0;i<n;i++){
  const t=i/rate;
  let signal=0;
  for(const [start,f,end,d,gain] of notes){
   const u=t-start;if(u<0||u>d)continue;
   const k=Math.log(end/f)/d;
   signal+=gain*Math.sin(2*Math.PI*f*Math.expm1(k*u)/k)*Math.min(1,u/.004)*Math.exp(-6*u/d);
  }
  if(name==='category'&&t<.185){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const hz=t<.065?540*Math.pow(2150/540,t/.065):2150*Math.pow(490/2150,(t-.065)/.12);
   const c=2*Math.sin(Math.PI*hz/rate);
   low+=c*band;band+=c*(seed/2147483648-1-low-band/.82);
   signal+=band*Math.min(1,t/.067)*Math.exp(-5*Math.max(0,t-.067)/.118);
  }
  pcm.writeInt16LE(Math.round(25000*Math.tanh(signal)*Math.min(1,(n-1-i)/64)),44+2*i);
 }
 fs.writeFileSync(path.join(__dirname,'../app/src/main/assets/sounds','glide-'+name+'.wav'),pcm);
}
