const judgmentDay=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const rand=i=>Math.abs(Math.sin(i*81.31+2.7)*43758.54)%1;
  const {glow,embers}=inferno;
  const positions=[755,960,1165,1370];
  const floor=617;
  function load(refresh){
    return ['Idle','HeavyKnockback'].map(move=>{
      const c=clips.find(c=>c.name==='Slave'&&c.move===move);
      const im=new Image();
      im.onload=refresh;
      im.src='assets/previews/Slave/'+move+'.png';
      return {im,c,ratio:1/3};
    });
  }
  function shadow(ctx,x,lift){
    ctx.save();
    ctx.translate(x,floor);
    ctx.scale(1,.125);
    const r=224+lift*.2;
    const g=ctx.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'#000000bf');
    g.addColorStop(1,'#00000000');
    ctx.globalAlpha=clamp(1-lift/440);
    ctx.fillStyle=g;ctx.fillRect(-r,-r,r*2,r*2);
    ctx.restore();
  }
  // The illuminated side follows the nearest eruption, clipped to sprite alpha.
  const plate=document.createElement('canvas');
  plate.width=plate.height=768;
  const surface=plate.getContext('2d');
  function fighter(ctx,asset,index,x,lift,left,light,power){
    if(!asset.im.naturalWidth)return;
    surface.clearRect(0,0,768,768);
    inferno.sprite(surface,asset,index,384,0,left);
    if(power>0){
      surface.save();
      surface.globalCompositeOperation='source-atop';
      const g=surface.createRadialGradient(384+light-x,513+lift,0,384+light-x,513+lift,720);
      g.addColorStop(0,'#ffb643');
      g.addColorStop(.46,'#ff531688');
      g.addColorStop(1,'#ff340000');
      surface.globalAlpha=clamp(power);
      surface.fillStyle=g;surface.fillRect(0,0,768,768);
      surface.restore();
    }
    ctx.drawImage(plate,x-384,-lift);
  }
  const fissureStart=21,lead=3,landing=41;
  const cueTime=(track,i,offset=0)=>{
    const hit=track.hits?.[i];
    return hit?Math.max(0,hit.at_tick+offset)*1000/60:Infinity;
  };
  function fissure(ctx,t){
    const progress=ease((t-fissureStart)/86);
    if(!progress||t>=158)return;
    ctx.save();
    ctx.globalAlpha=1-ease((t-116)/42);
    ctx.lineJoin='round';
    const n=Math.floor(100*progress);
    for(let i=0;i<n;i++){
      const x=468+i*10,y=floor+rand(i)*17;
      ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(x+10,floor+rand(i+1)*17);
      if(i%5===1)ctx.lineTo(x+33,y+(rand(i+22)-.5)*55);
      ctx.strokeStyle='#ff330024';ctx.lineWidth=12;ctx.stroke();
      ctx.strokeStyle=i>n-12?'#ffde81':'#ef5019';ctx.lineWidth=1+rand(i)*3;ctx.stroke();
    }
    ctx.restore();
  }
  function draw(ctx,card,sample,target,mode,fire){
    const {track,assets:[idle,fall]}=card;
    const t=sample.time*.06,hits=track.hits||[];
    const ages=hits.map(h=>t-h.at_tick);
    const i=ages.filter(a=>a>=0).length-1,age=ages[i];
    let x=positions[0],lift=0,index=0;
    if(i>=0&&i<3){
      const f=clamp(age/(age-ages[i+1]));
      const heights=[0,65,112,148],poses=[4,9,13,16];
      x=positions[i]+(positions[i+1]-positions[i])*f;
      lift=heights[i]*(1-f)+heights[i+1]*f+400*f*(1-f);
      index=Math.round(poses[i]*(1-f)+poses[i+1]*f);
    }else if(i===3){
      const f=clamp((age-2)/39);
      lift=148*(1-f)+560*f*(1-f);
      x=positions[i]+166*(1-(1-f)**2);
      index=Math.round(16+15*f+13*clamp((age-landing)/13));
    }
    const shake=i<0?0:(1-clamp(age/10))**2*(i===3?15:8);
    ctx.save();
    ctx.scale(.8,.8);
    ctx.translate(shake*Math.sin(t*2),224+shake*Math.cos(t*2.7));
    const charge=inferno.chargeLevel(sample.charge||0,16);
    ctx.fillStyle='rgba(6,3,14,'+(.55*charge+.25*ease(t/16)*(1-ease((t-130)/34)))+')';
    ctx.fillRect(-20,-245,1960,1000);
    shadow(ctx,342,0);
    if(target)shadow(ctx,x,lift);
    if(fire){
      fissure(ctx,t);
      ages.forEach((a,j)=>eruption(ctx,j,a+lead,false));
    }
    const light=positions[Math.max(0,i)];
    const power=fire&&ages.length?ease((ages[0]+12)/12)*(1-ease((ages[3]-10)/30)):0;
    fighter(ctx,card,sample.frame-1,342,-card.c.offsetY,false,light,power);
    if(sample.charge)inferno.chargeLight(ctx,342,350+card.c.offsetY,sample.charge,16,2,
      {im:card.im,region:card.c.cells[0],ratio:card.ratio,x:342,y:card.c.offsetY});
    if(target)fighter(ctx,i<0?idle:fall,index,x,lift,true,light,power*.85);
    if(fire)ages.forEach((a,j)=>eruption(ctx,j,a+lead,true));
    if(target&&i>=0){
      if(age<17)hurtFx.impact(ctx,positions[i],[445,345,300,215][i],age/17,mode,.96,-1,.54);
      if(i===3&&age>=landing&&age<landing+13){
        ctx.save();ctx.translate(x-360,0);
        hurtFx.landing(ctx,(age-landing)/13,mode);ctx.restore();
      }
    }
    ctx.restore();
  }
  function eruption(ctx,i,age,front){
    if(age< -10||age>48)return;
    const x=positions[i],last=i===3;
    const life=last?37:29;
    const power=ease((age+10)/10)*(1-ease((age-10)/life));
    const h=(460+i*112)*(1-(1-clamp(age/7))**3);
    const flash=(1-clamp(age/9))**2;
    const fracture=ease((age-life*.53)/(life*.47));
    if(!front){
      ctx.save();
      ctx.translate(x,floor);ctx.scale(1,.19);
      glow(ctx,0,0,290+flash*130,power);
      ctx.restore();
      glow(ctx,x,floor-h*.42,215+h*.39,power*.85);
      if(h>0&&fracture<1){
        purification.plume(ctx,x,floor,380+i*53+flash*220,h,age/60+i*2.7,flash,fracture);
      }
    }else if(age>=0){
      glow(ctx,x,floor-95,335,flash*.82);
      if(age<life){
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        purification.plume(ctx,x+28,floor,250+flash*180,h*.38,age/51+i,flash,fracture);
        ctx.restore();
      }
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<110;j++){
        const f=(age-rand(j+17)*13)/33;
        if(f<=0||f>=1)continue;
        const dx=(rand(j)-.5)*(110+520*f);
        const dy=f*(240+rand(j+8)*1150)-f*f*580;
        if(dy<0)continue;
        ctx.globalAlpha=(1-f)*.94;
        ctx.strokeStyle=j%3?'#ff7019':'#ffe6a3';
        ctx.lineWidth=1+rand(j+45)*4;
        ctx.beginPath();ctx.moveTo(x+dx,floor-dy);
        ctx.lineTo(x+dx*.94,floor-dy+11-13*f);ctx.stroke();
      }
      ctx.restore();
    }
  }
  return {draw,load,cueTime,lead,landing,fissureStart};
})();
