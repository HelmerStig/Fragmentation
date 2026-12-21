const $ = selector => document.querySelector(selector);
const names = {Idle:'Idle',WalkForward:'Walk Forward',WalkBackward:'Walk Backward',Crouch:'Crouch',Jump:'Jump',
  HeavyKnockback:'Heavy Knockback',Dizzy:'Dizzy',KO:'KO',
  Intro:'Intro',TimeOver:'Time Over',
  StandingLightPunch:'Standing Light Punch',StandingMediumPunch:'Standing Medium Punch',
  StandingLightKick:'Standing Light Kick',StandingMediumKick:'Standing Medium Kick',
  StandingHeavyKick:'Standing Heavy Kick',
  CrouchingLightPunch:'Crouching Light Punch',CrouchingMediumPunch:'Crouching Medium Punch',
  CrouchingHeavyPunch:'Crouching Heavy Punch',
  StandingHeavyPunch:'Standing Heavy Punch',
  DashForward:'Dash Forward',DashBackward:'Dash Backward',JumpForward:'Jump Forward',JumpBackward:'Jump Backward',AirHurt:'Air Hurt',
  Block:'Blocco alto',CrouchBlock:'Blocco basso',HurtHigh:'Hurt High',HurtMedium:'Hurt Medium',
  HurtLow:'Hurt Low',HurtCrouched:'Hurt Crouched',
  SweepKnockdown:'Sweep Knockdown',Grounded:'Grounded',WakeUp:'Wake Up',
  Victory01:'Victory 01 · Arrogante',Victory02:'Victory 02 · Risata',Victory03:'Victory 03 · Scherno'};
const unique = key => [...new Set(clips.map(c=>c[key]))];
const images = new Map();
const bar = $('#time');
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
  crtToggle.textContent=crtEnabled?(crtFallback?'CRT stage: base':'CRT stage: attivo'):'CRT stage: disattivato';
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
let cards=[], playing=true, mirror=false, elapsed=0, last=0, background=0;
const storageKey='fragmentation.timings.v1';
let settings={}, editing=false;
try{
  settings=JSON.parse(localStorage.getItem(storageKey)||'{}')||{};
}catch{ $('#saved').textContent='Salvataggio locale non disponibile. Esporta il JSON.' }
function config(c){
  const saved=settings[timing.key(c)];
  return saved && saved.end<=c.cells.length?saved:timing.preset(c);
}
function describe(card){
  const {track,c,box}=card;
  const ticks=track.ms*.06;
  box.querySelector('small').textContent=track.frames.length+' frame · '+c.cells[0][2]+' px · '+track.cfg.fps+' fps base';
  $('#summary').textContent=Number(ticks.toFixed(2))+' tick · '+Math.round(track.ms)+' ms';
}
const attackFields=['startup','active','recovery','activeEnd'];
const fields=['fps','start','end','loop','hold','extra','impact','phases',...attackFields];
function populate(card){
  const {c,track}=card;
  $('#editing').textContent=c.name+' / '+names[c.move];
  $('#phaseRow').hidden=!timing.hasPhases(c);
  const attack=timing.attackFor(c);
  $('#attack').hidden=!attack;
  $('#technique').textContent=attack?.description||'';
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
  settings[timing.key(c)]=card.track.cfg;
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
  const route=[...roster,...moves].includes(requested)?requested:'roster';
  const home=route==='roster', profile=roster.includes(route);
  const title=home?'Il roster':names[route]||route;
  document.title=title+' · Fragmentation';
  $('h1').textContent=$('#crumb').textContent=title;
  $('#label').textContent=home?'Seleziona un personaggio':profile?'Animazioni del personaggio':'Per mossa';
  function link(id,text){
    return '<a href="#'+id+'" '+(route===id?'aria-current="page"':'')+'>'+text+'</a>';
  }
  $('nav').innerHTML='<strong>Personaggi</strong>'+link('roster','Roster')+roster.map(n=>link(n,n)).join('')+
    '<strong>Per mossa</strong>'+moves.map(n=>link(n,names[n])).join('');
  const list=clips.filter(c=>home?c.move==='Idle':profile?c.name===route:c.move===route);
  editing=!home&&!profile&&list.length===1;
  $('#editor').hidden=!editing;
  $('#workbench').classList.toggle('editing',editing);
  guardButton.hidden=!list.some(c=>guardFx.supports(c.move));
  hurtButton.hidden=!list.some(c=>hurtFx.supports(c.move));
  $('#gallery').replaceChildren();
  cards=list.map(c=>{
    const target=profile?c.move:c.name, text=profile?names[c.move]:c.name;
    const track=timing.make(c,config(c));
    const desc=home?clips.filter(x=>x.name===c.name).length+' mosse':track.frames.length+' frame · '+track.cfg.fps+' fps base · Modifica';
    const box=document.createElement('article');
    box.className='animation-card';
    box.innerHTML='<a class="stage" href="#'+target+'" aria-label="Apri '+text+'"><canvas></canvas><span class="stage-crt" aria-hidden="true"></span></a><h2>'+link(target,text)+'</h2><small>'+desc+'</small>';
    $('#gallery').append(box);
    const canvas=box.querySelector('canvas');
    canvas.width=c.cells[0][2];canvas.height=c.cells[0][3];
    crt.decorate(box.querySelector('.stage'),canvas,crtEnabled);
    if(!images.has(c.file)){
      const im=new Image();
      im.src='../'+c.file+'.png';
      images.set(c.file,im);
    }
    return {c,track,im:images.get(c.file),ctx:canvas.getContext('2d'),shown:-1,box};
  });
  elapsed=0;last=0;
  bar.min=cards[0].track.cfg.start;bar.max=cards[0].track.cfg.end;
  bar.value=bar.min;
  if(editing)populate(cards[0]);
  play(true);
  window.scrollTo(0,0);
}
function tick(t){
  const ready=cards.every(card=>card.im.complete);
  if(ready && playing && last)elapsed+=(t-last)*Number($('#speed').value);
  last=ready?t:0;
  for(const [index,card] of cards.entries()){
    const {c,im,ctx,box}=card;
    const {track}=card;
    const preview=!editing&&!track.cfg.loop?elapsed%(track.ms+600):elapsed;
    const sample=timing.sample(track,preview);
    const i=sample.frame-1;
    if(!index){
      bar.value=sample.frame;
      $('output').textContent=sample.frame+' / '+track.cfg.end;
      if(editing&&sample.ended&&playing)play(false);
    }
    const hurt=hurtFx.supports(c.move);
    const fx=hurt?hurtFx:guardFx;
    const phase=(hurt?hitMode:guardEnabled)&&!sample.ended?fx.phase(c,sample.time,track.impactMs):-1;
    const age=sample.time-track.landingMs;
    const landing=hitMode&&track.landingMs!=null&&!sample.ended&&age>=0&&age<260?age/260:-1;
    if(!im.complete || (card.shown===i && card.phase===phase && card.landing===landing))continue;
    card.landing=landing;
    card.phase=phase;
    card.shown=i;
    if(!im.naturalWidth){box.querySelector('small').textContent='File mancante · '+c.file+'.png';continue}
    const [x,y,w,h]=c.cells[i];
    ctx.setTransform(mirror?-1:1,0,0,1,mirror?w:0,0);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(im,x,y,w,h,0,0,w,h);
    if(phase>=0)fx.draw(ctx,c.move,phase,hitMode);
    if(landing>=0)hurtFx.landing(ctx,landing,hitMode);
    ctx.resetTransform();
    if(crtEnabled)crt.render(ctx.canvas,elapsed);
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
