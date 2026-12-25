const slaveSupers=(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const rand=i=>Math.abs(Math.sin(i*53.93)*7825)%1;
  function load(c,small,refresh){
    const files=['KKK/Trimmed/HurtMedium','KKK/Trimmed/HeavyKnockback',c.level===3?null:c.second];
    if(c.textures)files.push('KKK/Trimmed/HurtHigh',...new Set(c.textures.filter(file=>file!==c.file)));
    if(c.cuts)files.push(...c.cuts.filter(v=>v.name==='KKK').map(v=>v.file));
    if(c.move==='Unchained')files.push(timing.angleTexture);
    return files.map(file=>{
      const im=new Image();
      im.onload=refresh;
      im.src=file===timing.angleTexture?'../'+file:!file?'assets/slave-specials/unchained.png':small?'assets/previews/'+file.replace('/Trimmed/','/')+'.png':'../'+file+'.png';
      return {im,c:c.cuts?.find(v=>v.file===file)||clips.find(v=>v.file===file),ratio:small?1/3:1};
    });
  }
  function burst(g,x,y,p,r){
    if(p<0||p>=1)return;
    g.save();g.translate(x,y);
    g.globalCompositeOperation='lighter';
    for(let i=1;i<=53;i++){
      const a=i*2.4,d=r*(.18+rand(i))*p;
      const u=Math.cos(a)*d,v=Math.sin(a)*d*.69;
      g.globalAlpha=(1-p)*(.45+.55*rand(i+9));
      g.strokeStyle=i%3?'#f3bf75':'#b0eaff';
      g.lineWidth=1+rand(i+17)*5;
      g.beginPath();g.moveTo(u*.75,v*.75+95*p*p);g.lineTo(u,v+95*p*p);g.stroke();
    }
    g.restore();
  }
  function letterbox(g,t){
    const bars=(t>=21&&t<38?132:68)*ease((t-11)/10)*(1-ease((t-120)/18));
    g.fillStyle='#080916';g.fillRect(0,0,1536,bars);g.fillRect(0,768-bars,1536,bars);
    g.beginPath();g.rect(0,bars,1536,768-2*bars);g.clip();
  }
  function field(g,art,t){
    if(t<21||t>=139)return;
    const insert=t<38;
    const y=t<31?5:insert?423:842;
    g.save();
    g.globalAlpha=1-ease((t-121)/18);
    // Keep the dirt path under the feet and cover the widest shot plus shake.
    if(insert)g.drawImage(art,5,y,1244,405,0,128,1536,512);
    else g.drawImage(art,5,y,1244,405,-400,-305,2336,1168);
    if(insert){
      burst(g,776,370,(t-31)/10,650);
      inferno.glow(g,t<31?1024:776,t<31?260:370,280,t<31?.13:.5);
    }else{
      for(let i=0;i<66;i++){
        const x=(rand(i)*2336+t*(1+rand(i+5)*3))%2336-400;
        const y=rand(i+9)*1168-305+32*Math.sin(i+t*.085);
        g.fillStyle='rgba(255,235,195,'+(.18+rand(i)*.56)+')';
        g.beginPath();g.ellipse(x,y,1+rand(i+4)*6,2.4,i+t*.07,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
  }
  // Sample the trajectory analytically so scrubbing and playback give the same blur.
  function flightPose(age,scale,shakeX){
    const out=clamp(age/16),back=clamp((age-18)/18);
    const contact=768+768/.68-223;
    // The hood extends 223 px beyond the pivot. Hold contact for three frames.
    const x=age<16?782+(contact-782)*out*(1.28-.28*out)
      :age<=18?768+(768-shakeX)/scale-223
      :768+((contact-768)*.68*(1-back)+314*back)/scale-45*ease((age-36)/8);
    return {x,lift:190*out+132*out*(1-out)+118*back-308*back*back,
      tilt:-.19*Math.sin(Math.PI*back)};
  }
  function shutter(g,asset,index,age,scale,pose){
    const start=age<16?0:18;
    if(age<=start||age>=36)return;
    const prev=flightPose(age-1,scale,0);
    const speed=Math.hypot(pose.x-prev.x,pose.lift-prev.lift)*scale;
    const strength=clamp(speed/43);
    const steps=asset.ratio===1/3?4:9;
    for(let i=steps;i>0;i--){
      const u=i/steps;
      const p=flightPose(age-u*.87,scale,0);
      g.save();
      g.globalAlpha*=strength*(1-u*.86)*1.12/steps;
      g.translate(p.x,520-p.lift);
      g.rotate(p.tilt);
      inferno.sprite(g,asset,index,0,-520,true);
      g.restore();
    }
  }
  function draw(g,card,sample,target,mode,stage=null){
    const {c,assets:[hurt,fall,extra]}=card;
    if(!stage&&card.assets.some(a=>!a.im.naturalWidth))return;
    const frame=sample.frame,n=c.sequence[frame-1],lv=c.level;
    if(lv===3&&frame>=21&&frame<=85){
      g.save();g.translate(1536,0);g.scale(-1,1);
      cinematic(g,extra.im,c.cuts.map(v=>card.assets.find(a=>a.c?.file===v.file)),frame,target,mode);
      g.restore();return;
    }
    const t=lv===3&&frame>=86?frame-30:frame;
    const hit=c.contacts.filter(v=>v<=frame).at(-1);
    const age=frame-hit,last=c.contacts.at(-1),after=frame-last;
    const wall=after-16,crash=after-36;
    const jolt=a=>a<0?0:(1-clamp(a/6))**2;
    const shake=(hit?jolt(age)*(hit===last?19:8):0)
      +(lv===3&&target?13*jolt(wall)+17*jolt(crash):0);
    g.save();
    if(lv===3&&!stage){
      letterbox(g,t);
      if(t>=21&&t<38){field(g,extra.im,t);g.restore();return}
    }
    const scale=lv===2?.77:lv===3?1+.13*ease((t-44)/14)*(1-ease((t-88)/10))-.32*ease((t-93)/10)*(1-ease((t-125)/14)):.94;
    const shakeX=shake*Math.sin(t*7);
    if(!stage){
      g.translate(768+shakeX,620+shake*Math.cos(t*3));
      g.scale(scale,scale);g.translate(-768,-620);
      if(lv===3){
        if(card.backdrop)g.drawImage(card.backdrop,-400,-305,2336,1168);
        else field(g,extra.im,t);
      }
    }
    const charge=lv===3?inferno.chargeLevel(sample.charge||0,16):1-ease((t-6)/8);
    if(charge&&!stage){
      g.fillStyle='rgba(5,9,24,'+.65*charge+')';g.fillRect(-500,-600,2600,1700);
      if(lv!==3){
        inferno.glow(g,426,345,390,.58*charge);
        burst(g,426,344,1-charge,420);
      }
    }
    let ax=420,x=805,lift=0,index=0,flying=false,tilt=0;
    const bounceEnd=21;
    let hx=756,hy=231;
    if(lv===1){
      ax+=100*ease((t-11)/18)+70*ease((t-32)/6);
      x=ax+362+36*ease((t-14)/8)-88*ease((t-24)/12);
      hx=ax+302;hy=t>=last?244:224;
      index=hit?8+Math.min(18,age*3):0;
    }else if(lv===2){
      ax=585;
      const rise=clamp((t-10)/11),slam=clamp((t-46)/11);
      x=944+82*rise+167*slam;
      lift=rise*(332+42*Math.sin((t-16)*Math.PI/10))*(1-slam*slam);
      flying=t>=12;
      // Two frames of compression before the shock wave kicks the body away.
      const bounce=clamp((after-2)/(bounceEnd-2));
      const slide=clamp((after-bounceEnd)/9);
      x+=200*bounce+38*slide*(2-slide);
      lift+=4*165*bounce*(1-bounce);
      tilt=.24*Math.sin(2*Math.PI*bounce);
      index=t<16?6:Math.round(9+9*clamp((t-16)/30)+12*slam+4*bounce+9*slide);
      hx=t>=57?1160:932;hy=t>=57?575:120;
      if(t<=46)ironCyclone.vortex(g,sample.time,n,false);
    }else{
      const pull=ease((t-41)/14);
      ax=384+132*ease((t-53)/48);
      x=1210-428*pull;
      hx=frame<last?1152:729;hy=frame<last?349:247;
      index=t<19?0:Math.round(8+20*pull);
      if(t>=56&&frame<last){
        const distance=332-58*ease((t-59)/7)+58*ease((t-67)/7)-58*ease((t-75)/6)+58*ease((t-82)/5)-66*ease((t-94)/8);
        x=ax+distance+28*Math.sin(Math.PI*clamp(age/6));
        const high=c.highHits.includes(hit);
        hx=ax+(high?292:211);hy=high?212:345;
        const flinch=clamp(age/(hit>=118&&hit<124?3:6));
        index=Math.round((high?10:9)+6*Math.sin(flinch*Math.PI)-5*flinch);
      }
    }
    const edge=768+(768-shakeX)/scale;
    if(lv===3&&after>=0){
      const out=clamp(after/16),back=clamp((wall-2)/18);
      flying=true;
      const pose=flightPose(after,scale,shakeX);
      ({x,lift,tilt}=pose);
      // Pose 35 is the first grounded frame of KKK's knockback.
      index=Math.round(7+9*out+19*back+8*clamp(crash/10));
      if(target&&!stage)shutter(g,fall,index,after,scale,pose);
    }else if(lv===1&&after>=0){
      const f=clamp(after/21);
      flying=true;
      x+=310*(1-(1-f)**2);
      lift=4*f*(1-f)*121;
      index=Math.round(7+23*f+13*clamp((after-21)/10));
    }
    const angle=lv===3?timing.unchainedPose(frame):null;
    if(angle)ax+=angle.offset;
    else if(lv===3&&t>=50&&t<55)ax-=38*(1-ease((t-50)/5));
    if(stage){
      const victim=flying?fall:c.highHits.includes(hit)?card.assets[3]:hurt;
      const renderEffects=stage({x,ax,lift,tilt,shake,index,victim,angle,texture:c.textures[frame-1],region:c.cells[frame-1]});
      if(renderEffects===false){g.restore();return}
    }else if(target){
      const victim=flying?fall:c.highHits?.includes(hit)?card.assets[3]:hurt;
      g.save();
      g.translate(x,520-lift);
      g.rotate(tilt);
      inferno.sprite(g,victim,Math.min(index,victim.c.cells.length-1),0,-520,true);
      g.restore();
    }
    if(!stage&&angle){
      const {size,foot,region}=angle;
      g.drawImage(card.assets.at(-1).im,...region,ax-size/2,617-size*foot,size,size);
    }else if(!stage){
      const texture=c.textures?.[frame-1];
      const actor=texture&&texture!==c.file?card.assets.find(a=>a.c?.file===texture):t>c.split?extra:card;
      const ratio=actor.ratio||1;
      g.drawImage(actor.im,...c.cells[frame-1].map(v=>v*ratio),ax-384,0,768,768);
    }
    if(lv===3&&t<=20){
      const y=chainHook.exits[n-10];
      if(y!=null){
        const reach=ease((t-12)/7)*(1-ease((n-25)/6));
        const end=767+(x-767)*reach;
        chainHook.links(g,761,y,end,y+(350-y)*reach,reach*(1-reach)*137);
        if(reach>0)chainHook.links(g,ax+78,340,end,371,45-30*reach);
        if(target&&reach>.95)chainHook.links(g,end,350,end+73,321,-9);
      }
    }
    if(lv===2){
      if(t<=46){
        ironCyclone.vortex(g,sample.time,n,true);ironCyclone.trails(g,sample.time,n);
      }else if(after>=0){
        g.save();g.translate(201,0);
        groundBreaker.dust(g,after/13);groundBreaker.wave(g,after/11);
        groundBreaker.debris(g,850,after/20,138);g.restore();
      }
    }
    if(lv===3&&charge){
      inferno.chargeLight(g,ax+42,344,sample.charge,16);
      burst(g,ax+42,344,(sample.charge-11)/7,420);
    }
    const duration=lv===3&&hit<last&&hit>19?5:11;
    if(target&&hit&&age<duration){
      const p=age/duration;
      hurtFx.impact(g,hx,hy,p,mode,hit===last?1.32:.8,-1,.49);
      burst(g,hx,hy,p,hit===last?440:229);
    }
    if(lv===3&&target&&wall>=0&&wall<10){
      burst(g,edge-12,32,(wall+1)/11,380);
      hurtFx.impact(g,edge-26,32,wall/10,mode,1,1,.48);
    }
    const landed=lv===3?crash:after-(lv===2?bounceEnd:21);
    if(target&&landed>=0&&landed<12){
      if(lv===3){
        groundBreaker.debris(g,1080,landed/12,115);
        hurtFx.impact(g,1160,585,landed/12,mode,.88,-1,.38);
      }
      if(lv===2)groundBreaker.debris(g,1393,landed/12,65);
      g.save();g.translate(x-360,0);hurtFx.landing(g,landed/12,mode);g.restore();
    }
    g.restore();
  }
  function closeup(g,art,t){
    g.save();
    letterbox(g,t);
    field(g,art,t);
    g.restore();
  }
  function cinematic(g,art,items,t,target,mode){
    g.save();
    if(t<36||t>=71){
      const face=t>=71,p=ease((t-(face?71:21))/14);
      g.fillStyle='#080916';g.fillRect(0,0,1536,768);
      g.translate(768,384);g.scale(-1-.14*p,1+.14*p);
      g.drawImage(art,5,face?5:423,1244,405,-768,-250,1536,500);
      if(!face)burst(g,0,0,(t-26)/10,520);
      g.restore();return null;
    }
    const haul=t<56,i=t-(haul?36:56),p=ease(i/(haul?19:14));
    const yaw=(haul?-52-9*p:52+6*p)*Math.PI/180,r=5.7-.5*p;
    const jolt=haul?0:Math.max(0,6-Math.abs(i-8)*2);
    g.translate(jolt*Math.sin(i*7),jolt*Math.cos(i*3));
    function fighter(id,x,y,s){
      g.save();g.translate(x,y);g.scale(s,s);
      g.save();g.scale(1,.17);
      const shade=g.createRadialGradient(0,0,0,0,0,165);
      shade.addColorStop(0,'rgba(35,12,8,.78)');shade.addColorStop(1,'rgba(35,12,8,0)');
      g.fillStyle=shade;g.fillRect(-165,-165,330,330);g.restore();
      if(id===2){
        // Roll the shoulder into the gut punch while keeping the rear foot planted.
        const lean=ease((i-3)/5)*(1-.32*ease((i-9)/5));
        g.translate(-65,-328);g.rotate(-.27*lean);g.translate(65,328);
      }
      inferno.sprite(g,items[id],i,0,-617,false);g.restore();
    }
    if(haul){
      const pull=ease((i-7)/12);
      const x=290+447*pull,y=840-180*pull,s=1.62-.49*pull;
      const a=1100,b=620+26*p,k=1.05+.1*p;
      fighter(0,a,b,k);
      // Both strands turn around the far side of the waist, on opposite layers.
      function strand(front){
        // Sample a short shutter interval analytically so scrubbing is deterministic.
        const speed=ease((i-7)/2)*(1-ease((i-14)/5));
        for(let j=speed?2:0;j>=0;j--){
          const age=i-j*.085,travel=ease((age-7)/12),hands=ease((age-8)/3);
          const size=1.62-.49*travel,zoom=ease(age/19),scale=1.05+.1*zoom;
          const waistX=290+447*travel+(-110+65*ease((age-6)/4)+32*travel)*size;
          const waistY=840-180*travel-260*size;
          const fistX=a+scale*(front?-119+244*hands:-200+96*hands);
          const fistY=620+26*zoom-scale*(375-99*hands);
          const wave=u=>{
            const delay=age-8-4*u-(front?0:.65);
            const snap=delay>0?Math.sin(delay*1.16)*Math.exp(-delay*.31):0;
            return Math.sin(Math.PI*u)*((front?30:-23)*snap+3*Math.sin(age*.65-5*u));
          };
          g.save();
          if(j)g.globalAlpha*=speed*(j===2?.1:.2);
          chainHook.links(g,fistX,fistY,waistX,waistY,(front?29:5)+32*(1-hands),wave);
          g.restore();
        }
      }
      strand(false);
      if(target)fighter(1,x,y,s);
      strand(true);
      if(target&&i>8){
        g.save();g.translate(0,y-617);
        groundBreaker.debris(g,x-90,(i-8)/14,36);g.restore();
      }
    }else{
      const x=420+240*ease(i/8)-35*ease((i-8)/6);
      if(target)fighter(3,x,680,1.26);
      fighter(2,1010+78*ease((i-3)/5),853,1.55);
      if(i>=8&&target){
        hurtFx.impact(g,673,347,(i-8)/8,mode,1,-1,.49);
        burst(g,673,347,(i-8)/7,245);
      }
    }
    g.restore();
    return {x:r*Math.sin(yaw),y:1.55,z:1.3+r*Math.cos(yaw),lookX:0,lookY:1.18,lookZ:1.3,fov:30};
  }
  return {draw,load,closeup,cinematic};
})();
