const burningCross=(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const rand=i=>Math.abs(Math.sin(i*42.91)*41321)%1;
  function load(c,small,refresh){
    const opponent=clips.find(v=>v.name==='Slave'&&v.move==='HeavyKnockback');
    const pose=clips.find(v=>v.file===c.second);
    const punch=clips.find(v=>v.file===c.uppercut);
    return [pose,null,opponent,c.recoil,punch].map(clip=>{
      const im=new Image();
      im.onload=refresh;
      im.src=!clip?'../demo-moves/burning-cross.png':small?'../demo-moves/previews/'+clip.name+'/'+clip.move+'.png':'../'+clip.file+'.png';
      return {im,c:clip,ratio:small?1/3:1};
    });
  }
  function cross(g,x,y,t){
    g.save();g.translate(x,y);
    const f=clamp((t-114)/20);
    for(const [u,v,w,h,side] of [[-30,-565,60,175,0],[-30,-390,60,400,0],[-300,-435,300,54,-1],[0,-435,300,54,1]]){
      g.save();
      const top=v===-565;
      g.translate(side*645*f,-410+800*f*f-(side?375:top?850:0)*f);
      g.rotate(f*(side*3+(top?1.9:.24)));
      g.translate(0,410);
      const grad=g.createLinearGradient(u,v,u+(w<h?w:0),v+(w<h?0:h));
      ['#ffb13b','#5b1d0c','#210e0b','#120907','#ac3211'].forEach((c,i)=>grad.addColorStop(i/4,c));
      g.fillStyle=grad;g.fillRect(u,v,w,h);
      g.fillStyle='#0c03058c';
      for(let j=0;j<68;j++)g.fillRect(u+rand(j)*(w-4),v+rand(j+6)*(h-4),w<h?2:23,w<h?22:2);
      g.restore();
    }
    if(f>0)for(let i=0;i<78;i++){
      const a=i*2.4,r=f*(290+rand(i)*680);
      g.save();
      g.translate(Math.cos(a)*r,-405+Math.sin(a)*r*.7+550*f*f);
      g.rotate(a+f*9);
      g.fillStyle=i%4?'#341610':'#ffb451';
      g.fillRect(0,0,(1-f)*(12+rand(i+8)*77),3+rand(i+9)*9);
      g.restore();
    }
    g.restore();
  }
  function sparks(g,t,p){
    g.save();g.globalCompositeOperation='lighter';
    for(let i=1;i<138;i++){
      const a=(rand(i)+t*(.004+.005*rand(i+8)))%1;
      const x=rand(i+71)*1736-100+110*Math.sin(i+a*4),y=800-900*a;
      g.globalAlpha=p*Math.sin(a*Math.PI);
      g.strokeStyle=i%4?'#ff6015':'#ffd593';g.lineWidth=1+rand(i+9)*5;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+7,y-15*rand(i+11));g.stroke();
    }
    g.restore();
  }
  let mask;
  function shadow(g,asset,index,x,y,flip,floor,air,angle,light,prone=0){
    if(!mask){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      mask=canvas.getContext('2d');
    }
    mask.setTransform(1/3,0,0,1/3,128,0);
    mask.clearRect(-384,0,768,768);
    inferno.sprite(mask,asset,index,0,0,flip);
    mask.globalCompositeOperation='source-in';
    mask.fillStyle='#0c060c';
    mask.fillRect(-384,0,768,768);
    mask.globalCompositeOperation='source-over';
    g.save();
    g.translate(x,floor);
    g.save();
    const spread=(x-light)/1400+.25*Math.sin(angle);
    g.transform(1,0,-spread,-.2,0,0);
    g.globalAlpha=.48-.32*air;
    g.drawImage(mask.canvas,-384,y-floor,768,768);
    g.restore();
    g.translate(18*prone,-12*prone);
    g.scale(198+60*air+185*prone,24+14*air+12*prone);
    const contact=g.createRadialGradient(0,0,0,0,0,1);
    contact.addColorStop(0,'rgba(9,3,7,.92)');
    contact.addColorStop(1,'rgba(9,3,7,0)');
    g.globalAlpha=1-.77*air;
    g.fillStyle=contact;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function launchIndex(age){
    return Math.round(10+21*clamp(age/25)+12*clamp((age-25)/10));
  }
  // HeavyKnockback: the chain hangs below the back. Align the torso, preserving the bounce.
  const backY=[606,598,594,590,566,568,568,568,594,600,600,596,564,572,578,580];
  function landingOffset(age){
    const index=launchIndex(age);
    if(index<28)return 0;
    const bounce=18*Math.sin(Math.PI*clamp((age-25)/4));
    return (620-backY[index-28]-bounce)*ease((age-21)/4);
  }
  function launch(g,opponent,t,cx,mode){
    // Sample depth as well as position for the short exposure after the blast.
    const age=t-114;
    const index=launchIndex(age);
    const steps=age>0&&age<25?7:0;
    for(let i=steps;i>=0;i--){
      const f=clamp((age-i*.12)/25);
      const depth=1+.24*Math.sin(Math.PI*f);
      const x=cx-252*f;
      // The airborne atlas already lifts the legs. Let depth carry the launch.
      const land=ease((age-22)/3);
      const y=390+32*Math.sin(Math.PI*f)-36*(1-f)**3+landingOffset(age)+4*land;
      const sx=depth*(1+0.06*land), sy=depth*(1-0.14*land);
      g.save();
      if(i)g.globalAlpha=.105*(1-i/8);
      g.translate(x,y+225*land);
      g.scale(sx,sy);
      g.rotate(-.16*Math.sin(Math.PI*f));
      inferno.sprite(g,opponent,index,0,-390-225*land,true);
      g.restore();
    }
    if(age>=25&&age<35){
      const p=(age-25)/10;
      groundBreaker.debris(g,cx-252,p,105);
      g.save();g.translate(cx-612,0);hurtFx.landing(g,p,mode);g.restore();
    }
  }
  // Frame, orbit angle, camera height, horizontal focus.
  const shots=[[0,0,1.55,0],[15,17,1,.25],[33,-32,3.8,.9],[48,-18,2.1,.4],
    [70,12,.55,-.25],[88,34,2.5,.9],[101,23,2.2,1.25],
    [113,4,.8,1],[128,-10,3.6,.6],[139,0,1.55,0]];
  function cameraAt(t,scale){
    const i=shots.findIndex(k=>k[0]>t);
    const a=shots[i<0?shots.length-1:i-1],b=shots[i]||a;
    const p=ease((t-a[0])/(b[0]-a[0]||1));
    const mix=k=>a[k]+(b[k]-a[k])*p;
    const angle=mix(1)*Math.PI/180,lookX=mix(3)*.45,radius=9.6/scale;
    return {x:lookX+radius*Math.sin(angle),y:mix(2),z:radius*Math.cos(angle),
      lookX,lookY:1.56,lookZ:0,fov:32,aspect:1536/768};
  }
  // Project a fixed point on the stage floor into the cropped 2D shot.
  function anchor(g,camera,scale,lift,x){
    const focal=384/Math.tan(Math.PI/12);
    const dx=camera.x-camera.lookX,r=Math.hypot(dx,camera.z);
    const dy=camera.y-camera.lookY,d=Math.hypot(r,dy);
    const offset=(x-768)*9.6/focal-camera.lookX;
    const along=r-offset*dx/r;
    const depth=(along*r+camera.y*dy)/d;
    const size=9.6/(scale*depth);
    const px=768+offset*camera.z/r*focal/(scale*depth);
    const py=384-lift+(camera.y*r-along*dy)/d*focal/(scale*depth);
    g.translate(px,py);
    g.scale(size*Math.sqrt(camera.z/r),size);
    g.translate(-x,-617);
  }
  function draw(g,card,sample,target,mode,fire,renderShot){
    const [pose,art,opponent,recoilPose,punch]=card.assets;
    if(card.assets.some(a=>!a.im.naturalWidth))return;
    const t=sample.frame-1;
    const panel=(y,h)=>{
      const w=1536*h/518;
      g.drawImage(art.im,0,y,1254,404,768-w/2,384-h/2,w,h);
    };
    const flash=(f,n)=>t>=f?1-ease((t-f)/n):0;
    const shock=flash(9,5)+flash(70,5)+flash(88,8)+flash(114,15)+flash(139,6);
    g.save();
    const bar=(125-54*ease((t-48)/15))*(t<15?ease(t/22):1)*(1-ease((t-113)/10));
    g.fillStyle='#060308';g.fillRect(0,0,1536,bar);g.fillRect(0,768-bar,1536,bar);
    g.beginPath();g.rect(0,bar,1536,768-2*bar);g.clip();
    const eyes=t>=51&&t<63;
    if(t>=15&&t<33||eyes){
      g.fillStyle='#090508';g.fillRect(0,0,1536,768);
      panel(eyes?6:423,518*(eyes?1+.24*ease((t-51)/11):1));
      if(fire){
        if(eyes)for(const x of [430,1210])inferno.glow(g,x,319,165,.23+.19*Math.sin(t*.85));
        else inferno.glow(g,1110,416,390,flash(16,12));
        sparks(g,t,.66);
      }
    }else{
      const enter=ease((t-48)/15),exit=ease((t-129)/10);
      const scene=t>=33&&t<139;
      const zoom=t<15?1+.08*ease(t/14):t<51?1+.24*ease((t-33)/17):1+.1*ease((t-61)/9)*(1-ease((t-72)/17));
      g.translate(768+shock*18*Math.sin(t*7),384+shock*14*Math.cos(t*4));
      g.scale(zoom,zoom);g.translate(-768+(zoom-1)*(t>=33&&t<51?540:-680),-384);
      const scale=scene ? .77+.23*exit : 1;
      if(scene){
        g.translate(768,403-19*exit);g.scale(scale,scale);g.translate(-768,-384);
        // Fixed world bounds cover the widest shot and the blast shake.
        if(!renderShot){
          g.save();
          g.globalAlpha=1-exit;
          g.drawImage(art.im,0,843,1254,404,-272,-184,2080,1080);
          g.restore();
        }
      }
      const camera=cameraAt(t,scale);
      const lift=scene ? 19*(1-exit)/scale : 0;
      const at=(x,draw)=>{
        g.save();
        if(renderShot)anchor(g,camera,scale,lift,x);
        draw();
        g.restore();
      };
      if(renderShot){
        const view=renderShot(camera,t/30,1+shock*1.6);
        // Match the normal 30° framing while leaving room for impact shake.
        const w=1536*Math.tan(16*Math.PI/180)/Math.tan(15*Math.PI/180)/scale;
        g.drawImage(view,768-w/2,384-w/4-lift,w,w/2);
      }
      const cx=1120,cy=650+580*(1-enter);
      if(sample.charge){
        g.fillStyle='rgba(6,3,14,'+.68*inferno.chargeLevel(sample.charge,16)+')';
        g.fillRect(-500,-600,2600,1700);
      }
      g.save();
      if(renderShot)anchor(g,camera,scale,lift,cx);
      if(scene&&t<134){
        if(fire)inferno.glow(g,cx,cy-242,590,.94);
        cross(g,cx,cy,t);
      }
      if(fire&&scene){
        const blast=ease((t-110)/6),decay=ease((t-121)/13);
        if(t<134){
          purification.plume(g,cx,cy,350+blast*1230,200+enter*116+blast*750,t/30,flash(114,12),decay);
          if(t>=99&&t<128)for(const s of [-1,1])
            purification.plume(g,cx+185*s,cy-377,182,155+blast*250,t/22+s,flash(114,9),decay);
        }
      }
      g.restore();
      const striking=t>=33&&t<card.c.uppercutEnd;
      const actor=t<15?card:striking?punch:pose;
      const source=t<15?clips.find(v=>v.file===card.c.file&&v.move==='Purification'):pose.c;
      const ax=t<15?476+ease(t/9)*110:striking?398+158*ease((t-57)/13):387;
      const angle=Math.atan2(camera.x-camera.lookX,camera.z);
      const cast=(asset,index,x,y,flip,air=0,prone=0)=>at(x,()=>shadow(g,asset,index,x,y,flip,617,air,angle,scene?cx:768,prone));
      const attacker={...actor,c:source};
      const frame=card.c.sequence[striking?Math.max(48,t):t];
      const ay=t<15||striking?0:-48;
      cast(attacker,frame,ax,ay,false);
      let victim;
      if(target){
        if(t<15){
          const recoil=clamp((t-9)/5);
          victim=[opponent,Math.round(4*clamp(t/9)+3*recoil),925+75*recoil,0,true];
        }else if(t>=114){
          const age=t-114,f=clamp(age/25);
          cast(opponent,launchIndex(age),cx-252*f,landingOffset(age),true,1-ease((f-.55)/.45),ease((f-.65)/.35));
        }else if(t>=33){
          const f=clamp((t-72)/16);
          const x=710+(cx-710)*f;
          if(t<85)victim=[opponent,t<70?0:Math.round(4+6*ease((t-70)/9)),x,-370*f*(1-f),true];
          else victim=[recoilPose,Math.min(t-85,20),x,cy-619+7*flash(88,5),false];
        }
        if(victim)cast(...victim,ease((t-70)/8));
      }
      const drawAttacker=()=>inferno.sprite(g,attacker,frame,ax,ay,false);
      if(!striking)at(ax,drawAttacker);
      if(victim)at(victim[2],()=>inferno.sprite(g,...victim));
      else if(target&&t>=114)at(cx-252*clamp((t-114)/25),()=>launch(g,opponent,t,cx,mode));
      if(striking)at(ax,drawAttacker);
      if(sample.charge)at(ax,()=>inferno.chargeLight(g,ax+70,330,sample.charge,16));
      if(fire&&t>=114&&t<129){
        const age=t-114,rise=ease((age+1)/5),fade=ease((age-5)/10);
        const x=cx-252*age/25;
        at(x,()=>{
          g.globalAlpha=.94*(1-fade);
          purification.plume(g,x,554+age*3,290+rise*350,220+rise*315,
            t/24+.73,1-ease(age/9),fade);
        });
      }
      if(target){
        for(const [hit,x,y] of [[9,830,287],[70,685,238],[88,cx,275],[114,cx,270]]){
          if(t>=hit&&t<hit+10)at(x,()=>hurtFx.impact(g,x,y,(t-hit)/10,mode,1,-1,.42));
        }
      }
      if(fire)sparks(g,t,1-ease((t-130)/20));
    }
    const burst=Math.max(flash(15,3),flash(33,3),flash(63,3),shock*.55,flash(114,5));
    g.fillStyle='rgba(255,235,189,'+burst+')';g.fillRect(-800,-500,3200,1800);
    g.restore();
  }
  return {draw,load};
})();
