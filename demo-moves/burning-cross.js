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
      im.src=!clip?'burning-cross.png':small?'previews/'+clip.name+'/'+clip.move+'.png':'../'+clip.file+'.png';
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
  function launch(g,opponent,t,cx,mode){
    // Sample depth as well as position for the short exposure after the blast.
    const age=t-114;
    const index=Math.round(10+21*clamp(age/25)+12*clamp((age-25)/10));
    const steps=age>0&&age<25?7:0;
    for(let i=steps;i>=0;i--){
      const f=clamp((age-i*.12)/25);
      const depth=1+.24*Math.sin(Math.PI*f);
      const x=cx-252*f;
      // The airborne atlas already lifts the legs. Let depth carry the launch.
      const y=390+32*Math.sin(Math.PI*f)-36*(1-f)**3;
      g.save();
      if(i)g.globalAlpha=.105*(1-i/8);
      g.translate(x,y);
      g.scale(depth,depth);
      g.rotate(-.16*Math.sin(Math.PI*f));
      inferno.sprite(g,opponent,index,0,-390,true);
      g.restore();
    }
    if(age>=25&&age<35){
      const p=(age-25)/10;
      groundBreaker.debris(g,cx-252,p,105);
      g.save();g.translate(cx-612,0);hurtFx.landing(g,p,mode);g.restore();
    }
  }
  function draw(g,card,sample,target,mode,fire){
    const [pose,art,opponent,recoilPose,punch]=card.assets;
    if(card.assets.some(a=>!a.im.naturalWidth))return;
    const t=sample.frame-1;
    const panel=(y,h)=>g.drawImage(art.im,0,y,1254,404,0,384-h/2,1536,h);
    const flash=(f,n)=>t>=f?1-ease((t-f)/n):0;
    const shock=flash(9,5)+flash(70,5)+flash(88,8)+flash(114,15)+flash(139,6);
    g.save();
    const bar=(125-54*ease((t-48)/15))*(t<15?ease(t/22):1)*(1-ease((t-113)/10));
    g.fillStyle='#060308';g.fillRect(0,0,1536,bar);g.fillRect(0,768-bar,1536,bar);
    g.beginPath();g.rect(0,bar,1536,768-2*bar);g.clip();
    const eyes=t>=101&&t<113;
    if(t>=15&&t<33||eyes){
      g.fillStyle='#090508';g.fillRect(0,0,1536,768);
      panel(eyes?6:423,518);
      if(fire){
        if(eyes)for(const x of [430,1210])inferno.glow(g,x,319,165,.23+.19*Math.sin(t*.85));
        else inferno.glow(g,1110,416,390,flash(16,12));
        sparks(g,t,.66);
      }
    }else{
      const enter=ease((t-48)/15),exit=ease((t-129)/10);
      const scene=t>=33&&t<139;
      const zoom=t<15?1+.08*ease(t/14):1+.1*ease((t-61)/9)*(1-ease((t-72)/17));
      g.translate(768+shock*18*Math.sin(t*7),384+shock*14*Math.cos(t*4));
      g.scale(zoom,zoom);g.translate(-768-(zoom-1)*680,-384);
      if(scene){
        const scale=.77+.23*exit;
        g.translate(768,403-19*exit);g.scale(scale,scale);g.translate(-768,-384);
        // Fixed world bounds cover the widest shot and the blast shake.
        g.save();
        g.globalAlpha=1-exit;
        g.drawImage(art.im,0,843,1254,404,-272,-184,2080,1080);
        g.restore();
      }
      const cx=1120,cy=650+580*(1-enter);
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
      const striking=t>=48&&t<card.c.uppercutEnd;
      const actor=t<15?card:striking?punch:pose;
      const source=t<15?clips.find(v=>v.file===card.c.file&&v.move==='Purification'):pose.c;
      const ax=t<15?476+ease(t/9)*110:striking?398+158*ease((t-57)/13):387;
      if(t<15||t>=113)inferno.sprite(g,{...actor,c:source},card.c.sequence[t],ax,t<15?0:-48,false);
      if(target){
        if(t<15){
          const recoil=clamp((t-9)/5);
          inferno.sprite(g,opponent,Math.round(4*clamp(t/9)+3*recoil),925+75*recoil,0,true);
        }else if(t>=114){
          launch(g,opponent,t,cx,mode);
        }else if(t>=48){
          const f=clamp((t-72)/16);
          const x=710+(cx-710)*f;
          if(t<85)inferno.sprite(g,opponent,t<70?0:Math.round(4+6*ease((t-70)/9)),x,-370*f*(1-f),true);
          else inferno.sprite(g,recoilPose,Math.min(t-85,20),x,cy-619+7*flash(88,5),false);
        }
      }
      if(striking)inferno.sprite(g,punch,card.c.sequence[t],ax,0,false);
      if(target){
        for(const [hit,x,y] of [[9,830,287],[70,685,238],[88,cx,275],[114,cx,270]]){
          if(t>=hit&&t<hit+10)hurtFx.impact(g,x,y,(t-hit)/10,mode,1,-1,.42);
        }
      }
      if(fire)sparks(g,t,1-ease((t-130)/20));
    }
    const burst=Math.max(flash(15,3),flash(33,3),flash(48,4),shock*.55,flash(114,5));
    g.fillStyle='rgba(255,235,189,'+burst+')';g.fillRect(-800,-500,3200,1800);
    g.restore();
  }
  return {draw,load};
})();
