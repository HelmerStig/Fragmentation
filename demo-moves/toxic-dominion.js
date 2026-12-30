const toxicDominion=(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x));
  const lands=[50,58,66];
  const spots=[805,1030,1230];
  function load(card,preview){
    finalWarning.load(card,['Idle','HurtHigh','HurtMedium','HeavyKnockback']);
    toxicCurtain.load(card);
    card.parts={};
    for(const move of ['DominionCast','DominionBash','DominionShoulder']){
      const im=new Image();
      im.onload=()=>{card.shown=-1};
      im.src=(preview?'assets/previews/Nazy/':'../Nazy/Trimmed/')+move+'.png';
      card.parts['Nazy/Trimmed/'+move]={im,ratio:preview?1/3:1};
      card.assets.push({im});
    }
  }
  // A single shared half-resolution buffer for all preview cards.
  let vapor;
  function shader(){
    const canvas=document.createElement('canvas');
    canvas.width=768;canvas.height=384;
    const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function attach(type,code){
      const s=gl.createShader(type);
      gl.shaderSource(s,code);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    attach(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    attach(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform float t;
      uniform vec3 start,center;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 p=gl_FragCoord.xy*2.-vec2(0.,151.);
        vec2 q=p/95.-vec2(t*.012,t*.047);
        q+=noise(q*.73+vec2(t*.02,0.))*1.6;
        float n=noise(q)*.55+noise(q*2.15)*.27+noise(q*4.3)*.13+noise(q*9.)*.05;
        float d=0.;
        for(int i=0;i<3;i++){
          float age=max(0.,t-start[i]);
          float rise=smoothstep(0.,14.,age);
          float spread=smoothstep(6.,46.,age);
          vec2 offset=vec2(p.x-center[i]+spread*160.+(n-.5)*122.,p.y*.82);
          float r=length(offset/vec2(90.+spread*460.+max(p.y,0.)*.17,65.+rise*490.));
          d+=rise*(1.-smoothstep(.15,1.12,r));
        }
        float curtain=smoothstep(72.,96.,t)*(1.-smoothstep(102.,119.,t));
        d+=curtain*1.65*(1.-smoothstep(.25,1.,length((p-vec2(435.,210.))/vec2(480.,455.))));
        float a=smoothstep(.04,.98,d*.74+n*.85-.42)*smoothstep(-52.,9.,p.y)*smoothstep(0.,.16,d);
        vec3 color=mix(vec3(.015,.14,.08),vec3(.24,.81,.095),smoothstep(.18,.79,n));
        color+=vec3(.52,.46,.08)*smoothstep(.60,.90,n);
        float thin=1.-.52*smoothstep(780.,1030.,p.x);
        gl_FragColor=vec4(color,a*thin*(1.-smoothstep(113.,148.,t)));
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'p');
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    gl.uniform3fv(gl.getUniformLocation(program,'start'),lands);
    gl.uniform3fv(gl.getUniformLocation(program,'center'),spots);
    const time=gl.getUniformLocation(program,'t');
    return (ctx,t)=>{
      gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLES,0,3);
      ctx.drawImage(canvas,0,0,1536,768);
    };
  }
  function sounds(context,buffers){
    if(buffers.has('charge-nazy-2'))return;
    for(const [name,duration] of [['charge-nazy-2',.5],['filtered-breath',.9],['gas-burst',1.08]]){
      const b=context.createBuffer(1,Math.ceil(duration*context.sampleRate),context.sampleRate);
      const a=b.getChannelData(0);
      let seed=295,lo=0,hi=0;
      for(let i=0;i<a.length;i++){
        const u=i/a.length,t=u*duration;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        lo+=(noise-lo)*.074;hi+=(noise-hi)*.36;
        const swell=Math.sin(Math.PI*u);
        if(name==='filtered-breath'){
          a[i]=Math.tanh((hi-lo)*1.6)*swell*(.54+.17*Math.sin(29*t));
        }else if(name==='gas-burst'){
          a[i]=(1-u)*Math.tanh((1.7*lo+Math.sin(409*t))*Math.exp(-25*t)+.41*noise);
        }else{
          a[i]=swell*(.31*Math.sin(232*t+3280*t*t)+.23*Math.sin(391*t)+lo);
        }
      }
      buffers.set(name,b);
    }
  }
  function cues(c){
    const mark=frame=>track=>{
      const f=track.frames[frame-track.cfg.start];
      return f?f.at_tick*1000/60:null;
    };
    const rows=[[mark(5),'warning-draw',.49,.78,'air',false],
      [mark(19),'filtered-breath',.82,1,'air',false],
      [mark(88),'filtered-breath',.91,.88,'air',false],
      [mark(154),'warning-draw',.45,.95,'air',false]];
    lands.forEach((f,i)=>rows.push([mark(f),'gas-burst',.79,1.08-.09*i,'air',false]));
    c.contacts.forEach((_,i)=>{
      const final=i===c.contacts.length-1;
      rows.push([track=>{
        const h=track.hits?.[i];
        return h?h.at_tick*1000/60:null;
      },final?'punch-heavy':'punch-light',final?1:.36,final ? .76 : 1+i%2*.15,'air',true]);
    });
    return rows;
  }
  function cloud(ctx,t){
    if(vapor===undefined){
      try{vapor=shader()}catch(e){console.warn('Toxic Dominion',e);vapor=null}
    }
    if(vapor)vapor(ctx,t);
    else for(const [i,x] of spots.entries()){
      if(t>=lands[i])toxicCurtain.mist(ctx,x,t-lands[i],1.9,clamp((148-t)/28));
    }
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=0;i<80;i++){
      const age=t-lands[i%3];
      if(age<0)continue;
      const u=(age/35+i*.618)%1;
      ctx.globalAlpha=(1-u)*clamp(age/8)*clamp((143-t)/24);
      ctx.fillStyle=i%2?'#abff37':'#48f668';
      ctx.fillRect(spots[i%3]+Math.sin(61*i+u)*215-u*340,610-u*470,3+i%3,6);
    }
    ctx.restore();
  }
  function cans(ctx,card,t){
    const anchors=[[215,333],[207,301],[175,288],[159,264],[147,233],[130,194],[162,165],[324,93]];
    if(t>=29&&t<37){
      const [x,y]=anchors[Math.floor(t)-29];
      for(let i=-1;i<=1;i++)toxicCurtain.capsule(ctx,card.can,x+i*41,y+Math.abs(i)*16,i*.58);
    }
    if(t<37)return;
    for(let i=0;i<3;i++){
      const age=t-lands[i];
      if(age<0){
        const u=(t-37)/(lands[i]-37);
        const fan=clamp((t-37)/4)*clamp((1-u)*1.8);
        toxicCurtain.capsule(ctx,card.can,565+(spots[i]-565)*u+(i-1)*130*fan,180+400*u-4*u*(1-u)*(62+i*45),
          (i-1)*.52*(1-u)+u*4.712);
      }else if(age<22){
        if(age<8)toxicCurtain.capsule(ctx,card.can,spots[i],580,Math.PI/2,1-age/8);
        toxicCurtain.dissolve(ctx,spots[i],580,age);
      }
    }
  }
  function draw(ctx,card,sample,target,mode,smoke){
    const {track,c}=card;
    const tick=sample.time*.06+1e-7;
    const frame=track.frames[sample.index];
    const t=sample.frame+Math.min(.999,clamp((tick-frame.at_tick)/frame.duration_ticks));
    const hit=track.hits?.filter(h=>h.at_tick<=tick).at(-1);
    const age=hit?tick-hit.at_tick:Infinity;
    const finish=hit?.on_hit==='HeavyKnockback';
    const shock=finish?clamp(1-age/15):0;
    const x=540*clamp((t-100)/21)-75*clamp((t-128)/16);
    const sheet=card.parts[c.textures[sample.frame-1]]||card;
    const region=frame.region.map(v=>v*(sheet.ratio||1));
    ctx.save();
    ctx.translate(shock*15*Math.sin(tick*2),-shock*9);
    const power=clamp((t-48)/22)*clamp((148-t)/27);
    ctx.fillStyle='rgba(6,4,18,'+(sample.charge ? .5 : .31*clamp((174-t)/25))+')';
    ctx.fillRect(-240,-240,2016,1248);
    if(smoke&&power){
      ctx.save();ctx.translate(825,608);ctx.scale(1,.18);
      const glow=ctx.createRadialGradient(0,0,0,0,0,750);
      glow.addColorStop(0,'rgba(136,255,41,'+power*.78+')');glow.addColorStop(1,'#30ff0000');
      ctx.fillStyle=glow;ctx.fillRect(-750,-750,1500,1500);ctx.restore();
    }
    if(target){
      const reaction=finish?3:age<11?(hit.on_hit==='HurtHigh'?1:2):0;
      const {im,cells}=card.assets[reaction];
      const u=finish?clamp((age-5)/27):0;
      const pose=finish?Math.floor(u*(cells.length-1)):reaction?Math.floor(7+age*1.65):Math.floor(t*.5)%cells.length;
      ctx.save();ctx.translate(1536+(finish?30*u:15*clamp(1-age/7)),0);ctx.scale(-1,1);
      ctx.drawImage(im,...cells[pose].map(v=>v/3),0,0,768,768);
      ctx.restore();
    }
    ctx.drawImage(sheet.im,...region,x,0,768,768);
    if(sample.charge)inferno.chargeLight(ctx,395,310,sample.charge,16,2,{im:sheet.im,region,x:x+384});
    cans(ctx,card,t);
    if(smoke&&t>=50&&t<148){
      cloud(ctx,t);
      if(t>=80&&t<101){
        ctx.save();ctx.globalAlpha=clamp((t-80)/8)*clamp((101-t)/3);
        ctx.shadowBlur=23;ctx.shadowColor='#65ff08';ctx.fillStyle='#ccff52';
        for(const [cx,cy,r] of [[403,167,11],[438,169,7]]){
          ctx.beginPath();ctx.ellipse(cx,cy,r,13,0,0,Math.PI*2);ctx.fill();
        }
        ctx.restore();
      }
    }
    if(target&&age<14)hurtFx.impact(ctx,1070,finish?290:hit.on_hit==='HurtHigh'?213:344,age/14,mode,finish?1.8:.65);
    ctx.restore();
  }
  return {draw,load,sounds,cues};
})();
