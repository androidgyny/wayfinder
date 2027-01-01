// Signal. Dry click and paired rising/falling sine tones.
// Rebuild with node audio-source/signal.cjs
const fs=require('node:fs'),path=require('node:path'),rate=44100;
const cues={
 move:[[0,650,.034,.58]],
 back:[[0,622,.095,.42],[.045,415,.105,.46]],
 select:[[0,415,.095,.46],[.045,622,.105,.42]],
 page:[[0,311,.14,.48],[.042,466,.165,.43]],
 launch:[[0,415,.16,.44],[.062,622,.19,.42],[.12,830,.23,.38]]
};
for(const [name,notes] of Object.entries(cues)){
 const n=Math.ceil(rate*Math.max(...notes.map(([t,,d])=>t+d))),pcm=Buffer.alloc(44+2*n);
 pcm.write('RIFF');pcm.writeUInt32LE(36+n*2,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
 pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(rate,24);
 pcm.writeUInt32LE(2*rate,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);
 pcm.write('data',36);pcm.writeUInt32LE(2*n,40);
 for(let i=0;i<n;i++){
  let sample=0;
  for(const [start,f,d,level] of notes){
   const t=i/rate-start;
   if(t<0||t>=d)continue;
   const a=2*Math.PI*f*(t-.025*t*t/d);
   const env=Math.min(1,t/.002,(d-t)/.012)*Math.exp(-3.4*t/d);
   sample+=env*level*(Math.sin(a)+.055*Math.sin(2*a));
  }
  pcm.writeInt16LE(Math.round(Math.tanh(sample)*31500),44+2*i)
 }
 fs.writeFileSync(path.join(__dirname,'../app/src/main/assets/sounds/signal-'+name+'.wav'),pcm)
}
