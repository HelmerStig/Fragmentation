const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),t=require('./timing.js');
const clips=vm.runInNewContext(fs.readFileSync(__dirname+'/catalog.js','utf8')+';clips');
const moves=Object.fromEntries(t.exportData(clips,c=>t.preset(c)).moves.map(m=>[m.move,m]));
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
console.log('OK',clips.length);
