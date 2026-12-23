const $ = selector => document.querySelector(selector);
const specialWidths={BurningCross:2,JudgmentDay:2,Inferno:2,GroundBreaker:2,IronCyclone:2,ChainUppercut:2,ChainHook:2,Purification:2,Hellfire:1.5,SpectralMarch:2,PhantomKick:2.25};
const usesSmoke=c=>c.move==='SpectralMarch'||c.move==='PhantomKick';
Object.assign(specialWidths,{IronBarrage:2,Tempest:2,Unchained:2});
const usesFire=c=>c.move==='Purification'||c.move==='Hellfire';
const usesHook=c=>c.move==='ChainHook'||c.move==='ChainUppercut';
const usesTarget=c=>usesHook(c)||c.move==='IronCyclone'||c.move==='GroundBreaker'||!!c.level;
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
  SweepKnockdown:'Sweep Knockdown',Grounded:'Grounded',WakeUp:'Wake Up',
  Victory01:'Victory 01',Victory02:'Victory 02',Victory03:'Victory 03'};
Object.assign(names,{IronBarrage:'Iron Barrage',Tempest:'Tempest',Unchained:'Unchained'});
const victoryLabels={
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
    card.assets=null;
    card.im=null;
    return;
  }
  if(card.c.name==='Slave'&&card.c.level)card.assets=slaveSupers.load(card.c,galleryMode,()=>{card.shown=-1});
  if(card.c.move==='Inferno')card.assets=inferno.load(card.c,galleryMode,()=>{card.shown=-1});
  if(card.c.move==='JudgmentDay')card.assets=judgmentDay.load(()=>{card.shown=-1});
  if(card.c.move==='BurningCross')card.assets=burningCross.load(card.c,galleryMode,()=>{card.shown=-1});
  if(card.c.move==='IronCyclone')ironCyclone.load(()=>{card.shown=-1});
  if(card.c.move==='GroundBreaker')groundBreaker.load(()=>{card.shown=-1});
  if(usesHook(card.c))chainHook.load(()=>{card.shown=-1},card.c.move==='ChainUppercut');
  const im=card.im=new Image();
  im.decoding='async';
  const full='../'+card.c.file+'.png';
  if(galleryMode){
    card.ratio=1/3;
    im.onerror=()=>{im.onerror=null;if(card.im===im){card.ratio=1;card.shown=-1;im.src=full}};
    im.src='previews/'+card.c.file.replace('/Trimmed/','/')+'.png';
  }else im.src=full;
}
const bar = $('#time');
let targetEnabled=true;
$('#target').onclick=()=>{
  targetEnabled=!targetEnabled;
  $('#target').setAttribute('aria-pressed',String(targetEnabled));
  for(const card of cards)card.shown=-1;
  if(editing)$('#restart').onclick();
};
let smokeEnabled=true;
$('#smoke').onclick=()=>{
  smokeEnabled=!smokeEnabled;
  $('#smoke').setAttribute('aria-pressed',String(smokeEnabled));
  for(const card of cards)card.shown=-1;
  if(editing)$('#restart').onclick();
};
let fireEnabled=true;
$('#fire').onclick=()=>{
  fireEnabled=!fireEnabled;
  $('#fire').setAttribute('aria-pressed',String(fireEnabled));
  for(const card of cards)card.shown=-1;
  if(editing)$('#restart').onclick();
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
  if(editing)$('#restart').onclick();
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
const stageCatalog=[
  {
    id:'mississippi-night',
    name:'Campo del Mississippi · Notte',
    character:'KKK',
    desc:'Stage 3D HD-2D · Parallasse, croci in fiamme, fienile, pozze e lanterna · Apri dettaglio',
    href:'../demo-stages/index.html#mississippi-night',
    create:eng=>window.Stages?.mississippiNight(eng,'../demo-stages/assets/')
  }
];
const storageKey='fragmentation.timings.v1';
let settings={}, editing=false;
try{
  settings=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};
}catch{ $('#saved').textContent='Salvataggio locale non disponibile. Esporta il JSON.' }
function settingsKey(c){
  const revision=timing.attackFor(c)?.revision;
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
  $('#editing').textContent=c.name+' / '+clipLabel(c);
  $('#phaseRow').hidden=!timing.hasPhases(c);
  $('#arcRow').hidden=!c.move.startsWith('Jumping');
  const attack=timing.attackFor(c);
  $('#attack').hidden=!attack;
  $('#technique').textContent=attack?.description||'';
  if(attack?.onHit){
    const reaction=document.createElement('a');
    reaction.href='#'+(c.level?(c.name==='Slave'?'KKK':'Slave'):c.name)+'/'+attack.onHit;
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
  playing=value;
  $('#play').textContent=value?'Pausa':'Riproduci';
}
function render(){
  const requested=location.hash.slice(1);
  const roster=unique('name'), moves=unique('move');
  const single=clips.find(c=>timing.key(c)===requested);
  const route=requested==='stages'?'stages':single||[...roster,...moves].includes(requested)?requested:'roster';
  const home=route==='roster', profile=roster.includes(route), isStages=route==='stages';
  const title=isStages?'Stage 3D':single?clipLabel(single):home?'Il roster':names[route]||route;
  document.title=title+' · Fragmentation';
  $('h1').textContent=$('#crumb').textContent=title;
  $('#label').textContent=isStages?'Ambientazioni 3D · Anteprima live':home?'Seleziona un personaggio':profile?'Animazioni del personaggio':specialWidths[single?.move||route]?'Special':'Per mossa';
  const level=single?.level||clips.find(c=>c.move===route)?.level;
  if(level)$('#label').textContent='Super · LV'+level;
  function link(id,text){
    return '<a href="#'+id+'" '+(route===id?'aria-current="page"':'')+'>'+text+'</a>';
  }
  $('nav').innerHTML='<strong>Personaggi</strong>'+link('roster','Roster')+roster.map(n=>link(n,n)).join('')+
    '<strong>Stage</strong>'+link('stages','Stage 3D')+
    '<strong>Super</strong>'+clips.filter(c=>c.level).map(c=>link(timing.key(c),names[c.move]+' · LV'+c.level+' · '+c.name)).join('')+
    '<strong>Special</strong>'+clips.filter(c=>specialWidths[c.move]&&!c.level).map(c=>link(timing.key(c),names[c.move]+' · '+c.name)).join('')+
    '<strong>Per mossa</strong>'+moves.filter(n=>!specialWidths[n]).map(n=>link(n,names[n])).join('');
  stagePreviews=[];
  $('#controls').hidden=isStages;
  if(isStages){
    observer?.disconnect();
    cards=[];
    editing=false;
    galleryMode=true;
    $('#editor').hidden=true;
    $('#workbench').classList.remove('editing','panorama');
    $('#gallery').replaceChildren();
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
          stagePreviews.push({eng,sc,last:0,t:0});
        }catch{}
      }
    }
    window.scrollTo(0,0);
    return;
  }
  const list=single?[single]:clips.filter(c=>home?c.move==='Idle':profile?c.name===route:c.move===route);
  editing=!home&&!profile&&list.length===1;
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
  $('#fire').hidden=!list.some(c=>usesFire(c)||c.level&&c.name==='KKK');
  $('#target').hidden=!list.some(usesTarget);
  $('#smoke').hidden=!list.some(c=>usesSmoke(c)||c.move==='Inferno');
  guardButton.hidden=!list.some(c=>guardFx.supports(c.move));
  hurtButton.hidden=!list.some(c=>hurtFx.supports(c.move)||usesTarget(c));
  $('#gallery').replaceChildren();
  cards=list.map(c=>{
    const shared=clips.some(x=>x.move===c.move&&x.name!==c.name);
    const target=home||editing?c.name:shared?timing.key(c):c.move;
    const text=profile?clipLabel(c):c.name;
    const track=timing.make(c,config(c));
    const count=clips.filter(x=>x.name===c.name).length;
    const desc=home?count+(count===1?' mossa':' mosse'):track.frames.length+' frame · '+track.cfg.fps+' fps base · Modifica';
    const box=document.createElement('article');
    box.className='animation-card';
    box.innerHTML='<a class="stage" href="#'+target+'" aria-label="Apri '+text+'"><canvas></canvas><span class="stage-crt" aria-hidden="true"></span></a><h2>'+link(target,text)+'</h2><small>'+desc+'</small>';
    $('#gallery').append(box);
    const canvas=box.querySelector('canvas');
    const height=c.cells[0][3];
    canvas.width=canvas.height=galleryMode?height/3:height;
    if(specialWidths[c.move]){
      canvas.width=canvas.height*specialWidths[c.move];
      canvas.style.aspectRatio=String(specialWidths[c.move]);
      box.classList.add('special');
    }
    crt.decorate(box.querySelector('.stage'),canvas,crtEnabled);
    const card={c,track,im:null,ctx:canvas.getContext('2d'),shown:-1,box};
    if(observer){
      targets.set(canvas,card);
      observer.observe(canvas);
    }else visibility(card,true);
    return card;
  });
  elapsed=0;last=0;
  bar.min=cards[0].track.cfg.start;bar.max=cards[0].track.cfg.end;
  bar.value=bar.min;
  if(editing)populate(cards[0]);
  play(true);
  window.scrollTo(0,0);
}
function tick(t){
  if(stagePreviews.length){
    for(const sp of stagePreviews){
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
  const ready=galleryMode||(cards[0].im.complete&&(!cards[0].assets||cards[0].assets.every(a=>a.im.complete)));
  if(ready && playing && last)elapsed+=(t-last)*Number($('#speed').value);
  last=ready?t:0;
  for(const [index,card] of cards.entries()){
    const {c,im,ctx,box}=card;
    if(index&&!im)continue;
    const {track}=card;
    const preview=!editing&&!track.cfg.loop?elapsed%(track.ms+600):elapsed;
    const sample=timing.sample(track,preview);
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
    const effectTime=usesTarget(c)||march||usesFire(c)&&fireEnabled?sample.time:null;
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
    if(c.name==='Slave'&&c.level){
      slaveSupers.draw(ctx,card,sample,targetEnabled,hitMode);
    }else if(c.move==='BurningCross'){
      burningCross.draw(ctx,card,sample,targetEnabled,hitMode,fireEnabled);
    }else if(c.move==='JudgmentDay'){
      judgmentDay.draw(ctx,card,sample,targetEnabled,hitMode,fireEnabled);
    }else if(c.move==='Inferno'){
      inferno.draw(ctx,card,sample,targetEnabled,hitMode,smokeEnabled,fireEnabled);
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
    if(phase>=0){
      if(hurt)hurtFx.draw(ctx,c.move,phase,hitMode,c.name);
      else guardFx.draw(ctx,c.move,phase,c.name);
    }
    if(landing>=0)hurtFx.landing(ctx,landing,hitMode);
    ctx.resetTransform();
    if(crtEnabled&&!galleryMode)crt.render(ctx.canvas,elapsed);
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
  play(false);
  const {start,end}=cards[0].track.cfg;
  const target=Number(bar.value)+delta;
  goToFrame(target>end?start:target<start?end:target);
}
function togglePlay(){
  if(!playing&&editing&&elapsed>=cards[0].track.ms)elapsed=0;
  play(!playing);
  last=0;
}
bar.oninput=()=>seek(0);
$('#prev').onclick=()=>seek(-1);
$('#next').onclick=()=>seek(1);
$('#play').onclick=togglePlay;
$('#restart').onclick=()=>{elapsed=0;last=0;play(true)};
$('#flip').onclick=()=>{
  mirror=!mirror;
  $('#flip').setAttribute('aria-pressed',String(mirror));
  cards.forEach(card=>card.shown=-1);
};
$('#bg').onclick=()=>{
  document.body.style.setProperty('--stage',['radial-gradient(ellipse at 50% 62%,#414854,#20252f)','#ddd','#101010','#587366'][++background%4]);
};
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
