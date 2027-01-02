const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const timing=require('../demo-moves/timing.js');
const repo=path.resolve(__dirname,'..');
const generated=path.join(repo,'game/generated');

function manifest(){
 const clips=vm.runInNewContext(fs.readFileSync(path.join(repo,'demo-moves/catalog.js'),'utf8')+';clips');
 clips.push(...require('../demo-moves/combat-clips.js').filter(c=>c.move==='DriveImpact'));
 const data=timing.exportData(clips,timing.preset);
 // Preserve the legacy manifest field for the two original Shatter clips.
 for(const m of data.moves){
  if(m.move==='DriveImpact' && ['KKK','Slave'].includes(m.character))m.on_hit ??= 4;
 }
 return data;
}

function dependencies(data){
 const sizes=new Map(), ids=new Set();
 function sheet(file){
  if(typeof file!=='string'|| !/^(?:[\w-]+\/)+[\w-]+\.png$/.test(file))throw Error('Invalid atlas path: '+file);
  if(!sizes.has(file)){
   const fd=fs.openSync(path.join(repo,file),'r');
   const header=Buffer.alloc(24);
   try{fs.readSync(fd,header,0,24,0)}finally{fs.closeSync(fd)}
   if(header.readUInt32BE()!==0x89504e47)throw Error('Invalid PNG: '+file);
   sizes.set(file,[header.readUInt32BE(16),header.readUInt32BE(20)]);
  }
  return sizes.get(file);
 }
 for(const m of data.moves){
  const id=m.character+'/'+m.move;
  if(ids.has(id)||!m.frames.length)throw Error('Duplicate or empty clip: '+id);
  ids.add(id);
  sheet(m.texture);
  for(const f of m.frames){
   const file=f.texture??m.texture;
   const [w,h]=sheet(file),[x,y,a,b]=f.region;
   if(![x,y,a,b].every(Number.isInteger)||x<0||y<0||a<=0||b<=0||x+a>w||y+b>h)
    throw Error(id+' frame '+f.frame+' outside '+file);
  }
 }
 // The victim sheets are selected by throw logic outside the clip timeline.
 for(const id of new Set(data.moves.map(m=>m.character)))sheet(id+'/Trimmed/GrabbedByNeck.png');
 // Direct sheet constants in game/throws.gd, absent from moves.json.
 for(const name of ['KKK/Trimmed/FrontThrow','KKK/Trimmed/BackThrow',
                    'Slave/Trimmed/SkullCrusher','Slave/Trimmed/IronSwing'])sheet(name+'.png');
 return [...sizes.keys()].sort();
}

function bake(out,data,files){
 const args=['tools/atlases.py','--output',out,...files];
 const candidates=process.platform==='win32'?['py','python3.14','python']:['python3','python'];
 const python=process.env.PYTHON || candidates.find(cmd=>spawnSync(cmd,['-c','from PIL import Image; Image.Resampling.LANCZOS']).status===0);
 if(!python)throw Error('Set PYTHON to a Python executable with Pillow installed');
 execFileSync(python,args,{cwd:repo,stdio:'inherit'});
 fs.writeFileSync(path.join(out,'moves.json'),JSON.stringify(data));
 console.log(data.moves.length+' moves, '+files.length+' atlases');
}

function publish(stage,target,files){
 const backup=fs.mkdtempSync(path.join(stage,'.backup-'));
 const changed=[];
 try{
  for(const file of [...files,'moves.json']){
   const src=path.join(stage,file),dest=path.join(target,file),old=path.join(backup,file);
   const exists=fs.existsSync(dest);
   if(exists){
    if(!fs.statSync(dest).isFile())throw Error('Expected file: '+dest);
    if(fs.readFileSync(src).equals(fs.readFileSync(dest)))continue;
    fs.mkdirSync(path.dirname(old),{recursive:true});
    fs.copyFileSync(dest,old);
   }
   fs.mkdirSync(path.dirname(dest),{recursive:true});
   fs.renameSync(src,dest);
   changed.push({dest,old,exists});
  }
 }catch(error){
  for(const {dest,old,exists} of changed.reverse()){
   if(exists)fs.renameSync(old,dest);
   else fs.unlinkSync(dest);
  }
  throw error;
 }
}

function extras(){
 require('./cotton-stage.cjs');
 require('./motion-audio.cjs');
 const intro=['kkk','slave'].flatMap(id=>[1,2,3].map(n=>'voice-'+id+'-intro-'+n));
 for(const name of [...intro,'robe-hem','robe-turn','chain-drag','chain-tension','punch-light','block-high','whoosh-punch-light']){
  fs.copyFileSync('demo-moves/audio/'+name+'.wav',generated+'/'+name+'.wav');
 }
}

if(require.main===module){
 process.chdir(repo);
 const mode=process.argv[2]||'--all';
 if(!['--check','--preview','--atlases-only','--all'].includes(mode))throw Error('Use --check, --preview, --atlases-only or --all');
 const data=manifest(),files=dependencies(data);
 if(mode==='--check'){
  console.log(data.moves.length+' moves, '+files.length+' source atlases');
 }else if(mode==='--preview'){
  const out=fs.mkdtempSync(path.join(repo,'game/.atlas-preview-'));
  console.log('Isolated export: '+out);
  bake(out,data,files);
 }else{
  const stage=fs.mkdtempSync(path.join(repo,'game/.atlas-'));
  try{
   bake(stage,data,files);
   publish(stage,generated,files);
  }catch(error){
   console.error('Failed export retained at '+stage);
   throw error;
  }
  fs.rmSync(stage,{recursive:true});
  if(mode==='--all')extras();
 }
}
module.exports={manifest,dependencies,bake,publish};
