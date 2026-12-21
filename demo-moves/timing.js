/* Frame numbers in the editor start at 1. Durations are expressed in 60 Hz ticks. */
const timing = (() => {
  const hz=60;
  // Sheet length, last preparation frame, last airborne frame (1-based).
  const jumps={Jump:[51,7,42],JumpForward:[41,12,31],JumpBackward:[40,4,35]};
  const hasPhases=c=>jumps[c.move]?.[0]===c.cells.length;
  const key=c=>c.name+'/'+c.move;
  const attacks={
    'KKK/JumpingLightKick':{description:'Calcio corto a ginocchio raccolto',start:1,impact:7,activeEnd:10,end:20,startup:5,active:5,recovery:10},
    'KKK/JumpingMediumKick':{description:'Calcio laterale in estensione',start:1,impact:20,activeEnd:36,end:56,startup:7,active:6,recovery:14},
    'KKK/JumpingHeavyKick':{description:'Colpo di tallone in diagonale discendente',start:1,impact:27,activeEnd:41,end:56,startup:11,active:5,recovery:20},
    'KKK/JumpingLightPunch':{description:'Jab orizzontale in aria',start:1,impact:9,activeEnd:13,end:25,startup:4,active:5,recovery:10},
    'KKK/JumpingMediumPunch':{description:'Diretto diagonale verso il basso',start:1,impact:9,activeEnd:14,end:25,startup:6,active:6,recovery:14},
    'KKK/JumpingHeavyPunch':{description:'Colpo discendente a due mani',start:1,impact:7,activeEnd:13,end:24,startup:10,active:5,recovery:19},
    'KKK/CrouchingLightKick':{description:'Calcetto corto alla caviglia',start:12,impact:23,activeEnd:26,end:41,startup:5,active:2,recovery:10},
    'KKK/CrouchingMediumKick':{description:'Calcio basso in appoggio sulla mano',start:5,impact:15,activeEnd:35,end:44,startup:7,active:3,recovery:16},
    'KKK/CrouchingHeavyKick':{description:'Spazzata a 360° con appoggio sulla mano',revision:'360',start:1,impact:17,activeEnd:23,end:56,startup:10,active:4,recovery:26,onHit:'SweepKnockdown'},
    'KKK/CrouchingLightPunch':{description:'Jab corto dalla guardia bassa',start:1,impact:6,activeEnd:7,end:14,startup:4,active:2,recovery:8},
    'KKK/CrouchingMediumPunch':{description:'Affondo diagonale alla tibia',start:5,impact:13,activeEnd:36,end:47,startup:6,active:3,recovery:14},
    'KKK/CrouchingHeavyPunch':{description:'Montante verticale anti-air',start:2,impact:15,activeEnd:32,end:42,startup:9,active:5,recovery:22},
    'KKK/StandingLightKick':{description:'Calcio basso alla tibia',start:7,impact:13,activeEnd:22,end:30,startup:5,active:2,recovery:9},
    'KKK/StandingMediumKick':{description:'Calcio frontale al petto con ginocchio raccolto',start:3,impact:21,activeEnd:32,end:39,startup:8,active:3,recovery:15},
    'KKK/StandingHeavyKick':{description:'Calcio alto con rotazione delle anche',start:3,impact:15,activeEnd:25,end:41,startup:12,active:4,recovery:23},
    'KKK/StandingLightPunch':{description:'Jab corto dalla guardia curva',start:6,impact:10,activeEnd:35,end:41,startup:4,active:2,recovery:8},
    'KKK/StandingMediumPunch':{description:'Diretto al corpo con caricamento al fianco',start:1,impact:13,activeEnd:15,end:28,startup:6,active:3,recovery:13},
    'KKK/StandingHeavyPunch':{description:'Pugno pesante ad arco discendente',start:3,impact:13,activeEnd:15,end:44,startup:10,active:4,recovery:20}
  };
  const attackFor=c=>attacks[key(c)];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function preset(c,source=false){
    const n=c.cells.length;
    const cfg={fps:Math.round(n*1000/c.ms),start:1,end:n,loop:true,impact:0,hold:0,extra:0};
    const impact={Block:13,CrouchBlock:19,HurtHigh:11,HurtMedium:9,HurtLow:11,HurtCrouched:2,AirHurt:1}[c.move]||0;
    cfg.impact=impact<=n?impact:0;
    if(source)return cfg;
    if(attackFor(c))return normalize(c,{...cfg,...attackFor(c),fps:60,loop:false});
    if(c.move.startsWith('Victory'))return normalize(c,{...cfg,fps:30,loop:false});
    if(c.move.startsWith('Hurt')){
      // Skip the incoming streak baked into Medium frames 6 and 7.
      const start={HurtHigh:8,HurtMedium:8,HurtLow:8,HurtCrouched:1}[c.move];
      return normalize(c,{...cfg,start,end:48,fps:120,loop:false,hold:impact,extra:4});
    }
    // Fragmentation playback choices. Only the jump uses Ryu's 4+38+3 reference.
    const options={
      Idle:{fps:c.name==='Slave'?24:30},WalkForward:{fps:c.name==='Slave'?40:60},WalkBackward:{fps:48},
      Crouch:{fps:120,start:8,loop:false},
      Jump:{fps:60,loop:false,phases:true},
      JumpForward:{fps:60,loop:false,phases:true},
      JumpBackward:{fps:60,loop:false,phases:true},
      DashForward:{fps:60,loop:false},
      DashBackward:{fps:120,loop:false},
      HeavyKnockback:{fps:84,loop:false,impact:7,hold:7,extra:5},
      Dizzy:{fps:30,loop:true},
      Intro:{fps:30,loop:false},
      TimeOver:{fps:30,loop:false},
      KO:{fps:54,loop:false,impact:10,hold:10,extra:7},
      AirHurt:{fps:75,loop:false,hold:1,extra:4},
      SweepKnockdown:{fps:90,loop:false},
      Grounded:{fps:24,loop:true},
      WakeUp:{fps:90,loop:false},
      Block:{fps:120,start:11,end:50,loop:false},
      CrouchBlock:{fps:120,start:17,end:42,loop:false}
    };
    return normalize(c,{...cfg,...options[c.move]});
  }
  function normalize(c,v){
    const read=(k,a,b)=>clamp(Math.round(Number(v[k])||0),a,b);
    const start=read('start',1,c.cells.length),end=read('end',start,c.cells.length);
    const marker=k=>v[k]>=start&&v[k]<=end?read(k,start,end):0;
    const cfg={start,end,fps:read('fps',1,120),loop:!!v.loop,impact:marker('impact'),hold:marker('hold'),extra:read('extra',0,600),phases:hasPhases(c)&&!!v.phases};
    const attack=attackFor(c);
    if(attack){
      for(const field of ['startup','active','recovery'])cfg[field]=v[field]==null?attack[field]:read(field,1,120);
      cfg.activeEnd=v.activeEnd==null?clamp(attack.activeEnd,cfg.impact||start,end):read('activeEnd',cfg.impact||start,end);
    }
    return cfg;
  }
  function make(c,config){
    const cfg=normalize(c,config), frames=[];
    let ticks=0;
    for(let i=cfg.start;i<=cfg.end;i++){
      let weight=1,phase=null;
      if(cfg.impact&&cfg.activeEnd){
        if(i<cfg.impact){
          phase='startup';weight=cfg.startup/(cfg.impact-cfg.start);
        }else if(i<=cfg.activeEnd){
          phase='active';weight=cfg.active/(cfg.activeEnd-cfg.impact+1);
        }else{
          phase='recovery';weight=cfg.recovery/(cfg.end-cfg.activeEnd);
        }
      }
      if(c.move==='KO' && cfg.impact && i>=cfg.impact && i<41){
        // Ease out of half speed before the body reaches the floor.
        weight+=Math.max(0,1-(i-cfg.impact)/18);
      }
      if(cfg.phases){
        const [n,a,b]=jumps[c.move];
        [phase,weight]=i<=a?['takeoff',4/a]:i<=b?['air',38/(b-a)]:['landing',3/(n-b)];
      }
      const duration=weight*hz/cfg.fps+(i===cfg.hold?cfg.extra:0);
      frames.push({frame:i,region:c.cells[i-1],at_tick:Number(ticks.toFixed(9)),duration_ticks:duration,phase});
      ticks+=duration;
    }
    const ms=Math.round(ticks*1000/hz*1e6)/1e6;
    const impact=frames.find(f=>f.frame===cfg.impact);
    const landing=c.move==='KO'?frames.find(f=>f.frame===41):null;
    return {cfg,frames,ms,ticks:Number(ticks.toFixed(9)),impactTick:impact?.at_tick??null,impactMs:impact?impact.at_tick*1000/hz:null,
      landingTick:landing?.at_tick??null,landingMs:landing?landing.at_tick*1000/hz:null};
  }
  function sample(track,elapsed){
    const time=track.cfg.loop?elapsed%track.ms:Math.min(track.ms,elapsed);
    const tick=time*hz/1000;
    let index=track.frames.length-1;
    while(index>0 && track.frames[index].at_tick>tick+1e-8)index--;
    return {index,time,frame:track.frames[index].frame,ended:!track.cfg.loop&&elapsed>=track.ms};
  }
  function exportData(clips,get){
    return {schema:'fragmentation.moves.v1',ticks_per_second:hz,frame_base:1,moves:clips.map(c=>{
      const t=make(c,get(c));
      return {character:c.name,move:c.move,texture:c.file+'.png',...t.cfg,duration_ticks:t.ticks,
        on_hit:attackFor(c)?.onHit,
        impact_tick:t.impactTick,landing_tick:t.landingTick,frames:t.frames};
    })};
  }
  return {key,preset,normalize,make,sample,exportData,hasPhases,attackFor};
})();
if(typeof module!=='undefined')module.exports=timing;
