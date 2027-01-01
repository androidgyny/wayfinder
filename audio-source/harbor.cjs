// Harbor. Short, soft mallet tones tuned to a D major pentatonic scale.
// Rebuild with node audio-source/harbor.cjs. Mono PCM16 for Android SoundPool.
const fs=require('node:fs'),path=require('node:path'),rate=44100;
const cues={
 move:[[0,587.33,.084,.53]],
 back:[[0,493.88,.15,.53],[.046,369.99,.16,.43]],
 select:[[0,587.33,.17,.52],[.052,880,.19,.42]],
 page:[[0,369.99,.125,.49],[.035,493.88,.145,.43],[.067,587.33,.15,.37]],
 launch:[[0,293.66,.44,.53],[.065,440,.38,.41],[.128,587.33,.43,.34],[.209,739.99,.48,.29]]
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
   const a=2*Math.PI*f*(t+.00025*(1-Math.exp(-170*t)));
   const env=Math.min(1,t/.004,(d-t)/.012)*Math.exp(-4.8*t/d);
   sample+=env*level*(Math.sin(a)+.19*Math.sin(2.007*a)+.09*Math.sin(3.99*a)*Math.exp(-70*t));
  }
  pcm.writeInt16LE(Math.round(Math.tanh(sample)*31500),44+2*i)
 }
 fs.writeFileSync(path.join(__dirname,'../app/src/main/assets/sounds/harbor-'+name+'.wav'),pcm)
}
