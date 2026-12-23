// Coordinates in the original 768 px cells. The player supplies the mirror transform.
const hurtFx=(()=>{
  const points={
    KO:[451,267,1.3], HeavyKnockback:[440,330,1.15],
    HurtHigh:[460,240,1.05], HurtMedium:[431,377,1],
    HurtLow:[483,583,.68], HurtCrouched:[446,344,.88], AirHurt:[452,310,1]
  };
  const slavePoints={
    AirHurt:[409,251,1],
    HeavyKnockback:[425,296,1.15], KO:[417,182,1.3],
    HurtHigh:[419,177,1.05], HurtMedium:[442,322,1],
    HurtLow:[516,579,.68], HurtCrouched:[428,302,.88]
  };
  const supports=move=>Object.hasOwn(points,move);
  function phase(c,time,impact){
    if(!supports(c.move)||impact==null)return -1;
    const age=time-impact;
    const duration=c.move==='KO'?490:310;
    return age>=0&&age<duration?age/duration:-1;
  }
  // Fixed trajectories keep the same pattern while scrubbing and replaying.
  const drops=Array.from({length:48},(_,i)=>{
    const rand=k=>((i+1)*k)%101/101;
    const side=i%4===0?1:-1;
    const angle=(rand(37)-.5)*1.32-.41;
    const speed=92+rand(61)*256;
    return {dx:side*speed*Math.cos(angle),dy:speed*Math.sin(angle),
      size:2+rand(43)**3*10,life:.53+rand(23)*.47};
  });
  function burst(ctx,r,color,offset){
    ctx.fillStyle=color;
    ctx.beginPath();
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12+offset;
      const length=r*(i%2?.18:i%6===0?1:.53);
      ctx.lineTo(Math.cos(a)*length,Math.sin(a)*length*.83);
    }
    ctx.closePath();
    ctx.fill();
  }
  function draw(ctx,move,t,mode,character){
    const [x,y,scale]=(character==='Slave' && slavePoints[move]) || points[move];
    impact(ctx,x,y,t,mode,scale);
  }
  function impact(ctx,x,y,t,mode,scale=1,direction=1,lift=0){
    if(!mode||t<0||t>=1)return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale*direction,scale);
    if(mode===2){
      for(const {dx,dy:vertical,size,life} of drops){
        if(t>=life)continue;
        const dy=vertical-lift*Math.abs(dx);
        const u=t/life;
        const travel=.06+t*(1.55-.66*t);
        const h=dy*travel+242*t*t;
        if(y+h*scale>616)continue;
        const radius=size*(1-u*u);
        ctx.save();
        ctx.translate(dx*travel,h);
        ctx.rotate(Math.atan2(dy*(1.55-1.32*t)+484*t,dx*(1.55-1.32*t)));
        ctx.globalAlpha=Math.min(1,(1-u)*4);
        ctx.fillStyle='#65081d';
        ctx.beginPath();
        ctx.moveTo(-radius*(1+8*(1-u)**3),0);
        ctx.arc(0,0,radius,-Math.PI/2,Math.PI/2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle=size>6?'#c81029':'#f32b39';
        ctx.beginPath();
        ctx.ellipse(-radius*.4,-radius*.22,radius*1.17,radius*.54,0,0,Math.PI*2);
        ctx.fill();
        ctx.restore();
      }
    }
    if(t<.34){
      const p=t/.34;
      ctx.globalAlpha=1-p*p;
      burst(ctx,114+p*68,mode===2?'#a50b23':'#ff751e',-.22);
      burst(ctx,88+p*42,'#ffb74c',.06);
      burst(ctx,72*(1-p),'#fffce3',-.22);
    }
    ctx.restore();
  }
  function landing(ctx,t,mode){
    ctx.save();
    ctx.translate(360,616);
    ctx.globalAlpha=(1-t)**2;
    ctx.strokeStyle=mode===2?'#ff7564':'#ffd192';
    ctx.lineWidth=7*(1-t);
    ctx.beginPath();
    ctx.ellipse(0,0,95+255*t,6+24*t,0,0,Math.PI*2);
    ctx.stroke();
    for(let i=0;i<32;i++){
      const side=i%2?1:-1;
      const x=side*(60+(i*37%120)+(85+i*23%110)*t);
      const y=-4*t*(1-t)*(15+i*29%64);
      ctx.fillStyle=mode===2&&i%3?'#bd1529':'#f0c196';
      ctx.beginPath();
      ctx.ellipse(x,y,4+i%9,2+i%4,side*(t-.5),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  return {supports,phase,draw,impact,landing};
})();
