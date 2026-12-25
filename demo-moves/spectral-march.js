const spectralMarch=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const rand=i=>Math.abs(Math.sin(73.53*i+7)*43758.55)%1;
  const grid=Float32Array.from({length:4096},(_,i)=>rand(i));
  function noise(x,y){
    const u=Math.floor(x),v=Math.floor(y);
    const a=smooth(x-u),b=smooth(y-v);
    const at=(i,j)=>grid[(i&63)+64*(j&63)];
    return (at(u,v)*(1-a)+at(u+1,v)*a)*(1-b)
      +(at(u,v+1)*(1-a)+at(u+1,v+1)*a)*b;
  }
  // Cache the turbulent density and lighting once, even in the roster view.
  function cloud(seed,shade=1){
    const canvas=document.createElement('canvas');
    const n=canvas.width=canvas.height=144;
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(n,n);
    for(let i=0;i<n*n;i++){
      const x=(i%n)*2/n-1,y=Math.floor(i/n)*2/n-1;
      const r=Math.hypot(x,y);
      const u=x*3+seed*8+noise(x*3,y*3),v=y*3+noise(y*4,x*4);
      const f=noise(u,v)*.56+noise(u*2,v*2)*.26+noise(u*5,v*5)*.13+noise(u*12,v*12)*.05;
      const light=(32+165*smooth((f-.28)*1.75)-28*y)*shade;
      img.data.set([light*.91,light*.96,light+14,255*smooth((.52+f*.68-r)*2.1)*smooth((1-r)*6)],i*4);
    }
    ctx.putImageData(img,0,0);
    return canvas;
  }
  let clouds,ash;
  function smoke(ctx,p,front,dark=false){
    clouds??=[cloud(1),cloud(2),cloud(3)];
    if(dark)ash??=[cloud(1,.38),cloud(2,.38),cloud(3,.38)];
    ctx.save();
    for(let i=front?1:0;i<80;i+=2){
      const u=rand(i+48);
      const distance=i<20?0:i<40?1:u;
      const age=(p-(.23+.36*distance+rand(i+1)*.07))/(.32+.12*rand(i+7));
      if(age<=0||age>=1)continue;
      const x=365+768*distance+(rand(i+102)-.5)*(170+age*290)-age*92;
      const y=577-rand(i+36)*286-age*130;
      const size=(120+rand(i+80)*122)*(.72+age);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate((age-.5)*(rand(i+91)-.5)*2);
      ctx.globalAlpha=smooth(age*6)*(1-smooth((age-.24)/.76))*(front ? .65 : .92)*(1-smooth((p-.88)/.12));
      ctx.drawImage((dark?ash:clouds)[i%3],-size*.7,-size*.5,size*1.4,size);
      ctx.restore();
    }
    ctx.restore();
  }
  function heelBurst(ctx,age){
    if(age<0||age>=1)return;
    clouds??=[cloud(1),cloud(2),cloud(3)];
    ctx.save();
    ctx.translate(1495,316);
    const radius=1-(1-age)**3;
    for(let i=0;i<32;i++){
      const a=i*2.4;
      const r=radius*(85+rand(i+9)*122);
      const size=40+rand(i+27)*62+age*38;
      ctx.save();
      ctx.translate(Math.cos(a)*r+55*radius,Math.sin(a)*r-age*48);
      ctx.rotate(a+age);
      ctx.globalAlpha=(1-age)**2*.81;
      ctx.drawImage(clouds[i%3],-size*.7,-size*.5,size*1.4,size);
      ctx.restore();
    }
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<36;i++){
      const a=i*2.4;
      const r=20+radius*(80+rand(i+1)*130);
      const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
      ctx.globalAlpha=(1-age)**2;
      ctx.strokeStyle=i%3?'#dceaff':'#ff9b4e';
      ctx.lineWidth=1+i%4;
      ctx.beginPath();
      ctx.moveTo(dx*.68,dy*.68);
      ctx.lineTo(dx,dy);
      ctx.stroke();
    }
    ctx.restore();
  }
  function duration(track,kick){
    return kick && track.impactMs>0 ? track.impactMs/.7 : track.ms;
  }
  function draw(ctx,im,source,sample,track,enabled,kick=false){
    // Both branches share the dash until the fighter emerges from smoke.
    const p=sample.time/duration(track,kick);
    const travel=smooth((p-.34)/.32);
    const x=768*travel;
    ctx.save();
    if(enabled && p>.22 && p<1){
      smoke(ctx,p,false);
      const veil=smooth((p-.31)/.13)*(1-smooth((p-.54)/.15));
      if(veil>0){
        ctx.globalCompositeOperation='screen';
        for(let i=3;i>0;i--){
          ctx.globalAlpha=veil*(4-i)*.08;
          ctx.drawImage(im,...source,768*smooth((p-.34-.036*i)/.32),0,768,768);
        }
        ctx.globalCompositeOperation='source-over';
      }
      ctx.globalAlpha=1-.91*veil;
    }
    ctx.drawImage(im,...source,x,0,768,768);
    ctx.globalAlpha=1;
    if(enabled && p>.22 && p<1){
      smoke(ctx,p,true);
      for(let i=0;i<94;i++){
        const f=(p-.28-rand(i+13)*.38)/.3;
        if(f<=0||f>=1)continue;
        const dx=380+768*smooth((p-f*.3-.34)/.32)-f*195+rand(i+9)*135;
        const dy=600-rand(i)*310-135*f*f;
        ctx.globalAlpha=Math.sin(f*Math.PI);
        ctx.strokeStyle=i%4?'#ccd2df':'#ff9956';
        ctx.lineWidth=1+i%3;
        ctx.beginPath();
        ctx.moveTo(dx,dy);
        ctx.lineTo(dx+5+17*Math.sin(f*Math.PI),dy+5*f);
        ctx.stroke();
      }
    }
    if(enabled && kick && track.impactMs!=null){
      heelBurst(ctx,(sample.time-track.impactMs)/Math.min(350,track.ms-track.impactMs));
    }
    ctx.restore();
  }
  return {draw,smoke,duration};
})();
