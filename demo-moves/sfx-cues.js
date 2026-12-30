const groundSfx={
  sounds:['ground-slam','ground-wave','ground-crash'],
  cues(c){
    if(c?.move==='Tempest'){
      const slam=c.contacts.at(-1);
      return [[slam,'crash',.87],[slam+3,'wave',.44,.95]];
    }
    if(c?.move!=='GroundBreaker')return [];
    // The rolling debris peaks 270 ms into the sample.
    return [['impact','slam',.82],['impact','wave',.56,t=>270/Math.max(60,groundBreaker.waveMs(t))]];
  }
};

const vortexSfx={
  sounds:['vortex-wind','vortex-turn'],
  cues(c){
    if(c?.move==='Tempest'){
      // One sweep per revolution. The last pass stops before the downward whip.
      return c.contacts.slice(0,-1).map((frame,i)=>[
        frame-6,'turn',.36+i*.1,t=>{
          const start=t.frames[frame-6-t.cfg.start];
          const end=t.frames[frame+4-t.cfg.start];
          return start&&end?20/(end.at_tick-start.at_tick):1;
        }
      ]);
    }
    if(c?.move!=='IronCyclone')return [];
    // Fit the one-second wind recording to the visible vortex.
    const start=t=>(t.frames.find(f=>f.frame>=4)?.at_tick??0)*1000/60;
    const end=t=>t.frames.find(f=>f.frame>=50)?.at_tick*1000/60||t.ms;
    return [[start,'wind',.68,t=>1000/Math.max(100,end(t)-start(t))]];
  }
};

function specialCues(c,leadMs){
  if(c?.move==='Dizzy')return [[()=>0,'dizzy-birds',.58,1,'air',false]];
  if(c?.move==='ToxicDominion')return toxicDominion.cues(c);
  if(c?.move==='TotalWar')return totalWar.cues(c);
  if(c?.move==='FiringSquad')return firingSquad.cues(c);
  if(c?.jet)return hellsBreath.cues(c);
  if(c?.cloud)return toxicCurtain.cues(c);
  if(c?.shots)return finalWarning.cues(c);
  if(c?.paired){
    const chargeSound=c.name==='KKK'?'fire-ignite':c.name==='Nazy'?'whoosh-punch-heavy':'chain-tension';
    const at=frame=>track=>track.frames[frame+1-track.cfg.start]?.at_tick*1000/60;
    if(c.name==='Nazy'&&['FrontThrow','BackThrow'].includes(c.move)){
      const back=c.move==='BackThrow';
      return [[at(5),'chain-tension',.46,.92,'air',true],
        [at(back?16:21),'whoosh-punch-heavy',.66,back?.82:1.04,'air',false],
        [at(back?27:23),'punch-heavy',.71,.88,'air',true],
        ['impact','fall-heavy',.92,.84,'air',true]];
    }
    if(c.move==='WallCrush'){
      const {crash,landing}=pairedData[c.name+'/WallCrush'];
      return [[at(0),chargeSound,.72,.84,'air'],
        ['impact','punch-heavy',.92,.84,'air',true],[at(crash),'ground-crash',.88,.92,'air',true],
        [at(crash),'fall-heavy',.74,.81,'air',true],[at(landing),'fall-heavy',.8,.93,'air',true]];
    }
    if(c.move==='Overload')return [
      ['impact','chain-drop',.68,.64,'air',false],['impact','vortex-wind',.47,.72,'air',false],
      [at(pairedData[c.name+'/Overload'].recovery),'chain-link',.38,1.48,'air',false]];
    if(c.move==='Surge')return [
      [at(8),'dash-air',.78,1,'air'],[at(8),'vortex-wind',.43,1.65,'air'],
      [at(8),'whoosh-punch-heavy',.76,1.3,'air'],[at(28),'whoosh-punch-light',.6,1,'air'],
      ['impact','punch-light',.85,1,'air',true]];
    if(c.move.endsWith('Deflect')){
      const {counter}=pairedData[c.name+'/'+c.move];
      const cues=[[at(0),'whoosh-punch-heavy',.63,.65,'air',true],
        ['impact','block-low',.77,counter?.68:.95,'air',true],
        ['impact','chain-link',counter?.85:.42,counter?.62:.88,'air',true]];
      if(counter)cues.push(['impact','ground-slam',.6,.79,'air',true],
        [at(counter-4),'whoosh-punch-light',.6,1,'air'],[at(counter),'punch-light',.85,1,'air',true]);
      return cues;
    }
    const drive=c.move==='DriveImpact',head=c.move==='SkullCrusher';
    const wind=drive?chargeSound:c.move==='IronSwing'?'chain-whip':'whoosh-punch-heavy';
    return [[()=>0,wind,.72,.84,'air',false],['impact',drive||head?'punch-heavy':'fall-heavy',.92,.84,'air',true]];
  }
  if(c?.level){
    const rows=superImpacts.cues(c);
    if(c.move==='Tempest'){
      const at=i=>track=>track.frames[c.contacts[i]-track.cfg.start]?.at_tick*1000/60;
      rows.push(
        [at(0),'voice-kkk-gasp',.48,1.14,'voice'],
        [at(3),'voice-kkk-hurt',.56,1.12,'voice'],
        [t=>at(4)(t)+67,'dash-air',.32,1.14],
        [t=>at(4)(t)+35,'chain-link',.46,.86,'chain']
      );
    }
    if(c.move==='IronBarrage'){
      const at=i=>track=>track.frames[c.contacts[i]-track.cfg.start]?.at_tick*1000/60;
      // Match the peak of each air pass to contact even when its pitch changes.
      const passes=[['light',.38,1.24],['light',.43,1.06],['medium',.46,1.17],['heavy',.68,.96]];
      passes.forEach(([weight,gain,rate],i)=>{
        const name='whoosh-punch-'+weight;
        rows.push([t=>Math.max(0,at(i)(t)-leadMs[name]/rate),name,gain,rate,'air']);
      });
      rows.push(
        [at(2),'voice-kkk-gasp',.47,1.14,'voice'],
        [at(3),'chain-drop',.54,1.37,'chain'],
        [t=>at(3)(t)+38,'voice-kkk-hurt',.68,.95,'voice'],
        [t=>at(3)(t)+80,'dash-air',.32,1.19]
      );
    }
    if(c.move==='JudgmentDay')rows.push(
      [superImpacts.hitAt(0),'voice-slave-gasp',.42,1.18,'voice'],
      [superImpacts.hitAt(3),'voice-slave-hurt',.61,.97,'voice'],
      [t=>judgmentDay.cueTime(t,3,judgmentDay.landing),'fall-heavy',.76,.94]
    );
    if(c.move==='Inferno')rows.push(
      [superImpacts.hitAt(0),'voice-slave-gasp',.46,1.14,'voice'],
      [superImpacts.hitAt(4),'voice-slave-hurt',.68,.96,'voice']
    );
    return rows;
  }
  if(c?.move==='GroundBreaker')return [
    [groundBreaker.contactTime,'kick-medium',.68,.88],
    [groundBreaker.contactTime,'voice-kkk-gasp',.58,.94,'voice'],
    [groundBreaker.landingTime,'fall-sweep',.81,1.04]
  ];
  if(c?.move!=='IronCyclone')return hookCues(c,leadMs);
  return [
    ['impact','kick-heavy',.76,1.08],
    ['impact','chain-drop',.54,1.48,'chain'],
    [t=>t.impactMs==null?Infinity:t.impactMs+36,'voice-kkk-hurt',.62,1.09,'voice'],
    [ironCyclone.landingTime,'fall-heavy',.67,1.06]
  ];
}

// The hook catches KKK's torso. Only the follow-up launches him.
function hookCues(c,leadMs){
  if(!c||!usesHook(c))return [];
  const events=[
    ['impact','chain-drop',.61,1.35,'chain'],
    ['impact','punch-medium',.58,.91],
    ['impact','voice-kkk-gasp',.48,1.09,'voice']
  ];
  if(c.move==='ChainUppercut'){
    const air='whoosh-punch-heavy';
    const strike=t=>t.followUp ? t.followUp.at_tick*1000/60 : Infinity;
    events.push(
      [t=>Math.max(0,strike(t)-leadMs[air]),air,.71,1,'air'],
      [strike,'punch-heavy',.92,.91],
      [strike,'chain-link',.46,.86,'chain'],
      [t=>strike(t)+42,'voice-kkk-hurt',.73,.95,'voice']
    );
  }
  return events;
}

const smokeSfx={
  sounds:['smoke-in','smoke-out','smoke-heel'],
  cues(c){
    if(c?.move==='Inferno')return [[17,'in',.61,1.04],[36,'out',.66,.94]];
    if(!c||!usesSmoke(c))return [];
    const kick=c.move==='PhantomKick';
    const at=p=>track=>spectralMarch.duration(track,kick)*p;
    const events=[[at(.14),'in',.62],[at(.49),'out',kick?.44:.68]];
    if(kick)events.push(['impact','heel',.33]);
    return events;
  }
};

const fireSfx=(()=>{
  const events={
    Purification:[['charge','ignite',.39],['charge','charge',.52],['impact','launch',.81],['embers','embers',.32,1.35]],
    Hellfire:[['charge','rumble',.48],['impact','eruption',.96],['embers','embers',.58]]
  };
  const sounds=[...new Set(Object.values(events).flat().map(row=>'fire-'+row[1]))];
  const columns=['column1','column2','column3','column4'];
  sounds.push(...columns.map(name=>'fire-'+name));
  function cues(c){
    if(c?.move==='JudgmentDay'){
      const {cueTime,lead,fissureStart}=judgmentDay;
      return [
        [t=>t.hits?.length?fissureStart*1000/60:Infinity,'rumble',.37,.86],
        ...columns.map((name,i)=>[t=>cueTime(t,i,-lead),name,[.63,.765,.9,1.095][i]]),
        [t=>cueTime(t,3,16),'embers',.44,1.18]
      ];
    }
    if(c?.move==='Inferno'){
      const at=superImpacts.hitAt;
      return [[49,'charge',.49,1.2],[at(0),'launch',.47,1.26],
        [at(1),'ignite',.39,1.35],[at(2),'ignite',.46,1.13],[at(3),'ignite',.52,1.5],
        [at(4),'eruption',.69,1.16],[t=>at(4)(t)+155,'embers',.39,1.28]];
    }
    return (events[c?.move]||[]).map(([marker,...args])=>
      [track=>purification.cueTime(c.move,marker,track),...args]);
  }
  return {sounds,cues};
})();

// Vocal efforts are independent of impact sounds and use the attacker's own timing.
const voiceSfx=(()=>{
  const takes=['breath','effort','power','gasp','hurt','ko'];
  const sounds=['kkk','slave','nazy'].flatMap(id=>takes.map(t=>'voice-'+id+'-'+t));
  const events={
    Block:[['impact','breath',.29]],CrouchBlock:[['impact','breath',.28,.94]],
    HurtHigh:[['impact','hurt',.77,1.05]],HurtMedium:[['impact','gasp',.68]],
    HurtLow:[['impact','gasp',.5,1.12]],HurtCrouched:[['impact','hurt',.61,1.1]],
    HeavyKnockback:[['impact','hurt',.76,.94]],AirHurt:[['impact','hurt',.72,1.09]],
    KO:[['impact','ko',.84]],WakeUp:[[12,'breath',.35,.9]],
    DashForward:[[2,'breath',.24,1.16]],
    ChainHook:[[11,'effort',.61]],ChainUppercut:[[11,'effort',.59],[39,'power',.8]],
    IronCyclone:[[7,'power',.74]],GroundBreaker:[[14,'power',.8,.93]],
    Purification:[[23,'effort',.64]],Hellfire:[[15,'power',.74]],
    SpectralMarch:[[8,'breath',.31]],PhantomKick:[[33,'power',.69,1.08]],
    IronBarrage:[[10,'breath',.42],[33,'power',.78]],
    Tempest:[[10,'effort',.58],[49,'power',.82,.95]],
    Inferno:[[11,'breath',.41],[65,'effort',.61],[93,'power',.8]],
    JudgmentDay:[[16,'power',.75,.9]],
  };
  function cues(c){
    if(!['KKK','Slave','Nazy'].includes(c?.name))return [];
    let rows=events[c.move];
    if(c.move==='SweepKnockdown')rows=[[c.name==='Slave'?26:31,'gasp',.57]];
    if(timing.hasPhases(c))rows=[[timing.jumpPhases(c)[1],'breath',.32,1.08]];
    const attack=/^(Standing|Crouching|Jumping)(Light|Medium|Heavy)(Punch|Kick)$/.exec(c.move);
    if(attack){
      const [take,gain]={Light:['breath',.32],Medium:['effort',.52],Heavy:['power',.72]}[attack[2]];
      rows=[['windup',take,gain,attack[3]==='Kick'?.96:1.04]];
    }
    return (rows||[]).map(([frame,take,gain,rate])=>[frame,c.name.toLowerCase()+'-'+take,gain,rate]);
  }
  return {sounds,cues};
})();

// One-based contact frames. Backward walks traverse the same sheets in reverse.
const mobilitySfx=(()=>{
  const steps=['step-1','step-2','step-3','step-4'];
  const sounds=[...steps,'jump-push','jump-land','dash-air','dash-skid','crouch',
    'fall-sweep','fall-heavy','fall-ko','fall-settle','rise-cloth','rise-plant','kick-heavy','punch-heavy','dizzy-birds'];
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
    ChainHook:[[6,'whip',.72],['impact','tension',.55],[25,'drag',.45,1.24]],
    IronCyclone:[[4,'swing',.45],[11,'whip',.58],[22,'whip',.53,1.14],[33,'whip',.58,.94],[44,'loose',.36]],
    GroundBreaker:[[4,'swing',.47],[12,'whip',.65],['impact','drop',.78]],
    IronBarrage:[[9,'swing',.38,1.21],[16,'link',.27,1.4],[20,'link',.34,1.18],
      [27,'tension',.41,1.1],[32,'whip',.62],[48,'loose',.3]],
    Tempest:[[7,'whip',.48],[20,'swing',.47,1.12],[30,'whip',.55,1.16],[40,'swing',.58,1.22],
      [48,'tension',.44,1.42],[51,'whip',.68],[57,'drop',.63,.93],[68,'loose',.31]],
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

const robeSfx=(()=>{
  const sounds=['fold','hem','sleeve','snap','turn','settle'].map(n=>'robe-'+n);
  const events={
    Idle:[[12,'fold',.115,.86]],
    WalkForward:[[3,'hem',.22,1.34],[26,'fold',.19,1.4]],
    WalkBackward:[[4,'fold',.18,1.19],[23,'hem',.21,1.23]],
    Crouch:[[9,'sleeve',.22,.92]],
    DashForward:[[2,'turn',.48,1.35]],
    DashBackward:[[4,'hem',.41,1.3],[27,'sleeve',.24,.91]],
    Block:[[11,'sleeve',.27]],CrouchBlock:[[17,'sleeve',.24,1.14]],
    SweepKnockdown:[[8,'turn',.37,1.32],[34,'settle',.25,1.36]],
    HeavyKnockback:[[8,'hem',.39],[36,'settle',.27,1.28]],
    AirHurt:[[2,'turn',.31,1.29],[27,'fold',.26]],
    KO:[[12,'fold',.24],[30,'hem',.33],[42,'settle',.31]],
    WakeUp:[[5,'fold',.29,1.4],[25,'hem',.28,1.18]],
    Dizzy:[[9,'fold',.15,.88],[36,'hem',.11]],
    Intro:[[6,'hem',.32],[30,'turn',.4]],
    TimeOver:[[12,'fold',.2],[32,'settle',.22]],
    Victory01:[[9,'hem',.28],[27,'sleeve',.3]],
    Victory02:[[13,'fold',.24],[29,'sleeve',.25],[42,'fold',.21]],
    Victory03:[[7,'sleeve',.25],[23,'snap',.31],[38,'settle',.2]],
    CrouchingHeavyKick:[[2,'turn',.58,1.22],[35,'hem',.32,1.27]],
    Purification:[[8,'fold',.26],[26,'snap',.48],[36,'settle',.24]],
    Hellfire:[[5,'hem',.33],[19,'snap',.49],[32,'turn',.31]],
    SpectralMarch:[[4,'turn',.55,1.19],[36,'hem',.35]],
    PhantomKick:[[4,'turn',.49,1.14],[33,'hem',.42,1.25],[46,'settle',.28]],
    Inferno:[[8,'turn',.41],[47,'hem',.34],[68,'snap',.46],[94,'turn',.42],[116,'fold',.27]],
    JudgmentDay:[[5,'fold',.29],[19,'snap',.45],[32,'turn',.41],[46,'hem',.3]],
    BurningCross:[[6,'snap',.48],[32,'fold',.19],[58,'turn',.43,.88],[79,'hem',.39,1.2],
      [86,'snap',.58],[95,'settle',.31],[115,'turn',.49,.84],[137,'fold',.22]]
  };
  function cues(c){
    if(c?.name!=='KKK')return [];
    if(events[c.move])return events[c.move];
    if(timing.hasPhases(c)){
      const [,takeoff,air]=timing.jumpPhases(c);
      return [[takeoff,'hem',.38,1.12],[air,'settle',.24,1.3]];
    }
    if(c.move.startsWith('Hurt'))return [['impact','sleeve',.24,.9]];
    if(c.move.endsWith('Punch'))return c.move.includes('Heavy')
      ?[['windup','sleeve',.38],['impact','settle',.25,1.4]]
      :[['windup','sleeve',c.move.includes('Light')?.21:.32,1.18]];
    if(c.move.endsWith('Kick'))return c.move.includes('Heavy')
      ?[['windup','turn',.48,1.25]]:[['windup','hem',c.move.includes('Light')?.23:.33,1.52]];
    return [];
  }
  return {sounds,cues};
})();
