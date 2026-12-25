const inferno=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  function load(c,small,refresh){
    return [c.second,'Slave/Trimmed/HurtMedium','Slave/Trimmed/HeavyKnockback'].map((file,i)=>{
      const clip=clips.find(v=>v.file===file);
      const im=new Image(),preview=small||i>0;
      im.onload=refresh;
      im.src=(preview?'assets/previews/'+file.replace('/Trimmed/','/'):'../'+file)+'.png';
      return {im,c:clip,ratio:preview?1/3:1};
    });
  }
  function sprite(ctx,asset,index,x,y,left){
    if(!asset.im.naturalWidth)return;
    ctx.save();
    ctx.translate(x,y);
    if(left)ctx.scale(-1,1);
    ctx.drawImage(asset.im,...asset.c.cells[index].map(v=>v*(asset.ratio||1)),-384,0,768,768);
    ctx.restore();
  }
  function glow(ctx,x,y,r,p){
    if(p<=0)return;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=clamp(p);
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffb642');
    g.addColorStop(.33,'#f6400a99');
    g.addColorStop(1,'#da190000');
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.restore();
  }
  function embers(ctx,x,y,r,t,strength,blast=false){
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<94;i++){
      const a=i*2.4,f=(Math.abs(Math.sin(i*37.17)*43758.54)+t*.023)%1;
      const d=blast?r*(.4+.6*f):r*(1-f*.63);
      const dx=d*Math.cos(a),dy=d*Math.sin(a)-f*62;
      ctx.globalAlpha=clamp(strength)*(1-f);
      ctx.strokeStyle=i%3?'#ff5112':'#ffce60';
      ctx.lineWidth=2+i%4;
      ctx.beginPath();
      ctx.moveTo(x+dx,y+dy);
      ctx.lineTo(x+dx*(blast ? .78 : .95),y+dy*(blast ? .78 : .95)+4);
      ctx.stroke();
    }
    ctx.restore();
  }
  function draw(ctx,card,sample,target,mode,smoke,fire){
    const {c,assets,track}=card;
    const [cast,hurt,fall]=assets;
    const {frame,time}=sample;
    const entry=track.frames[sample.index];
    const t=frame-1+clamp((time*.06-entry.at_tick)/entry.duration_ticks);
    const hits=track.hits||[];
    const tick=time*.06;
    const count=hits.filter(h=>tick+1e-8>=h.at_tick).length;
    const age=count?Math.max(0,tick-hits[count-1].at_tick):Infinity;
    const final=count===5;
    const flight=final?clamp((age-2)/28):0;
    const freeze=ease(t/3)*(1-ease((t-14)/9));
    const cross=ease((t-24)/19),x=332+868*cross;
    const veil=ease((t-21)/8)*(1-ease((t-40)/7));
    const p=clamp((t-8)/55);
    const recoil=target&&count?Math.sin(clamp(age/6)*Math.PI)*24:0;
    const victim=775-recoil-354*(1-(1-flight)**2);
    ctx.save();
    ctx.fillStyle='rgba(8,3,10,'+(.78*freeze+.39*ease((t-16)/8)*(1-ease((t-98)/27)))+')';
    ctx.fillRect(0,0,1536,768);
    if(fire&&freeze){
      glow(ctx,340,355,384,freeze);
      embers(ctx,340,355,354,t,freeze);
      ctx.save();
      ctx.translate(340,355);
      ctx.scale(1,.25);
      ctx.lineWidth=7;
      ctx.strokeStyle='rgba(255,172,80,'+freeze+')';
      ctx.beginPath();ctx.arc(0,0,310-235*ease(t/17),0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
    if(smoke&&p>0&&p<1)spectralMarch.smoke(ctx,p,false,true);
    if(target){
      const index=final?Math.min(46,5+Math.round(flight*41)):count?3+Math.min(6,Math.floor(age)):0;
      sprite(ctx,final?fall:hurt,index,victim,-160*flight*(1-flight),true);
    }
    ctx.save();
    ctx.globalAlpha=smoke?1-veil:1;
    const index=c.sequence[frame-1];
    sprite(ctx,frame<=c.split?card:cast,frame<=c.split?frame-1:index,x,0,frame>c.turn);
    ctx.restore();
    if(smoke&&p>0&&p<1){
      spectralMarch.smoke(ctx,p,true,true);
      if(veil){
        ctx.save();
        embers(ctx,x,330,225,t,veil);
        const eyes=veil*(target?ease((Math.abs(x-victim)-95)/95):1);
        ctx.globalAlpha=eyes;
        for(const sign of [-1,1]){
          const eye=x+sign*17;
          glow(ctx,eye,274,49,eyes);
          ctx.fillStyle='#ff3216';
          ctx.beginPath();ctx.ellipse(eye,274,14,5,-sign*.3,0,Math.PI*2);ctx.fill();
          ctx.fillStyle='#fff4a8';ctx.fillRect(eye-5,272,10,3);
        }
        ctx.restore();
      }
    }
    const charge=ease((t-48)/19);
    const burst=final?clamp(age/17):0;
    if(fire&&charge&&burst<1&&t<119){
      const [,px,py]=purification.palms.findLast(k=>k[0]<=index+1);
      const land=ease((t-67)/3);
      const bx=(x+384-px)*(1-land)+848*land;
      const by=py*(1-land)+321*land;
      const pulse=count?1-clamp(age/6):0;
      const r=charge*(119+34*pulse+Math.sin(t*1.2)*6);
      glow(ctx,bx,by,r*(2.5+burst),.9*(1-burst));
      purification.sphere(ctx,bx,by,r,time/1000,burst);
      embers(ctx,bx,by,r*(1.9+burst*2),t,charge*(1-burst),final);
    }
    if(target&&hurt.im.naturalWidth&&mode){
      for(const [i,h] of hits.entries()){
        hurtFx.impact(ctx,749,309+(i%2)*37,(tick-h.at_tick)/(i===4?21:10),mode,i===4?1.38:.72,1,.28);
      }
      if(final&&flight>.7&&flight<1){
        ctx.save();ctx.translate(victim-360,0);
        hurtFx.landing(ctx,(flight-.7)/.3,mode);ctx.restore();
      }
    }
    ctx.restore();
  }
  function chargeLevel(frame,release){
    return ease((frame-1)/3)*(1-ease((frame-release+4)/6));
  }
  function chargeLight(g,x,y,frame,release){
    const power=chargeLevel(frame,release);
    if(!power)return;
    const p=ease((frame-1)/(release-2));
    glow(g,x,y,350,.76*power);
    embers(g,x,y,320,frame,power);
    g.save();
    g.translate(x,y);
    g.globalCompositeOperation='lighter';
    g.globalAlpha=power;
    for(let i=0;i<24;i++){
      const a=i*2.4+frame*.025,r=(1-p)*(160+90*Math.sin(i*17))+24;
      g.strokeStyle=i%3?'#ff9b43':'#fff4c9';
      g.lineWidth=2+i%3;
      g.beginPath();
      g.moveTo(Math.cos(a)*r,Math.sin(a)*r);
      g.lineTo(Math.cos(a)*(r+58),Math.sin(a)*(r+58));
      g.stroke();
    }
    glow(g,0,0,64+96*p,power);
    g.restore();
  }
  // Negative playback time belongs to the charge, outside the editable move.
  const chargeStart=-500;
  function superSample(track,ms){
    const sample=timing.sample(track,Math.max(0,ms));
    sample.charge=ms<0?1+15*(1-ms/chargeStart):0;
    return sample;
  }
  return {draw,load,sprite,glow,embers,chargeLevel,chargeLight,chargeStart,superSample};
})();
