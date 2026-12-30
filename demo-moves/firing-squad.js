const firingSquad=(()=>{
  const load=card=>finalWarning.load(card,['Idle','HurtHigh','HurtMedium','HeavyKnockback']);
  function sounds(context,buffers){
    if(buffers.has('charge-nazy-1'))return;
    const b=context.createBuffer(1,Math.floor(context.sampleRate*.5),context.sampleRate);
    const a=b.getChannelData(0);
    for(let i=0;i<a.length;i++){
      const t=i/a.length;
      const p=Math.PI*(92*t+590*t*t);
      a[i]=Math.sin(Math.PI*t)*(.31*Math.sin(p)+.14*Math.sin(p*2.03)+.18*Math.sin(t*190));
    }
    buffers.set('charge-nazy-1',b);
  }
  function cues(c){
    const rows=[[()=>0,'warning-draw',.55,1,'air',false]];
    c.contacts.forEach((_,i)=>{
      const last=i===c.contacts.length-1;
      const at=delay=>track=>{
        const hit=track.hits?.[i];
        return hit?hit.at_tick*1000/60+delay:null;
      };
      for(const rate of last?[.78,1.08]:[i%2?.94:1.07]){
        rows.push([at(0),'warning-shot',last?.83:.67,rate,'air',false],
          [at(415),'warning-brass',.13,rate,'air',false]);
      }
      rows.push([at(25),last?'punch-heavy':'punch-medium',last?.81:.37,.96,'air',true]);
      if(last)rows.push([at(360),'fall-heavy',.66,.94,'air',true]);
    });
    return rows;
  }
  const clamp=x=>Math.min(1,Math.max(0,x));
  const step=t=>72*clamp((t-29)/13);
  const muzzles=[[719,199],[730,304]];
  function draw(ctx,card,region,sample,target,mode,fire,smoke){
    const {track}=card;
    const tick=sample.time*.06+1e-7;
    const hits=(track.hits||[]).filter(h=>h.at_tick<=tick);
    const last=hits.at(-1),age=last?tick-last.at_tick:Infinity;
    const final=last?.on_hit==='HeavyKnockback';
    const high=last?.on_hit==='HurtHigh';
    const shake=(final?13:hits.length)*clamp(1-age/(final?10:4));
    const shift=step(tick);
    ctx.save();
    ctx.fillStyle='rgba(15,1,13,'+(sample.charge ? .52:.32*clamp((track.ticks-tick)/18))+')';
    ctx.fillRect(-200,-200,1936,1168);
    if(sample.charge||tick<6){
      ctx.fillStyle='rgba(255,17,27,'+(sample.charge ? .18*sample.charge/16:.33*clamp(1-tick/6))+')';
      ctx.fillRect(-200,-200,1936,1168);
    }
    ctx.translate(shake*Math.cos(age===Infinity?0:age*3),-shake*.6);
    const recoil=clamp(1-age/4)*(final?18:9);
    const left=shift-recoil;
    ctx.drawImage(card.im,...region,left,0,768,768);
    if(sample.charge)inferno.chargeLight(ctx,395,340,sample.charge,16,1,
      {im:card.im,region,x:left+384});
    if(target){
      const reaction=final?3:age<8?(high?1:2):0;
      const {im,cells}=card.assets[reaction];
      const u=final?clamp((age-4)/26):0;
      const index=final?Math.floor(u*(cells.length-1)):reaction?Math.floor(8+age*2):Math.floor(tick*.5)%cells.length;
      ctx.save();
      ctx.translate(1536+(final?39*u:24*clamp(1-age/6)),0);ctx.scale(-1,1);
      ctx.drawImage(im,...cells[index].map(n=>n/3),0,0,768,768);
      ctx.restore();
      if(age<10)hurtFx.impact(ctx,1085,final?255:high?199:304,age/10,mode,final?1.55:1);
    }
    for(const hit of hits){
      const t=tick-hit.at_tick;
      if(t>=30)continue;
      const both=hit.on_hit==='HeavyKnockback';
      for(const [x,y] of both?muzzles:[muzzles[hit.on_hit==='HurtHigh'?0:1]]){
        const mx=x+step(hit.at_tick)-(both?18:9)*clamp(1-t/4);
        finalWarning.discharge(ctx,t,fire,smoke,target,mx,y,1085-mx);
        if(fire&&t<3){
          const light=ctx.createRadialGradient(mx,y,0,mx,y,440);
          light.addColorStop(0,'rgba(255,152,38,'+((both?.39:.54)*(1-t/3))+')');
          light.addColorStop(1,'#ff440000');
          ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=light;
          ctx.fillRect(mx-440,y-440,880,880);ctx.restore();
        }
      }
    }
    ctx.restore();
  }
  return {draw,load,sounds,cues};
})();
