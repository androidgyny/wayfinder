// Rebuild the Pulse cues with node audio-source/pulse.cjs. Runtime filenames retain the Durango prefix.
const fs=require('node:fs'),path=require('node:path');
const tones={
 move:[[495,368,0,.078,.52],[989,822,.002,.045,.11]],
 page:[[312,205,0,.134,.58],[532,409,.008,.088,.2]],
 select:[[430,525,0,.142,.40],[654,787,.053,.159,.44]],
 back:[[742,620,0,.122,.38],[487,371,.041,.131,.41]],
 launch:[[254,262,0,.28,.32],[386,393,.046,.27,.29],[514,524,.087,.302,.3],[767,785,.124,.325,.28]]
}
for(const [name,notes] of Object.entries(tones)){
 const rate=44100,len=Math.ceil(rate*Math.max(...notes.map(n=>n[2]+n[3]))),buf=Buffer.alloc(44+2*len);
 buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(len*2,40);
 for(let i=0;i<len;i++){
 let mix=0;
 for(const [a,b,start,dur,level] of notes){
 const t=i/rate-start;if(t<0||t>dur)continue;
 const phase=2*Math.PI*(a*t+(b-a)*t*t/(2*dur)),env=Math.min(1,t/.005)*Math.exp(-3*t/dur)*Math.min(1,(dur-t)/.018);
 mix+=level*env*(Math.sin(phase)+.12*Math.sin(phase*2.003));
 }
 buf.writeInt16LE(Math.round(mix*29000),44+i*2);
 }
 fs.writeFileSync(path.join(__dirname,'../app/src/main/assets/sounds/durango-'+name+'.wav'),buf);
}
