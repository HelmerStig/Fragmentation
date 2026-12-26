const fs=require('node:fs');
const out='game/generated/impact-v2/';
fs.mkdirSync(out,{recursive:true});
function samples(file){
 const b=fs.readFileSync(file), channels=b.readUInt16LE(22), start=b.indexOf('data')+8;
 if(b.readUInt32LE(24)!==48000 || b.readUInt16LE(34)!==16)throw Error(file);
 return Float32Array.from({length:(b.length-start)/(channels*2)},(_,i)=>{
  let v=0;
  for(let c=0;c<channels;c++)v+=b.readInt16LE(start+2*(i*channels+c));
  return v/(32768*channels);
 });
}
const rate=48000,bank=samples('audio/impacts/contact.wav');
const previous=n=>samples('demo-moves/audio/'+n+'.wav');
function trim(a){
 let peak=0;for(let v of a)peak=Math.max(peak,Math.abs(v));
 const first=a.findIndex(v=>Math.abs(v)>peak*.055);
 return a.slice(Math.max(0,first-36)).map(v=>v/peak);
}
const [snap,fist,boot,crack,guard]=[.08,1.94,4,5.99,7.06].map(t=>trim(bank.slice(t*rate,(t+.55)*rate)));
const rumble=trim(previous('ground-crash'));
function write(file,a){
 const b=Buffer.alloc(44+a.length*2);
 fs.readFileSync('demo-moves/audio/punch-light.wav').copy(b,0,0,44);
 b.writeUInt32LE(b.length-8,4);b.writeUInt32LE(b.length-44,40);
 a.forEach((v,i)=>b.writeInt16LE(Math.round(v*32767),44+i*2));fs.writeFileSync(file,b);
}
const reel=[];
function build(name,seconds,level,layers){
 const mix=new Float32Array(Math.round(seconds*rate));
 for(const [sample,gain,pitch=1,ms=0] of layers){
  let start=Math.round(ms*48);
  for(let i=start;i<mix.length;i++){
   const p=(i-start)*pitch,k=Math.floor(p);
   if(k+1>=sample.length)break;
   mix[i]+=gain*(sample[k]+(sample[k+1]-sample[k])*(p-k));
  }
 }
 const data=mix.map((v,i)=>level*Math.tanh(v*1.52)*Math.min(1,(mix.length-i)/1800));
 write(out+name+'.wav',data);
 reel.push(...data,...new Float32Array(9600));
}
for(const type of ['punch','kick']){
 const kick=type==='kick', body=kick?boot:fist;
 for(const [i,strength] of ['light','medium','heavy'].entries()){
  const name=type+'-'+strength;
  build(name,[.17,.26,.39][i]+(kick?.045:0),[.78,.87,.94][i],[
   [snap,[.65,.53,.42][i],(kick?1.12:1.28)-i*.12],
   [body,1.1,[1.34,1,.84][i],3],
   [trim(previous(name)),.52,1,6],
   [crack,[0,.35,.86][i],kick?.87:1.12,9],
   [rumble,[0,.10,.26][i],kick?.89:1.17,16]
  ]);
 }
}
build('block-high',.225,.82,[[guard,1.16,1.12],[trim(previous('block-high')),.68,.94,3],[fist,.26,.85]]);
build('block-low',.29,.87,[[guard,1.2,.88],[trim(previous('block-low')),.62,.92,6],[boot,.29,.71]]);
build('counter',.29,.8,[[crack,.96,1.23],[rumble,.64,1.14,8]]);
write('audio/impacts/preview.wav',reel);
