const hellsBreath=(()=>{
  function load(card){
    card.assets=['Jump','AirHurt','Idle'].map(move=>{
      const im=new Image();
      im.onload=()=>{card.shown=-1};
      im.src='assets/previews/KKK/'+move+'.png';
      return {im,cells:clips.find(c=>c.name==='KKK'&&c.move===move).cells};
    });
  }
  function sounds(context,buffers){
    for(const n of [2,3,5]){
      const key='jet-'+n;
      if(buffers.has(key))continue;
      const b=context.createBuffer(1,Math.ceil(context.sampleRate*(.38+(n-1)*.1)),context.sampleRate);
      const a=b.getChannelData(0);
      let seed=123,low=0;
      for(let i=0;i<a.length;i++){
        const t=i/context.sampleRate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        low+=(noise-low)*.094;
        const ignition=(noise+Math.sin(740*t))*Math.exp(-55*t);
        const roar=(low*2.7+.17*noise)*(.83+.17*Math.sin(63*t));
        a[i]=Math.tanh(ignition+roar)*Math.min(1,(a.length-i)/context.sampleRate*5);
      }
      buffers.set(key,b);
    }
  }
  const cues=c=>[[track=>track.impactMs==null?null:Math.max(0,track.impactMs-50),
    'jet-'+c.jet.count,.8,1,'fire',false]];
  function glow(ctx,x,y,r,color){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'#ff440000');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function flame(ctx,t,length){
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    glow(ctx,0,0,185,'#ff811ea0');
    glow(ctx,length*.7,0,215,'#ff410070');
    ctx.restore();
    // Nested tongues, sampled by time so frame stepping reproduces the same jet.
    for(const [color,width,reach] of [['#db270ade',1,1],['#ff7400',.79,.93],['#ffdc35',.53,.81],['#fffbd9',.28,.65]]){
      ctx.fillStyle=color;
      ctx.beginPath();
      for(const sign of [-1,1])for(let i=0;i<=48;i++){
        const u=sign<0?i/48:1-i/48;
        const wave=1+.22*Math.sin(31*u-t*.88+sign)+.16*Math.sin(57*u-t*1.6+width);
        const radius=(11+u*112)*Math.min(1,(1-u)*3.3)*wave*width;
        ctx.lineTo(length*u*reach,sign*radius+13*u*Math.sin(12*u-t*.7));
      }
      ctx.fill();
    }
    for(let i=0;i<38;i++){
      const u=(t/14+i*.618)%1;
      ctx.fillStyle=i%2?'#ff9023':'#fff496';
      ctx.fillRect(length*u*1.1,Math.sin(i*81)*(28+110*u),5+17*u,4);
    }
  }
  const clamp=x=>Math.max(0,Math.min(1,x));
  function opponent(ctx,card,t,end,x,y,mode,fire){
    const jump=clamp(1+t/card.track.impactTick);
    const fall=clamp((t-end)/Math.max(1,card.track.ticks-card.track.impactTick-end-2));
    const px=x+490*(1-jump)+425*fall;
    const py=335+(y-335)*jump*(2-jump)+(335-y)*fall*fall-195*fall*(1-fall);
    const {im,cells}=card.assets[t<0?0:fall===1?2:1];
    const age=t<0?0:t%6;
    const progress=t<0?jump*.49:fall===1?0:.18+.12*age/6+.65*fall;
    ctx.save();
    ctx.translate(px,py);ctx.scale(-1,1);
    ctx.drawImage(im,...cells[Math.floor(progress*cells.length)].map(n=>n/3),-384,-335,768,768);
    ctx.restore();
    if(t>=0&&t<end+6){
      if(fire){
        ctx.save();ctx.globalCompositeOperation='lighter';
        glow(ctx,px,py,198,'#ff6300b0');
        for(let i=0;i<14;i++){
          const u=(t/10+i*.618)%1;
          glow(ctx,px+106*Math.sin(i*7),py+90-265*u,53*(1-u),'#ffb126');
        }
        ctx.restore();
      }
      hurtFx.impact(ctx,px-43,py,age/6,mode);
    }
  }
  function draw(ctx,card,region,sample,target,mode,fire,smoke){
    const {jet}=card.c,track=card.track;
    const tick=sample.time*.06+1e-7;
    const t=tick-(track.impactTick??Infinity);
    const end=(track.hits?.at(-1)?.at_tick??0)-(track.impactTick??0);
    const aim=clamp(Math.min((t+8)/5,(end+10-t)/6));
    const tilt=jet.tilt*Math.PI/180,angle=jet.angle*Math.PI/180;
    const [mx,my]=jet.muzzle;
    const x=410+(mx-410)*Math.cos(tilt)+(my-407)*Math.sin(tilt);
    const y=407-(mx-410)*Math.sin(tilt)+(my-407)*Math.cos(tilt);
    const kick=jet.count===5?44*clamp((t+3)/9)*clamp((end+18-t)/14):0;
    const scale=jet.count===2?.75:jet.count===3?.64:.56;
    ctx.save();
    ctx.translate(768-scale*(jet.count===5?675:790),703-617*scale);
    ctx.scale(scale,scale);
    ctx.save();ctx.translate(-kick,0);
    if(tilt*aim){
      const [sx,sy,w,h]=region;
      const split=401/768;
      ctx.drawImage(card.im,sx,sy+h*split,w,h*(1-split),0,401,768,367);
      ctx.translate(410,407);ctx.rotate(-tilt*aim);ctx.translate(-410,-407);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(768,0);ctx.lineTo(768,367);
      ctx.quadraticCurveTo(410,537,0,367);ctx.closePath();ctx.clip();
    }
    ctx.drawImage(card.im,...region,0,0,768,768);
    ctx.restore();
    if(target&&track.impactTick!=null)opponent(ctx,card,t,end,x+305*Math.cos(angle)+60,y-305*Math.sin(angle),mode,fire);
    if(t>=-3&&t<end+20){
      ctx.translate(x-kick,y);
      if(smoke)for(let i=0;i<16;i++){
        const u=(t+3-i*(end+3)/16)/18;
        if(u<0||u>=1)continue;
        const r=24+55*u;
        const dx=(45+180*u)*Math.cos(angle)+Math.sin(i*7)*35;
        const dy=-(45+180*u)*Math.sin(angle)-u*110;
        ctx.globalAlpha=.6*(1-u);
        glow(ctx,dx,dy,r,'#201e27');
      }
      ctx.globalAlpha=1;
      if(fire&&t<end+5){
        glow(ctx,-120,110,260,'#ff721d66');
        ctx.rotate(-angle);
        flame(ctx,t+3,(463+22*Math.sin(t))*clamp(Math.min((t+3)/3,(end+5-t)/4)));
      }
    }
    ctx.restore();
  }
  return {draw,load,sounds,cues};
})();
