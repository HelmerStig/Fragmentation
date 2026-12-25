const purification=(()=>{
  const ignition=.24,flightEnd=.63,rumbleMs=380,fractureAt=.58;
  function cueTime(move,marker,{impactMs,ms}){
    if(impactMs==null)return null;
    const column=move==='Hellfire';
    if(marker==='charge')return column?Math.max(0,impactMs-rumbleMs):impactMs*ignition;
    if(marker==='embers')return impactMs+(ms-impactMs)*(column?fractureAt:flightEnd);
    return impactMs;
  }
  const fragment=`
    precision highp float;
    uniform float t,flight,burst,column,fracture;
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      if(column>0.){
        vec2 uv=gl_FragCoord.xy/vec2(512.,320.);
        float h=uv.y;
        float x=uv.x*2.-1.;
        vec2 v=vec2(x*4.,h*5.-t*9.);
        float n=noise(v)*.52+noise(v*2.35)*.32+noise(v*5.7)*.16;
        float sway=(noise(vec2(h*4.-t*5.,t))-.5)*.32*h;
        float d=abs(x+sway+(n-.5)*.33);
        float heat=1.18-d*1.95-h*.71+(n-.5)*1.3;
        heat+=burst*(.39+.32*sin(22.*x+4.*n)-.22*h);
        heat-=smoothstep(.72,1.,h)*.68;
        float a=smoothstep(.04,.17,heat)*(1.-smoothstep(.91,1.,h))*(1.-smoothstep(.87,1.,abs(x)));
        // Break up the foot of the plume across the ground plane.
        if(h<.24){
          float grit=noise(vec2(x*39.,h*48.-t*11.));
          float rim=.037+.088*x*x+.065*(.5-n)+.043*(.5-grit);
          a*=smoothstep(max(.001,rim-.019),rim+.066,h);
          heat-=.52*(1.-smoothstep(.02,.16,h));
        }
        vec3 c=mix(vec3(.94,.035,.005),vec3(1.,.51,.01),smoothstep(.16,.67,heat));
        c=mix(c,vec3(1.,1.,.79),smoothstep(.65,1.13,heat));
        if(fracture>0.){
          float cell=noise(uv*vec2(34.,49.))*.75+noise(uv*93.)*.25;
          float edge=cell-fracture;
          a*=smoothstep(0.,.04,edge);
          c=mix(c,vec3(1.,.88,.34),1.-smoothstep(.0,.17,edge));
        }
        gl_FragColor=vec4(c*a,a);
        return;
      }
      vec2 p=(gl_FragCoord.xy-vec2(300.,160.))/66.;
      vec2 v=p*vec2(3.-flight*2.,4.)-t*vec2(flight*12.,3.);
      float n=.6*noise(v)+.3*noise(v*2.3)+.1*noise(v*5.7);
      float tail=max(0.,-p.x)*flight;
      vec2 d=p;
      d.x+=tail*.78;
      d.y-=tail*.09+max(0.,p.y)*.16*(1.-flight);
      float r=length(d);
      float heat=1.18-r+(n-.5)*(.7+tail*.34)-tail*.09;
      // Keep turbulence in the wake while the leading edge follows a sphere.
      if(flight>0.){
        float radius=length(p);
        float z=sqrt(max(0.,1.-radius*radius));
        float orb=1.13-radius+.12*z+(n-.5)*.09;
        float wake=heat-.31*smoothstep(-2.,-.3,p.x);
        float head=mix(max(orb,wake),orb,smoothstep(-.85,-.13,p.x));
        heat=mix(heat,head,smoothstep(0.,.65,flight));
      }
      float ring=abs(length(p)-.42-burst*1.52);
      heat=max(heat-burst*1.6,step(.001,burst)*(.9-ring*2.7+n*.6-burst*.85));
      vec3 color=mix(vec3(.94,.045,.006),vec3(1.,.49,.018),smoothstep(.1,.52,heat));
      color=mix(color,vec3(1.,.99,.74),smoothstep(.49,.94,heat));
      float alpha=smoothstep(.04,.2,heat)*(1.-smoothstep(.54,1.,burst));
      alpha*=1.-smoothstep(3.55,4.46,tail);
      gl_FragColor=vec4(color*alpha,alpha);
    }`;
  function renderer(){
    const layer=document.createElement('canvas');
    layer.width=512;layer.height=320;
    const gl=layer.getContext('webgl',{antialias:false,depth:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
    }
    attach(gl.VERTEX_SHADER,'attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}');
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    const a=gl.getAttribLocation(program,'a');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const uniforms=['t','flight','burst','column','fracture'].map(k=>gl.getUniformLocation(program,k));
    return (...values)=>{
      if(gl.isContextLost())return null;
      values.forEach((value,i)=>gl.uniform1f(uniforms[i],value));
      gl.drawArrays(gl.TRIANGLES,0,3);
      return layer;
    };
  }
  let render;
  // Palm centres in the 768 px source cells, indexed from one.
  const palms=[[1,444,375],[7,394,402],[9,329,399],[11,265,350],
    [22,265,350],[23,278,356],[24,281,383],[25,351,413],
    [27,558,404],[29,709,256]];
  // Fixed seeds keep the burst reproducible when stepping through the clip.
  const fragments=Array.from({length:460},(_,i)=>{
    const rand=k=>(Math.sin(i*37.17+k*19.31)*43758.54%1+1)%1;
    const h=rand(1);
    return {x:(rand(2)-.5)*(220-140*h),y:-12-h*495,
      vx:(i%2?1:-1)*(65+rand(3)*305),vy:(rand(4)-.68)*310,
      start:rand(5)*.24,life:.36+rand(6)*.39,size:1.6+rand(7)*5};
  });
  function shatter(ctx,progress){
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=1;
    ctx.lineCap='round';
    for(const p of fragments){
      const age=progress-p.start;
      if(age<0||age>=p.life)continue;
      const f=age/p.life;
      const x=p.x+p.vx*age,y=p.y+p.vy*age+330*age*age;
      if(y>25)continue;
      const tail=Math.min(age,.068*(1-f));
      ctx.strokeStyle=f<.2?'#fff39c':f<.48?'#ffac24':f<.76?'#ff5910':'#c92a08';
      ctx.lineWidth=p.size*(1-f);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x-p.vx*tail,y-tail*(p.vy+660*age));
      ctx.stroke();
    }
  }
  function hellfire(ctx,time,impactMs,ms){
    const t=time/1000;
    const phase=(time-impactMs)/(ms-impactMs);
    const clamp=v=>Math.min(1,Math.max(0,v));
    const charge=clamp(1+(time-impactMs)/rumbleMs);
    if(!charge)return;
    const progress=clamp((phase-fractureAt)/(1-fractureAt));
    const fracture=clamp(progress/.31);
    const rise=1-Math.pow(1-clamp(phase/.115),3);
    const blast=phase<0?0:Math.pow(1-clamp(phase/.24),2);
    const height=612*rise;
    const width=400+70*rise+275*blast+14*Math.sin(t*35);
    const x=735,y=615;
    ctx.save();
    ctx.globalAlpha=charge*(1-fracture);
    ctx.globalCompositeOperation='source-atop';
    const light=ctx.createRadialGradient(x,460,100,x,460,475);
    light.addColorStop(0,'#ff7600');
    light.addColorStop(1,'#ff360000');
    ctx.fillStyle=light;
    ctx.fillRect(0,0,x,768);
    ctx.globalCompositeOperation='source-over';
    ctx.translate(x,y);
    ctx.save();
    ctx.scale(charge+blast*.85,.19+blast*.4);
    const glow=ctx.createRadialGradient(0,0,0,0,0,205);
    glow.addColorStop(0,'#fff7ac');
    glow.addColorStop(.4,'#ff7200');
    glow.addColorStop(1,'#ff280000');
    ctx.fillStyle=glow;
    ctx.fillRect(-205,-205,410,410);
    ctx.restore();
    if(progress>0)shatter(ctx,progress);
    if(fracture===1){ctx.restore();return;}
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    if(height>0){
      if(render===undefined)render=renderer();
      const layer=render?.(t,0,blast,1,fracture);
      const depth=Math.min(46,height*.14);
      if(layer)ctx.drawImage(layer,-width/2,-height,width,height+depth);
      else{
        const flame=ctx.createLinearGradient(0,0,0,-height);
        flame.addColorStop(0,'#ff760000');
        flame.addColorStop(.14,'#fff7ac');
        flame.addColorStop(.45,'#ff7200');
        flame.addColorStop(1,'#ff280000');
        ctx.fillStyle=flame;
        ctx.fillRect(-77,-height,154,height);
      }
    }
    if(phase>=0 && phase<.45){
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      const wave=clamp(phase/.24);
      const radius=60+320*(1-(1-wave)**3);
      ctx.globalAlpha=blast;
      const flash=ctx.createRadialGradient(0,-95,0,0,-95,330);
      flash.addColorStop(0,'#fffac1');
      flash.addColorStop(.38,'#ff912a');
      flash.addColorStop(1,'#ff380000');
      ctx.fillStyle=flash;
      ctx.fillRect(-330,-425,660,660);
      ctx.strokeStyle='#ffae4a';
      ctx.lineWidth=2+10*blast;
      ctx.beginPath();
      ctx.ellipse(0,0,radius,radius*.18,0,0,2*Math.PI);
      ctx.stroke();
      // Deterministic arcs keep playback and frame scrubbing identical.
      for(let i=0;i<76;i++){
        const f=clamp(phase/(.22+.023*(i%11)));
        const angle=i*2.4;
        const dx=Math.cos(angle)*(45+f*(235+95*Math.sin(7*i)));
        const dy=-f*(240+390*Math.abs(Math.sin(angle)))+215*f*f;
        ctx.globalAlpha=(1-f)**2;
        ctx.strokeStyle=i%3?'#ff741c':'#ffdf87';
        ctx.lineWidth=2+i%5;
        ctx.beginPath();
        ctx.moveTo(dx,dy);
        ctx.lineTo(dx*(.78+.2*f),dy*(.78+.2*f));
        ctx.stroke();
      }
      ctx.restore();
    }
    // Short, low arcs scatter embers in front of and beside the column.
    if(height>0){
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<132;i++){
        const f=(t*(1.9+i%9*.23)+i*.618034)%1;
        const span=width*(.13+.32*(.5+.5*Math.sin(i*37)));
        const dx=(i%2?1:-1)*span*(.35+.65*f);
        const z= Math.sin(i*4.73)*32*Math.sqrt(1-(dx/width)**2);
        const dy=z-(9+43*(i%7)/6)*4*f*(1-f);
        ctx.globalAlpha=(1-fracture)*rise*Math.sin(f*Math.PI);
        ctx.strokeStyle=i%4?'#ff5210':'#ffb537';
        ctx.lineWidth=1+(i%6)*(1-f);
        ctx.beginPath();
        ctx.moveTo(dx,dy);
        ctx.lineTo(dx*.94,dy+5-10*f);
        ctx.stroke();
      }
      ctx.restore();
    }
    for(let i=0;i<60;i++){
      const f=(t*(1.4+i%4*.24)+i*.618)%1;
      const dx=Math.cos(i*2.4)*(90+f*72)*charge;
      const dy=-f*(50+height*.9);
      ctx.strokeStyle=i%3?'#ff6015':'#ffd05a';
      ctx.lineWidth=(1-f)*3;
      ctx.beginPath();
      ctx.moveTo(dx,dy);
      ctx.lineTo(dx*.97,dy+f*12);
      ctx.stroke();
    }
    ctx.restore();
  }
  const trailSeeds=Array.from({length:204},(_,i)=>Math.abs(Math.sin(i*37.17+19.31)*43758.54)%1);
  function fireTrail(ctx,x,y,u,burst,scale){
    const rand=i=>trailSeeds[i];
    ctx.save();
    ctx.lineCap='round';
    for(let i=0;i<118;i++){
      const seed=rand(i+61);
      const life=.26+.38*seed;
      const age=((u+burst*.59)/life+rand(i+7))%1;
      if(age*life>u+burst*.59)continue;
      const side=i%2?1:-1;
      const angle=.42+1.6*rand(i+33);
      const distance=age*life*606;
      const sx=x+Math.cos(angle)*70*scale-distance;
      const sy=y+side*(Math.sin(angle)*70*scale+age*(15+rand(i+14)*76))-age*age*48;
      ctx.globalAlpha=(1-burst)*(1-age)*Math.min(1,u*10);
      ctx.strokeStyle=age<.2?'#fff5a4':age<.54?'#ff9b24':'#ff4212';
      ctx.lineWidth=(1.5+3*rand(i+86))*(1-age);
      ctx.beginPath();
      ctx.moveTo(sx,sy);
      ctx.lineTo(sx-(4+18*seed)*(1-age),sy+side*2-age*3);
      ctx.stroke();
    }
    ctx.restore();
  }
  function draw(ctx,{time,frame},{impactMs,ms},move){
    if(impactMs==null)return;
    if(move==='Hellfire')return hellfire(ctx,time,impactMs,ms);
    const q=(time-impactMs)/(ms-impactMs);
    const u=Math.min(1,Math.max(0,q/flightEnd));
    const burst=Math.max(0,(q-flightEnd)/(1-flightEnd));
    const charge=Math.min(1,Math.max(0,(time-impactMs*ignition)/(impactMs*(1-ignition)||1)));
    if(!charge)return;
    const [,px,py]=palms.findLast(k=>k[0]<=frame);
    const x=q<0?px:709+606*u,y=q<0?py:256;
    const t=time/1000,s=.18+.59*charge+.23*Math.min(1,u*7);
    ctx.save();
    function glow(radius,color){
      const g=ctx.createRadialGradient(x,y,0,x,y,radius);
      g.addColorStop(0,color);
      g.addColorStop(1,'rgba(255,43,0,0)');
      ctx.fillStyle=g;
      ctx.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
    ctx.globalAlpha=Math.min(1,charge*5)*(1-burst);
    ctx.globalCompositeOperation='source-atop';
    glow(245*s,'#ff6300');
    ctx.globalCompositeOperation='source-over';
    glow(190*s+burst*100,'#ff4900da');
    if(u>0)fireTrail(ctx,x,y,u,burst,s);
    if(render===undefined)render=renderer();
    const layer=render?.(t,Math.min(1,u*4)*(1-burst),burst,0,0);
    if(layer)ctx.drawImage(layer,x-300*s,y-160*s,512*s,320*s);
    else glow(79*s+burst*90,'#fff7aa');
    for(let i=0;i<42;i++){
      const a=i*2.4,f=(i*.618+t*1.8)%1;
      const r=(34+f*97+burst*(85+i%7*10))*s;
      const dx=Math.cos(a)*r-u*(1-burst)*f*220,dy=Math.sin(a)*r-f*f*53;
      if(u>0 && !burst && dx*dx+dy*dy<(76*s)**2)continue;
      ctx.strokeStyle=i%2?'#ff6015':'#ffd05a';
      ctx.lineWidth=3*(1-f);
      ctx.beginPath();
      ctx.moveTo(x+dx,y+dy);
      ctx.lineTo(x+dx*.92,y+dy*.92);
      ctx.stroke();
    }
    ctx.restore();
  }
  function sphere(ctx,x,y,r,t,burst){
    if(render===undefined)render=renderer();
    const layer=render?.(t,0,burst,0,0);
    const s=r/66;
    if(layer)ctx.drawImage(layer,x-300*s,y-160*s,512*s,320*s);
  }
  function plume(ctx,x,y,w,h,t,blast,fracture){
    if(render===undefined)render=renderer();
    const layer=render?.(t,0,blast,1,fracture);
    if(layer)ctx.drawImage(layer,x-w/2,y-h,w,h*1.065);
    else{
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w/400,h/160);
      inferno.glow(ctx,0,-70,105,1-fracture);
      ctx.restore();
    }
  }
  return {draw,sphere,palms,plume,cueTime};
})();
