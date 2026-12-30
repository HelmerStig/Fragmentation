const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),t=require('../timing.js');
const clips=vm.runInNewContext(fs.readFileSync(__dirname+'/../catalog.js','utf8')+';clips');
const data=t.exportData(clips,c=>t.preset(c)).moves;
const moves=Object.fromEntries(data.filter(m=>m.character==='KKK').map(m=>[m.move,m]));
const slave=data.find(m=>m.character==='Slave'&&m.move==='Idle');
for(const [move,level,duration,hits] of [
  ['IronBarrage',1,132,[14,18,22,38]],
  ['Tempest',2,180,[16,26,36,46,57]],
  ['Unchained',3,360,[19,64,89,97,105,112,118,121,124,133]]
]){
  const superMove=data.find(m=>m.character==='Slave'&&m.move===move);
  assert.equal(superMove.level,level);
  assert.equal(superMove.duration_ticks,duration);
  assert.deepEqual(superMove.hits.map(h=>h.at_tick),hits.map(n=>2*(n-1)));
  assert.equal(superMove.hits.at(-1).on_hit,'HeavyKnockback');
  for(const f of superMove.frames){
    const alt=level===3&&f.frame>=128&&f.frame<=143;
    assert.equal(f.region.length,4);
    if(alt){
      assert.equal(f.texture,t.angleTexture);
      assert.equal(f.region[2],512);
      assert.ok(f.scale>0&&Number.isFinite(f.offset_y));
    }else assert.ok(f.texture.startsWith('Slave/Trimmed/'));
  }
}
const inferno=moves.Inferno;
{
const combo=data.find(m=>m.move==='Unchained');
const barrage=data.find(m=>m.move==='IronBarrage');
assert.equal(combo.frames[35].texture,'Slave/Trimmed/UnchainedHaul.png');
assert.equal(combo.frames[63].texture,'Slave/Trimmed/UnchainedBody.png');
for(const [i,frame] of [118,121,124].entries()){
  const source=barrage.frames[barrage.hits[i].frame-1];
  assert.equal(combo.frames[frame-1].texture,source.texture);
  assert.deepEqual(combo.frames[frame-1].region,source.region);
}
assert.deepEqual(combo.hits.map(h=>h.on_hit),['HurtMedium','HurtMedium','HurtHigh','HurtMedium','HurtHigh','HurtMedium','HurtHigh','HurtHigh','HurtHigh','HeavyKnockback']);
}
const burning=moves.BurningCross;
assert.equal(burning.level,3);
assert.equal(burning.duration_ticks,300);
assert.deepEqual(burning.hits.map(h=>h.at_tick),[18,174,202,228]);
assert.equal(burning.frames[9].texture,moves.StandingMediumPunch.texture);
assert.equal(burning.frames[35].texture,'KKK/Trimmed/Guard360.png');
assert.ok(burning.frames.slice(56,134).every(f=>f.texture==='KKK/Trimmed/RearRitual.png'));
assert.equal(burning.frames[134].texture,moves.JudgmentDay.texture);
assert.equal(burning.frames[134].offset_y,-48);
const judgment=moves.JudgmentDay;
assert.equal(judgment.level,2);
assert.equal(judgment.duration_ticks,168);
assert.equal(judgment.impact_tick,52);
assert.deepEqual(judgment.hits.map(h=>h.frame),[23,29,35,41]);
assert.ok(judgment.frames.every(f=>f.offset_y===-48&&f.texture===judgment.texture&&!f.flip_x));
assert.equal(inferno.duration_ticks,132);
assert.equal(inferno.loop,false);
assert.deepEqual(inferno.hits.map(h=>h.at_tick),[70,77,84,91,98]);
assert.equal(inferno.hits[4].on_hit,'HeavyKnockback');
assert.equal(inferno.frames[39].flip_x,false);
assert.equal(inferno.frames[40].flip_x,true);
assert.equal(inferno.frames[47].texture,moves.SpectralMarch.texture);
assert.equal(inferno.frames[48].texture,moves.Purification.texture);
assert.ok(inferno.frames.every(f=>f.region.length===4));
const breaker=data.find(m=>m.character==='Slave'&&m.move==='GroundBreaker');
assert.equal(breaker.on_hit,'SweepKnockdown');
assert.equal(breaker.loop,false);
assert.equal(breaker.impact_tick,25);
assert.equal(breaker.duration_ticks,78);
const cyclone=data.find(m=>m.character==='Slave'&&m.move==='IronCyclone');
assert.equal(cyclone.on_hit,'AirHurt');
assert.equal(cyclone.loop,false);
assert.equal(cyclone.impact_tick,20);
assert.equal(cyclone.duration_ticks,73);
assert.equal(cyclone.frames.filter(f=>f.phase==='active').length,29);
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
const fx=vm.runInNewContext(fs.readFileSync(__dirname+'/../hurt-fx.js','utf8')+';hurtFx');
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
  const attacks=['KKK','Slave','Nazy'].map(character=>data.find(m=>m.character===character&&m.move===move));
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
const nazy=Object.fromEntries(data.filter(m=>m.character==='Nazy').map(m=>[m.move,m]));
for(const move of ['Jump','JumpForward','JumpBackward']){
  assert.equal(nazy[move].duration_ticks,45);
  assert.deepEqual([...new Set(nazy[move].frames.map(f=>f.phase))],['takeoff','air','landing']);
}
for(const [move,impact] of [['CrouchBlock',24],['Block',18],['AirHurt',3],['HurtCrouched',4],['HurtMedium',9]]){
  assert.equal(nazy[move].start,1);
  assert.equal(nazy[move].impact,impact);
}
assert.equal(nazy.Grounded.start,26);
assert.equal(nazy.CrouchingHeavyKick.on_hit,'SweepKnockdown');
assert.equal(require('../../Nazy/Trimmed/CrouchBlock.json').frames[0].source,'Crouch');
assert.equal(require('../../Nazy/Trimmed/AirHurt.json').frames[0].source,'Jump');
const warning=vm.runInNewContext(fs.readFileSync(__dirname+'/../final-warning.js','utf8')+';finalWarning',{clips,Image:class {},hurtFx:{impact(){}}});
const buffers=new Map();
warning.sounds({sampleRate:44100,createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)})},buffers);
assert.equal(buffers.size,3);
for(const [suffix,ticks] of [['',[17]],['Medium',[27]],['Heavy',[24,36]]]){
  const m=nazy['FinalWarning'+suffix];
  assert.deepEqual(m.hits.map(h=>h.at_tick),ticks);
  const c=clips.find(c=>c.move===m.move),track=t.make(c,t.preset(c));
  const card={c,track,im:{}};
  warning.load(card);
  const shots=warning.cues(c).filter(row=>row[1]==='warning-shot');
  assert.equal(shots.length,ticks.length);
  shots.forEach(([at],i)=>assert.equal(at(track),ticks[i]*1000/60));
  for(let tick=0;tick<track.ticks;tick++){
    const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]||(()=>{})});
    warning.draw(ctx,card,c.cells[0],t.sample(track,tick*1000/60),false,0,true,true);
  }
  assert.equal(m.texture,'Nazy/Trimmed/FinalWarning.png');
  for(const h of m.hits)assert.deepEqual(m.frames[h.frame-1].region,m.frames[28].region);
}
const jetFx=vm.runInNewContext(fs.readFileSync(__dirname+'/../hells-breath.js','utf8')+';hellsBreath',
  {clips,Image:class {},hurtFx:{impact(){}}});
const jetBuffers=new Map();
jetFx.sounds({sampleRate:44100,createBuffer:(_,length)=>({getChannelData:()=>new Float32Array(length)})},jetBuffers);
for(const [suffix,angle,ticks] of [['',35,[20,26]],['Medium',55,[18,24,30]],['Heavy',75,[21,27,33,39,45]]]){
  const c=clips.find(c=>c.move==='HellsBreath'+suffix);
  const track=t.make(c,t.preset(c));
  assert.equal(c.jet.angle,angle);
  assert.deepEqual(track.hits.map(h=>h.at_tick),ticks);
  assert.ok(track.hits.every(h=>h.on_hit==='AirHurt'));
  const [cue,key]=jetFx.cues(c)[0];
  assert.ok(jetBuffers.has(key)&&cue(track)<track.impactMs);
  const card={c,track,im:{}};
  jetFx.load(card);
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]||(()=>{})});
  for(const f of track.frames){
    const sample=t.sample(track,f.at_tick*1000/60);
    jetFx.draw(ctx,card,f.region,sample,true,1,true,true);
    jetFx.draw(ctx,card,f.region,sample,false,0,false,false);
  }
  assert.equal(Object.values(require('../../'+c.file+'.json').frames).at(-1).sourceFrame,55);
}
{
  const c=clips.find(c=>c.move==='FiringSquad');
  const track=t.make(c,t.preset(c));
  assert.equal(track.ticks,90);
  assert.equal(c.level,1);
  assert.deepEqual(track.hits.map(h=>h.at_tick),[18,24,30,36,42,48,58]);
  assert.deepEqual(track.hits.map(h=>h.on_hit),[...Array(3).fill(['HurtHigh','HurtMedium']).flat(),'HeavyKnockback']);
  const fx=vm.runInNewContext(fs.readFileSync(__dirname+'/../firing-squad.js','utf8')+';firingSquad',
    {finalWarning:warning,hurtFx:{impact(){}},inferno:{chargeLight(ctx,x,y,frame,release,level,actor){
      assert.equal(actor.x-384,0);
      assert.deepEqual(actor.region,c.cells[0]);
    }}});
  const shots=fx.cues(c).filter(row=>row[1]==='warning-shot');
  assert.equal(shots.length,8);
  assert.equal(shots[6][0](track),shots[7][0](track));
  const card={c,track,im:{}};
  fx.load(card);
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]||(()=>{})});
  for(let tick=-1;tick<=90;tick++){
    const sample=t.sample(track,Math.max(0,tick)*1000/60);
    if(tick<0)sample.charge=8;
    fx.draw(ctx,card,c.cells[sample.frame-1],sample,true,1,true,true);
    fx.draw(ctx,card,c.cells[sample.frame-1],sample,false,0,false,false);
  }
}
const curtain=vm.runInNewContext(fs.readFileSync(__dirname+'/../toxic-curtain.js','utf8')+';toxicCurtain',
  {finalWarning:warning,Image:class {}});
for(const [suffix,expected] of [['',[30]],['Medium',[39,49]],['Heavy',[50,60,70]]]){
  const c=clips.find(c=>c.move==='ToxicCurtain'+suffix);
  const track=t.make(c,t.preset(c));
  assert.deepEqual(track.hits.map(h=>h.at_tick),expected);
  assert.equal(curtain.cues(c)[0][0](track),19*1000/60);
  const card={c,track,im:{}};
  warning.load(card);
  curtain.load(card);
  assert.equal(card.can.src,'assets/toxic-can.png');
  let puffs=0;
  const ctx=new Proxy({createRadialGradient(){puffs++;return {addColorStop(){}}}},
    {get:(o,k)=>o[k]||(()=>{})});
  for(let tick=0;tick<track.ticks;tick++){
    const sample=t.sample(track,tick*1000/60);
    curtain.draw(ctx,card,c.cells[sample.frame-1],sample,false,0,true);
    if(tick<19)assert.equal(puffs,0);
  }
  assert.ok(puffs>0);
  const before=puffs;
  for(const hit of track.hits){
    const sample=t.sample(track,hit.at_tick*1000/60);
    curtain.draw(ctx,card,c.cells[sample.frame-1],sample,true,1,false);
  }
  assert.equal(puffs,before);
}
{
  const c=clips.find(c=>c.move==='ToxicDominion'),track=t.make(c,t.preset(c));
  assert.equal(track.ticks,180);
  assert.equal(c.level,2);
  assert.deepEqual(track.hits.map(h=>h.at_tick),[53,61,69,75,81,87,93,99,120]);
  assert.equal(track.hits.at(-1).on_hit,'HeavyKnockback');
  assert.equal(track.frames[120].duration_ticks,7);
  assert.deepEqual(track.frames[0].region,track.frames.at(-1).region);
  assert.equal(new Set(c.textures).size,4);
  for(const f of track.frames){
    const sheet=require('../../'+f.texture.replace('.png','.json'));
    assert.ok(Object.values(sheet.frames).some(a=>a.x===f.region[0]&&a.y===f.region[1]));
  }
  const fx=vm.runInNewContext(fs.readFileSync(__dirname+'/../toxic-dominion.js','utf8')+';toxicDominion',
    {finalWarning:warning,toxicCurtain:curtain,Image:class {},hurtFx:{impact(){}},inferno:{chargeLight(){}},
      document:{createElement:()=>({getContext:()=>null})}});
  const card={c,track,im:{}};
  fx.load(card,true);
  assert.equal(fx.cues(c).filter(row=>row[1]==='gas-burst').length,3);
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]||(()=>{})});
  for(let tick=0;tick<=180;tick++){
    const sample=t.sample(track,tick*1000/60);
    fx.draw(ctx,card,sample,true,1,true);
    fx.draw(ctx,card,sample,false,0,false);
  }
}
{
  const c=clips.find(c=>c.move==='TotalWar'),track=t.make(c,t.preset(c));
  assert.equal(c.level,3);
  assert.equal(track.ticks,354);
  assert.equal(track.frames[118].duration_ticks,8);
  assert.deepEqual(track.hits.map(h=>h.frame),[64,95,101,107,113,119]);
  assert.equal(track.hits.at(-1).on_hit,'HeavyKnockback');
  assert.equal(new Set(c.textures).size,3);
  for(const [frame] of c.keyframes)assert.equal(track.frames[frame-1].frame,frame);
  for(const f of track.frames){
    const sheet=require('../../'+f.texture.replace('.png','.json'));
    assert.ok(Object.values(sheet.frames).some(a=>a.x===f.region[0]&&a.y===f.region[1]));
  }
  const fx=vm.runInNewContext(fs.readFileSync(__dirname+'/../total-war.js','utf8')+';totalWar',
    {finalWarning:warning,Image:class {},hurtFx:{impact(){}},inferno:{chargeLight(){}}});
  const card={c,track,im:{}};
  fx.load(card);
  const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]||(()=>{})});
  for(const f of track.frames){
    const sample=t.sample(track,f.at_tick*1000/60);
    fx.draw(ctx,card,sample,true,1,true,true,(cam,time,intensity,shot)=>{
      if(f.frame===58)assert.equal(shot.shotCycle,0);
      assert.ok(Number.isFinite(cam.fov));
      return {};
    });
    fx.draw(ctx,card,sample,false,0,false,false);
  }
  for(const [frame,zoom] of [[13,1.19],[34,1.27],[138,1.31]]){
    const scales=[],stack=[];
    let scale=1;
    const camera=Object.create(ctx);
    camera.save=()=>stack.push(scale);
    camera.restore=()=>{scale=stack.pop()};
    camera.scale=x=>{scale*=x};
    camera.drawImage=()=>scales.push(Math.abs(scale));
    fx.draw(camera,card,{frame},true,0,false,false,()=>({}));
    assert.deepEqual(scales,[zoom,zoom,zoom],'stage and fighters at frame '+frame);
    assert.equal(scale,1);
  }
  for(const [marker] of fx.cues(c))assert.ok(Number.isFinite(marker(track)));
}
for(const move of Object.keys(nazy)){
  if(/^(FinalWarning|ToxicCurtain)(Medium|Heavy)$/.test(move))continue;
  if(move==='WalkBackward'||move==='Guard360')continue;
  const cells=Object.values(require('../../Nazy/Trimmed/'+move+'.json').frames);
  for(const [index,cell] of cells.entries()){
    const raw=require('../../Nazy/AutoSprite/'+(cell.source||move)+'.json');
    const {x,y,w,h}=raw.frames[cell.sourceFrame].trim;
    const left=x+(cell.offsetX||0),top=y+cell.offsetY;
    assert.ok(left>=0&&top>=0&&left+w<=768&&top+h<=768,move+' clipped at '+index);
    if(move.startsWith('Jump'))assert.equal(top,133,move+' crown at '+index);
  }
}
assert.equal(nazy.Guard360.frames.length,16);
assert.equal(nazy.Guard360.loop,true);
const lightKick=nazy.StandingLightKick;
assert.equal(lightKick.duration_ticks,16);
assert.equal(lightKick.impact_tick,5);
assert.deepEqual([lightKick.startup,lightKick.active,lightKick.recovery],[5,2,9]);
for(const strength of ['Light','Medium','Heavy']){
  for(const kind of ['Punch','Kick']){
    const m=nazy['Standing'+strength+kind];
    assert.ok(m.start<m.impact && m.impact<=m.activeEnd && m.activeEnd<m.end);
    assert.equal(m.loop,false);
  }
}
const jumpSource=require('../../Nazy/AutoSprite/Jump.json').frames;
const jumpCells=Object.values(require('../../Nazy/Trimmed/Jump.json').frames);
assert.equal(jumpCells.length,nazy.Jump.frames.length);
const feet=jumpCells.map(cell=>{
  const {y,h}=jumpSource[cell.sourceFrame].trim;
  assert.equal(y+cell.offsetY,133);
  return y+cell.offsetY+h;
});
assert.equal(feet[0],feet.at(-1));
const apex=feet.indexOf(Math.min(...feet));
assert.ok(feet[0]>feet[apex]);
for(let i=1;i<feet.length;i++)
  assert.ok(i<=apex ? feet[i]<=feet[i-1] : feet[i]>=feet[i-1], 'Nazy Jump must have a single arc');
console.log('OK',clips.length);
