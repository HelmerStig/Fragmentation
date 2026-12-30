const $ = selector => document.querySelector(selector);
const specialWidths={BurningCross:2,JudgmentDay:2,Inferno:2,GroundBreaker:2,IronCyclone:2,ChainUppercut:2,ChainHook:2,Purification:2,Hellfire:1.5,SpectralMarch:2,PhantomKick:2.25};
specialWidths.TotalWar=specialWidths.FiringSquad=specialWidths.ToxicDominion=2;
const usesSmoke=c=>c.move==='SpectralMarch'||c.move==='PhantomKick';
Object.assign(specialWidths,{IronBarrage:2,Tempest:2,Unchained:2});
const usesFire=c=>c.move==='Purification'||c.move==='Hellfire';
const usesHook=c=>c.move==='ChainHook'||c.move==='ChainUppercut';
for(const c of combatClips)specialWidths[c.move]=c.move==='Overload'?1:2;
for(const c of clips)if(c.jet||c.shots||c.cloud)specialWidths[c.move]=2;
const usesTarget=c=>!!c.jet||!!c.cloud||!!c.shots||(c.paired&&c.move!=='Overload')||usesHook(c)||c.move==='IronCyclone'||c.move==='GroundBreaker'||!!c.level;
const names = {IronCyclone:'Iron Cyclone',ChainUppercut:'Chain Hook · Uppercut',ChainHook:'Chain Hook',PhantomKick:'Phantom Kick',SpectralMarch:'Spectral March',Hellfire:'Hellfire',Purification:'Purification',Idle:'Idle',WalkForward:'Walk Forward',WalkBackward:'Walk Backward',Crouch:'Crouch',Jump:'Jump',
  BurningCross:'Burning Cross',JudgmentDay:'Judgment Day',Inferno:'Inferno',GroundBreaker:'Ground Breaker',HeavyKnockback:'Heavy Knockback',Dizzy:'Dizzy',KO:'KO',
  Intro:'Intro',TimeOver:'Time Over',
  StandingLightPunch:'Standing Light Punch',StandingMediumPunch:'Standing Medium Punch',
  StandingLightKick:'Standing Light Kick',StandingMediumKick:'Standing Medium Kick',
  StandingHeavyKick:'Standing Heavy Kick',
  CrouchingLightPunch:'Crouching Light Punch',CrouchingMediumPunch:'Crouching Medium Punch',
  CrouchingHeavyPunch:'Crouching Heavy Punch',
  JumpingLightPunch:'Jumping Light Punch',JumpingMediumPunch:'Jumping Medium Punch',
  JumpingHeavyPunch:'Jumping Heavy Punch',
  JumpingLightKick:'Jumping Light Kick',JumpingMediumKick:'Jumping Medium Kick',
  JumpingHeavyKick:'Jumping Heavy Kick',
  CrouchingLightKick:'Crouching Light Kick',CrouchingMediumKick:'Crouching Medium Kick',
  CrouchingHeavyKick:'Crouching Heavy Kick · Sweep 360°',
  StandingHeavyPunch:'Standing Heavy Punch',
  DashForward:'Dash Forward',DashBackward:'Dash Backward',JumpForward:'Jump Forward',JumpBackward:'Jump Backward',AirHurt:'Air Hurt',
  Block:'Blocco alto',CrouchBlock:'Blocco basso',HurtHigh:'Hurt High',HurtMedium:'Hurt Medium',
  HurtLow:'Hurt Low',HurtCrouched:'Hurt Crouched',
  SweepKnockdown:'Sweep Knockdown',Grounded:'Grounded',WakeUp:'Wake Up',Guard360:'Guard 360°',
  Victory01:'Victory 01',Victory02:'Victory 02',Victory03:'Victory 03'};
names.TotalWar='Total War';
names.FiringSquad='Firing Squad';
names.ToxicDominion='Toxic Dominion';
for(const c of clips)if(c.jet)names[c.move]="Hell's Breath - "+c.jet.strength;
Object.assign(names,{ToxicCurtain:'Toxic Curtain - Light',ToxicCurtainMedium:'Toxic Curtain - Medium',ToxicCurtainHeavy:'Toxic Curtain - Heavy'});
Object.assign(names,{FinalWarning:'Final Warning - Light',FinalWarningMedium:'Final Warning - Medium',FinalWarningHeavy:'Final Warning - Heavy'});
Object.assign(names,{IronBarrage:'Iron Barrage',Tempest:'Tempest',Unchained:'Unchained'});
Object.assign(names,{DriveImpact:'Shatter',FrontThrow:'Front Throw',BackThrow:'Back Throw',IronSwing:'Iron Swing',SkullCrusher:'Skull Crusher'});
Object.assign(names,{Surge:'Surge',Deflect:'Deflect',PerfectDeflect:'Perfect Deflect',Overload:'Overload',WallCrush:'Wall Crush'});
const victoryLabels={
  Nazy:{Victory01:'Mento alto',Victory02:'Risata di scherno',Victory03:'Cappello e frustino'},
  KKK:{Victory01:'Arrogante',Victory02:'Risata',Victory03:'Scherno'},
  Slave:{Victory01:'Pugno alzato',Victory02:'Mano sul cuore',Victory03:'Urlo di vittoria'}
};
function clipLabel(c){
  const gesture=victoryLabels[c.name]?.[c.move];
  return gesture?names[c.move]+' · '+gesture:names[c.move];
}
const unique = key => [...new Set(clips.map(c=>c[key]))];
let observer=null, galleryMode=false;
function visibility(card,visible){
  if(visible===!!card.im)return;
  card.shown=-1;
  if(!visible){
    if(card.superButton)stopSuper(card);
    card.assets=null;
    card.parts=null;
    card.can=null;
    card.rest=null;
    card.im=null;
    return;
  }
  const preview=galleryMode&&card.c.level!==3;
  if(preview&&card.c.move==='StandingHeavyKick'){
    const idle=clips.find(c=>c.name===card.c.name&&c.move==='Idle');
    if(idle){
      card.rest={c:idle,track:timing.make(idle,timing.preset(idle))};
      visibility(card.rest,true);
    }
  }
  if(card.c.name==='Slave'&&card.c.level)card.assets=slaveSupers.load(card.c,preview,()=>{card.shown=-1});
  if(card.c.move==='Inferno')card.assets=inferno.load(card.c,galleryMode,()=>{card.shown=-1});
  if(card.c.move==='JudgmentDay')card.assets=judgmentDay.load(()=>{card.shown=-1});
  if(card.c.move==='BurningCross')card.assets=burningCross.load(card.c,preview,()=>{card.shown=-1});
  if(card.c.move==='IronCyclone')ironCyclone.load(()=>{card.shown=-1});
  if(card.c.move==='GroundBreaker')groundBreaker.load(()=>{card.shown=-1});
  if(usesHook(card.c))chainHook.load(()=>{card.shown=-1},card.c.move==='ChainUppercut');
  if(card.c.paired)paired.load(card);
  if(card.c.shots||card.c.cloud)finalWarning.load(card);
  if(card.c.cloud)toxicCurtain.load(card);
  if(card.c.jet)hellsBreath.load(card);
  if(card.c.move==='FiringSquad')firingSquad.load(card);
  if(card.c.move==='TotalWar')totalWar.load(card);
  if(card.c.move==='ToxicDominion')toxicDominion.load(card,preview);
  const im=card.im=new Image();
  im.decoding='async';
  const full='../'+card.c.file+'.png';
  if(preview){
    card.ratio=1/3;
    im.onerror=()=>{im.onerror=null;if(card.im===im){card.ratio=1;card.shown=-1;im.src=full}};
    im.src='assets/previews/'+card.c.file.replace('/Trimmed/','/')+'.png';
  }else im.src=full;
}
const bar = $('#time');
let targetEnabled=true;
$('#target').onclick=()=>{
  targetEnabled=!targetEnabled;
  $('#target').setAttribute('aria-pressed',String(targetEnabled));
  for(const card of cards)card.shown=-1;
  if(editing&&!cards[0].c.level)$('#restart').onclick();
};
let smokeEnabled=true;
$('#smoke').onclick=()=>{
  smokeEnabled=!smokeEnabled;
  $('#smoke').setAttribute('aria-pressed',String(smokeEnabled));
  for(const card of cards)card.shown=-1;
  if(editing&&!cards[0].c.level)$('#restart').onclick();
};
let fireEnabled=true;
$('#fire').onclick=()=>{
  fireEnabled=!fireEnabled;
  $('#fire').setAttribute('aria-pressed',String(fireEnabled));
  for(const card of cards)card.shown=-1;
  if(editing&&!cards[0].c.level)$('#restart').onclick();
};
const guardButton=$('#guard');
let guardEnabled=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hurtButton=$('#hurt');
let hitMode=guardEnabled?2:0;
function updateHit(){
  hurtButton.textContent=['Hit · spento','Hit · classico','Hit · sangue'][hitMode];
  hurtButton.setAttribute('aria-pressed',String(hitMode>0));
}
updateHit();
hurtButton.onclick=()=>{
  hitMode=(hitMode+2)%3;
  updateHit();
  for(const card of cards)card.shown=-1;
  if(editing&&!cards[0].c.level)$('#restart').onclick();
};
guardButton.setAttribute('aria-pressed',String(guardEnabled));
guardButton.onclick=()=>{
  guardEnabled=!guardEnabled;
  guardButton.setAttribute('aria-pressed',String(guardEnabled));
};
let crtEnabled=true, crtFallback=false;
const crtToggle=$('#crt');
function updateCrtLabel(){
  crtToggle.textContent=crtEnabled?(galleryMode?'CRT stage: leggero':crtFallback?'CRT stage: base':'CRT stage: attivo'):'CRT stage: disattivato';
  crtToggle.setAttribute('aria-pressed',String(crtEnabled));
}
const crt=MovesSpriteCrt.create(document,()=>{crtFallback=true;updateCrtLabel()});
crtToggle.onclick=()=>{
  crtEnabled=!crtEnabled;
  updateCrtLabel();
  for(const card of cards){
    crt.decorate(card.box.querySelector('.stage'),card.ctx.canvas,crtEnabled);
    card.shown=-1;
  }
};
let cards=[], stagePreviews=[], playing=true, mirror=false, elapsed=0, last=0, background=0;
// A frozen charge runs before frame one, outside the editable timeline.
const frozenCharge=c=>!!c.level;
const ambience=createAmbience();
const combatAudio=(()=>{
  const button=$('#combatAudio'),buffers=new Map();
  const lines={
    KKK:["Your judgment has come.","You should have stayed away.","Go on. Make your peace."],
    Slave:["I'm done running.","You remember these chains?","This time, I walk free."],
    Nazy:["Stillgestanden! Der Kampf beginnt!","Du wagst es, dich mir in den Weg zu stellen?","Ordnung wird heute mit Gewalt geschaffen!"]
  };
  const introLine=$('#introLine'),introFile=$('#introFile'),status=$('#introStatus');
  const recordings=new Map(),choices=new Map();
  // Align the stressed syllable with contact. Offsets skip only leading silence.
  const specials={
    Purification:{file:'kkk-purification',lead:510,offset:.06},
    Hellfire:{file:'kkk-hellfire',lead:170},
    SpectralMarch:{file:'kkk-spectral-march',offset:.49},
    ChainHook:{file:'slave-chain-hook',lead:350,offset:.06},
    IronCyclone:{file:'slave-iron-cyclone',lead:330},
    GroundBreaker:{file:'slave-ground-breaker',lead:270},
    // Milliseconds from the start of the take to the stressed syllable.
    Inferno:{file:'kkk-inferno-sync',hit:2,lead:1370},
    JudgmentDay:{file:'kkk-judgment-day',hit:3,lead:1130},
    IronBarrage:{file:'slave-iron-barrage-sync',hit:3,lead:1230},
    Tempest:{file:'slave-tempest',hit:4,lead:1320},
    FinalWarning:{file:'nazy-final-warning',lead:420},
    ToxicCurtain:{file:'nazy-toxic-curtain',lead:360},
    HellsBreath:{file:'nazy-hells-breath',lead:340},
    FiringSquad:{file:'nazy-firing-squad',hit:1,lead:850},
    ToxicDominion:{file:'nazy-toxic-dominion',hit:1,lead:950}
  };
  let specialKey;
  const dialogueKey=()=>specialKey||(speaker?introLine.value:null);
  const bundled={
    KKK0:'audio/voice-kkk-intro-1.wav',
    KKK1:'audio/voice-kkk-intro-2.wav',
    KKK2:'audio/voice-kkk-intro-3.wav',
    Slave0:'audio/voice-slave-intro-1.wav',
    Slave1:'audio/voice-slave-intro-2.wav',
    Slave2:'audio/voice-slave-intro-3.wav',
    Nazy0:'audio/voice-nazy-intro-1.wav',
    Nazy1:'audio/voice-nazy-intro-2.wav',
    Nazy2:'audio/voice-nazy-intro-3.wav'
  };
  for(const [key,cue] of Object.entries(specials))bundled[key]='audio/voice-'+cue.file+'.wav';
  const loading=new Map();
  // Milliseconds relative to the first moving frame, including the charge freeze.
  const cinema={
    BurningCross:[[-500,.33],[1160,.06],[2140,0,2],[3930,0]],
    Unchained:[[-500,0],[1250,0],[2460,0,2],[4120,0,2]],
    TotalWar:[[-500,0],[1250,0],[2500,0,2],[4150,0,2]]
  };
  for(const [move,rows] of Object.entries(cinema)){
    const file=move==='BurningCross'?'kkk-burning-cross':move==='TotalWar'?'nazy-total-war':'slave-unchained';
    rows.forEach((_,i)=>{
      bundled[move+i]='audio/voice-'+file+'-0'+(i+1)+'.wav';
    });
  }
  let nextLine=0;
  const waiting=()=>cinema[specialKey]?.some((_,i)=>loading.has(specialKey+i))??loading.has(dialogueKey());
  async function loadDialogue(key){
    if(cinema[key])return Promise.all(cinema[key].map((_,i)=>loadDialogue(key+i)));
    if(!bundled[key]||recordings.has(key))return;
    if(loading.has(key))return loading.get(key);
    const request=fetch(bundled[key]).then(async response=>{
      if(!response.ok)throw Error(response.status);
      const decoder=new OfflineAudioContext(1,1,48000);
      const buffer=await decoder.decodeAudioData(await response.arrayBuffer());
      const offset=specials[key]?.offset??0;
      if(!recordings.has(key))recordings.set(key,{buffer,offset,duration:buffer.duration-offset});
    }).catch(error=>console.warn('Voce non disponibile',key,error)).finally(()=>{
      loading.delete(key);
      if(speaker&&introLine.value===key)showLine();
    });
    loading.set(key,request);
    return request;
  }
  let speaker,previewVoice,dialogueStarted=false,dialogueBus,introRevision=0;
  function unlockDialogue(){
    if(!speaker&&!specialKey)return;
    context??=new AudioContext({latencyHint:'interactive'});
    if(!dialogueBus){
      dialogueBus=context.createGain();
      dialogueBus.gain.value=$('#voiceVolume').value/100;
      dialogueBus.connect(context.destination);
    }
    if(context.state!=='running')context.resume().then(showLine).catch(showLine);
  }
  function showLine(){
    if(!speaker)return;
    const take=recordings.get(introLine.value);
    status.textContent=take?(context?.state==='running'?'Voce caricata':'Premi Ricomincia per attivare la voce'):
      loading.has(introLine.value)?'Caricamento voce…':
      bundled[introLine.value]?'Errore caricamento voce':'Registrazione mancante · solo effetti';
    $('#introListen').disabled=!take;
    $('#introLoad').textContent=take?'Sostituisci audio':'Carica audio';
    $('#voiceMix').hidden=!take;
  }
  introLine.onchange=async()=>{
    const key=introLine.value;
    choices.set(speaker,key);
    reset();
    const revision=introRevision;
    unlockDialogue();
    play(false);
    const pending=loadDialogue(key);
    showLine();
    await pending;
    if(revision===introRevision&&speaker&&introLine.value===key)$('#restart').click();
  };
  $('#introLoad').onclick=()=>introFile.click();
  const rooms=new Map();
  let roomReturn;
  function superVoice(source,bus,level){
    const strong=level===2;
    const low=context.createBiquadFilter();
    low.type='lowshelf';
    low.frequency.value=170;
    low.gain.value=strong?2.4:1.5;
    source.connect(low);
    low.connect(bus);
    // Short, diffuse reflections with a little pre-delay for clear consonants.
    if(!rooms.has(level)){
      const rate=context.sampleRate;
      const impulse=context.createBuffer(2,Math.round(rate*(strong ? .56 : .34)),rate);
      for(let channel=0;channel<2;channel++){
        const samples=impulse.getChannelData(channel);
        const start=Math.round(rate*.023);
        for(let i=start;i<samples.length;i++){
          samples[i]=(Math.random()*2-1)*Math.pow(1-(i-start)/(samples.length-start),3);
        }
      }
      rooms.set(level,impulse);
    }
    const room=context.createConvolver();
    room.buffer=rooms.get(level);
    roomReturn=context.createGain();
    roomReturn.gain.value=strong ? .24 : .16;
    low.connect(room);
    room.connect(roomReturn);
    roomReturn.connect(bus);
  }
  function playTake(take,bus,level=0){
    const source=context.createBufferSource();
    source.buffer=take.buffer;
    if(level)superVoice(source,bus,level);
    else source.connect(bus);
    sources.add(source);
    source.onended=()=>{
      sources.delete(source);
      if(previewVoice===source)previewVoice=null;
    };
    source.start(0,take.offset,take.duration);
    return source;
  }
  $('#introListen').onclick=async()=>{
    const take=recordings.get(introLine.value);
    if(!take)return;
    reset();
    play(false);
    try{
      unlockDialogue();
      await context.resume();
      if(take!==recordings.get(introLine.value)||!speaker)return;
      previewVoice?.stop();
      previewVoice=playTake(take,dialogueBus);
      status.textContent=Number($('#voiceVolume').value)?'Voce caricata':'Volume voce a zero';
    }catch{status.textContent='Riproduzione bloccata dal browser'}
  };
  introFile.onchange=async()=>{
    const file=introFile.files[0],key=introLine.value,actor=speaker;
    if(!file||!actor)return;
    introFile.value='';
    try{
      context??=new AudioContext({latencyHint:'interactive'});
      await context.resume();
      const buffer=await context.decodeAudioData(await file.arrayBuffer());
      // The three-line studio reels use equal 3.5 second slots.
      if(Math.abs(buffer.duration-10.5)<.03){
        lines[actor].forEach((_,i)=>recordings.set(actor+i,{buffer,offset:i*3.5,duration:3.5}));
      }else recordings.set(key,{buffer,offset:0,duration:buffer.duration});
      if(speaker===actor){
        showLine();
        $('#restart').click();
      }
    }catch{
      if(speaker===actor)status.textContent='Audio non leggibile';
    }
  };
  const charge=superCharge.player();
  let chargeClip,chargeBus;
  $('#chargeVolume').oninput=e=>chargeBus?.gain.setTargetAtTime(e.target.value/100,context.currentTime,.01);
  const reactions={Block:'block-high',CrouchBlock:'block-low',HurtHigh:'punch-heavy',
    HurtMedium:'punch-medium',HurtLow:'kick-light',HurtCrouched:'kick-medium'};
  // Milliseconds from the start of each air pass to its strongest transient.
  const leadMs={
    'whoosh-punch-light':44,'whoosh-punch-medium':74,'whoosh-punch-heavy':117,
    'whoosh-kick-light':59,'whoosh-kick-medium':101,'whoosh-kick-heavy':157
  };
  const sources=new Set();
  const layers=[
    {id:'chain',sfx:chainSfx},
    {id:'robe',sfx:robeSfx},
    {id:'voice',sfx:voiceSfx},
    {id:'fire',sfx:fireSfx},
    {id:'smoke',sfx:smokeSfx},
    {id:'vortex',sfx:vortexSfx},
    {id:'ground',sfx:groundSfx}
  ];
  for(const layer of layers){
    const volume=layer.volume=$('#'+layer.id+'Volume');
    volume.oninput=()=>{
      layer.bus?.gain.setTargetAtTime(volume.value/100,context.currentTime,.01);
      if(layer.id==='voice')dialogueBus?.gain.setTargetAtTime(volume.value/100,context.currentTime,.01);
    };
  }
  let context,master,enabled=false,current,previous=-1,lastFrame=0,step=0,specialEvents=[];
  function reset(){
    nextLine=0;
    introRevision++;
    roomReturn?.disconnect();
    roomReturn=null;
    if(master){
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.value=.78;
    }
    charge.stop();
    for(const source of sources)source.stop();
    sources.clear();previous=-1;lastFrame=0;dialogueStarted=false;
  }
  function select(c){
    reset();
    const move=c?.move||'';
    specialEvents=specialCues(c,leadMs);
    chargeClip=c?.level?c:null;
    $('#chargeMix').hidden=!chargeClip;
    const m=/^(Standing|Crouching|Jumping)(Light|Medium|Heavy)(Punch|Kick)$/.exec(move);
    current=move==='PhantomKick'?'whoosh-kick-heavy':
      m?'whoosh-'+(m[3]+'-'+m[2]).toLowerCase():reactions[move]||mobilitySfx.cues(c||{});
    for(const layer of layers){
      layer.events=layer.sfx.cues(c);
      if(layer.events.length)current??=[];
      $('#'+layer.id+'Mix').hidden=!layer.events.length&&!specialEvents.some(row=>row[4]===layer.id);
    }
    if(chargeClip||c?.paired||c?.shots||c?.cloud||c?.jet||move==='Dizzy')current??=[];
    speaker=move==='Intro'&&lines[c.name]?c.name:null;
    const baseMove=c?.shots?'FinalWarning':c?.cloud?'ToxicCurtain':c?.jet?'HellsBreath':({PhantomKick:'SpectralMarch',ChainUppercut:'ChainHook'})[move]||move;
    specialKey=specials[baseMove]||cinema[baseMove]?baseMove:null;
    if(specialKey){
      unlockDialogue();
      loadDialogue(specialKey);
      $('#voiceMix').hidden=false;
    }
    button.textContent=(speaker||specialKey?'Effetti':'Audio')+(enabled?' ON':' OFF');
    $('#introPanel').hidden=!speaker;
    if(speaker){
      unlockDialogue();
      introLine.replaceChildren(...lines[speaker].map((line,i)=>new Option(line,speaker+i)));
      introLine.value=choices.get(speaker)||speaker+'0';
      loadDialogue(introLine.value);
      showLine();
      current??=[];
    }
    button.hidden=!current;
  }
  button.onclick=async()=>{
    if(enabled){
      enabled=false;
      if(speaker||specialKey){
        for(const source of sources)if(source!==previewVoice)source.stop();
      }else reset();
      button.textContent=speaker||specialKey?'Effetti OFF':'Audio OFF';
      button.setAttribute('aria-pressed','false');return;
    }
    button.disabled=true;button.textContent='Audio…';
    const card=cards[0];
    const revision=introRevision;
    try{
      context??=new AudioContext({latencyHint:'interactive'});
      await context.resume();
      finalWarning.sounds(context,buffers);
      toxicCurtain.sounds(context,buffers);
      hellsBreath.sounds(context,buffers);
      firingSquad.sounds(context,buffers);
      totalWar.sounds(context,buffers);
      toxicDominion.sounds(context,buffers);
      if(!master){
        // Leave headroom for simultaneous hit, clothing and voice transients.
        master=context.createGain();
        master.gain.value=.78;
        master.connect(context.destination);
        chargeBus=context.createGain();
        chargeBus.gain.value=$('#chargeVolume').value/100;
        chargeBus.connect(master);
      }
      for(const layer of layers)if(!layer.bus){
        layer.bus=context.createGain();
        layer.bus.gain.value=layer.volume.value/100;
        layer.bus.connect(master);
      }
      const names=new Set([...superCharge.sounds,...Object.keys(leadMs),...Object.values(reactions),...mobilitySfx.sounds,...layers.flatMap(l=>l.sfx.sounds)]);
      for(const name of [...superImpacts.sounds,...superImpacts.cinematicSounds])names.add(name);
      const results=await Promise.allSettled([...names].map(async name=>{
        if(buffers.has(name))return;
        const res=await fetch('audio/'+name+'.wav');
        if(!res.ok)throw Error(name);
        buffers.set(name,await context.decodeAudioData(await res.arrayBuffer()));
      }));
      const failed=results.filter(result=>result.status==='rejected');
      if(failed.length)console.warn('Effetti non caricati',failed.map(r=>r.reason));
      if(!buffers.size)throw Error('Nessun effetto disponibile');
      if(dialogueKey())await loadDialogue(dialogueKey());
      enabled=true;button.textContent=speaker||specialKey?'Effetti ON':'Audio ON';button.setAttribute('aria-pressed','true');
      if(card===cards[0]&&current&&revision===introRevision)$('#restart').click();
    }catch(error){button.textContent='Riprova audio';console.error(error)}
    finally{button.disabled=false}
  };
  function sound(name,level,rate=1,bus){
    if(name==='step')name=mobilitySfx.steps[step++%mobilitySfx.steps.length];
    if(!buffers.has(name))return;
    const source=context.createBufferSource();
    source.buffer=buffers.get(name);
    sources.add(source);
    source.onended=()=>sources.delete(source);
    if(level!=null){
      const gain=context.createGain();
      gain.gain.value=level;
      source.playbackRate.value=rate;
      source.connect(gain);gain.connect(bus);
    }else source.connect(master);
    source.start();
  }
  function update(sample,track,preview=sample.time){
    const sequence=cinema[specialKey];
    if(sequence&&playing&&!document.hidden&&context?.state==='running'&&!waiting()){
      while(nextLine<sequence.length&&preview>=sequence[nextLine][0]){
        const [at,offset,room]=sequence[nextLine];
        const take=recordings.get(specialKey+nextLine++);
        if(!take||preview-at>250)continue;
        previewVoice?.stop();
        const duration=take.duration-offset;
        previewVoice=playTake({...take,offset,duration},dialogueBus,room);
        if(enabled&&Number($('#voiceVolume').value)>0){
          const now=context.currentTime;
          master.gain.cancelScheduledValues(now);
          master.gain.setTargetAtTime(.37,now,.018);
          master.gain.setTargetAtTime(.78,now+Math.max(.01,duration-.12),.09);
        }
      }
    }
    if(!sequence&&!sample.charge&&dialogueKey()&&playing&&!document.hidden&&!dialogueStarted&&context?.state==='running'){
      const take=recordings.get(dialogueKey());
      const cue=specials[specialKey];
      const level=cue?.hit!=null?chargeClip?.level:0;
      const hit=track.hits?.[cue?.hit];
      const accent=hit?hit.at_tick*1000/60:track.impactMs;
      const at=cue?.lead==null?0:Math.max(0,(accent??0)-cue.lead);
      if(take&&sample.time>=at){
        dialogueStarted=true;
        previewVoice=playTake(take,dialogueBus,level);
        if(specialKey&&enabled&&Number($('#voiceVolume').value)>0){
          const now=context.currentTime;
          const duck=level===2 ? .37 : level===1 ? .41 : .47;
          master.gain.setTargetAtTime(duck,now,.018);
          master.gain.setTargetAtTime(.78,now+take.duration-.12,level ? .11 : .06);
        }
      }
    }
    if(!current||!enabled)return;
    if(chargeClip&&playing){
      const ms=preview-inferno.chargeStart;
      charge.sync(buffers.get(superCharge.key(chargeClip)),chargeBus,ms,Number($('#speed').value));
      if(sample.charge)return;
    }
    const impact=track.impactMs;
    const before=sample.time<previous?-1:previous;
    previous=sample.time;
    if(playing&&!document.hidden)for(const [marker,name,gain,rate,channel,needsTarget=channel!=='air'] of specialEvents){
      if(!targetEnabled&&needsTarget)continue;
      if(channel==='fire'&&!fireEnabled)continue;
      if(sequence&&channel==='voice'&&name.startsWith('voice-'+chargeClip.name.toLowerCase()+'-')&&sequence.every((_,i)=>recordings.has(specialKey+i)))continue;
      const at=marker==='impact'?impact:marker(track);
      if(at!=null&&before<at&&sample.time>=at){
        sound(name,gain,rate,layers.find(layer=>layer.id===channel)?.bus||master);
      }
    }
    if(playing&&!document.hidden)for(const layer of layers)for(const [marker,name,gain,rate] of layer.events){
      // Keep generic efforts as a fallback if the dialogue file failed to load.
      if(layer.id==='voice'&&specialKey&&recordings.has(specialKey))continue;
      if(layer.id==='fire'&&!fireEnabled)continue;
      if(layer.id==='smoke'&&!smokeEnabled)continue;
      const at=typeof marker==='function'?marker(track):
        marker==='windup'?Math.max(0,(impact??0)-(leadMs[current]||70)):
        marker==='impact'?impact:track.frames[marker-track.cfg.start]?.at_tick*1000/60;
      if(at!=null&&before<at&&sample.time>=at)sound(layer.id+'-'+name,gain,typeof rate==='function'?rate(track):rate,layer.bus);
    }
    if(Array.isArray(current)){
      const old=lastFrame;
      lastFrame=sample.frame;
      if(!playing||document.hidden)return;
      for(const [marker,name] of current){
        const frame=marker==='impact'?track.cfg.impact:marker;
        if(frame<track.cfg.start||frame>track.cfg.end)continue;
        if(before<0&&old?frame>old||frame<=lastFrame:frame>old&&frame<=lastFrame)sound(name);
      }
      return;
    }
    const cue=leadMs[current]?Math.max(0,(impact??0)-leadMs[current]):impact;
    if(!playing||document.hidden||cue==null||before>=cue||sample.time<cue)return;
    sound(current);
  }
  return {select,reset,update,unlockDialogue,waiting,stopCharge:charge.stop};
})();
const stageCatalog=[
  {
    id:'mississippi-night',
    name:'Campo del Mississippi · Notte',
    character:'KKK',
    desc:'Stage 3D HD-2D · Parallasse, croci in fiamme, fienile, pozze e lanterna · Apri dettaglio',
    href:'../demo-stages/index.html#mississippi-night',
    create:eng=>window.Stages?.mississippiNight(eng,'../demo-stages/assets/')
  },
  {
    id:'cotton-field-summer',
    name:'Campo di Cotone · Estate Torrida',
    character:'Slave',
    desc:'Stage 3D HD-2D · Pomeriggio rovente, filari di cotone, villa coloniale, carro e mulino · Apri dettaglio',
    href:'../demo-stages/index.html#cotton-field-summer',
    create:eng=>window.Stages?.cottonFieldSummer(eng,'../demo-stages/assets/')
  },
  {
    id:'warfront-dusk',
    name:'Fronte di Guerra · Crepuscolo',
    character:'Nazy',
    desc:'Stage 3D HD-2D · Trincea, carro armato attivo, bunker, filo spinato, fari antiaerei, esplosioni e squadriglia · Apri dettaglio',
    href:'../demo-stages/index.html#warfront-dusk',
    create:eng=>window.Stages?.warfrontDusk(eng,'../demo-stages/assets/')
  }
];
const storageKey='fragmentation.timings.v1';
let settings={}, editing=false;
try{
  settings=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};
}catch{ $('#saved').textContent='Salvataggio locale non disponibile. Esporta il JSON.' }
function settingsKey(c){
  const revision=c.name==='Nazy' && ['CrouchBlock','DashForward','DashBackward','AirHurt','HurtHigh','HurtLow'].includes(c.move)
    ? 'review3' : c.name==='Nazy' && (timing.hasPhases(c)||['Block','HurtCrouched','HurtMedium','Grounded'].includes(c.move))
    ? 'motion2' : timing.attackFor(c)?.revision;
  return timing.key(c)+(revision?'@'+revision:'');
}
function config(c){
  const saved=settings[settingsKey(c)];
  return saved && saved.end<=c.cells.length?saved:timing.preset(c);
}
function describe(card){
  const {track,c,box}=card;
  const ticks=track.ms*.06;
  box.querySelector('small').textContent=track.frames.length+' frame · '+c.cells[0][2]+' px · '+track.cfg.fps+' fps base';
  $('#summary').textContent=Number(ticks.toFixed(2))+' tick · '+Math.round(track.ms)+' ms';
}
const attackFields=['startup','active','recovery','activeEnd'];
const arc=$('#arc');
arc.onchange=()=>{
  cards[0].shown=-1;
  if(elapsed>=cards[0].track.ms)$('#restart').onclick();
};
const fields=['fps','start','end','loop','hold','extra','impact','phases',...attackFields];
function populate(card){
  const {c,track}=card;
  $('#loop').disabled=!!c.level;
  $('#editing').textContent=c.name+' / '+clipLabel(c);
  $('#phaseRow').hidden=!timing.hasPhases(c);
  $('#arcRow').hidden=!c.move.startsWith('Jumping');
  const attack=timing.attackFor(c);
  $('#attack').hidden=!attack;
  $('#technique').textContent=attack?.description||'';
  if(c.keyframes){
    const nav=document.createElement('div');
    nav.className='shot-nav';
    for(const [frame,label] of c.keyframes){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=frame+' · '+label;
      button.disabled=frame<track.cfg.start||frame>track.cfg.end;
      button.onclick=()=>{play(false);goToFrame(frame)};
      nav.append(button);
    }
    $('#technique').append(nav);
  }
  if(attack?.onHit){
    const reaction=document.createElement('a');
    reaction.href='#'+(c.name==='Nazy'&&c.level||c.jet||c.shots||c.cloud?'KKK':c.level?(c.name==='Slave'?'KKK':'Slave'):c.name)+'/'+attack.onHit;
    reaction.textContent='Su colpo → '+names[attack.onHit];
    reaction.style.color='var(--hot)';
    $('#technique').append(document.createElement('br'),reaction);
  }
  if(track.followUp){
    $('#technique').append(document.createElement('br'),'Montante al frame '+track.followUp.frame+' → Heavy Knockback');
  }
  $('#activeEnd').max=track.cfg.end;
  for(const id of fields){
    const el=$('#'+id);
    if(attackFields.includes(id)&&!attack)continue;
    if(attackFields.includes(id))el.disabled=!track.cfg.impact;
    if(el.type==='checkbox')el.checked=track.cfg[id];
    else el.value=track.cfg[id];
    if(['start','end','impact','hold'].includes(id))el.max=c.cells.length;
  }
  $('#extra').disabled=!track.cfg.hold;
  bar.min=track.cfg.start;bar.max=track.cfg.end;
  describe(card);
}
function applyConfig(next,focusFrame){
  const card=cards[0],{c}=card;
  const frame=focusFrame??timing.sample(card.track,elapsed).frame;
  card.track=timing.make(c,next);
  settings[settingsKey(c)]=card.track.cfg;
  populate(card);
  goToFrame(frame);
  card.shown=-1;
  try{
    localStorage.setItem(storageKey,JSON.stringify(settings));
    $('#saved').textContent='Salvato in questo browser';
  }catch{ $('#saved').textContent='Salvataggio locale non disponibile. Esporta il JSON.' }
}
$('#editor').onsubmit=e=>e.preventDefault();
for(const id of fields){
  const el=$('#'+id);
  el.onchange=()=>{
    const next={...cards[0].track.cfg};
    next[id]=el.type==='checkbox'?el.checked:Number(el.value);
    if(id==='end'&&next.end<next.start)next.end=next.start;
    if(id==='hold'&&next.hold&&!next.extra)next.extra=6;
    if(['impact','hold'].includes(id)&&next[id]){
      next[id]=Math.max(next.start,Math.min(next.end,next[id]));
      play(false);
    }
    applyConfig(next,['start','end','impact','hold'].includes(id)&&next[id]?next[id]:undefined);
  };
}
for(const id of ['impact','hold']){
  $('#mark'+id[0].toUpperCase()+id.slice(1)).onclick=()=>{
    $('#'+id).value=bar.value;
    $('#'+id).onchange();
  };
}
$('#reset').onclick=()=>applyConfig(timing.preset(cards[0].c),1);
$('#source').onclick=()=>applyConfig(timing.preset(cards[0].c,true),1);
$('#download').onclick=()=>{
  const data=timing.exportData(clips,config);
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='fragmentation-moves.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
function play(value){
  if(value)combatAudio.unlockDialogue();
  ambience.duck(!!(value&&editing&&cards[0]?.c.level));
  if(!value)combatAudio.stopCharge();
  playing=value;
  $('#play').textContent=value?'Pausa':editing&&cards[0]?.c.level?'▶ Play':'Riproduci';
}
// One WebGL scene for the entire archive. Cache a 2D copy between draws.
function moveStage(id){
  const view=document.createElement('canvas'),image=document.createElement('canvas');
  view.width=image.width=1280;view.height=image.height=640;
  const copy=image.getContext('2d');
  let engine,scene,dirty=true,failed=false,stamp=-1,cinema,loaded=false;
  function update(){
    if(failed||background!==0)return null;
    try{
      if(!engine){
        engine=StageEngine3D.create(view,()=>{dirty=true});
        scene=stageCatalog.find(s=>s.id===id).create(engine);
      }
      if(id==='cotton-field-summer'&&!cinema&&cards.some(card=>card.im&&card.c.move==='Unchained')){
        cinema=createUnchained(engine,true);
        loaded=null;
        cinema.prepare().then(()=>{loaded=true;dirty=true}).catch(error=>{loaded=false;console.error(error)});
      }
      const ms=galleryMode||cards[0].c.level===3?0:Math.max(0,Math.floor(elapsed/50)*50);
      if(dirty||stamp!==ms){
        dirty=false;
        const dt=Math.max(0,Math.min(.05,(ms-stamp)/1000));
        stamp=ms;
        scene.update(dt,ms/1000);
        engine.renderFrame(scene,{x:0,y:1.55,z:9.6,lookX:0,lookY:1.35,lookZ:0,fov:30},[],
          {time:ms/1000,neutral:false,fireIntensity:1,fogScale:.65});
        copy.drawImage(view,0,0,image.width,image.height);
        for(const card of cards)card.shown=-1;
      }
      return image;
    }catch(error){
      failed=true;
      console.warn(id,error);
      return null;
    }
  }
  function drawSuper(ctx,sample){
    if(!loaded)return false;
    if(view.width!==1536){view.width=1536;view.height=768}
    const shot=cinema.frameAt(sample,targetEnabled,hitMode);
    const time=sample.time/1000;
    if(!sample.charge)scene.update(1/30,time);
    engine.renderFrame(scene,shot.camera,shot.fighters,{time,neutral:false,
      fireIntensity:1+shot.shake*.016,fogScale:.65});
    // The move editor has Slave on the left. Mirror the whole 3D shot.
    ctx.save();
    ctx.translate(1536,0);
    ctx.scale(-1,1);
    ctx.drawImage(view,0,0,1536,768);
    ctx.restore();
    return true;
  }
  function renderShot(camera,time,intensity,sequence){
    if(view.width!==1536){view.width=1536;view.height=768}
    if(time>0)scene.update(1/30,time,sequence);
    engine.renderFrame(scene,camera,[],{time,neutral:false,fireIntensity:intensity,fogScale:.8});
    return view;
  }
  return {update,drawSuper,renderShot,get pending(){return cinema&&loaded===null},
    get loading(){return !failed&&background===0&&engine?.pendingTextures}};
}
const front=moveStage('warfront-dusk');
const cotton=moveStage('cotton-field-summer'),night=moveStage('mississippi-night');
function stopSuper(card){
  card.running=false;
  card.superButton.textContent='▶ Play';
  card.superButton.setAttribute('aria-label','Riproduci '+clipLabel(card.c));
}
function addSuperButton(card){
  const button=card.superButton=document.createElement('button');
  button.className='super-play';
  card.position=0;
  stopSuper(card);
  button.onclick=()=>{
    if(card.running){stopSuper(card);return}
    for(const other of cards)if(other.running)stopSuper(other);
    if(card.position>=card.track.ms)card.position=0;
    if(card.position===0&&frozenCharge(card.c))card.position=inferno.chargeStart;
    card.running=true;
    button.textContent='Pausa';
    button.setAttribute('aria-label','Pausa '+clipLabel(card.c));
    if(!playing)play(true);
  };
  const stage=card.box.querySelector('.stage');
  const wrap=document.createElement('div');
  wrap.className='super-preview';
  stage.replaceWith(wrap);
  wrap.append(stage,button);
}
const throwOpponents=new Map();
function addThrowSelector(card){
  const {c,box}=card;
  const label=document.createElement('label');
  label.className='throw-opponent';
  label.textContent='Avversario';
  const select=document.createElement('select');
  select.setAttribute('aria-label','Avversario di '+c.name+' · '+clipLabel(c));
  for(const name of paired.opponents(c))select.add(new Option(name,name));
  select.value=throwOpponents.get(timing.key(c))||paired.opponents(c)[0];
  paired.selectOpponent(card,select.value);
  select.onchange=()=>{
    throwOpponents.set(timing.key(c),select.value);
    paired.selectOpponent(card,select.value);
    if(card.im)paired.load(card);
    if(!targetEnabled){
      targetEnabled=true;
      $('#target').setAttribute('aria-pressed','true');
      for(const item of cards)item.shown=-1;
    }
    if(editing)$('#restart').onclick();
  };
  label.append(select);
  box.append(label);
}
function render(){
  combatAudio.select('');
  const requested=location.hash.slice(1).replace(/(^|\/)Shatter$/, '$1DriveImpact');
  const roster=unique('name'), moves=unique('move');
  const single=clips.find(c=>timing.key(c)===requested);
  const pages={moves:'Per mossa',fracture:'Fracture',specials:'Special',supers:'Super',stages:'Stage 3D'};
  const route=single||[...Object.keys(pages),...roster,...moves].includes(requested)?requested:'roster';
  const collection=['fracture','specials','supers'].includes(route);
  const home=route==='roster', profile=roster.includes(route), isStages=route==='stages';
  const title=pages[route]|| (single?clipLabel(single):home?'Il roster':names[route]||route);
  document.title=title+' · Fragmentation';
  $('h1').textContent=$('#crumb').textContent=title;
  $('#label').textContent=isStages?'Ambientazioni 3D · Anteprima live':home?'Seleziona un personaggio':profile?'Animazioni del personaggio':specialWidths[single?.move||route]?'Special':'Per mossa';
  const level=single?.level||clips.find(c=>c.move===route)?.level;
  if(level)$('#label').textContent='Super · LV'+level;
  function link(id,text){
    return '<a href="#'+id.replace(/DriveImpact$/, 'Shatter')+'" '+(route===id?'aria-current="page"':'')+'>'+text+'</a>';
  }
  const sections=$('#sections');
  sections.replaceChildren();
  const active=single||clips.find(c=>c.move===route);
  const group=active&&moveGroup(active);
  if(group==='Fracture')$('#label').textContent='Fracture';
  const parent=group==='Fracture'?'fracture':group==='Special'?'specials':group==='Super'?'supers':'moves';
  $('nav').innerHTML='<strong>Archivio</strong>'+link('roster','Roster')+
    Object.entries(pages).map(([id,label])=>link(id,label)).join('')+
    '<strong>Personaggi</strong>'+roster.map(n=>link(n,n)).join('');
  if(active){
    $('#label').innerHTML=link(parent,pages[parent])+' / '+(single?link(single.name,single.name):group)+(level?' · LV'+level:'');
    const nearby=clips.filter(c=>moveGroup(c)===group&&c.name===active.name);
    $('nav').innerHTML+='<strong>'+group+'</strong>'+nearby.map(c=>link(single?timing.key(c):c.move,clipLabel(c))).join('');
  }
  if(collection)$('#label').textContent='Per personaggio';
  stagePreviews=[];
  $('#controls').hidden=isStages||route==='moves';
  if(isStages||route==='moves'){
    ambience.select(null);
    observer?.disconnect();
    cards=[];
    editing=false;
    galleryMode=true;
    $('#editor').hidden=true;
    $('#workbench').classList.remove('editing','panorama');
    $('#gallery').replaceChildren();
    if(!isStages){
      $('#label').textContent='Confronta i personaggi';
      $('#gallery').innerHTML=moveIndex(clips.filter(c=>c.paired||!specialWidths[c.move]),link);
      window.scrollTo(0,0);
      return;
    }
    for(const st of stageCatalog){
      const box=document.createElement('article');
      box.className='animation-card stage-preview-card';
      box.innerHTML='<a class="stage" href="'+st.href+'" aria-label="Apri dettaglio '+st.name+'"><canvas width="480" height="270"></canvas><span class="stage-crt" aria-hidden="true"></span></a><h2><a href="'+st.href+'">'+st.name+'</a></h2><small>'+st.character+' · '+st.desc+'</small>';
      $('#gallery').append(box);
      const canvas=box.querySelector('canvas');
      crt.decorate(box.querySelector('.stage'),canvas,crtEnabled);
      if(window.StageEngine3D&&st.create){
        try{
          const eng=window.StageEngine3D.create(canvas);
          const sc=st.create(eng);
          stagePreviews.push({eng,sc,last:0,t:0,loader:createLoader(box.querySelector('.stage'))});
        }catch{}
      }
    }
    window.scrollTo(0,0);
    return;
  }
  const list=single?[single]:clips.filter(c=>collection?moveGroup(c)===title:home?c.move==='Idle':profile?c.name===route:c.move===route);
  if(profile)list.sort((a,b)=>moveSections.indexOf(moveGroup(a))-moveSections.indexOf(moveGroup(b)));
  editing=!collection&&!home&&!profile&&list.length===1;
  if(editing)combatAudio.select(list[0]);
  observer?.disconnect();
  galleryMode=list.length>1;
  updateCrtLabel();
  const targets=new Map();
  observer=galleryMode&&window.IntersectionObserver?new IntersectionObserver(entries=>{
    for(const entry of entries)visibility(targets.get(entry.target),entry.isIntersecting);
  }):null;
  $('#editor').hidden=!editing;
  $('#workbench').classList.toggle('editing',editing);
  $('#workbench').classList.toggle('panorama',editing&&!!specialWidths[list[0].move]);
  $('#fire').hidden=!list.some(c=>c.move==='TotalWar'||c.move==='FiringSquad'||c.jet||c.shots||usesFire(c)||c.level&&c.name==='KKK');
  $('#target').hidden=!list.some(usesTarget);
  $('#smoke').hidden=!list.some(c=>c.move==='TotalWar'||c.move==='ToxicDominion'||c.move==='FiringSquad'||c.jet||c.cloud||c.shots||usesSmoke(c)||c.move==='Inferno');
  guardButton.hidden=!list.some(c=>guardFx.supports(c.move));
  hurtButton.hidden=!list.some(c=>hurtFx.supports(c.move)||usesTarget(c));
  $('#gallery').replaceChildren();
  cards=list.map((c,index)=>{
    if(profile||collection){
      const heading=clip=>profile?moveGroup(clip):clip.name;
      if(!index||heading(list[index-1])!==heading(c)){
        const h=document.createElement('h2');
        h.className='group-title';h.textContent=heading(c);
        $('#gallery').append(h);
        const jump=document.createElement('button');
        jump.textContent=h.textContent;
        jump.onclick=()=>h.scrollIntoView({block:'start'});
        sections.append(jump);
      }
    }
    const target=home||editing?c.name:timing.key(c);
    const text=profile||collection?(c.level?'LV'+c.level+' · ':'')+clipLabel(c):c.name;
    const track=timing.make(c,config(c));
    const count=clips.filter(x=>x.name===c.name).length;
    const desc=home?count+(count===1?' mossa':' mosse'):track.frames.length+' frame · '+track.cfg.fps+' fps base · Modifica';
    const box=document.createElement('article');
    box.className='animation-card';
    box.innerHTML='<a class="stage" href="#'+target.replace(/DriveImpact$/, 'Shatter')+'" aria-label="Apri '+text+'"><canvas></canvas><span class="stage-crt" aria-hidden="true"></span></a><h2>'+link(target,text)+'</h2><small>'+desc+'</small>';
    $('#gallery').append(box);
    const canvas=box.querySelector('canvas');
    const height=c.cells[0][3];
    canvas.width=canvas.height=galleryMode&&c.level!==3?height/3:height;
    if(specialWidths[c.move]){
      canvas.width=canvas.height*specialWidths[c.move];
      canvas.style.aspectRatio=String(specialWidths[c.move]);
      box.classList.add('special');
    }
    if(c.level)box.classList.add('super-card');
    crt.decorate(box.querySelector('.stage'),canvas,crtEnabled);
    const card={c,track,im:null,ctx:canvas.getContext('2d'),shown:-1,box};
    if(c.paired&&moveGroup(c)==='Prese')addThrowSelector(card);
    card.loader=createLoader(box.querySelector('.stage'));
    if(galleryMode&&c.level)addSuperButton(card);
    if(observer){
      targets.set(canvas,card);
      observer.observe(canvas);
    }else visibility(card,true);
    return card;
  });
  elapsed=0;last=0;
  updateBackground();
  bar.min=cards[0].track.cfg.start;bar.max=cards[0].track.cfg.end;
  bar.value=bar.min;
  if(editing)populate(cards[0]);
  play(!editing||!cards[0].c.level);
  window.scrollTo(0,0);
}
// Count distinct animation frames, independently of monitor refresh rate.
function measureSuper(card,now,sample){
  if(!playing||sample.charge||sample.ended||document.hidden||(card.superButton&&!card.running)){
    card.meter=null;
    return;
  }
  const m=card.meter??={start:now,count:0,frame:sample.frame};
  if(sample.frame!==m.frame){m.count++;m.frame=sample.frame}
  const span=now-m.start;
  if(span<500)return;
  const label=card.box.querySelector('small');
  let value=label.querySelector('span');
  if(!value){value=document.createElement('span');label.append(value)}
  value.textContent=' / '+Math.round(m.count*1000/span)+' FPS animazione';
  m.start=now;m.count=0;
}
function tick(t){
  if(stagePreviews.length){
    for(const sp of stagePreviews){
      sp.loader(sp.eng.pendingTextures?'Caricamento stage…':'');
      const dt=sp.last?Math.min(0.05,(t-sp.last)/1000):0.016;
      sp.last=t;
      sp.t+=dt;
      sp.sc.update(dt,sp.t);
      const camX=Math.sin(sp.t*0.32)*3.8;
      sp.eng.renderFrame(sp.sc,{x:camX,y:1.72,z:8.6,lookX:camX,lookY:1.48,lookZ:0,fov:30},[],{time:sp.t,neutral:false,fireIntensity:1,fogScale:1});
    }
    requestAnimationFrame(tick);
    return;
  }
  if(!cards.length){requestAnimationFrame(tick);return;}
  const field=cards.some(card=>card.c.level&&card.c.name==='Slave')&&cotton.update();
  const mississippi=cards.some(card=>card.c.level&&card.c.name==='KKK')&&night.update();
  const warfront=cards.some(card=>card.c.level&&card.c.name==='Nazy')&&front.update();
  const waiting=field&&cotton.pending;
  for(const card of cards){
    if(!card.im)continue;
    const {c,im,assets}=card;
    const stage=c.level?(c.name==='Nazy'?front:c.name==='KKK'?night:cotton):null;
    const loading=!im.complete||assets?.some(a=>!a.im.complete)||(waiting&&c.move==='Unchained');
    const failed=!loading&&(!im.naturalWidth||assets?.some(a=>!a.im.naturalWidth));
    card.busy=loading||!!stage?.loading||failed;
    card.loader(failed?'Sprite non disponibile':stage?.loading?'Caricamento stage…':
      loading?(c.level?'Caricamento Super…':'Caricamento sprite…'):'',failed);
  }
  const ready=galleryMode||(!cards[0].busy&&!combatAudio.waiting());
  const delta=ready&&playing&&last?(t-last)*Number($('#speed').value):0;
  elapsed=elapsed<0?Math.min(0,elapsed+delta):elapsed+delta;
  last=ready?t:0;
  for(const [index,card] of cards.entries()){
    const {c,im,ctx,box}=card;
    if(!im||card.busy)continue;
    const {track}=card;
    if(card.running){
      card.position=Math.min(card.position<0?0:track.ms,card.position+delta);
      if(card.position>=track.ms)stopSuper(card);
    }
    const preview=card.superButton?card.position:!editing&&!track.cfg.loop?elapsed%(track.ms+600):elapsed;
    const sample=frozenCharge(c)?inferno.superSample(track,preview):timing.sample(track,preview);
    if(editing)combatAudio.update(sample,track,preview);
    if(c.level===3)measureSuper(card,t,sample);
    const i=sample.frame-1;
    if(!index){
      if(card.displayFrame!==sample.frame){
        card.displayFrame=sample.frame;
        bar.value=sample.frame;
        $('output').textContent=sample.frame+' / '+track.cfg.end;
      }
      if(editing&&sample.ended&&playing)play(false);
    }
    if(!im?.complete)continue;
    const hurt=hurtFx.supports(c.move);
    const fx=hurt?hurtFx:guardFx;
    const phase=(hurt?hitMode:guardEnabled)&&!sample.ended?fx.phase(c,sample.time,track.impactMs):-1;
    const age=sample.time-track.landingMs;
    const landing=hitMode&&track.landingMs!=null&&!sample.ended&&age>=0&&age<260?age/260:-1;
    const progress=sample.time/track.ms;
    const offset=editing && arc.checked && c.move.startsWith('Jumping')
      ?Math.round(40-130*4*progress*(1-progress)):0;
    const special=specialWidths[c.move];
    const march=usesSmoke(c);
    const hook=usesHook(c);
    const rest=sample.ended&&card.rest?.im?.naturalWidth?card.rest:null;
    const idleFrame=rest?timing.sample(rest.track,preview-track.ms).frame-1:null;
    const effectTime=rest?idleFrame:sample.charge?-sample.charge:c.level===3?i:usesTarget(c)||march||usesFire(c)&&fireEnabled?sample.time:null;
    if(card.shown===i && card.phase===phase && card.landing===landing && card.offset===offset && card.effectTime===effectTime)continue;
    card.effectTime=effectTime;
    card.offset=offset;
    card.landing=landing;
    card.phase=phase;
    card.shown=i;
    if(!im.naturalWidth){box.querySelector('small').textContent='File mancante · '+c.file+'.png';continue}
    const [x,y,w,h]=c.cells[i];
    const scale=ctx.canvas.height/h;
    const ratio=card.ratio||1;
    ctx.setTransform(mirror?-scale:scale,0,0,scale,mirror?ctx.canvas.width:0,0);
    ctx.clearRect(0,0,(special||1)*h,h);
    if(sample.charge&&(c.level<3||c.move==='BurningCross'||c.move==='TotalWar')){
      const [px,py]=({TotalWar:[393,285],ToxicDominion:[395,310],FiringSquad:[395,340],BurningCross:[546,330],Inferno:[332,345],JudgmentDay:[274,421],IronBarrage:[480,361],Tempest:[659,407]})[c.move];
      const zoom=inferno.chargeZoom(sample.charge);
      ctx.translate(px,py);ctx.scale(zoom,zoom);ctx.translate(-px,-py);
    }
    const backdrop=c.level?(c.name==='Nazy'?warfront:c.name==='KKK'?mississippi:field):null;
    card.backdrop=backdrop;
    if(backdrop&&c.move!=='Unchained'){
      const width=(special||1)*h;
      const size=Math.max(h,width/2);
      ctx.drawImage(backdrop,width/2-size,(h-size)*.8,size*2,size);
    }
    if(rest){
      const [sx,sy,sw,sh]=rest.c.cells[idleFrame];
      const r=rest.ratio||1;
      ctx.drawImage(rest.im,sx*r,sy*r,sw*r,sh*r,0,0,w,h);
    }else if(c.paired){paired.draw(ctx,card,sample,targetEnabled,hitMode)}else if(backdrop&&c.move==='Unchained'&&cotton.drawSuper(ctx,sample)){
      // The stage renderer already includes the fighters and impact effects.
    }else if(c.name==='Slave'&&c.level){
      slaveSupers.draw(ctx,card,sample,targetEnabled,hitMode);
    }else if(c.move==='BurningCross'){
      burningCross.draw(ctx,card,sample,targetEnabled,hitMode,fireEnabled,backdrop&&night.renderShot);
    }else if(c.move==='JudgmentDay'){
      judgmentDay.draw(ctx,card,sample,targetEnabled,hitMode,fireEnabled);
    }else if(c.move==='Inferno'){
      inferno.draw(ctx,card,sample,targetEnabled,hitMode,smokeEnabled,fireEnabled);
    }else if(c.move==='ToxicDominion'){
      toxicDominion.draw(ctx,card,sample,targetEnabled,hitMode,smokeEnabled);
    }else if(c.move==='TotalWar'){
      totalWar.draw(ctx,card,sample,targetEnabled,hitMode,fireEnabled,smokeEnabled,backdrop&&front.renderShot);
    }else if(c.move==='FiringSquad'){
      firingSquad.draw(ctx,card,[x*ratio,y*ratio,w*ratio,h*ratio],sample,targetEnabled,hitMode,fireEnabled,smokeEnabled);
    }else if(c.jet){
      hellsBreath.draw(ctx,card,[x*ratio,y*ratio,w*ratio,h*ratio],sample,targetEnabled,hitMode,fireEnabled,smokeEnabled);
    }else if(c.cloud){
      toxicCurtain.draw(ctx,card,[x*ratio,y*ratio,w*ratio,h*ratio],sample,targetEnabled,hitMode,smokeEnabled);
    }else if(c.shots){
      finalWarning.draw(ctx,card,[x*ratio,y*ratio,w*ratio,h*ratio],sample,targetEnabled,hitMode,fireEnabled,smokeEnabled);
    }else if(c.move==='GroundBreaker'){
      groundBreaker.draw(ctx,im,[x*ratio,y*ratio,w*ratio,h*ratio],sample,track,targetEnabled,hitMode);
    }else if(c.move==='IronCyclone'){
      ironCyclone.draw(ctx,im,[x*ratio,y*ratio,w*ratio,h*ratio],sample,track,targetEnabled,hitMode);
    }else if(hook){
      chainHook.draw(ctx,im,[x*ratio,y*ratio,w*ratio,h*ratio],sample,track,targetEnabled,hitMode);
    }else if(march){
      spectralMarch.draw(ctx,im,[x*ratio,y*ratio,w*ratio,h*ratio],sample,track,smokeEnabled,c.move==='PhantomKick');
    }else if(w>h){
      // The whip atlas has 192 extra pixels on each side. Keep the fighter
      // at 1:1 and fit just the outer links into the square preview.
      const pad=(w-h)/2;
      const left=30, right=630;
      ctx.drawImage(im,(x+pad-18)*ratio,y*ratio,(left+18)*ratio,h*ratio,0,offset,left,h);
      ctx.drawImage(im,(x+pad+left)*ratio,y*ratio,(right-left)*ratio,h*ratio,left,offset,right-left,h);
      ctx.drawImage(im,(x+pad+right)*ratio,y*ratio,(w-pad-right)*ratio,h*ratio,right,offset,h-right,h);
    }else{
      ctx.drawImage(im,x*ratio,y*ratio,w*ratio,h*ratio,0,offset,w,h);
    }
    if(usesFire(c) && effectTime!=null && !sample.ended)purification.draw(ctx,sample,track,c.move);
    if(c.move==='Dizzy'){ctx.save();ctx.translate(384,618);ctx.scale(1/.74,1/.74);paired.birds(ctx,0,sample.time*.06);ctx.restore()}
    if(phase>=0){
      if(hurt)hurtFx.draw(ctx,c.move,phase,hitMode,c.name);
      else guardFx.draw(ctx,c.move,phase,c.name);
    }
    if(landing>=0)hurtFx.landing(ctx,landing,hitMode);
    ctx.resetTransform();
    if(crtEnabled&&!galleryMode)crt.render(ctx.canvas,preview);
  }
  requestAnimationFrame(tick);
}
function goToFrame(frame){
  const {track}=cards[0];
  const bounded=Math.min(track.cfg.end,Math.max(track.cfg.start,frame));
  bar.value=bounded;
  elapsed=track.frames[bounded-track.cfg.start].at_tick*1000/60;
  last=0;
}
function seek(delta){
  if(!cards.length)return;
  play(false);
  const {start,end}=cards[0].track.cfg;
  const target=Number(bar.value)+delta;
  goToFrame(target>end?start:target<start?end:target);
}
function togglePlay(){
  if(!playing&&editing&&elapsed>=cards[0].track.ms)combatAudio.reset();
  if(!playing&&editing&&elapsed>=cards[0].track.ms)elapsed=0;
  if(!playing&&editing&&elapsed===0&&frozenCharge(cards[0].c))elapsed=inferno.chargeStart;
  play(!playing);
  last=0;
}
bar.oninput=()=>seek(0);
$('#prev').onclick=()=>seek(-1);
$('#next').onclick=()=>seek(1);
$('#play').onclick=togglePlay;
$('#restart').onclick=()=>{combatAudio.reset();elapsed=editing&&frozenCharge(cards[0].c)?inferno.chargeStart:0;last=0;play(true)};
$('#flip').onclick=()=>{
  mirror=!mirror;
  $('#flip').setAttribute('aria-pressed',String(mirror));
  cards.forEach(card=>card.shown=-1);
};
function updateBackground(){
  const hasSuper=cards.some(card=>card.c.level);
  ambience.select(editing&&hasSuper&&background===0?
    (cards[0].c.name==='Nazy'?'warfront-dusk':cards[0].c.name==='KKK'?'mississippi-night':'cotton-field-summer'):null);
  const colors=['radial-gradient(ellipse at 50% 62%,#414854,#20252f)','#20252f','#ddd','#101010','#587366'];
  document.body.classList.toggle('cotton',background===0&&hasSuper);
  document.body.style.setProperty('--stage',colors[background]);
  $('#bg').textContent=background===0&&hasSuper?(cards[0]?.c.name==='Nazy'?'Fronte di Guerra':cards[0]?.c.name==='KKK'?'Mississippi · Notte':'Campo di Cotone'):'Sfondo';
  for(const card of cards)card.shown=-1;
}
$('#bg').onclick=()=>{background=(background+1)%5;updateBackground()};
updateBackground();
window.addEventListener('keydown',e=>{
  if(e.target.closest('button,input,select,a'))return;
  if(e.code==='Space'){e.preventDefault();togglePlay()}
  if(e.key==='ArrowRight')seek(1);
  if(e.key==='ArrowLeft')seek(-1);
});
window.addEventListener('hashchange',render);
document.addEventListener('visibilitychange',()=>last=0);
render();
requestAnimationFrame(tick);
