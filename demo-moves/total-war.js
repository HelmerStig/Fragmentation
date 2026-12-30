const totalWar=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const rand=i=>Math.abs(Math.sin(i*53.13)*9716)%1;
  function load(card){
    finalWarning.load(card,['Idle','HurtHigh','HurtMedium','HeavyKnockback']);
    const pictures=card.parts={};
    for(const [key,url] of Object.entries({
      art:'assets/total-war.png',plume:'../demo-stages/assets/warfront/explosion_plume.png',
      tank:'../demo-stages/assets/warfront/tank_heavy.png',plane:'../demo-stages/assets/warfront/warplane.png',
      'Nazy/Trimmed/TotalWarCap':'../Nazy/Trimmed/TotalWarCap.png',
      'Nazy/Trimmed/Guard360':'../Nazy/Trimmed/Guard360.png'
    })){
      const im=pictures[key]=new Image();
      im.onload=()=>{card.shown=-1};
      im.src=url;card.assets.push({im});
    }
  }
  function sounds(context,buffers){
    if(buffers.has('charge-nazy-3'))return;
    for(const [key,duration] of [['charge-nazy-3',.5],['war-engine',1.22],['war-shell',1.44]]){
      const b=context.createBuffer(1,Math.ceil(duration*context.sampleRate),context.sampleRate);
      const data=b.getChannelData(0);
      let seed=381,low=0;
      for(let i=0;i<data.length;i++){
        const t=i/context.sampleRate,u=t/duration;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const n=seed/2147483648-1;
        low+=(n-low)*.058;
        const swell=Math.sin(Math.PI*u);
        const motor=Math.sin(500*t-104*t*t);
        const boom=4*low*Math.exp(-3*t)+n*Math.exp(-38*t)+Math.sin(283*t+18*(1-Math.exp(-41*t)))*Math.exp(-6*t);
        data[i]=key==='war-shell'?Math.tanh(boom)*Math.min(1,8*(1-u)):
          key==='war-engine'?swell*(.31*motor+.2*Math.sin(3*500*t-312*t*t)+low):
          swell*(.41*Math.sin(296*t+3560*t*t)+low+.24*Math.sin(423*t));
      }
      buffers.set(key,b);
    }
  }
  function cues(c){
    const at=f=>track=>{
      const frame=track.frames[f-track.cfg.start];
      return frame?frame.at_tick*1000/60:null;
    };
    const rows=[[at(14),'warning-draw',.75,.65,'air',false],
      [at(32),'whoosh-punch-heavy',.78,.82,'air',false],
      [at(58),'war-shell',.94,.83,'air',false],
      [at(73),'war-engine',.76,1,'air',false],
      [at(146),'warning-draw',.43,.88,'air',false]];
    c.contacts.forEach((f,i)=>{
      const mark=track=>track.hits?.[i]?track.hits[i].at_tick*1000/60:null;
      rows.push([mark,'war-shell',i===5 ? .94 : .54,i===5 ? .66 : 1.04+i*.07,'air',false],
        [mark,'punch-heavy',.55,.91,'air',true]);
    });
    return rows;
  }
  function flare(g,x,y,r,a){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(a);
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'#fff2a1');grad.addColorStop(.28,'#ff6308aa');grad.addColorStop(1,'#ff270000');
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
  }
  function cut(g,art,k,u){
    const zoom=1+.1*ease(u),w=1900*zoom,h=w*330/1536;
    const x=(1536-w)/2+(k===0?-90:k===1?-55-65*u:0);
    const y=384-h/2;
    g.fillStyle='rgba(12,4,10,.88)';g.fillRect(0,0,1536,768);
    g.drawImage(art,0,[5,347,689][k],1536,330,x,y,w,h);
    g.fillStyle='#ffab48';g.fillRect(0,y-3,1536,3);g.fillRect(0,y+h,1536,3);
    if(!k)for(const [px,py] of [[612,184],[1254,209]]){
      flare(g,x+px*w/1536,y+py*h/330,117,.73*Math.sin(u*Math.PI));
    }
  }
  function explosion(g,art,x,t,size,fire,smoke){
    if(t<0||t>=24)return;
    const u=t/24,fade=1-ease((u-.35)/.65);
    const h=size*(.28+.82*ease(t/9));
    const w=h*art.width/art.height;
    g.save();
    if(smoke){
      g.globalAlpha=fade*.88;
      if(!fire)g.filter='grayscale(1)';
      g.drawImage(art,x-w/2,648-h,w,h);
      g.filter='none';
    }
    if(fire){
      flare(g,x,540-h*.22,size*.76,fade);
      g.globalAlpha=fade;g.fillStyle='#ffbf57';
      for(let i=1;i<=38;i++){
        const a=rand(i)*Math.PI,d=size*(.08+u)*(.27+rand(i+77));
        g.fillRect(x+d*Math.cos(a),600-d*Math.sin(a)+u*u*240,4,9);
      }
    }
    g.restore();
  }
  function draw(g,card,sample,target,mode,fire,smoke,renderShot){
    const {c,track,parts}=card,t=sample.frame;
    const sheet=parts[c.textures[t-1]]||card.im;
    const region=c.cells[t-1];
    const tank=t>=46&&t<63,flight=t>=77&&t<93;
    if(t>=14&&t<28)return cut(g,parts.art,0,(t-14)/13);
    if(t>=38&&t<46)return cut(g,parts.art,1,(t-38)/7);
    if(t>=146&&t<160)return cut(g,parts.art,2,(t-146)/13);
    const launch=t-58,pass=(t-77)/15;
    const cannon=launch>=0&&launch<5?1-launch/5:0;
    const time=t/30;
    const shot={shotCycle:launch<0?6:launch/30,altitude:18.8,flightX:(pass-.5)*7+1.5};
    const cam=tank?{x:4.7,y:2.1,z:.3,lookX:5.1,lookY:1.85+1.25*cannon*.06,lookZ:-8.4,fov:26-4*ease((t-46)/12)}:
      flight?{x:0,y:15,z:-12,lookX:0,lookY:18.8,lookZ:-24,fov:23}:
      {x:0,y:1.55,z:9.6,lookX:0,lookY:1.35,lookZ:0,fov:30};
    const hits=track.hits?.filter(h=>h.frame<=t)||[];
    const hit=hits.at(-1),age=hit?t-hit.frame:Infinity;
    const final=hit?.on_hit==='HeavyKnockback';
    const shake=clamp(1-age/6)*(final?23:9)+cannon*14;
    g.save();
    g.translate(shake*Math.sin(t*7),shake*Math.cos(t*9));
    // One camera transform for the stage, both fighters and the effects.
    const cap=t>=126&&t<160;
    const zoom=t<14?ease((t-1)/12)*.19:t>=28&&t<38 ? .27 : cap ? .31 : 0;
    g.translate(-768*zoom,-320*zoom);
    g.scale(1+zoom,1+zoom);
    if(renderShot){
      const view=renderShot(cam,time,fire?1+shake*.08:0,shot);
      g.drawImage(view,-24,-12,1584,792);
    }else if(tank)g.drawImage(parts.tank,65,0,1370,768);
    else if(flight)for(let i=0;i<3;i++)g.drawImage(parts.plane,pass*1180-180-i*195,235+i*120,418,235);
    if(tank||flight){
      if(fire&&cannon)flare(g,250,326,585,cannon);
      g.restore();return;
    }
    if(sample.charge){
      g.fillStyle='rgba(8,3,14,.62)';g.fillRect(-240,-240,2016,1248);
    }
    g.drawImage(sheet,...region,0,0,768,768);
    if(sample.charge)inferno.chargeLight(g,393,285,sample.charge,16,3,{im:sheet,region,x:384});
    if(target){
      const pose=final?3:age<12?(hit.on_hit==='HurtHigh'?1:2):0;
      const {im,cells}=card.assets[pose];
      const u=final?ease(age/24):0;
      const index=final?Math.floor(u*(cells.length-1)):pose?Math.floor(7+age*2):Math.floor(t*.65)%cells.length;
      g.save();
      g.translate(1536+18*u,-Math.sin(Math.PI*u)*138);g.scale(-1,1);
      g.drawImage(im,...cells[index].map(n=>n/3),0,0,768,768);g.restore();
    }
    if(!cap){
      for(const [i,h] of (track.hits||[]).entries()){
        const dt=t-h.frame;
        const x=[1090,903,1235,1000,1280,1110][i];
        if(fire&&dt<0&&dt>=-4&&i){
          const y=584+dt*155;
          g.fillStyle='#ffcd75';g.fillRect(x-3,y-142,6,142);
          flare(g,x,y,76,1);
        }
        explosion(g,parts.plume,x,dt,i===5?815:465,fire,smoke);
      }
      if(target&&age<9)hurtFx.impact(g,1095,320,age/9,mode,final?2:1);
    }else if(fire)flare(g,850,590,700,.62);
    g.restore();
  }
  return {load,draw,cues,sounds};
})();
