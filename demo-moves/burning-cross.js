const burningCross=(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const rand=i=>Math.abs(Math.sin(i*42.91)*41321)%1;
  const suspensionLift=94;
  function load(c,small,refresh){
    const opponent=clips.find(v=>v.name==='Slave'&&v.move==='HeavyKnockback');
    const pose=clips.find(v=>v.file===c.second);
    const stun=clips.find(v=>v.name==='Slave'&&v.move==='HurtMedium');
    const assets=[pose,null,opponent,c.recoil,c.rear,stun,...c.angles].map(clip=>{
      const preview=small&&clip?.move!=='Guard360';
      const im=new Image();
      im.onload=refresh;
      im.src=!clip?'../demo-moves/assets/kkk-specials/burning-cross.png':preview?'../demo-moves/assets/previews/'+clip.name+'/'+clip.move+'.png':'../'+clip.file+'.png';
      return {im,c:clip,ratio:preview?1/3:1};
    });
    const wood=new Image();
    wood.onload=refresh;
    wood.src='../demo-stages/assets/croce.png';
    assets.push({im:wood});
    return assets;
  }
  function soil(g,x,y,t){
    const age=t-58;
    if(age<0||age>36)return;
    g.save();g.translate(x,y);
    for(let i=0;i<88;i++){
      const p=(age-15*rand(i+8))/(10+11*rand(i+13));
      if(p<0||p>=1)continue;
      const side=i%2?1:-1;
      const dx=side*(rand(i)*96+p*(45+195*rand(i+42)));
      const dy=rand(i+11)*18-4*p*(1-p)*(25+rand(i+33)*120);
      g.save();g.translate(dx,dy);
      if(i%3===0){
        const r=22+60*p;
        const cloud=g.createRadialGradient(0,0,0,0,0,r);
        cloud.addColorStop(0,'#cb8c59');cloud.addColorStop(1,'#86513400');
        g.globalAlpha=.54*(1-p);g.fillStyle=cloud;g.fillRect(-r,-r,r*2,r*2);
      }else{
        g.rotate(side*p*9);
        g.globalAlpha=1-p*p;
        g.fillStyle=i%4?'#341f16':'#9b5b32';
        const size=3+rand(i+3)*11;
        g.fillRect(-size/2,-size/3,size,size*.7);
      }
      g.restore();
    }
    g.restore();
  }
  function cross(g,wood,x,y,t,enter){
    g.save();g.translate(x,y);
    const f=clamp((t-114)/20);
    const opening=ease((t-57)/7)*(1-ease((t-121)/13));
    g.save();g.scale(opening+.001,.13);
    const shadow=g.createRadialGradient(0,0,0,0,0,200);
    shadow.addColorStop(0,'#100803');shadow.addColorStop(.5,'#160a04db');shadow.addColorStop(1,'#190a0400');
    g.fillStyle=shadow;g.fillRect(-200,-200,400,400);g.restore();
    // Clip in ground space before moving the timber through the surface.
    g.save();g.beginPath();g.moveTo(-1600,-1800);g.lineTo(1600,-1800);g.lineTo(1600,0);
    for(let i=28;i>=-28;i--)g.lineTo(i*10,rand(i+30)*10-5);
    g.lineTo(-1600,0);g.closePath();g.clip();
    g.translate(0,590*(1-enter)-56*enter);
    if(!f)g.drawImage(wood,-285,-580,570,660);
    else for(const [u,v,w,h,side] of [[-85,-580,170,207,0],[-85,-373,170,453,0],[-285,-580,200,660,-1],[85,-580,200,660,1]]){
      g.save();
      const top=v===-580;
      g.translate(side*645*f,-375+800*f*f-(side?375:top?850:0)*f);
      g.rotate(f*(side*3+(top?1.9:.24)));
      g.translate(0,375);
      g.drawImage(wood,(u+285)*wood.width/570,(v+580)*wood.height/660,w*wood.width/570,h*wood.height/660,u,v,w,h);
      g.restore();
    }
    g.restore();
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
      canvas.width=canvas.height=768;
      mask=canvas.getContext('2d');
    }
    mask.setTransform(1,0,0,1,384,0);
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
      const y=390+32*Math.sin(Math.PI*f)-(36+suspensionLift)*(1-f)**3+landingOffset(age)+4*land;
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
  const shots=[[0,0,1.55,0],[15,12,1,.25],[56,-59,2.5,-.4],[76,-51,1.2,.25],
    [87,-47,1.05,.42],[101,-53,2.5,2.5],[113,-55,2.7,3.3],
    [121,-57,2.4,3.3],[133,-48,2.1,3.6],[134,-6,2.2,.6],[139,0,1.55,0]];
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
    // Rear sprites already include the foreshortening of the three-quarter view.
    g.scale(size*(camera.rear?1:Math.sqrt(camera.z/r)),size);
    g.translate(-x,-617);
  }
  function soften(g,radius){
    if(radius>.2)g.filter='blur('+radius.toFixed(1)+'px)';
  }
  // Feather the blurred plate away from the fist or the line of sight.
  const detail=document.createElement('canvas');
  const plate=detail.getContext('2d');
  function closeup(g,image,eyes,h){
    const w=1536*h/518;
    const paint=ctx=>ctx.drawImage(image,0,eyes?6:423,1254,404,768-w/2,384-h/2,w,h);
    paint(g);
    if(!detail.width||detail.width!==1536){detail.width=1536;detail.height=768}
    plate.clearRect(0,0,1536,768);
    plate.save();
    soften(plate,3.8);
    paint(plate);
    plate.restore();
    plate.save();
    plate.globalCompositeOperation='destination-out';
    plate.translate(eyes?805:965,eyes?319:395);
    plate.scale(eyes?870:650,eyes?200:410);
    const mask=plate.createRadialGradient(0,0,.54,0,0,1);
    mask.addColorStop(0,'black');mask.addColorStop(1,'transparent');
    plate.fillStyle=mask;plate.fillRect(-1,-1,2,2);
    plate.restore();
    g.drawImage(detail,0,0);
  }
  function shoulder(g,card,t,target,renderShot){
    const p=ease((t-28)/16),yaw=(60+12*p)*Math.PI/180;
    if(renderShot){
      const radius=4.8-.65*p;
      const view=renderShot({x:radius*Math.sin(yaw),y:1.75,z:radius*Math.cos(yaw),
        lookX:0,lookY:1.37,lookZ:0,fov:32,aspect:2,defocus:3.5},t/30,1);
      g.drawImage(view,0,0,1536,768);
    }else g.drawImage(card.assets[1].im,0,843,1254,404,0,0,1536,768);
    g.save();
    g.translate(486+52*p,800+142*p);
    g.scale(1.34+.31*p,1.34+.31*p);
    inferno.sprite(g,card.assets[6],15,0,-617,false);
    g.restore();
    if(target){
      g.save();
      g.translate(1230+65*p,172+40*Math.sin(p*Math.PI));
      g.rotate(-.08-.07*p);
      g.scale(2.42+.3*p,2.42+.3*p);
      soften(g,3.2+p);
      inferno.sprite(g,card.assets[7],9,0,-134,false);
      g.restore();
    }
  }
  function bind(g,x,y,t){
    const p=ease((t-104)/4);
    for(const side of [-1,1]){
      const start=x+side*285;
      chainHook.links(g,start,y-410,start-side*117*p,y-410+45*p,48*(1-p));
      chainHook.links(g,x+side*129,y-402,x+side*(129-244*p),y-402+142*p,24*(1-p));
    }
  }
  function draw(g,card,sample,target,mode,fire,renderShot){
    const [pose,art,opponent,recoilPose,ritual,stun]=card.assets;
    if(card.assets.some(a=>!a.im.naturalWidth))return;
    const t=sample.frame-1;
    const flash=(f,n)=>t>=f?1-ease((t-f)/n):0;
    const shock=flash(9,5)+flash(87,5)+flash(101,6)+flash(114,15)+flash(139,6);
    g.save();
      const bar=(125-82*ease((t-55)/6))*(t<15?ease(t/22):1)*(1-ease((t-113)/10));
    g.fillStyle='#060308';g.fillRect(0,0,1536,bar);g.fillRect(0,768-bar,1536,bar);
    g.beginPath();g.rect(0,bar,1536,768-2*bar);g.clip();
    const eyes=t>=45&&t<56;
    if(t>=28&&t<45){
      shoulder(g,card,t,target,renderShot);
    }else if(t>=15&&t<28||eyes){
      g.fillStyle='#090508';g.fillRect(0,0,1536,768);
      closeup(g,art.im,eyes,518*(eyes?1+.24*ease((t-45)/10):1));
      if(fire){
        if(eyes)for(const x of [430,1210])inferno.glow(g,x,319,165,.23+.19*Math.sin(t*.85));
        else inferno.glow(g,1110,416,390,flash(16,12));
        sparks(g,t,.66);
      }
    }else{
      const enter=ease((t-61)/15),exit=ease((t-129)/10);
      const rear=t>=56&&t<card.c.rearEnd;
      const scene=t>=56&&t<139;
      const zoom=t<15?1+.08*ease(t/14):rear?1+.12*ease((t-78)/9)+.07*ease((t-89)/20)-.15*ease((t-114)/14):1;
      g.translate(768+shock*18*Math.sin(t*7),384+shock*14*Math.cos(t*4));
      g.scale(zoom,zoom);g.translate(-768-(zoom-1)*(rear?160:680),-384);
      const scale=rear ? .72 : scene ? .77+.23*exit : 1;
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
      camera.rear=rear;
      const rack=ease((t-61)/14)*(1-ease((t-76)/10));
      const travel=ease((t-87)/12)*(1-ease((t-119)/17));
      const heat=fire?ease((t-108)/6)*(1-ease((t-116)/13)):0;
      camera.defocus=scene?(1.8+1.6*rack+2.3*heat)*(1-exit):0;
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
        // Refract the background only, leaving the foreground silhouettes intact.
        if(heat>0){
          const strip=8;
          for(let y=0;y<view.height;y+=strip){
            const shift=heat*(4*Math.sin(y*.045+t*.8)+2*Math.sin(y*.09-t));
            g.drawImage(view,0,y,view.width,strip,768-w/2+shift,384-w/4-lift+y*w/(2*view.height),w,strip*w/(2*view.height));
          }
        }
      }
      const cx=rear?1510:1120,cy=650-suspensionLift;
      if(sample.charge){
        g.fillStyle='rgba(6,3,14,'+.68*inferno.chargeLevel(sample.charge,16)+')';
        g.fillRect(-500,-600,2600,1700);
      }
      g.save();
      if(renderShot)anchor(g,camera,scale,lift,cx);
      if(scene&&t<134){
        if(fire)inferno.glow(g,cx,617-209*enter,590,.94*enter);
        g.save();
        soften(g,3.4*(1-ease((t-61)/14)));
        cross(g,card.assets[8].im,cx,617,t,enter);
        g.restore();
      }
      if(fire&&scene){
        const blast=ease((t-110)/6),decay=ease((t-121)/13);
        if(t<134&&enter>0){
          purification.plume(g,cx,617,350+blast*1230,enter*316+blast*750,t/30,flash(114,12),decay);
          if(t>=99&&t<128)for(const s of [-1,1])
            purification.plume(g,cx+185*s,cy-377,182,155+blast*250,t/22+s,flash(114,9),decay);
        }
      }
      if(scene)soil(g,cx,617,t);
      g.restore();
      const ax=t<15?476+ease(t/9)*110:rear?235+300*ease((t-78)/9):387;
      const angle=Math.atan2(camera.x-camera.lookX,camera.z);
      const cast=(asset,index,x,y,flip,air=0,prone=0)=>at(x,()=>shadow(g,asset,index,x,y,flip,617,air,angle,scene?cx:768,prone));
      const attacker=t<15?{...card,c:clips.find(v=>v.file===card.c.file&&v.move==='StandingMediumPunch')}:rear?ritual:pose;
      const frame=card.c.sequence[t];
      const ay=attacker===pose?-48:0;
      cast(attacker,frame,ax,ay,false);
      let victim;
      if(target){
        if(t<15){
          const recoil=clamp((t-9)/5);
          victim=[stun,Math.round(11*recoil),925+58*recoil,0,true];
        }else if(t>=114){
          const age=t-114,f=clamp(age/25);
          cast(opponent,launchIndex(age),cx-252*f,landingOffset(age),true,1-ease((f-.55)/.45),ease((f-.65)/.35));
        }else if(t<=87){
          victim=[card.assets[7],2,845,0,false];
        }else{
          // Back hits first at t=101. Arms and legs follow through after contact.
          const f=clamp((t-87)/14);
          const x=845+(cx-845)*f*(1.22-.22*f);
          const y=-300*f*(1-f)-suspensionLift*ease(f)+31*ease((t-101)/3)+7*flash(101,5);
          victim=[recoilPose,t-88,x,y,false];
        }
        if(victim)cast(...victim,ease((t-87)/8));
      }
      const drawAttacker=()=>{
        soften(g,2.7*rack+3.1*travel);
        inferno.sprite(g,attacker,frame,ax,ay,false);
      };
      if(!rear)at(ax,drawAttacker);
      if(victim)at(victim[2],()=>{
        if(t>87&&t<101){
          const [asset,index,x,y,flip]=victim;
          const f=(t-87)/14;
          for(let j=3;j>0;j--){
            g.save();
            g.globalAlpha=(4-j)*.055;
            inferno.sprite(g,asset,index,x-j*(7-2*f),y+j*(4-6*f),flip);
            g.restore();
          }
        }
        inferno.sprite(g,...victim);
      });
      else if(target&&t>=114)at(cx-252*clamp((t-114)/25),()=>launch(g,opponent,t,cx,mode));
      if(rear)at(ax,drawAttacker);
      if(target&&t>=104&&t<114)at(cx,()=>bind(g,cx,cy,t));
      if(sample.charge)at(ax,()=>inferno.chargeLight(g,ax+70,330,sample.charge,16,3,{im:attacker.im,region:attacker.c.cells[frame],ratio:attacker.ratio,x:ax,y:ay}));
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
        for(const [hit,x,y] of [[9,830,335],[87,802,207],[101,cx,cy-375],[114,cx,cy-380]]){
          if(t>=hit&&t<hit+10)at(x,()=>hurtFx.impact(g,x,y,(t-hit)/10,mode,1,-1,.42));
        }
      }
      if(fire)sparks(g,t,1-ease((t-130)/20));
    }
    const burst=Math.max(flash(15,3),flash(28,3),flash(56,3),shock*.32,flash(114,5));
    g.fillStyle='rgba(255,235,189,'+burst+')';g.fillRect(-800,-500,3200,1800);
    g.restore();
  }
  return {draw,load};
})();
