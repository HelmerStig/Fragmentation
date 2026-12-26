// Mix the demo's mono 48 kHz PCM effects into a single peak-limited hit.
const fs=require('node:fs');
module.exports=function bake(output){
 const read=name=>fs.readFileSync('demo-moves/audio/'+name+'.wav');
 const slam=read('ground-slam'),crash=read('ground-crash'),fire=read('fire-eruption');
 const length=48000, out=Buffer.alloc(44+length*2);
 slam.copy(out,0,0,44);
 out.writeUInt32LE(out.length-8,4);
 out.writeUInt32LE(out.length-44,40);
 function sample(buf,i){
  const at=44+2*Math.floor(i);
  return at<44||at>=buf.length?0:buf.readInt16LE(at)/32768;
 }
 let low=0;
 for(let i=0;i<length;i++){
  const t=i/48000;
  const hit=sample(slam,i);
  low+=.032*(hit-low);
  const body=sample(crash,(i-480)*.79);
  const tail=sample(fire,(i-1740)*.91);
  const mix=1.55*hit+.52*low+1.12*body+.48*tail;
  const fade=Math.min(1,(length-i)/4800);
  out.writeInt16LE(Math.round(28600*Math.tanh(mix)*fade),44+2*i);
 }
 fs.writeFileSync(output,out);
};
