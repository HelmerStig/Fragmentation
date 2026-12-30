const toxicCurtain=(()=>{
  function sounds(context,buffers){
    if(buffers.has('curtain'))return;
    const b=context.createBuffer(1,Math.ceil(context.sampleRate*1.35),context.sampleRate);
    const a=b.getChannelData(0);
    let seed=471,prev=0;
    for(let i=0;i<a.length;i++){
      const t=i/context.sampleRate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const n=seed/2147483648-1;
      const clang=(Math.sin(t*5301)+.6*Math.sin(t*8630))*Math.exp(-32*t);
      a[i]=.38*clang+.29*(n-prev*.66)*Math.exp(-2*t)*Math.min(1,t*55)*(1-t/1.35);
      prev=n;
    }
    buffers.set('curtain',b);
  }
  const at=(track,frame)=>track.frames.find(f=>f.frame===frame)?.at_tick;
  function cues(c){
    return [[track=>{
      const t=at(track,c.cloud.land);
      return t==null?null:t*1000/60;
    },'curtain',.86,c.cloud.rate,'air',false]];
  }
  function mist(ctx,x,age,size,fade){
    ctx.save();
    ctx.translate(x,616);
    ctx.scale(size,size);
    ctx.globalAlpha=fade;
    function puff(x,y,r,core,rim){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,core);
      g.addColorStop(.64,rim);
      g.addColorStop(1,'#08dd5400');
      ctx.fillStyle=g;
      ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    ctx.save();ctx.scale(1,.12);
    puff(0,0,240,'#c7ff63ee','#52ff0077');
    ctx.restore();
    for(let i=0;i<38;i++){
      const u=(age/28+i*.381966)%1;
      const dx=118*Math.sin(i*17)+32*Math.sin(i+u*7)-52*u;
      const dy=-22-u*(115+64*Math.cos(i*13));
      ctx.globalAlpha=fade*(1-u*u);
      puff(dx,dy,43+u*62,i%3?'#7cf924ce':'#076c46eb','#23d94970');
    }
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<26;i++){
      const u=(age/22+i*.618)%1;
      ctx.globalAlpha=fade*(1-u);
      const dx=Math.cos(i*9+u)*156;
      if(i<10)puff(dx*.76,-28-u*74,53,'#bfef32bc','#53ad102c');
      ctx.fillStyle='#dcff63';
      ctx.fillRect(dx,-22-u*228,3,5);
    }
    ctx.restore();
  }
  function load(card){
    const im=card.can=new Image();
    im.onload=()=>{card.shown=-1};
    card.assets.push({im});
    im.src='assets/toxic-can.png';
  }
  function capsule(ctx,im,x,y,angle,remaining=1){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.shadowColor='#adff42';
    ctx.shadowBlur=6;
    ctx.drawImage(im,0,0,im.width*remaining,im.height,-50,-69,100*remaining,138);
    ctx.restore();
  }
  function dissolve(ctx,x,y,t){
    // Stagger the sparks along the rising edge, independently of playback speed.
    ctx.save();
    ctx.shadowColor='#65ff17';
    ctx.shadowBlur=7;
    for(let i=0;i<96;i++){
      const row=Math.floor(i/12);
      const u=(t-row)/(9+i%7);
      if(u<0||u>=1)continue;
      const px=x+(i%12-5.5)*10+Math.sin(i*37+u*4)*(3+u*24);
      const py=y+32-row*9-u*(62+53*Math.cos(i*13)**2);
      const side=(4+i%5)*(1-u*u);
      ctx.globalAlpha=1-u;
      ctx.fillStyle=['#baff29','#48ff72','#e1ff80'][i%3];
      ctx.fillRect(px,py,side,side);
    }
    ctx.restore();
  }
  // Hand anchors in the 768px atlas, starting with the raised fist.
  const hand=[[356,84],[332,73],[298,68],[281,68],[277,69],[325,73],[520,130]];
  function draw(ctx,card,region,sample,target,mode,smoke){
    const {track,c}=card,{land,size}=c.cloud;
    const tick=sample.time*.06+1e-7;
    const ages=(track.hits||[]).map(h=>tick-h.at_tick).filter(t=>t>=0);
    const grip=hand[sample.frame-8];
    // Hide the generated prop above the glove before drawing the capsule.
    const cut=grip?grip[1]+4:0;
    const [x,y,w,h]=region;
    ctx.drawImage(card.im,x,y+cut*h/768,w,h*(768-cut)/768,0,cut,768,768-cut);
    if(target)finalWarning.drawTarget(ctx,card,tick,ages,mode,443);
    if(grip)capsule(ctx,card.can,grip[0],Math.max(84,grip[1]),(sample.frame-11)*.09);
    const release=at(track,15),ground=at(track,land);
    if(ground==null||release==null||tick<release)return;
    const age=tick-ground;
    if(age<0){
      const u=(tick-release)/(ground-release);
      capsule(ctx,card.can,667+107*u,473+107*u*u,.27+u*u*(Math.PI/2-.27));
      return;
    }
    if(smoke&&track.impactTick!=null){
      const travel=Math.max(1,track.impactTick-ground);
      const center=774+306*Math.min(1,age/travel)+Math.max(0,age-travel)*4;
      const fade=Math.min(1,(age+1)/4,Math.max(0,(track.ticks-tick)/22));
      mist(ctx,center,age,size*Math.min(1,.24+age/10),fade);
    }
    // Keep the label visible in front of the first plume.
    const t=age-21;
    const px=774+Math.min(age,10)*3;
    const py=580-Math.max(0,age*(8-age)*1.6);
    if(t<8)capsule(ctx,card.can,px,py,Math.PI/2,1-Math.max(0,t)/8);
    if(t>=0&&t<22)dissolve(ctx,px,py,t);
  }
  return {load,draw,sounds,cues,capsule,dissolve,mist};
})();
