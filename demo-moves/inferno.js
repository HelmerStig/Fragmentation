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
    const freeze=chargeLevel(sample.charge||0,16);
    const cross=ease((t-24)/19),x=332+868*cross;
    const veil=ease((t-21)/8)*(1-ease((t-40)/7));
    const p=clamp((t-8)/55);
    const recoil=target&&count?Math.sin(clamp(age/6)*Math.PI)*24:0;
    const victim=775-recoil-354*(1-(1-flight)**2);
    ctx.save();
    ctx.fillStyle='rgba(8,3,10,'+(.78*freeze+.39*ease((t-16)/8)*(1-ease((t-98)/27)))+')';
    ctx.fillRect(0,0,1536,768);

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
    if(sample.charge)chargeLight(ctx,x,345,sample.charge,16,1,{im:card.im,region:c.cells[0],ratio:card.ratio,x});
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
  // Scale the reference's three phases to the shared pre-roll.
  const progress=(frame,release=16)=>clamp((frame-1)/(release-1));
  function chargeLevel(frame,release){
    const p=progress(frame,release);
    return ease(p*9)*(1-ease(3*p-2));
  }
  function chargeZoom(frame){
    const p=progress(frame);
    return 1+.06*ease((p-.11)/.44)*(1-ease(3*p-2));
  }
  const mask=document.createElement('canvas'),rim=document.createElement('canvas');
  mask.width=mask.height=rim.width=rim.height=384;
  const ink=mask.getContext('2d'),edge=rim.getContext('2d');
  function outline(g,actor,p,tint,level){
    const {im,region,x,y=0,ratio=1}=actor;
    if(!im?.naturalWidth)return;
    const pulse=.5+.5*Math.sin(p*29);
    const reach=level===1?2+1.5*pulse:4+1.5*pulse;
    ink.clearRect(0,0,384,384);
    ink.drawImage(im,...region.map(v=>v*ratio),0,0,384,384);
    ink.globalCompositeOperation='source-in';
    ink.fillStyle=tint;
    ink.fillRect(0,0,384,384);
    ink.globalCompositeOperation='source-over';
    edge.clearRect(0,0,384,384);
    for(const scale of [2.4,1]){
      edge.globalAlpha=scale===1?1:.13;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        edge.drawImage(mask,Math.cos(a)*reach*scale,Math.sin(a)*reach*scale);
      }
    }
    edge.globalCompositeOperation='destination-out';
    edge.drawImage(mask,0,0);
    edge.globalCompositeOperation='source-over';
    const fade=1-ease(3*p-2);
    g.globalAlpha=fade*(.68+.32*pulse);
    g.drawImage(rim,x-384,y,768,768);
    const flash=1-ease((p-.025)/.14);
    ink.globalCompositeOperation='source-in';
    ink.fillStyle='#fff';ink.fillRect(0,0,384,384);
    ink.globalCompositeOperation='source-over';
    g.globalAlpha=fade*(flash+.23*ease((p-.42)/.13)*(1-ease((p-.55)/.16)));
    g.drawImage(mask,x-384,y,768,768);
  }
  function chargeLight(g,x,y,frame,release,level=3,actor){
    const p=progress(frame,release),t=clamp(3*p-2);
    const tint=['','#65eeff','#ffcf42','#ffb46a'][level];
    g.save();
    if(actor)outline(g,actor,p,tint,level);
    g.translate(x,y);
    g.globalCompositeOperation='lighter';
    const line=(a,b,width,color,alpha)=>{
      g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=width;
      g.beginPath();g.moveTo(a,0);g.lineTo(b,0);g.stroke();
    };
    if(p>=2/9&&p<2/3){
      const u=(p-2/9)*2.25;
      g.save();
      for(let j=0;j<52;j++){
        const d=45+(1-u)*(380+j*73%820),end=d+40+j*31%180;
        line(d,end,9,tint,.22*u);
        line(d,end,1+j%3,tint,Math.min(1,u*2));
        g.rotate(2.39996);
      }
      g.restore();
    }
    const strength=ease((p-4/9)*9)*(1-t);
    if(strength>0){
      const r=85+375*(1-(1-t)**2);
      const glow=g.createRadialGradient(0,0,0,0,0,165);
      glow.addColorStop(0,'#fff');glow.addColorStop(.3,tint);glow.addColorStop(1,tint+'00');
      g.globalAlpha=.6*strength;g.fillStyle=glow;g.fillRect(-165,-165,330,330);
      g.beginPath();g.arc(0,0,r,0,Math.PI*2);
      g.globalAlpha=.24*strength;g.lineWidth=18;g.strokeStyle=tint;g.stroke();
      g.globalAlpha=strength;g.lineWidth=3;g.strokeStyle='#fff';g.stroke();
      if(t>0)for(let j=0;j<42;j++){
        const tip=90+t*(220+j*53%430),tail=tip-28-j*19%65;
        if(level>1){
          const w=3+j%6;
          g.fillStyle=level===2?'#ff8023':'#ff5020';
          g.beginPath();g.moveTo(tip,0);g.lineTo(tail,w);g.lineTo(tail,-w);g.fill();
        }
        line(tail,tip,3,level===3?'#fff':tint,strength);
        g.rotate(2.39996);
      }
    }
    g.restore();
  }
  // Negative playback time belongs to the charge, outside the editable move.
  const chargeStart=-500;
  function superSample(track,ms){
    const sample=timing.sample(track,Math.max(0,ms));
    sample.charge=ms<0?1+15*(1-ms/chargeStart):0;
    return sample;
  }
  return {draw,load,sprite,glow,embers,chargeLevel,chargeZoom,chargeLight,chargeStart,superSample};
})();
