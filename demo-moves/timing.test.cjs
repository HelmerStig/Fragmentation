const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),t=require('./timing.js');
const clips=vm.runInNewContext(fs.readFileSync(__dirname+'/catalog.js','utf8')+';clips');
const data=t.exportData(clips,c=>t.preset(c)).moves;
const moves=Object.fromEntries(data.filter(m=>m.character==='KKK').map(m=>[m.move,m]));
const slave=data.find(m=>m.character==='Slave'&&m.move==='Idle');
const hook=data.find(m=>m.character==='Slave'&&m.move==='ChainHook');
assert.equal(hook.loop,false);
assert.equal(hook.impact_tick,21);
assert.equal(hook.duration_ticks,60);
assert.equal(hook.on_hit,'HurtMedium');
const combo=data.find(m=>m.character==='Slave'&&m.move==='ChainUppercut');
assert.equal(combo.impact_tick,hook.impact_tick);
assert.equal(combo.follow_up.frame,45);
assert.equal(combo.follow_up.on_hit,'HeavyKnockback');
assert.equal(combo.follow_up.at_tick,combo.frames[44].at_tick);
assert.equal(combo.duration_ticks,101);
assert.equal(hook.follow_up,undefined);
const comboClip=clips.find(c=>c.move==='ChainUppercut');
assert.equal(t.make(comboClip,{...t.preset(comboClip),end:44}).followUp,undefined);
assert.equal(moves.Purification.loop,false);
assert.equal(moves.Purification.impact_tick,56);
assert.equal(moves.Purification.duration_ticks,112);
assert.equal(moves.Hellfire.loop,false);
assert.equal(moves.Hellfire.impact_tick,42);
assert.equal(moves.Hellfire.duration_ticks,112);
assert.equal(moves.SpectralMarch.loop,false);
assert.equal(moves.SpectralMarch.duration_ticks,56);
assert.equal(moves.PhantomKick.on_hit,'HeavyKnockback');
assert.equal(moves.PhantomKick.impact_tick,38);
assert.equal(moves.PhantomKick.duration_ticks,67);
assert.equal(moves.PhantomKick.frames.filter(f=>f.phase==='active').length,6);
assert.equal(slave.loop,true);
assert.equal(slave.duration_ticks,105);
assert.notEqual(slave.texture,moves.Idle.texture);
const slaveWalk=data.find(m=>m.character==='Slave'&&m.move==='WalkForward');
const slaveBack=data.find(m=>m.character==='Slave'&&m.move==='WalkBackward');
assert.equal(slaveBack.loop,true);
assert.equal(slaveBack.duration_ticks,90);
assert.equal(slaveBack.texture,slaveWalk.texture);
const crouch=data.find(m=>m.character==='Slave'&&m.move==='Crouch');
const jump=data.find(m=>m.character==='Slave'&&m.move==='Jump');
for(const [move,loop,fps] of [['Grounded',true,24],['WakeUp',false,90]]){
  const recovery=data.find(m=>m.character==='Slave'&&m.move===move);
  assert.equal(recovery.loop,loop);
  assert.equal(recovery.fps,fps);
  assert.notEqual(recovery.texture,moves[move].texture);
  assert(recovery.frames.length>1);
  assert.equal(recovery.landing_tick,null);
}
for(const move of ['Block','CrouchBlock']){
  const guard=data.find(m=>m.character==='Slave'&&m.move===move);
  assert.equal(guard.loop,false);
  assert(guard.impact_tick>0 && guard.impact_tick<guard.duration_ticks);
  assert.notEqual(guard.texture,moves[move].texture);
}
assert.deepEqual([crouch.frames.length,crouch.duration_ticks,crouch.loop],[26,13,false]);
assert.deepEqual([jump.frames.length,jump.duration_ticks,jump.loop],[35,45,false]);
for(const [phase,expected] of Object.entries({takeoff:4,air:38,landing:3})){
  const ticks=jump.frames.filter(f=>f.phase===phase).reduce((sum,f)=>sum+f.duration_ticks,0);
  assert(Math.abs(ticks-expected)<1e-8);
}
assert.deepEqual(slaveBack.frames.map(f=>f.region),slaveWalk.frames.map(f=>f.region).reverse());
for(const c of clips){
  const track=t.make(c,t.preset(c));
  for(const f of track.frames)assert.equal(t.sample(track,f.at_tick*1000/60).frame,f.frame);
  assert(Math.abs(t.make(c,t.preset(c,true)).ms-c.ms)<1);
  const extended=t.make(c,{...track.cfg,hold:track.cfg.start,extra:track.cfg.extra+6});
  assert.equal(extended.ticks,track.ticks+6);
  assert.equal(t.sample(extended,extended.ms).ended,!track.cfg.loop);
}
assert.deepEqual(moves.WalkForward.frames.map(f=>f.region).reverse(),moves.WalkBackward.frames.map(f=>f.region));
assert.equal(moves.Jump.duration_ticks,45);
for(const [phase,n] of Object.entries({takeoff:4,air:38,landing:3})){
  const sum=moves.Jump.frames.filter(f=>f.phase===phase).reduce((a,f)=>a+f.duration_ticks,0);
  assert(Math.abs(sum-n)<1e-8);
}
assert.equal(moves.Block.impact_tick,1);
assert.equal(moves.CrouchBlock.impact_tick,1);
const fx=vm.runInNewContext(fs.readFileSync(__dirname+'/hurt-fx.js','utf8')+';hurtFx');
for(const name of ['HurtHigh','HurtMedium','HurtLow','HurtCrouched']){
 for(const character of ['KKK','Slave']){
  const m=data.find(c=>c.character===character && c.move===name), ms=m.impact_tick*1000/60;
  assert(m.impact>=m.start && m.impact<m.end);
  assert.equal(m.frames.find(f=>f.frame===m.impact).duration_ticks,4.5);
  assert.equal(m.loop,false);
  assert.equal(m.hold,m.impact);
  assert.equal(fx.phase(m,ms-1,ms),-1);
  assert.equal(fx.phase(m,ms,ms),0);
  assert.equal(fx.phase(m,ms+311,ms),-1);
  assert.equal(fx.phase(m,ms,null),-1);
 }
}
assert.equal(moves.HurtMedium.start,8);
for(const name of ['Victory01','Victory02','Victory03']){
  for(const character of ['KKK','Slave']){
    const victory=data.find(m=>m.character===character && m.move===name);
    assert.equal(victory.loop,false);
    assert.equal(victory.frames.length,56);
    assert.equal(victory.duration_ticks,112);
  }
}
for(const name of ['JumpForward','JumpBackward']){
  assert.equal(moves[name].duration_ticks,45);
  assert.equal(moves[name].loop,false);
  const directional=data.find(m=>m.character==='Slave'&&m.move===name);
  assert.equal(directional.duration_ticks,45);
  assert.equal(directional.loop,false);
  for(const [phase,expected] of Object.entries({takeoff:4,air:38,landing:3})){
    const ticks=directional.frames.filter(f=>f.phase===phase).reduce((sum,f)=>sum+f.duration_ticks,0);
    assert(Math.abs(ticks-expected)<1e-8);
  }
}
const slaveAirHurt=data.find(m=>m.character==='Slave'&&m.move==='AirHurt');
assert.equal(slaveAirHurt.loop,false);
assert.equal(slaveAirHurt.impact_tick,0);
assert(slaveAirHurt.landing_tick>0 && slaveAirHurt.landing_tick<slaveAirHurt.duration_ticks);
assert.equal(moves.AirHurt.impact_tick,0);
assert(fx.supports('AirHurt'));
assert.equal(moves.AirHurt.loop,false);
assert.equal(moves.DashForward.loop,false);
assert.equal(moves.DashBackward.loop,false);
for(const name of ['DashForward','DashBackward']){
  const dash=data.find(m=>m.character==='Slave'&&m.move===name);
  assert.equal(dash.loop,false);
  assert.equal(dash.duration_ticks,moves[name].duration_ticks);
  assert.notEqual(dash.texture,moves[name].texture);
}
assert.equal(moves.Dizzy.loop,true);
for(const name of ['Dizzy','Intro','TimeOver']){
  const clip=data.find(m=>m.character==='Slave'&&m.move===name);
  assert.equal(clip.loop,name==='Dizzy');
  assert.equal(clip.fps,30);
  assert.notEqual(clip.texture,moves[name].texture);
  assert.equal(clip.impact_tick,null);
}
assert.equal(moves.HeavyKnockback.loop,false);
assert.equal(moves.KO.loop,false);
assert.equal(moves.KO.landing_tick,moves.KO.frames[40].at_tick);
assert(moves.KO.impact_tick<moves.KO.landing_tick);
assert(moves.KO.frames[10].duration_ticks>moves.KO.frames[38].duration_ticks);
assert(fx.supports('KO')&&fx.supports('HeavyKnockback'));
for(const [move,contact] of Object.entries({SweepKnockdown:26,HeavyKnockback:31,KO:42})){
  const fall=data.find(m=>m.character==='Slave'&&m.move===move);
  assert.equal(fall.loop,false);
  assert.equal(fall.landing_tick,fall.frames.find(f=>f.frame===contact).at_tick);
  if(move!=='SweepKnockdown'){
    assert.equal(fall.hold,fall.impact);
    assert(fall.impact_tick>0 && fall.impact_tick<fall.landing_tick);
  }
}
for(const name of ['Intro','TimeOver']){
  assert.equal(moves[name].loop,false);
  assert.equal(moves[name].frames.length,56);
  assert.equal(moves[name].fps,30);
}
for(const [move,prep,active,recovery] of [
  ['StandingLightPunch',4,2,8],['StandingMediumPunch',6,3,13],['StandingHeavyPunch',10,4,20],
  ['StandingLightKick',5,2,9],['StandingMediumKick',8,3,15],['StandingHeavyKick',12,4,23],
  ['CrouchingLightPunch',4,2,8],['CrouchingMediumPunch',6,3,14],['CrouchingHeavyPunch',9,5,22],
  ['CrouchingLightKick',5,2,10],['CrouchingMediumKick',7,3,16],['CrouchingHeavyKick',10,4,26],
  ['JumpingLightPunch',4,5,10],['JumpingMediumPunch',6,6,14],['JumpingHeavyPunch',10,5,19],
  ['JumpingLightKick',5,5,10],['JumpingMediumKick',7,6,14],['JumpingHeavyKick',11,5,20]
]){
  const attacks=[moves[move],data.find(m=>m.character==='Slave'&&m.move===move)];
  assert.equal(t.attackFor({name:'Other',move}),undefined);
  for(const m of attacks){
    assert.equal(m.loop,false);
    assert.equal(m.impact_tick,prep);
    assert.equal(m.duration_ticks,prep+active+recovery);
    for(const [phase,n] of Object.entries({startup:prep,active,recovery})){
      const ticks=m.frames.filter(f=>f.phase===phase).reduce((a,f)=>a+f.duration_ticks,0);
      assert(Math.abs(ticks-n)<1e-8);
    }
  }
}
assert.equal(moves.CrouchingHeavyKick.on_hit,moves.SweepKnockdown.move);
assert.equal(data.find(m=>m.character==='Slave'&&m.move==='CrouchingHeavyKick').on_hit,'SweepKnockdown');
assert.deepEqual(moves.CrouchingHeavyKick.frames.filter(f=>f.phase==='active').map(f=>f.frame),[17,18,19,20,21,22,23]);
assert.equal(moves.CrouchingHeavyKick.end,56);
console.log('OK',clips.length);
