const $ = selector => document.querySelector(selector);
const names = {Idle:'Idle',WalkForward:'Walk Forward',WalkBackward:'Walk Backward',Crouch:'Crouch',Jump:'Jump'};
const unique = key => [...new Set(clips.map(c=>c[key]))];
const images = new Map();
const bar = $('#time');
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
  $('#gallery').replaceChildren();
  cards=list.map(c=>{
    const target=profile?c.move:c.name, text=profile?names[c.move]:c.name;
    const desc=home?clips.filter(x=>x.name===c.name).length+' mosse':c.cells.length+' frame · '+c.cells[0][2]+' px · '+Math.round(c.cells.length*1000/c.ms)+' fps';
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
    return {c,im:images.get(c.file),ctx:canvas.getContext('2d'),shown:-1,box};
  });
  elapsed=0;last=0;
  bar.max=list[0].cells.length-1;
  window.scrollTo(0,0);
}
function tick(t){
  if(playing && last)elapsed+=(t-last)*Number($('#speed').value);
  last=t;
  for(const [index,card] of cards.entries()){
    const {c,im,ctx,box}=card;
    const n=c.cells.length,i=Math.floor((elapsed%c.ms)*n/c.ms);
    if(!index){
      bar.value=i;
      $('output').textContent=(i+1)+' / '+n;
    }
    if(!im.complete || card.shown===i)continue;
    card.shown=i;
    if(!im.naturalWidth){box.querySelector('small').textContent='File mancante · '+c.file+'.png';continue}
    const [x,y,w,h]=c.cells[i];
    ctx.setTransform(mirror?-1:1,0,0,1,mirror?w:0,0);
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(im,x,y,w,h,0,0,w,h);
    ctx.resetTransform();
    if(crtEnabled)crt.render(ctx.canvas,elapsed);
  }
  requestAnimationFrame(tick);
}
function seek(delta){
  play(false);
  const c=cards[0].c,n=c.cells.length;
  elapsed=((Number(bar.value)+delta+n)%n+.001)*c.ms/n;
}
bar.oninput=()=>seek(0);
$('#prev').onclick=()=>seek(-1);
$('#next').onclick=()=>seek(1);
$('#play').onclick=()=>play(!playing);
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
  if(e.code==='Space'){e.preventDefault();play(!playing)}
  if(e.key==='ArrowRight')seek(1);
  if(e.key==='ArrowLeft')seek(-1);
});
window.addEventListener('hashchange',render);
document.addEventListener('visibilitychange',()=>last=0);
render();
requestAnimationFrame(tick);
