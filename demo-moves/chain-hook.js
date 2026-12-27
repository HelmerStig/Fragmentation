const chainHook=(()=>{
  const hurt=clips.find(c=>c.name==='KKK'&&c.move==='HurtMedium');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const fall=clips.find(c=>c.name==='KKK'&&c.move==='HeavyKnockback');
  let target,knockback;
  function load(refresh,combo=false){
    if(combo){
      if(!knockback){
        knockback=new Image();
        knockback.src='assets/previews/KKK/HeavyKnockback.png';
      }
      if(!knockback.complete)knockback.addEventListener('load',refresh,{once:true});
    }
    if(!target){
      target=new Image();
      target.src='assets/previews/KKK/HurtMedium.png';
    }
    if(!target.complete)target.addEventListener('load',refresh,{once:true});
  }
  function opponent(ctx,center,frame,flight=null){
    const airborne=flight!=null && knockback?.naturalWidth;
    const image=airborne?knockback:target;
    if(!image?.naturalWidth)return;
    const cell=airborne?fall.cells[Math.round(7+flight*36)]:hurt.cells[frame];
    ctx.save();
    ctx.translate(center+384,airborne?-142*4*flight*(1-flight):0);
    ctx.scale(-1,1);
    ctx.drawImage(image,...cell.map(n=>n/3),0,0,768,768);
    ctx.restore();
  }
  // Alternate broad and edge-on steel links along a sagging cable.
  function links(ctx,x,y,endX,endY,sag,wave){
    if(Math.hypot(endX-x,endY-y)<11)return;
    const count=Math.ceil(Math.hypot(endX-x,endY-y)/25);
    for(let i=0;i<count;i++){
      const u=(i+.5)/count;
      ctx.save();
      const dy=wave?(wave(u+.001)-wave(u-.001))*500:0;
      ctx.translate(x+(endX-x)*u,y+(endY-y)*u+4*u*(1-u)*sag+(wave?wave(u):0));
      ctx.rotate(Math.atan2(endY-y+4*sag*(1-2*u)+dy,endX-x));
      const side=i%2;
      const r=side?2:11;
      ctx.beginPath();
      ctx.roundRect(-17,-r,34,2*r,Math.min(r,8));
      ctx.strokeStyle='#170f16';
      ctx.lineWidth=10;
      ctx.stroke();
      const steel=ctx.createLinearGradient(0,-r-3,0,r+3);
      steel.addColorStop(0,'#97827a');
      steel.addColorStop(.38,'#4e4041');
      steel.addColorStop(.7,'#2d252b');
      steel.addColorStop(1,'#51454b');
      ctx.strokeStyle=steel;
      ctx.lineWidth=7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-13,-r);
      ctx.quadraticCurveTo(-11,-r-2,-7,-r-2);
      ctx.lineTo(7,-r-2);
      ctx.strokeStyle='#c2acad';
      ctx.lineWidth=1.6;
      ctx.stroke();
      ctx.restore();
    }
  }
  function sparks(ctx,x,y,p){
    if(p<0||p>=1)return;
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha=1-p;
    ctx.lineCap='round';
    for(let i=0;i<24;i++){
      const a=i*2.4,r=12+(1-(1-p)**2)*(45+i%7*10);
      ctx.rotate(a);
      ctx.strokeStyle=i%3?'#ff8b38':'#fff3be';
      ctx.lineWidth=2+i%4;
      ctx.beginPath();
      ctx.moveTo(r*.62,0);
      ctx.lineTo(r,0);
      ctx.stroke();
      ctx.rotate(-a);
    }
    ctx.restore();
  }
  // Height of the last visible link at the right edge, frames 11–32.
  const exits=[264,267,267,268,267,268,275,269,270,267,271,270,268,269,285,285,316,316,368,368,386,386];
  function draw(ctx,im,source,sample,track,showTarget,hitMode){
    const {frame,time}=sample;
    const hit=track.impactMs;
    const second=track.followUp;
    const strike=second?second.at_tick*1000/60:Infinity;
    const since=time-strike;
    const pause=second?(track.cfg.hold===second.frame?track.cfg.extra:0)*1000/60:0;
    const flight=since<pause?null:clamp((since-pause)/Math.max(1,(track.ms-strike-pause)*.88));
    // Keep the grab aligned with the original 42-frame hook during the combo.
    const hookEnd=second && track.frames.find(f=>f.frame===43);
    const duration=(hookEnd?hookEnd.at_tick*1000/60:track.ms)-hit;
    const age=hit==null?-1:(time-hit)/duration;
    const ticks=(time-hit)*.06;
    const pull=ease((ticks-6)/(.43*duration*.06-6));
    const close=second?ease((frame-28)/8):0;
    const center=1210-362*pull-106*close+(flight==null?0:431*(1-(1-flight)**2));
    const reaction=age<0?0:age<.12?7+Math.floor(age*65):15+Math.round(32*ease((age-.12)/.85));
    const wrap=showTarget && target?.naturalWidth && hit!=null && ticks>=0;
    const release=ease((frame-26)/6);
    const loose=1-ease(ticks/6);
    const y=exits[frame-11];
    const cut=wrap?([690,654,596,596,596,596,596,596,596,608,608,625,625,612,612][frame-16]||768):768;
    if(wrap && y!=null && release<1)
      links(ctx,center-74,386,center-74+177*ease(ticks/2),372,-16);
    if(wrap && y!=null){
      if(cut<768){
        const x=cut-6, h=Math.min(y,275);
        links(ctx,x,h,x+(center-74-x)*(1-release),386+(h-386)*release,18*loose+40*release);
      }
    }else if(y!=null){
      const launch=track.frames.find(f=>f.frame===11)?.at_tick*1000/60||0;
      const cast=hit==null?ease((frame-10)/6):ease((time-launch)/Math.max(1,hit-launch));
      const reach=cast*(1-release);
      const tip=767+(center-767-(showTarget?74:0))*reach;
      const level=y+(351+ease(age/.11)*36-y)*reach;
      links(ctx,761,y,tip,level,reach*(1-cast)*105+release*(1-release)*57);
    }
    // The hood occludes the incoming strand. Only the waist loop goes in front.
    const armBehind=showTarget && frame>=10 && frame<=32 && center-384<390/.74;
    if(showTarget && !armBehind)opponent(ctx,center,reaction,flight);
    const step=second?ease((frame-40)/(second.frame-40)):0;
    ctx.drawImage(im,source[0],source[1],source[2]*cut/768,source[3],step*108,0,cut,768);
    if(armBehind)opponent(ctx,center,reaction,flight);
    if(wrap && y!=null){
      const progress=ease((ticks-1)/5)*(1-release);
      links(ctx,center+103,372,center+103-177*progress,372+14*progress,progress*(15+22*loose));
    }
    if(showTarget && target?.naturalWidth && hitMode){
      if(hit!=null){
        const elapsed=time-hit;
        hurtFx.impact(ctx,1152,350,elapsed/280,hitMode,.76,-1);
        sparks(ctx,1152,350,elapsed/160);
      }
      if(second){
        hurtFx.impact(ctx,665,253,since/400,hitMode,1.12,-1,.53);
        sparks(ctx,665,253,since/190);
      }
    }
  }
  return {draw,load,links,exits};
})();
