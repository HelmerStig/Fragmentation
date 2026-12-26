const fs=require('node:fs'),vm=require('node:vm');
const timing=require('../demo-moves/timing.js');
const {mobilitySfx,chainSfx,robeSfx,voiceSfx}=vm.runInNewContext(
  fs.readFileSync('demo-moves/sfx-cues.js','utf8')+';({mobilitySfx,chainSfx,robeSfx,voiceSfx})',{timing});
const root='game/generated/';
const specials=require('./special-audio.cjs');
const sounds=new Set(mobilitySfx.steps);
const cues={};
const impacts=['block-high','block-low','punch-light','punch-medium','punch-heavy','kick-light','kick-medium','kick-heavy',...['kkk','slave'].flatMap(id=>['hurt','gasp','breath'].map(t=>'voice-'+id+'-'+t))];
for(const name of impacts)sounds.add(name);
for(const m of JSON.parse(fs.readFileSync(root+'moves.json')).moves){
  if(['Inferno','IronBarrage'].includes(m.move)){
    const fire=m.move==='Inferno';
    const rows=cues[m.character+'/'+m.move]=fire?
      [[0,'voice-kkk-inferno-sync',.94,1],[9,'smoke-in',.72,1],[38,'smoke-out',.8,1],[50,'fire-charge',.62,1],[62,'fire-launch',.85,1],[70,'fire-rumble',.74,1],[98,'fire-eruption',.86,1]]:
      [[0,'voice-slave-iron-barrage-sync',.94,1],[12,'chain-link',.55,1],[22,'whoosh-punch-light',.78,1],[29,'whoosh-punch-medium',.71,1.15],[37,'whoosh-punch-medium',.78,1],[52,'chain-drop',.53,1.2],[66,'whoosh-punch-heavy',.88,.92],[74,'chain-link',.6,.9]];
    for(const [,name] of rows)sounds.add(name);
    const charge='charge-'+m.character.toLowerCase()+'-1';
    sounds.add(charge);
    rows.unshift([-30,charge,.84,1]);
    continue;
  }
  const attack=/^(?:Standing|Crouching|Jumping)(Light|Medium|Heavy)(Punch|Kick)$/.exec(m.move);
  if(!specials.lines[m.move]&&!attack&&!['Idle','WalkForward','WalkBackward','Crouch','Jump','DashForward','DashBackward','JumpForward','JumpBackward','SweepKnockdown','AirHurt','HeavyKnockback','WakeUp'].includes(m.move))continue;
  const c={name:m.character,move:m.move,cells:m.frames};
  const rows=cues[timing.key(c)]=[];
  let windup;
  if(attack){
    const strength=attack[1].toLowerCase();
    const name='whoosh-'+attack[2].toLowerCase()+'-'+strength;
    const lead=attack[2]==='Kick'?{light:59,medium:117,heavy:157}:{light:44,medium:74,heavy:117};
    windup=Math.max(0,m.impact_tick-lead[strength]*.06);
    rows.push([windup,name,.78,1]);
    sounds.add(name);
  }
  for(const [layer,prefix,volume] of [[mobilitySfx,'',1],[chainSfx,'chain-',.65],[robeSfx,'robe-',.55],[voiceSfx,'voice-',.65]]){
    for(const [frame,id,gain=1,rate=1] of layer.cues(c)||[]){
      // Skip impact-frame hit/voice cues on reaction clips since motion_audio plays them on sim.impacts.
      if((m.move==='AirHurt'||m.move==='HeavyKnockback')&&frame==='impact')continue;
      const pose=frame==='windup'?{at_tick:windup}:frame==='impact'?{at_tick:m.impact_tick}:m.frames[frame-m.start];
      if(!pose)throw Error(timing.key(c)+' frame '+frame);
      const name=prefix+id;
      if(name!=='step')sounds.add(name);
      rows.push([pose.at_tick,name,Number((gain*volume*.78).toFixed(5)),rate]);
    }
  }
  if(specials.lines[m.move])specials.add(m,c,rows,sounds);
  rows.sort((a,b)=>a[0]-b[0]);
  if(!rows.length)throw Error('Missing audio for '+timing.key(c));
}
for(const name of sounds){
  if(name==='ground-impact')require('./ground-impact.cjs')(root+name+'.wav');
  else fs.copyFileSync('demo-moves/audio/'+name+'.wav',root+name+'.wav');
}
fs.writeFileSync(root+'motion-audio.json',JSON.stringify({steps:mobilitySfx.steps,impacts,cues},null,2)+'\n');
