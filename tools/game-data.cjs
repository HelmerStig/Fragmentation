const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const timing=require('../demo-moves/timing.js');
process.chdir(path.resolve(__dirname,'..'));
const clips=vm.runInNewContext(fs.readFileSync('demo-moves/catalog.js','utf8')+';clips');
clips.push(...require("../demo-moves/combat-clips.js").filter(c=>c.move==="DriveImpact"));
const data=timing.exportData(clips,timing.preset);
const root='game/generated';
fs.mkdirSync(root,{recursive:true});
fs.writeFileSync(root+'/moves.json',JSON.stringify(data));
const {lines}=require('./special-audio.cjs');
const atlas=new Set(['KKK/Trimmed/DriveImpact.png','Slave/Trimmed/DriveImpact.png']);
atlas.add('KKK/Trimmed/FrontThrow.png');
atlas.add('KKK/Trimmed/BackThrow.png');
atlas.add('Slave/Trimmed/GrabbedByNeck.png');
atlas.add('Slave/Trimmed/SkullCrusher.png');
atlas.add('Slave/Trimmed/IronSwing.png');
atlas.add('Slave/Trimmed/IronBarrage.png');
atlas.add('KKK/Trimmed/JudgmentDay.png');
for(const m of data.moves){
 if(/^(Victory0[123]|TimeOver)$/.test(m.move))atlas.add(m.texture);
 if(lines[m.move]||['CrouchBlock','HurtCrouched','SweepKnockdown','AirHurt','HeavyKnockback','Grounded','WakeUp','Dizzy'].includes(m.move)||/^(?:Crouching|Jumping)(Light|Medium|Heavy)(Punch|Kick)$/.test(m.move))atlas.add(m.texture);
 if(!['Intro','Idle','WalkForward','WalkBackward','Crouch','Jump','JumpForward','JumpBackward','DashForward','DashBackward','Block','HurtHigh','HurtMedium','HurtLow','StandingLightPunch','StandingMediumPunch','StandingHeavyPunch','StandingLightKick','StandingMediumKick','StandingHeavyKick'].includes(m.move))continue;
 atlas.add(m.texture);
}
require('./cotton-stage.cjs');
require('./motion-audio.cjs');
const intro=['kkk','slave'].flatMap(id=>[1,2,3].map(n=>'voice-'+id+'-intro-'+n));
for(const name of [...intro,'robe-hem','robe-turn','chain-drag','chain-tension','punch-light','block-high','whoosh-punch-light']){
 fs.copyFileSync('demo-moves/audio/'+name+'.wav',root+'/'+name+'.wav');
}
const {execFileSync}=require('node:child_process');
execFileSync(process.env.PYTHON||'python',['tools/atlases.py',...atlas],{stdio:'inherit'});
console.log(data.moves.length+' moves, '+atlas.size+' atlases');
