const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),t=require('./timing.js');
const clips=vm.runInNewContext(fs.readFileSync(__dirname+'/catalog.js','utf8')+';clips');
const data=t.exportData(clips,c=>t.preset(c)).moves;
const moves=Object.fromEntries(data.filter(m=>m.character==='KKK').map(m=>[m.move,m]));
const slave=data.find(m=>m.character==='Slave'&&m.move==='Idle');
assert.equal(slave.loop,true);
assert.equal(slave.duration_ticks,105);
assert.notEqual(slave.texture,moves.Idle.texture);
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
  const m=moves[name], ms=m.impact_tick*1000/60;
  assert.equal(m.loop,false);
  assert.equal(m.hold,m.impact);
  assert.equal(fx.phase(m,ms-1,ms),-1);
  assert.equal(fx.phase(m,ms,ms),0);
  assert.equal(fx.phase(m,ms+311,ms),-1);
  assert.equal(fx.phase(m,ms,null),-1);
}
assert.equal(moves.HurtMedium.start,8);
for(const name of ['Victory01','Victory02','Victory03']){
  assert.equal(moves[name].loop,false);
  assert.equal(moves[name].frames.length,56);
  assert.equal(moves[name].duration_ticks,112);
}
for(const name of ['JumpForward','JumpBackward']){
  assert.equal(moves[name].duration_ticks,45);
  assert.equal(moves[name].loop,false);
}
assert.equal(moves.AirHurt.impact_tick,0);
assert(fx.supports('AirHurt'));
assert.equal(moves.AirHurt.loop,false);
assert.equal(moves.DashForward.loop,false);
assert.equal(moves.DashBackward.loop,false);
assert.equal(moves.Dizzy.loop,true);
assert.equal(moves.HeavyKnockback.loop,false);
assert.equal(moves.KO.loop,false);
assert.equal(moves.KO.landing_tick,moves.KO.frames[40].at_tick);
assert(moves.KO.impact_tick<moves.KO.landing_tick);
assert(moves.KO.frames[10].duration_ticks>moves.KO.frames[38].duration_ticks);
assert(fx.supports('KO')&&fx.supports('HeavyKnockback'));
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
  const m=moves[move];
  assert.equal(m.loop,false);
  assert.equal(m.impact_tick,prep);
  assert.equal(m.duration_ticks,prep+active+recovery);
  assert.equal(t.attackFor({name:'Other',move}),undefined);
  for(const [phase,n] of Object.entries({startup:prep,active,recovery})){
    const ticks=m.frames.filter(f=>f.phase===phase).reduce((a,f)=>a+f.duration_ticks,0);
    assert(Math.abs(ticks-n)<1e-8);
  }
}
assert.equal(moves.CrouchingHeavyKick.on_hit,moves.SweepKnockdown.move);
assert.deepEqual(moves.CrouchingHeavyKick.frames.filter(f=>f.phase==='active').map(f=>f.frame),[17,18,19,20,21,22,23]);
assert.equal(moves.CrouchingHeavyKick.end,56);
console.log('OK',clips.length);
