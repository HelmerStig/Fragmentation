const finalWarning=(()=>{
  // Original arcade foley, built once in the demo's existing audio context.
  function sounds(context,buffers){
    if(buffers.has('warning-shot'))return;
    for(const [name,length] of [['shot',.56],['draw',.19],['brass',.26]]){
      const buffer=context.createBuffer(1,Math.ceil(length*context.sampleRate),context.sampleRate);
      const samples=buffer.getChannelData(0);
      let seed=812,low=0;
      for(let i=0;i<samples.length;i++){
        const t=i/context.sampleRate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        low+=(noise-low)*.22;
        let value=0;
        if(name==='shot'){
          value=1.6*noise*Math.exp(-105*t)+1.3*low*Math.exp(-14*t)
            +.74*Math.sin(2*Math.PI*(84*t+2.6*(1-Math.exp(-95*t))))*Math.exp(-29*t);
          if(t>.082)value+=.27*low*Math.exp(-9*(t-.082));
        }else if(name==='brass'){
          for(const delay of [0,.088,.145]){
            const u=t-delay;
            if(u>=0)value+=(Math.sin(21140*u)+.5*Math.sin(31821*u))*Math.exp(-56*u-12*delay);
          }
        }else{
          value=low*Math.sin(Math.PI*t/length)*.76;
          if(t>.095)value+=(noise+.34*Math.sin(12403*t))*Math.exp(-94*(t-.095));
        }
        samples[i]=Math.tanh(value)*Math.min(1,(samples.length-i)/240);
      }
      buffers.set('warning-'+name,buffer);
    }
  }
  function cues(c){
    const events=[[()=>0,'warning-draw',.45,1,'air',false]];
    for(let i=0;i<c.shots.length;i++){
      const at=delay=>track=>{
        const hit=track.hits?.[i];
        return hit?hit.at_tick*1000/60+delay:null;
      };
      events.push([at(0),'warning-shot',.88,i?1.05:1,'air',false],
        [at(46),'punch-heavy',.48,.96,'air',true],
        [at(420),'warning-brass',.2,i?1.12:1,'air',false]);
    }
    return events;
  }
  function load(card,moves=['Idle',card.c.attack.onHit]){
    card.assets=moves.map(move=>{
      const clip=clips.find(c=>c.name==='KKK'&&c.move===move);
      const im=new Image();
      im.onload=()=>{card.shown=-1};
      im.src='assets/previews/KKK/'+move+'.png';
      return {im,cells:clip.cells};
    });
  }
  // All effects use ticks relative to the shot so seeking is deterministic.
  function discharge(ctx,t,fire,smoke,target,mx=670,my=216,range=406){
    ctx.save();
    ctx.translate(mx,my);
    if(fire&&t<3){
      ctx.save();
      ctx.shadowColor='#ff6a09';ctx.shadowBlur=22;
      ctx.fillStyle='#ffbe30';
      ctx.beginPath();ctx.moveTo(0,0);
      for(const [x,y] of [[48,-14],[33,-55],[67,-22],[135,-38],[88,-6],[163,0],[83,10],[115,42],[61,21],[38,54],[42,13]])ctx.lineTo(x,y);
      ctx.fill();
      ctx.fillStyle='#fffde3';
      ctx.fillRect(0,-2,target?range:1536-mx,4);
      ctx.beginPath();ctx.ellipse(45,0,45,13,0,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    if(smoke&&t<25){
      for(let i=0;i<6;i++){
        const u=(t-i*.7)/22;
        if(u<0||u>=1)continue;
        const x=17+u*(87+i*7)+9*Math.sin(i+u*7),y=-u*(95-i*8);
        const g=ctx.createRadialGradient(x,y,0,x,y,10+32*u);
        g.addColorStop(0,'rgba(215,228,249,'+(.42*(1-u))+')');
        g.addColorStop(1,'rgba(193,204,217,0)');
        ctx.fillStyle=g;ctx.fillRect(x-45,y-45,90,90);
      }
    }
    if(t<30){
      const bounce=Math.max(0,t-25);
      const floor=610-my;
      const y=t<25?-15*t+(floor+375)/625*t*t:floor-9*bounce+1.14*bounce*bounce;
      ctx.translate(-96-6*t,y);ctx.rotate(t*.61);
      ctx.globalAlpha=Math.min(1,(30-t)/4);
      ctx.fillStyle='#a35a19';ctx.fillRect(-9,-5,18,10);
      ctx.fillStyle='#ffdf86';ctx.fillRect(-9,-4,18,5);
      ctx.fillStyle='#fff4bc';ctx.fillRect(-8,-6,3,12);
    }
    ctx.restore();
  }
  function draw(ctx,card,region,sample,target,mode,fire,smoke){
    const tick=sample.time*.06;
    const ages=(card.track.hits||[]).map(h=>tick-h.at_tick+1e-7).filter(t=>t>=0);
    ctx.drawImage(card.im,...region,0,0,768,768);
    if(target)drawTarget(ctx,card,tick,ages,mode,216);
    for(const t of ages)discharge(ctx,t,fire,smoke,target);
  }
  function drawTarget(ctx,card,tick,ages,mode,y){
      const age=ages.at(-1)??Infinity;
      const hurt=age<28;
      const {im,cells}=card.assets[hurt?1:0];
      const index=hurt?Math.floor(8+age*(cells.length-8)/28):Math.floor(tick*.5)%cells.length;
      const force=card.c.move==='FinalWarning'?18:42;
      ctx.save();
      ctx.translate(1536+(hurt?force*Math.sin(Math.PI*Math.sqrt(age/28)):0),0);
      ctx.scale(-1,1);
      ctx.drawImage(im,...cells[index].map(n=>n/3),0,0,768,768);
      ctx.restore();
      if(hurt)hurtFx.impact(ctx,1080,y,age/12,mode);
  }
  return {sounds,cues,load,draw,drawTarget,discharge};
})();
