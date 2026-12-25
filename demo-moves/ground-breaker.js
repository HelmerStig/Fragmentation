const groundBreaker=(()=>{
  const fall=clips.find(c=>c.name==='KKK'&&c.move==='SweepKnockdown');
  let target;
  function load(refresh){
    if(!target){
      target=new Image();
      target.src='assets/previews/KKK/SweepKnockdown.png';
    }
    if(!target.complete)target.addEventListener('load',refresh,{once:true});
  }
  const clamp=x=>Math.min(1,Math.max(0,x));
  const rand=i=>Math.abs(Math.sin(i*37.1+3)*43758.54)%1;
  // Use fixed trajectories so stepping backwards recreates the same debris.
  function debris(ctx,x,p,amount){
    if(p<0||p>=1)return;
    ctx.save();
    ctx.translate(x,616);
    for(let i=0;i<amount;i++){
      const f=p/(.45+rand(i)*.55);
      if(f>=1)continue;
      const dx=(rand(i+41)-.44)*470*f;
      const dy=-4*f*(1-f)*(18+rand(i+25)*153);
      ctx.globalAlpha=1-f*f;
      if(i%3){
        ctx.strokeStyle=i%2?'#ff8b32':'#fff1ac';
        ctx.lineWidth=1+rand(i+64)*3;
        ctx.beginPath();
        ctx.moveTo(dx,dy);
        ctx.lineTo(dx*.92,dy+14*(1-2*f));
        ctx.stroke();
      }else{
        ctx.save();
        ctx.translate(dx,dy);
        ctx.rotate(f*i);
        const r=4+rand(i+4)*8;
        ctx.fillStyle='#59463b';
        ctx.strokeStyle='#c39866';
        ctx.beginPath();
        ctx.moveTo(-r,0);ctx.lineTo(-r*.4,-r);ctx.lineTo(r,-r*.25);ctx.lineTo(r*.5,r);
        ctx.closePath();ctx.fill();ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  // Cached soft brushes for dust and the incandescent front.
  function brush(inner,outer){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d');
    const g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,inner);
    g.addColorStop(.5,outer);
    g.addColorStop(1,'transparent');
    ctx.fillStyle=g;
    ctx.fillRect(0,0,96,96);
    return canvas;
  }
  const sand=brush('#e6c19a','#b48a6288');
  const ember=brush('#ffcc73','#ff731c55');
  function dust(ctx,p){
    if(p<0||p>=3)return;
    ctx.save();
    for(let i=0;i<136;i++){
      const start=i<46?0:rand(i+8)*1.32;
      const f=(p-start)/(1+rand(i+74)*.65);
      if(f<=0||f>=1)continue;
      const x=656+405*start+(rand(i+93)-.54)*(start?110:310)*Math.sqrt(f)-f*48;
      const y=616-f*(35+rand(i+44)*116)-18*Math.sin(f*3);
      const size=20+f*(65+rand(i)*74);
      ctx.globalAlpha=.38*clamp(f*9)*(1-f)**1.6;
      ctx.drawImage(sand,x-size,y-size*.72,size*2,size*1.44);
    }
    ctx.restore();
  }
  // Seed the spray once so each replay follows the same arcs.
  const spray=Array.from({length:260},(_,i)=>({
    start:rand(i+9),speed:1.15+rand(i+57)*1.24,
    height:38+rand(i+3)**1.5*184,reach:195+rand(i+83)*235,
    spread:rand(i+16)*56-28,size:2+rand(i+27)*5
  }));
  function wave(ctx,p){
    if(p<0||p>1.46)return;
    const x=656+405*p;
    ctx.save();
    ctx.translate(x,616);
    const opacity=clamp((1.46-p)*3);
    ctx.scale(clamp(p*3+.24),clamp(p*4+.35));
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    for(const {start,speed,height,reach,spread,size} of spray){
      const f=(start+p*speed)%1;
      const px=spread-reach*f*f;
      const py=-4*height*f*(1-f);
      ctx.globalAlpha=opacity*(1-f)*clamp(f*20);
      if(size>5){
        const r=size*5;
        ctx.globalAlpha*=.48;
        ctx.drawImage(ember,px-r,py-r,r*2,r*2);
      }
      const tail=Math.min(f,.012*speed);
      ctx.strokeStyle=f<.22?'#ffe9ae':f<.53?'#ff9b38':'#dc6820';
      ctx.lineWidth=size*(1-f);
      ctx.beginPath();
      ctx.moveTo(px,py);
      ctx.lineTo(px+2*reach*f*tail,py+4*height*(1-2*f)*tail);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Continue the last visible link beyond the right edge of the source cell.
  const tipY=[608,600,583,558,557,574,593,607,602];
  const travel=.32, landing=.64;
  const waveMs=t=>(t.ms-t.impactMs)*travel;
  const contactTime=t=>t.impactMs==null?Infinity:t.impactMs+waveMs(t);
  const landingTime=t=>t.impactMs==null?Infinity:contactTime(t)+(t.ms-contactTime(t))*landing;
  function draw(ctx,im,source,{time,frame},track,enabled,mode){
    const elapsed=track.impactMs==null?-1:(time-track.impactMs)/(track.ms-track.impactMs);
    const p=elapsed/travel;
    const landed=clamp((elapsed-travel)/(1-travel));
    const visible=enabled&&target?.naturalWidth;
    if(visible){
      const frame=landed>0?Math.round(6+39*landed):0;
      ctx.save();
      ctx.translate(1544+22*landed,0);
      ctx.scale(-1,1);
      ctx.drawImage(target,...fall.cells[frame].map(n=>n/3),0,0,768,768);
      ctx.restore();
    }
    ctx.drawImage(im,...source,0,0,768,768);
    if(frame>=20 && frame<=46){
      const y=tipY[frame-20]??598;
      const reach=clamp((47-frame)/5);
      chainHook.links(ctx,762,y,768+reach*82,y+reach*(612-y),-3);
    }
    dust(ctx,p);
    wave(ctx,p);
    debris(ctx,656,p*.78,100);
    if(visible && p>=1){
      debris(ctx,1061,landed*1.9,48);
      hurtFx.impact(ctx,1061,571,landed*1.7,mode,.9,-1,.45);
      if(mode && landed>=landing){
        ctx.save();
        ctx.translate(821,0);
        hurtFx.landing(ctx,(landed-landing)/(1-landing),mode);
        ctx.restore();
      }
    }
  }
  return {draw,load,dust,wave,debris,waveMs,contactTime,landingTime};
})();
