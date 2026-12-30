/* Frame numbers in the editor start at 1. Durations are expressed in 60 Hz ticks. */
const timing = (() => {
  const hz=60;
  // Sheet length, last preparation frame, last airborne frame (1-based).
  const jumps={Jump:[51,7,42],JumpForward:[41,12,31],JumpBackward:[40,4,35]};
  const slaveJumps={Jump:[35,10,31],JumpForward:[32,7,24],JumpBackward:[46,6,36]};
  const nazyJumps={Jump:[22,4,18],JumpForward:[56,15,38],JumpBackward:[56,14,38]};
  const jumpPhases=c=>(c.name==='Nazy'?nazyJumps:c.name==='Slave'?slaveJumps:jumps)[c.move];
  const nazyOptions={
    Block:{fps:60,impact:18},
    CrouchBlock:{fps:60,impact:24},
    DashBackward:{fps:60},
    HurtHigh:{fps:85,impact:5,hold:5,extra:4,end:49},
    HurtLow:{fps:100,start:14,impact:20,hold:20,extra:4,end:46},
    HurtCrouched:{fps:60,impact:4,hold:4,extra:4},
    HurtMedium:{fps:75,impact:9,hold:9,extra:4},
    AirHurt:{fps:75,impact:3,hold:3,extra:4},
    Grounded:{start:26,fps:24,loop:true}
  };
  const hasPhases=c=>jumpPhases(c)?.[0]===c.cells.length;
  const key=c=>c.name+'/'+c.move;
  const attacks={
    'Nazy/JumpingLightKick':{revision:'knee2',description:'Calcio corto a ginocchio alto',start:1,impact:6,activeEnd:10,end:20,startup:5,active:5,recovery:10},
    'Nazy/JumpingMediumKick':{revision:'air1',description:'Calcio laterale in aria',start:1,impact:8,activeEnd:16,end:27,startup:7,active:6,recovery:14},
    'Nazy/JumpingHeavyPunch':{revision:'air1',description:'Diretto pesante discendente',start:1,impact:11,activeEnd:16,end:34,startup:10,active:5,recovery:19},
    'Nazy/CrouchingLightKick':{revision:'low1',description:'Calcio corto alla caviglia',start:1,impact:6,activeEnd:7,end:17,startup:5,active:2,recovery:10},
    'Nazy/CrouchingHeavyKick':{revision:'low1',description:'Spazzata con appoggio sulla mano',start:1,impact:11,activeEnd:14,end:26,startup:10,active:4,recovery:26,onHit:'SweepKnockdown'},
    'Nazy/JumpingLightPunch':{revision:'air1',description:'Colpo a mano aperta in aria',start:1,impact:5,activeEnd:9,end:19,startup:4,active:5,recovery:10},
    'Nazy/JumpingMediumPunch':{revision:'air1',description:'Frustata discendente',start:1,impact:7,activeEnd:12,end:24,startup:6,active:6,recovery:14},
    'Nazy/JumpingHeavyKick':{revision:'air1',description:'Calcio discendente a piedi uniti',start:1,impact:6,activeEnd:11,end:18,startup:11,active:5,recovery:20},
    'Nazy/CrouchingLightPunch':{revision:'low1',description:'Diretto dalla guardia bassa',start:4,impact:9,activeEnd:34,end:42,startup:4,active:2,recovery:8},
    'Nazy/CrouchingMediumPunch':{revision:'low1',description:'Frustata dalla guardia bassa',start:1,impact:10,activeEnd:14,end:20,startup:6,active:3,recovery:14},
    'Nazy/CrouchingHeavyPunch':{revision:'low1',description:'Montante con il frustino',start:1,impact:10,activeEnd:12,end:22,startup:9,active:5,recovery:22},
    'Nazy/CrouchingMediumKick':{revision:'low1',description:'Calcio alla caviglia con appoggio sulla mano',start:1,impact:13,activeEnd:16,end:35,startup:7,active:3,recovery:16},
    'Nazy/StandingLightPunch':{revision:'clean1',description:'Affondo rapido di frustino',start:4,impact:9,activeEnd:10,end:18,startup:4,active:2,recovery:8},
    'Nazy/StandingMediumPunch':{revision:'clean1',description:'Frustata orizzontale',start:11,impact:23,activeEnd:24,end:37,startup:6,active:3,recovery:13},
    'Nazy/StandingHeavyPunch':{revision:'clean1',description:'Diretto pesante',start:15,impact:28,activeEnd:36,end:45,startup:10,active:4,recovery:20},
    'Nazy/StandingLightKick':{revision:'rear3',description:'Calcio rapido con la gamba arretrata',start:1,impact:6,activeEnd:7,end:16,startup:5,active:2,recovery:9},
    'Nazy/StandingMediumKick':{revision:'clean1',description:'Calcio frontale al corpo',start:7,impact:19,activeEnd:35,end:45,startup:8,active:3,recovery:15},
    'Nazy/StandingHeavyKick':{revision:'clean1',description:'Calcio alto',start:6,impact:15,activeEnd:30,end:44,startup:12,active:4,recovery:23},
    'KKK/DriveImpact':{startup:26,impact:19,activeEnd:22,active:4,recovery:28},
    'Slave/DriveImpact':{startup:26,impact:22,activeEnd:25,active:4,recovery:28},
    'Nazy/DriveImpact':{startup:26,impact:11,activeEnd:14,active:4,recovery:28},
    'Slave/IronBarrage':{description:'Super LV1 · Tre diretti e montante con catena',start:1,impact:14,activeEnd:38,end:66,startup:13,active:25,recovery:28,fps:30,onHit:'HeavyKnockback'},
    'Slave/Tempest':{description:'Super LV2 · Vortice di catene e schianto al suolo',start:1,impact:16,activeEnd:57,end:90,startup:15,active:42,recovery:33,fps:30,onHit:'HeavyKnockback'},
    'Slave/Unchained':{revision:2,description:'Super LV3 · Trazione, pugno al corpo e raffica con montante finale',start:1,impact:19,activeEnd:133,end:180,startup:18,active:115,recovery:47,fps:30,onHit:'HeavyKnockback'},
    'KKK/BurningCross':{description:'Super LV3 · Pugno, evocazione, montante, catene e detonazione',start:1,impact:10,activeEnd:115,end:150,startup:9,active:106,recovery:35,fps:30,onHit:'HeavyKnockback'},
    'KKK/JudgmentDay':{description:'Super LV2 · Quattro colonne di fuoco in successione',start:1,impact:23,activeEnd:41,end:56,startup:44,active:63,recovery:53,hold:2,extra:8,onHit:'HeavyKnockback'},
    'KKK/Inferno':{description:'Super LV1 · Cambio lato e cinque impatti di fuoco',start:1,impact:71,activeEnd:99,end:132,startup:70,active:29,recovery:33,onHit:'HeavyKnockback'},
    'Slave/GroundBreaker':{description:'↓↙← + K · Le catene colpiscono il suolo e lanciano un’onda rasoterra',start:1,impact:20,activeEnd:30,end:56,startup:25,active:16,recovery:34,hold:20,extra:3,onHit:'SweepKnockdown'},
    'Slave/IronCyclone':{description:'→↓↘ + P · Doppia rotazione delle catene sopra la testa contro gli attacchi in salto',start:1,impact:13,activeEnd:41,end:56,startup:20,active:32,recovery:18,hold:13,extra:3,onHit:'AirHurt'},
    'Slave/ChainUppercut':{description:'↓↘→ + P → P · Presa con la catena e montante',start:1,impact:16,activeEnd:18,end:69,startup:21,active:5,recovery:72,hold:45,extra:3,onHit:'HurtMedium',followUp:{frame:45,onHit:'HeavyKnockback'}},
    'Slave/ChainHook':{description:'↓↘→ + P · Aggancia il busto e trascina a distanza ravvicinata',start:1,impact:16,activeEnd:18,end:42,startup:21,active:5,recovery:34,onHit:'HurtMedium'},
    'KKK/PhantomKick':{description:'Calcio laterale in uscita da Spectral March',start:1,impact:39,activeEnd:44,end:67,startup:38,active:6,recovery:23,onHit:'HeavyKnockback'},
    'Slave/JumpingLightKick':{description:'Calcio rapido in aria con la gamba anteriore',start:1,impact:7,activeEnd:8,end:11,startup:5,active:5,recovery:10},
    'Slave/JumpingMediumKick':{description:'Calcio laterale con la gamba posteriore',start:1,impact:11,activeEnd:15,end:27,startup:7,active:6,recovery:14},
    'Slave/JumpingHeavyKick':{description:'Colpo di tallone in diagonale verso il basso',start:1,impact:16,activeEnd:20,end:30,startup:11,active:5,recovery:20},
    'Slave/JumpingLightPunch':{description:'Jab in aria con il braccio anteriore',start:1,impact:8,activeEnd:12,end:25,startup:4,active:5,recovery:10},
    'Slave/JumpingMediumPunch':{description:'Diretto discendente con il braccio posteriore',start:1,impact:8,activeEnd:16,end:27,startup:6,active:6,recovery:14},
    'Slave/JumpingHeavyPunch':{description:'Frustata in diagonale verso il basso',start:1,impact:11,activeEnd:13,end:26,startup:10,active:5,recovery:19},
    'Slave/CrouchingLightKick':{description:'Calcio corto alla caviglia con la gamba anteriore',start:1,impact:7,activeEnd:9,end:19,startup:5,active:2,recovery:10},
    'Slave/CrouchingMediumKick':{description:'Calcio alla tibia con la gamba posteriore',start:1,impact:10,activeEnd:16,end:31,startup:7,active:3,recovery:16},
    'Slave/CrouchingHeavyKick':{description:'Spazzata a 360° con appoggio sulla mano',start:1,impact:9,activeEnd:12,end:30,startup:10,active:4,recovery:26,onHit:'SweepKnockdown'},
    'Slave/CrouchingLightPunch':{description:'Jab dalla guardia bassa con il braccio anteriore',start:1,impact:6,activeEnd:9,end:20,startup:4,active:2,recovery:8},
    'Slave/CrouchingMediumPunch':{description:'Diretto discendente con il braccio posteriore',start:1,impact:9,activeEnd:14,end:26,startup:6,active:3,recovery:14},
    'Slave/CrouchingHeavyPunch':{description:'Frustata bassa con la catena dal fianco',start:1,impact:16,activeEnd:20,end:37,startup:9,active:5,recovery:22},
    'Slave/StandingLightKick':{description:'Calcio rapido al ginocchio',start:1,impact:6,activeEnd:7,end:16,startup:5,active:2,recovery:9},
    'Slave/StandingMediumKick':{description:'Calcio frontale al corpo con la gamba avanzata',start:1,impact:10,activeEnd:13,end:25,startup:8,active:3,recovery:15},
    'Slave/StandingHeavyKick':{description:'Calcio circolare alto con torsione del busto',start:1,impact:11,activeEnd:15,end:38,startup:12,active:4,recovery:23},
    'Slave/StandingLightPunch':{description:'Jab corto al volto',start:1,impact:7,activeEnd:10,end:31,startup:4,active:2,recovery:8},
    'Slave/StandingMediumPunch':{description:'Gancio al corpo con rotazione del busto',start:1,impact:18,activeEnd:32,end:51,startup:6,active:3,recovery:13},
    'Slave/StandingHeavyPunch':{description:'Frustata orizzontale con la punta della catena',start:1,impact:19,activeEnd:22,end:40,startup:10,active:4,recovery:20},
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
  const attackFor=c=>c.contact?null:c.attack||attacks[key(c)];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function preset(c,source=false){
    const n=c.cells.length;
    const cfg={fps:Math.round(n*1000/c.ms),start:1,end:n,loop:true,impact:0,hold:0,extra:0};
    const slaveImpact=c.name==='Slave' && {HurtHigh:8,HurtMedium:4,HurtLow:3,HurtCrouched:5}[c.move];
    const impact=slaveImpact||{Hellfire:22,Purification:29,Block:13,CrouchBlock:19,HurtHigh:11,HurtMedium:9,HurtLow:11,HurtCrouched:2,AirHurt:1}[c.move]||0;
    cfg.impact=impact<=n?impact:0;
    if(c.contact)return {...cfg,impact:c.contact,fps:60,loop:false};
    if(source)return cfg;
    if(c.name==='Nazy'&&nazyOptions[c.move])return normalize(c,{...cfg,loop:false,...nazyOptions[c.move]});
    if(attackFor(c))return normalize(c,{...cfg,fps:60,...attackFor(c),loop:false});
    if(c.move.startsWith('Victory'))return normalize(c,{...cfg,fps:30,loop:false});
    if(c.move.startsWith('Hurt')){
      if(slaveImpact)return normalize(c,{...cfg,start:Math.max(1,impact-2),fps:120,loop:false,hold:impact,extra:4});
      // Skip the incoming streak baked into Medium frames 6 and 7.
      const start={HurtHigh:8,HurtMedium:8,HurtLow:8,HurtCrouched:1}[c.move];
      return normalize(c,{...cfg,start,end:48,fps:120,loop:false,hold:impact,extra:4});
    }
    // Fragmentation playback choices. Only the jump uses Ryu's 4+38+3 reference.
    const options={
      Purification:{fps:30,loop:false},
      Hellfire:{fps:30,loop:false},
      SpectralMarch:{fps:60,loop:false},
      Idle:{fps:c.name==='Slave'?24:30},WalkForward:{fps:c.name==='Slave'?40:60},WalkBackward:{fps:c.name==='Slave'?32:48},
      Crouch:{fps:120,start:c.name==='KKK'?8:1,loop:false},
      Jump:{fps:60,loop:false,phases:true},
      JumpForward:{fps:60,loop:false,phases:true},
      JumpBackward:{fps:60,loop:false,phases:true},
      DashForward:{fps:60,loop:false},
      DashBackward:{fps:120,loop:false},
      HeavyKnockback:{fps:84,loop:false,impact:c.name==='Slave'?5:7,hold:c.name==='Slave'?5:7,extra:5},
      Dizzy:{fps:30,loop:true},
      Intro:{fps:30,loop:false},
      TimeOver:{fps:30,loop:false},
      KO:{fps:54,loop:false,impact:c.name==='Slave'?4:10,hold:c.name==='Slave'?4:10,extra:7},
      AirHurt:{fps:75,loop:false,hold:1,extra:4},
      SweepKnockdown:{fps:90,loop:false},
      Grounded:{fps:24,loop:true},
      WakeUp:{fps:90,loop:false},
      Block:{fps:120,start:c.name==='Slave'?8:11,end:50,loop:false},
      CrouchBlock:c.name==='Slave'
        ?{fps:120,start:6,end:n,impact:10,loop:false}
        :{fps:120,start:17,end:42,loop:false}
    };
    return normalize(c,{...cfg,...options[c.move]});
  }
  function normalize(c,v){
    const read=(k,a,b)=>clamp(Math.round(Number(v[k])||0),a,b);
    const start=read('start',1,c.cells.length),end=read('end',start,c.cells.length);
    const marker=k=>v[k]>=start&&v[k]<=end?read(k,start,end):0;
    const cfg={start,end,fps:read('fps',1,120),loop:!c.level&&!!v.loop,impact:marker('impact'),hold:marker('hold'),extra:read('extra',0,600),phases:hasPhases(c)&&!!v.phases};
    const attack=attackFor(c);
    if(attack){
      for(const field of ['startup','active','recovery'])cfg[field]=v[field]==null?attack[field]:read(field,1,120);
      cfg.activeEnd=v.activeEnd==null?clamp(attack.activeEnd,cfg.impact||start,end):read('activeEnd',cfg.impact||start,end);
    }
    return cfg;
  }
  const angleTexture='demo-stages/assets/unchained-angles.png';
  function unchainedPose(t){
    const ease=v=>{const x=clamp(v,0,1);return x*x*(3-2*x)};
    if(t<128||t>143)return null;
    const i=t-128+16;
    return {size:768*.84,foot:740/768,
      offset:44-38*ease((t-138)/5),
      region:[i%8*512,Math.floor(i/8)*512,512,512]};
  }
  function make(c,config){
    const cfg=normalize(c,config), frames=[];
    const landingFrame=c.name==='Slave'
      ? {SweepKnockdown:26,HeavyKnockback:31,KO:42,AirHurt:27}[c.move]
      : c.move==='KO'?41:null;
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
      if(c.move==='KO' && cfg.impact && i>=cfg.impact && i<landingFrame){
        // Ease out of half speed before the body reaches the floor.
        weight+=Math.max(0,1-(i-cfg.impact)/18);
      }
      if(cfg.phases){
        const [n,a,b]=jumpPhases(c);
        [phase,weight]=i<=a?['takeoff',4/a]:i<=b?['air',38/(b-a)]:['landing',3/(n-b)];
      }
      const duration=weight*hz/cfg.fps+(i===cfg.hold?cfg.extra:0);
      frames.push({frame:i,region:c.cells[i-1],at_tick:Number(ticks.toFixed(9)),duration_ticks:duration,phase});
      ticks+=duration;
    }
    const ms=Math.round(ticks*1000/hz*1e6)/1e6;
    const impact=frames.find(f=>f.frame===cfg.impact);
    const cinematic=c.move==='BurningCross';
    const count=c.contacts?.length||(c.move==='JudgmentDay'?4:5);
    const multi=c.jet||c.cloud;
    const hits=multi&&impact?Array.from({length:multi.count},(_,i)=>{
      const frame=cfg.impact+Math.round(i*(cfg.activeEnd-cfg.impact)/Math.max(1,multi.count-1));
      return {frame,at_tick:frames[frame-cfg.start].at_tick,on_hit:c.attack.onHit};
    }).filter((h,i,list)=>!i||list[i-1].frame!==h.frame):c.shots&&impact?[impact,...(c.shots.length>1&&cfg.activeEnd>cfg.impact?[frames[cfg.activeEnd-cfg.start]]:[])]
      .map(f=>({frame:f.frame,at_tick:f.at_tick,on_hit:c.attack.onHit})):c.level&&impact?Array.from({length:count},(_,i)=>{
      const fraction=c.contacts?(c.contacts[i]-c.contacts[0])/(c.contacts[count-1]-c.contacts[0]):i/(count-1);
      const frame=cfg.impact+Math.round(fraction*(cfg.activeEnd-cfg.impact));
      const high=c.highHits?.includes(c.contacts[i]);
      return {frame,at_tick:frames[frame-cfg.start].at_tick,on_hit:i===count-1?'HeavyKnockback':high?'HurtHigh':c.move==='ToxicDominion'?'HurtMedium':c.level===2?'AirHurt':'HurtMedium'};
    }):undefined;
    if(c.level)for(const f of frames){
      f.texture=(c.textures?.[f.frame-1]??(f.frame>c.split?c.second:c.file))+'.png';
      f.flip_x=c.turn!=null&&f.frame>c.turn;
      if(c.move==='Unchained'){
        const pose=unchainedPose(f.frame);
        if(pose){
          f.texture=angleTexture;
          f.region=pose.region;
          f.scale=pose.size/512;
          f.offset_x=pose.offset;
          f.offset_y=617-pose.foot*pose.size;
        }
      }
      if(c.offsetY)f.offset_y=c.offsetY;
      if(cinematic&&f.texture===c.second+'.png')f.offset_y=-48;
    }
    const second=attackFor(c)?.followUp;
    const contact=second && frames.find(f=>f.frame===second.frame);
    const followUp=contact && {frame:contact.frame,at_tick:contact.at_tick,on_hit:second.onHit};
    const landing=landingFrame?frames.find(f=>f.frame===landingFrame):null;
    return {cfg,frames,ms,ticks:Number(ticks.toFixed(9)),impactTick:impact?.at_tick??null,impactMs:impact?impact.at_tick*1000/hz:null,
      hits,followUp,landingTick:landing?.at_tick??null,landingMs:landing?landing.at_tick*1000/hz:null};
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
        on_hit:attackFor(c)?.onHit,follow_up:t.followUp,level:c.level,hits:t.hits,
        impact_tick:t.impactTick,landing_tick:t.landingTick,frames:t.frames};
    })};
  }
  return {key,preset,normalize,make,sample,exportData,hasPhases,jumpPhases,attackFor,unchainedPose,angleTexture};
})();
if(typeof module!=='undefined')module.exports=timing;
