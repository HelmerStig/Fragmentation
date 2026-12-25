const ironCyclone=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const jump=clips.find(c=>c.name==='KKK'&&c.move==='JumpForward');
  const fall=clips.find(c=>c.name==='KKK'&&c.move==='AirHurt');
  const sheets=new Map();
  function load(refresh){
    for(const c of [jump,fall]){
      if(!sheets.has(c)){
        const im=new Image();
        im.src='assets/previews/'+c.file.replace('/Trimmed/','/')+'.png';
        sheets.set(c,im);
      }
      const im=sheets.get(c);
      if(!im.complete)im.addEventListener('load',refresh,{once:true});
    }
  }
  const landing=.775;
  const landingTime=t=>t.impactMs==null?Infinity:t.impactMs+(t.ms-t.impactMs)*landing;
  function opponent(ctx,time,hit,ms,mode){
    const before=time<hit;
    const clip=before?jump:fall;
    const img=sheets.get(clip);
    if(!img?.naturalWidth)return;
    const p=before?time/hit:clamp((time-hit)/(ms-hit));
    const flight=clamp((p-.045)/(landing-.045));
    const launch=clamp((p-.23)/.77);
    const settle=clamp((p-landing)/(1-landing));
    const frame=before?Math.round(17*p):Math.round(30*flight+10*settle);
    const center=before?1450-450*launch:1000+430*(1-(1-flight)**2);
    const height=before?322*launch*(2-launch):322*(1-flight*flight)+48*Math.sin(flight*Math.PI);
    ctx.save();
    ctx.translate(center+384,-height);
    ctx.scale(-1,1);
    ctx.drawImage(img,...clip.cells[frame].map(n=>n/3),0,0,768,768);
    ctx.restore();
    if(!before && mode && p>=landing){
      ctx.save();
      ctx.translate(1430-360,0);
      hurtFx.landing(ctx,settle,mode);
      ctx.restore();
    }
  }
  const rand=i=>Math.abs(Math.sin(i*37.17+19.31)*43758.54)%1;
  const grit=Array.from({length:192},(_,i)=>({
    start:rand(i),speed:1.55+rand(i+47)*1.25,angle:rand(i+93)*Math.PI*2,
    radius:.68+rand(i+19)*.44,size:1.2+rand(i+84)*3.6
  }));
  const haze=document.createElement('canvas');
  haze.width=haze.height=96;
  const brush=haze.getContext('2d');
  const mist=brush.createRadialGradient(48,48,0,48,48,48);
  mist.addColorStop(0,'#e5e3d8');
  mist.addColorStop(.48,'#c1c6cd70');
  mist.addColorStop(1,'#c1c6cd00');
  brush.fillStyle=mist;
  brush.fillRect(0,0,96,96);
  function vortex(ctx,time,frame,front){
    const power=ease((frame-3)/6)*(1-ease((frame-40)/10));
    if(!power)return;
    ctx.save();
    ctx.translate(585,616);
    ctx.lineCap='round';
    const spin=time*.016;
    for(const [i,g] of grit.entries()){
      const f=(g.start+time*.001*g.speed)%1;
      const a=g.angle+spin+f*2.7;
      const z=Math.sin(a);
      if((z>=0)!==front)continue;
      const radius=g.radius*(125+265*f*f+80*(1-f)**8);
      const x=Math.cos(a)*radius,y=-f*716+z*radius*.16;
      const alpha=power*clamp(f*20)*clamp((1-f)*6);
      if(i%3===0 || f<.13){
        ctx.globalAlpha=alpha*(front ? .065 : .13);
        const w=60+g.size*12;
        ctx.drawImage(haze,x-w,y-w*.42,w*2,w*.84);
      }
      ctx.globalAlpha=alpha*.52;
      ctx.strokeStyle=i%4?'#dceafa':'#e0aa68';
      ctx.lineWidth=g.size*.43;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+z*g.size*(1+f*3),y+g.size*1.6);
      ctx.stroke();
    }
    // Split each spiral at the fighter's plane for depth.
    for(let i=0;i<13;i++){
      const top=i>=7;
      const start=spin*(top?1.26:1)+i*2.4;
      const base=top?430+(i-7)*41:30+i*61;
      let prevX,prevY;
      for(let j=0;j<=32;j++){
        const u=j/32,a=start+u*3.1;
        const h=base+u*(top?64:122);
        const radius=top?310+(i-7)*21:127+235*(h/640)**2;
        const x=radius*Math.cos(a),y=-h+radius*.18*Math.sin(a)-.045*x;
        const x0=prevX,y0=prevY;
        prevX=x;prevY=y;
        if(!j||(Math.sin(a)>=0)!==front)continue;
        const strength=power*Math.sin(u*Math.PI)*(top?1:.48);
        ctx.beginPath();
        ctx.moveTo(x0,y0);
        ctx.lineTo(x,y);
        ctx.strokeStyle='#bee1fa';
        ctx.lineCap='butt';
        ctx.globalAlpha=strength*.04;
        ctx.lineWidth=top?18:12;
        ctx.stroke();
        ctx.lineCap='round';
        ctx.globalAlpha=strength*.24;
        ctx.lineWidth=top?3:1.5;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function trails(ctx,time,frame){
    const strength=ease((frame-5)/4)*(1-ease((frame-39)/4));
    if(!strength)return;
    ctx.save();
    ctx.translate(585,88);
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    for(let i=0;i<8;i++){
      const a=time*.021+i*Math.PI/4;
      ctx.strokeStyle=i%2?'#bbd2ea':'#ffc383';
      for(let j=0;j<6;j++){
        const start=a+j*.12;
        ctx.globalAlpha=strength*(j+1)*.036;
        ctx.lineWidth=1+j*.68;
        ctx.beginPath();
        ctx.ellipse(0,0,323+i%4*13,57+i%4*8,0,start,start+.12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function draw(ctx,im,source,sample,track,showTarget,mode){
    const {time}=sample;
    const hit=track.impactMs;
    ctx.save();
    ctx.scale(.8,.8);
    ctx.translate(0,260);
    if(showTarget && hit!=null)opponent(ctx,time,hit,track.ms,mode);
    vortex(ctx,time,sample.frame,false);
    ctx.drawImage(im,...source,200,0,768,768);
    vortex(ctx,time,sample.frame,true);
    trails(ctx,time,sample.frame);
    if(showTarget && hit!=null && sheets.get(fall)?.naturalWidth){
      hurtFx.impact(ctx,925,108,(time-hit)/350,mode,1.08,-1,.45);
    }
    ctx.restore();
  }
  return {draw,load,vortex,trails,landingTime};
})();
