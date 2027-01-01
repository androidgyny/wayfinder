// Press — short mechanical contacts for the printed catalogue.
// Rebuild with node audio-source/press.cjs. No samples or runtime synthesis.
const fs=require('node:fs'),path=require('node:path');
const rate=44100;
// Start (ms), principal resonance (Hz), decay (ms), gain, contact noise.
const cues={
 move:[[0,1180,4.6,1,.32]],
 page:[[0,425,10,1,.22],[12,765,5,.28,.18]],
 category:[[0,840,5,.55,.32],[22,315,13,1,.24],[24,630,6,.32,.2]],
 select:[[0,720,7,.65,.28],[14,1080,7,.73,.19]],
 back:[[0,680,6,.72,.23],[17,395,9,.68,.16]],
 launch:[[0,480,9,.72,.25],[22,800,9,.62,.16],[48,1200,13,.5,.12]]
};
for(const [name,contacts] of Object.entries(cues)){
 const frames=Math.ceil(rate*Math.max(...contacts.map(([start,,tau])=>(start+7*tau)/1000)));
 const samples=new Float64Array(frames);
 let seed=72401;
 for(const [start,freq,tau,gain,noise] of contacts){
  let prev=0;
  for(let i=Math.round(start*rate/1000),j=0;i<frames;i++,j++){
   const t=j/rate,x=t*1000/tau,p=2*Math.PI*freq*t;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const random=seed/2147483648-1;
   const click=(random-prev)*noise*Math.exp(-3*x);
   prev=random;
   const body=.64*Math.sin(p)+.25*Math.sin(p*1.63)+.17*Math.sin(p*2.74)*Math.exp(-x);
   samples[i]+=gain*Math.min(1,t*3000)*(body*Math.exp(-x)+click);
  }
 }
 const peak=Math.max(...samples.map(Math.abs)),pcm=Buffer.alloc(44+frames*2);
 pcm.write('RIFF');pcm.writeUInt32LE(36+frames*2,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
 pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(rate,24);
 pcm.writeUInt32LE(rate*2,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);
 pcm.write('data',36);pcm.writeUInt32LE(frames*2,40);
 samples.forEach((v,i)=>pcm.writeInt16LE(Math.round(22500*v/peak*Math.min(1,(frames-1-i)/64)),44+2*i));
 fs.writeFileSync(path.join(__dirname,'../app/src/main/assets/sounds','press-'+name+'.wav'),pcm);
}
