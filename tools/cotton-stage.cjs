const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
for(const night of [false,true]){
const out='game/generated/'+(night?'night':'cotton');
fs.mkdirSync(out,{recursive:true});
const ctx=vm.createContext({document:{createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}})})}});
vm.runInContext(fs.readFileSync('demo-stages/engine3d.js','utf8'),ctx);
// Expose only the animated objects from the original seeded stage builder.
const src=fs.readFileSync('demo-stages/stages/'+(night?'mississippi-night':'cotton-field-summer')+'.js','utf8');
vm.runInContext(src.replace("id: 'mississippi-night',","id: 'mississippi-night',lanternPivot,lanternMesh,perchedCrows,").replace("id: 'cotton-field-summer',","id: 'cotton-field-summer',windmillHub,bellMesh,bellPivot,birdFlock,dryLeaves,"),ctx);
const geometry=[];
const engine={...ctx.StageEngine3D,
  uploadGeometry(g){return geometry.push(Object.fromEntries(Object.entries(g).map(([k,a])=>[k,Array.from(a)])))-1},
  createSolidTexture:(r,g,b)=>[r,g,b],createTextureFromCanvas:()=>null,
  loadTexture(file){
    const name=path.basename(file);
    fs.copyFileSync('demo-stages/'+file,out+'/'+name);
    return name;
  }
};
const s=night?ctx.Stages.mississippiNight(engine):ctx.Stages.cottonFieldSummer(engine);
const id=m=>s.meshes.indexOf(m);
const scene={geometry,meshes:s.meshes,shadows:s.shadows,silhouettes:s.spriteShadows,particles:s.particles,
 ...(night?{fires:s.fireSprites,lights:s.lights,pivot:s.lanternPivot,lantern:id(s.lanternMesh),crows:s.perchedCrows.map(c=>({...c,mesh:id(c.mesh)}))}:{vanes:s.windmillHub.meshes.map(id),bell:id(s.bellMesh),pivot:s.bellPivot,
 birds:s.birdFlock.map(b=>({...b,mesh:id(b.mesh),shadow:s.shadows.indexOf(b.shadow)})),
 leaves:s.dryLeaves.map(l=>({...l,mesh:id(l.mesh)}))})};
fs.writeFileSync(out+'/scene.json',JSON.stringify(scene,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):typeof v==='number'?+v.toFixed(6):v));
for(const file of night?['bonfire','crickets']:['birds','leaves'])fs.copyFileSync('demo-stages/audio/'+file+'.wav',out+'/'+file+'.wav');
console.log(s.meshes.length,s.particles.length);
}
