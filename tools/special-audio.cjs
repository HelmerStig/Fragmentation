const fs=require('fs'),vm=require('vm');
const context=vm.createContext({groundBreaker:{waveMs:t=>(t.ms-t.impactMs)*.32},spectralMarch:{duration:(t,kick)=>kick?t.impactMs/.7:t.ms},usesSmoke:c=>['SpectralMarch','PhantomKick'].includes(c.move)});
for(const name of ['purification','sfx-cues'])vm.runInContext(fs.readFileSync('demo-moves/'+name+'.js','utf8'),context);
const layers=vm.runInContext('[[fireSfx,"fire-",.8],[smokeSfx,"smoke-",.75],[groundSfx,"ground-",.8],[vortexSfx,"vortex-",.75]]',context);
const lines={Purification:['kkk-purification',510,.06],Hellfire:['kkk-hellfire',170],SpectralMarch:['kkk-spectral-march',0,.49],ChainHook:['slave-chain-hook',350,.06],IronCyclone:['slave-iron-cyclone',330],GroundBreaker:['slave-ground-breaker',270]};
lines.PhantomKick=lines.SpectralMarch;lines.ChainUppercut=lines.ChainHook;
function add(m,c,rows,sounds){
 const t={...m,ms:m.duration_ticks*1000/60,impactMs:m.impact_tick*1000/60};
 function cue(tick,name,gain,rate=1,offset=0){
  sounds.add(name);rows.push([tick,name,gain,rate,...(offset?[offset]:[])]);
 }
 for(const [layer,prefix,vol] of layers)for(const [marker,id,gain,rate=1] of layer.cues(c)){
  let tick=marker==='impact'?m.impact_tick:marker(t)*.06;
  if(m.move==='Purification'&&id==='embers')tick=m.impact_tick+(tick-m.impact_tick)/1.15;
  if(m.move==='GroundBreaker'&&id==='slam')continue;
  const boost=m.move==='GroundBreaker'?1.15:1;
  cue(tick,prefix+id,vol*gain*.78*boost,typeof rate==='function'?rate(t):rate);
 }
 if(m.move==='GroundBreaker')cue(m.impact_tick,'ground-impact',.92);
 const [file,lead,offset]=lines[m.move];
 cue(Math.max(0,m.impact_tick-lead*.06),'voice-'+file,.65,1,offset);
 if(m.follow_up)cue(m.follow_up.at_tick-117*.06,'whoosh-punch-heavy',.71);
 if(m.move==='PhantomKick')cue(m.impact_tick-157*.06,'whoosh-kick-heavy',.78);
}
module.exports={lines,add};
