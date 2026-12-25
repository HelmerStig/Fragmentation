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
