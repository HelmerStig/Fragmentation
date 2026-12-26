const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const timing=require('../demo-moves/timing.js');
process.chdir(path.resolve(__dirname,'..'));
const clips=vm.runInNewContext(fs.readFileSync('demo-moves/catalog.js','utf8')+';clips');
const data=timing.exportData(clips,timing.preset);
const root='game/generated';
fs.mkdirSync(root,{recursive:true});
fs.writeFileSync(root+'/moves.json',JSON.stringify(data));
const atlas=new Set();
for(const m of data.moves){
 if(!['Idle','WalkForward','WalkBackward','Jump','Block','HurtHigh','StandingLightPunch'].includes(m.move))continue;
 atlas.add(m.texture);
}
for(const name of ['day_oaks','cotton_bush','cotton_wagon','plantation_mansion','ground_dry','cotton_sacks']){
 fs.copyFileSync('demo-stages/assets/cotton/'+name+'.png',root+'/'+name+'.png');
}
for(const name of ['punch-light','block-high','whoosh-punch-light','jump-push','jump-land']){
 fs.copyFileSync('demo-moves/audio/'+name+'.wav',root+'/'+name+'.wav');
}
const {execFileSync}=require('node:child_process');
execFileSync(process.env.PYTHON||'python',['tools/atlases.py',...atlas],{stdio:'inherit'});
console.log(data.moves.length+' moves, '+atlas.size+' atlases');
