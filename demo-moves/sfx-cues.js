// One-based contact frames. Backward walks traverse the same sheets in reverse.
const mobilitySfx=(()=>{
  const steps=['step-1','step-2','step-3','step-4'];
  const sounds=[...steps,'jump-push','jump-land','dash-air','dash-skid','crouch',
    'fall-sweep','fall-heavy','fall-ko','fall-settle','rise-cloth','rise-plant','kick-heavy','punch-heavy'];
  function cues(c){
    const slave=c.name==='Slave';
    switch(c.move){
      case 'WalkForward':return (slave?[24,47]:[22,44]).map(frame=>[frame,'step']);
      case 'WalkBackward':return (slave?[21,45]:[20,42]).map(frame=>[frame,'step']);
      case 'Jump':case 'JumpForward':case 'JumpBackward':{
        const [,takeoff,air]=timing.jumpPhases(c);
        return [[Math.max(1,takeoff-2),'jump-push'],[air+1,'jump-land']];
      }
      case 'DashForward':return [[1,'dash-air'],[slave?12:15,'dash-skid']];
      case 'DashBackward':return [[1,'dash-air'],[slave?20:26,'dash-skid']];
      case 'Crouch':return [[slave?2:9,'crouch']];
      case 'SweepKnockdown':return [[slave?26:31,'fall-sweep'],[slave?33:39,'fall-settle']];
      case 'HeavyKnockback':return [['impact','punch-heavy'],[slave?31:36,'fall-heavy'],[slave?39:44,'fall-settle']];
      case 'AirHurt':return [['impact','kick-heavy'],[slave?27:25,'fall-heavy'],[slave?33:34,'fall-settle']];
      case 'KO':return [['impact','punch-heavy'],[slave?42:41,'fall-ko'],[slave?49:48,'fall-settle']];
      case 'WakeUp':return [[slave?9:5,'rise-cloth'],[slave?34:18,'rise-plant']];
    }
  }
  return {steps,sounds,cues};
})();

// [frame, sample, relative gain, playback rate]. Keep the chain independent of hit confirmation.
const chainSfx=(()=>{
  const sounds=['link','loose','swing','drag','tension','whip','drop'].map(n=>'chain-'+n);
  const events={
    Idle:[[13,'link',.16],[35,'loose',.08]],
    WalkForward:[[6,'loose',.22],[25,'link',.32]],
    WalkBackward:[[7,'link',.25,.9],[28,'loose',.21]],
    Crouch:[[6,'loose',.28]],
    DashForward:[[2,'swing',.39],[14,'link',.34]],
    DashBackward:[[4,'swing',.34,.9],[27,'drag',.24,1.3]],
    Block:[['impact','link',.31]],CrouchBlock:[['impact','loose',.23]],
    SweepKnockdown:[[12,'swing',.32],[26,'drop',.49,1.15]],
    HeavyKnockback:[[7,'loose',.4],[32,'drop',.54]],
    AirHurt:[[2,'link',.37],[26,'drop',.48]],
    KO:[[9,'link',.23],[31,'drag',.3],[42,'drop',.55,.91]],
    WakeUp:[[10,'drag',.3,1.32],[36,'swing',.3]],
    Dizzy:[[9,'link',.13]],Intro:[[3,'drag',.31],[26,'tension',.51]],
    TimeOver:[[14,'loose',.27],[27,'drop',.32]],
    Victory01:[[13,'swing',.35],[30,'tension',.45]],
    Victory02:[[15,'loose',.31],[36,'link',.2]],
    Victory03:[[7,'swing',.39],[26,'tension',.56],[43,'loose',.28]],
    ChainHook:[[6,'whip',.72],[16,'tension',.55],[25,'drag',.45,1.24]],
    IronCyclone:[[4,'swing',.45],[11,'whip',.58],[22,'whip',.53,1.14],[33,'whip',.58,.94],[44,'loose',.36]],
    GroundBreaker:[[4,'swing',.47],[12,'whip',.65],[20,'drop',.78]],
    IronBarrage:[[9,'swing',.4],[20,'link',.38],[32,'whip',.65],[48,'loose',.3]],
    Tempest:[[7,'whip',.6],[20,'swing',.47],[30,'whip',.6],[40,'swing',.48],[51,'whip',.72],[57,'drop',.7]],
    Unchained:[[12,'whip',.7],[19,'tension',.57],[26,'swing',.61],[42,'tension',.75],[48,'drag',.46],
      [60,'swing',.48],[89,'link',.32],[102,'swing',.33],[116,'loose',.4],[128,'whip',.62],[153,'loose',.28]]
  };
  function cues(c){
    if(c?.name!=='Slave')return [];
    if(c.move==='ChainUppercut')return [...events.ChainHook,[39,'swing',.55],[52,'loose',.36]];
    if(timing.hasPhases(c)){
      const [,takeoff,air]=timing.jumpPhases(c);
      return [[takeoff,'swing',.32],[air+1,'loose',.31]];
    }
    if(c.move.startsWith('Hurt'))return [['impact','swing',.24,1.18]];
    if(/HeavyPunch$/.test(c.move))return [['windup','whip',.62,1.2],['impact','loose',.27]];
    if(/(Punch|Kick)$/.test(c.move))return [['windup',c.move.includes('Light')?'link':'swing',c.move.endsWith('Kick')?.19:.31]];
    return events[c.move]||[];
  }
  return {sounds,cues};
})();
