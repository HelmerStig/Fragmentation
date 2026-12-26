const fs=require('node:fs'),vm=require('node:vm');
const timing=require('../demo-moves/timing.js');
const {mobilitySfx,chainSfx,robeSfx,voiceSfx}=vm.runInNewContext(
  fs.readFileSync('demo-moves/sfx-cues.js','utf8')+';({mobilitySfx,chainSfx,robeSfx,voiceSfx})',{timing});
const root='game/generated/';
const sounds=new Set(mobilitySfx.steps);
const cues={};
for(const m of JSON.parse(fs.readFileSync(root+'moves.json')).moves){
  if(!['Idle','WalkForward','WalkBackward','Crouch','Jump','DashForward','DashBackward','JumpForward','JumpBackward'].includes(m.move))continue;
  const c={name:m.character,move:m.move,cells:m.frames};
  const rows=cues[timing.key(c)]=[];
  for(const [layer,prefix,volume] of [[mobilitySfx,'',1],[chainSfx,'chain-',.65],[robeSfx,'robe-',.55],[voiceSfx,'voice-',.65]]){
    for(const [frame,id,gain=1,rate=1] of layer.cues(c)||[]){
      const pose=m.frames[frame-m.start];
      if(!pose)throw Error(timing.key(c)+' frame '+frame);
      const name=prefix+id;
      if(name!=='step')sounds.add(name);
      rows.push([pose.at_tick,name,Number((gain*volume*.78).toFixed(5)),rate]);
    }
  }
  rows.sort((a,b)=>a[0]-b[0]);
  if(!rows.length)throw Error('Missing audio for '+timing.key(c));
}
for(const name of sounds)fs.copyFileSync('demo-moves/audio/'+name+'.wav',root+name+'.wav');
fs.writeFileSync(root+'motion-audio.json',JSON.stringify({steps:mobilitySfx.steps,cues},null,2)+'\n');
