/* Camera tracks in metres. The fight stays on the XY plane throughout the shot. */
function createUnchained(engine,embedded=false,renderStage) {
  const c=clips.find(v=>v.name==='Slave'&&v.move==='Unchained');
  const track=timing.make(c,timing.preset(c));
  const cross=clips.find(v=>v.move==='BurningCross');
  let night=false,title='Unchained',generation=0,crossCard,crossTexture,crossLayer,crossTrack;
  async function prepareCross(){
    if(crossTexture)return;
    crossTrack=timing.make(cross,timing.preset(cross));
    const images=burningCross.load(cross,false,()=>{});
    // The opening punch uses the primary sheet, separate from the cinematic assets.
    const im=new Image();
    im.src='../'+cross.file+'.png';
    await Promise.all([im.decode(),...images.map(a=>a.im.decode())]);
    textures.set(cross.file,{im});
    textures.set(images[5].c.file,{im:images[5].im});
    await preload(true);
    crossCard={c:cross,im,assets:images};
    crossLayer=document.createElement('canvas');
    crossLayer.width=1536;crossLayer.height=768;
    crossTexture=engine.uploadImageTexture(crossLayer);
  }
  function select(isNight){
    generation++;
    night=isNight;
    title=night?'Burning Cross':'Unchained';
    bar.max=night?150:180;
    exit.onclick();
    bar.setAttribute('aria-label','Fotogramma di '+title);
    if(new URLSearchParams(location.search).get('super')===(night?cross:c).move)start();
  }
  const assets=['HurtMedium','HeavyKnockback',null,'HurtHigh'].map(move=>
    clips.find(v=>v.name==='KKK'&&v.move===move));
  const textures=new Map();
  const art=new Image();
  const cutImages=c.cuts.map(c=>({im:new Image(),c,ratio:1}));
  const angles='../demo-stages/assets/unchained-angles.png';
  const layer=document.createElement('canvas');
  layer.width=1728; layer.height=768;
  const g=layer.getContext('2d');
  const unit=3.08/768, world=x=>(768-x)*unit;
  let fx,loading,active=false,playing=false,elapsed=0,previous=0;
  const $=id=>document.getElementById('super'+id);
  const play=$('Play'), pause=$('Pause'), bar=$('Frame'), status=$('Status'), exit=$('Exit');
  const charge=superCharge.player(), chargeBuffers=new Map();
  const impacts=[superImpacts.cues(c),superImpacts.cues(cross)],tails=new Set();
  function silence(){
    charge.stop();
    for(const node of tails)node.stop();
    tails.clear();
  }
  function playImpacts(before,now){
    for(const [marker,name,gain,rate,channel] of impacts[Number(night)]){
      const at=marker(night?crossTrack:track);
      if(!(before<at&&at<=now))continue;
      const node=audioContext.createBufferSource(),volume=audioContext.createGain();
      node.buffer=chargeBuffers.get(name);
      node.playbackRate.value=rate;
      volume.gain.value=.78*gain*({fire:.8,ground:.8,chain:.65,voice:.65}[channel]??1);
      node.connect(volume).connect(audioContext.destination);
      tails.add(node);
      node.onended=()=>tails.delete(node);
      node.start();
    }
  }
  let audioContext,chargeBus,audible=false;
  async function load(file){
    if(textures.has(file))return;
    const im=new Image();
    im.src=file===angles?file:'../'+file+'.png';
    await im.decode();
    textures.set(file,file===angles?{tex:engine.uploadImageTexture(im)}:{im});
  }
  // Build only the cells used by the choreography. No sheet-sized GPU allocations.
  const tile=document.createElement('canvas'),paint=tile.getContext('2d');
  function frameTexture(a,x,y,w,h){
    const key=x+','+y+','+w+','+h;
    a.frames??=new Map();
    if(a.frames.has(key))return a.frames.get(key);
    if(tile.width!==w||tile.height!==h){tile.width=w;tile.height=h}
    paint.clearRect(0,0,w,h);
    paint.drawImage(a.im,x,y,w,h,0,0,w,h);
    const tex=engine.uploadImageTexture(tile);
    a.frames.set(key,tex);
    return tex;
  }
  async function preload(isCross){
    const queue=new Map();
    function add(file,cell){
      queue.set(file+':'+cell,[file,cell]);
    }
    if(isCross){
      const stun=clips.find(v=>v.name==='Slave'&&v.move==='HurtMedium');
      for(let t=0;t<15;t++){
        add(cross.file,cross.cells[t]);
        add(stun.file,stun.cells[Math.round(11*Math.max(0,t-9)/5)]);
      }
    }else{
      for(let frame=1;frame<=c.cells.length;frame++){
        if(frame>=21&&frame<=85)continue;
        slaveSupers.draw(g,{c,assets},{frame},true,2,pose=>{
          add(pose.victim.file,pose.victim.cells[pose.index]);
          if(!pose.angle)add(pose.texture,pose.region);
          return false;
        });
      }
    }
    let count=0;
    // Finish each large source sheet before switching to another decoded image.
    for(const [file,cell] of [...queue.values()].sort(([a],[b])=>a.localeCompare(b))){
      frameTexture(textures.get(file),...cell);
      if(++count%8===0)await new Promise(resolve=>setTimeout(resolve,0));
    }
    engine.gl.flush();
  }
  function toggle(on){
    if(!on)silence();
    playing=on; previous=null;
    pause.textContent=on?'Pausa':'Riprendi';
  }
  const duration=()=>night?crossTrack.ms:track.ms;
  async function prepare(){
    if(!loading){
      const files=new Set([...c.textures,...assets.filter(Boolean).map(a=>a.file)]);
      art.src='../demo-moves/assets/slave-specials/unchained.png';
      const inserts=cutImages.map(({im,c})=>{
        files.delete(c.file);
        im.src='../'+c.file+'.png';
        return im.decode();
      });
      loading=Promise.all([...inserts,art.decode(),load(angles),...[...files].map(load)]).then(()=>preload(false));
    }
    await loading;
    fx??=engine.uploadImageTexture(layer);
  }
  async function start(frame=1){
    const request=++generation;
    play.disabled=true;
    status.textContent='Caricamento…';
    try{
      await (night?prepareCross():prepare());
      if(request!==generation)return;
      silence();
      active=true;
      elapsed=frame===1?inferno.chargeStart:(frame-1)*1000/30;
      toggle(frame===1);
      pause.disabled=bar.disabled=exit.disabled=false;
      play.textContent='↻ '+title;
    }catch(error){
      if(request!==generation)return;
      loading=null;
      status.textContent='Errore caricamento sprite';
      console.error(error);
    }finally{if(request===generation)play.disabled=false}
  }
  if(!embedded){
  const audio=$('Audio');
  audio.onclick=async()=>{
    audio.disabled=true;
    try{
      if(audible){
        audible=false;
        silence();
      }else{
        audio.textContent='Caricamento…';
        audioContext??=new AudioContext();
        await audioContext.resume();
        if(!chargeBus){
          chargeBus=audioContext.createGain();
          chargeBus.gain.value=.78*.8;
          chargeBus.connect(audioContext.destination);
        }
        const keys=new Set([superCharge.key(cross),superCharge.key(c),...superImpacts.sounds,...superImpacts.cinematicSounds]);
        await Promise.all([...keys].map(async key=>{
          if(chargeBuffers.has(key))return;
          const res=await fetch('../demo-moves/audio/'+key+'.wav');
          if(!res.ok)throw Error(key);
          chargeBuffers.set(key,await audioContext.decodeAudioData(await res.arrayBuffer()));
        }));
        audible=true;
      }
      audio.textContent=audible?'Audio ON':'Audio OFF';
      audio.setAttribute('aria-pressed',String(audible));
    }catch(error){audio.textContent='Riprova audio';console.error(error)}
    finally{audio.disabled=false}
  };
  play.onclick=()=>start();
  pause.onclick=()=>{
    if(elapsed>=duration())elapsed=inferno.chargeStart;
    toggle(!playing);
  };
  bar.oninput=()=>{toggle(false);elapsed=(Number(bar.value)-1)*1000/30};
  exit.onclick=()=>{
    active=false;toggle(false);
    pause.textContent='Pausa';
    pause.disabled=bar.disabled=exit.disabled=true;
    play.disabled=false;
    play.textContent='▶ '+title+' · LV3';status.textContent=(night?'KKK':'Slave')+' · '+(night?'5,5':'6,5')+' s';bar.value=1;
  };
  }
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  // frame, target X/Y, orbit angle, distance, camera elevation
  const keys=[
    [1,0,1.15,0,7.3,1.5],[19,0,1.18,7,6.6,1.5],
    [30,.46,1.42,26,4.82,1.78],[38,.22,1.25,26,5.85,1.62],
    [55,.68,1.14,0,5.6,1.45],[68,.60,1.29,-17,4.9,1.35],
    [84,.46,1.30,-8,4.7,1.63],[95,.36,1.18,10,5.25,1.05],
    [103,.36,1.23,18,6.3,.57],[110,-.86,1.47,8,7.45,1.35],
    [119,-1.42,1.55,0,6.65,2.4],[131,-1.3,1.32,-14,7.1,3.8],
    [139,-.62,1.05,-6,7.1,2.1],[150,0,1.15,0,7.3,1.5]
  ];
  function shot(t,shake,charge){
    const i=keys.findIndex(k=>k[0]>=t);
    const b=keys[i],a=keys[Math.max(0,i-1)];
    const p=ease((t-a[0])/(b[0]-a[0]||1));
    const [,cx,cy,yaw,r,y]=a.map((v,j)=>v+(b[j]-v)*p);
    const angle=yaw*Math.PI/180;
    const defocus=t<=20?1.9*ease((t-4)/12):3.2*ease((t-92)/11)*(1-ease((t-106)/12));
    return {x:cx+r*Math.sin(angle),y,z:1.3+r*Math.cos(angle),defocus,dim:.65*inferno.chargeLevel(charge||0,16),
      lookX:cx+shake*.003*Math.sin(t*7),lookY:cy+shake*.003*Math.cos(t*3),lookZ:1.3,fov:30/inferno.chargeZoom(charge||0)};
  }
  function actor(file,[x,y,w,h],center,flipX,lift=0,tilt=0,groundSquash=0){
    const a=textures.get(file);
    return {x:world(center),y:lift*unit,z:flipX?1.31:1.3,height:768*unit,
      footRatio:151/768,flipX,tilt,groundSquash,tex:frameTexture(a,x,y,w,h),uvRect:[0,0,1,1]};
  }
  let cached;
  function angleSprite(ax,{region:[x,y,w,h],size,foot}){
    return {x:world(ax),y:0,z:1.31,height:size*unit,
      footRatio:1-foot,flipX:true,tex:textures.get(angles).tex,
      uvRect:[x/4096,y/2048,(x+w)/4096,(y+h)/2048]};
  }
  // Keep the live stage projection until the illustrated cut to the fist.
  function opening(ctx,sample,camera,fighters){
    const t=sample.frame-1;
    const [attacker,victim]=fighters;
    const charge=sample.charge;
    const stun=crossCard.assets[5].c;
    const recoil=Math.max(0,(t-9)/5);
    const strike=actor(cross.file,cross.cells[t],768,false);
    const hurt=actor(stun.file,stun.cells[Math.round(11*recoil)],768,true);
    const x=attacker.x+1.25*ease(t/9);
    const hitX=victim.x-.31;
    const pair=[
      t===0?attacker:{...attacker,x,tex:strike.tex,uvRect:strike.uvRect},
      t<=9?victim:{...victim,x:victim.x+.24*recoil,tex:hurt.tex,uvRect:hurt.uvRect}
    ];
    ctx.clearRect(0,0,1536,768);
    if(charge){
      const size=attacker.height/unit;
      ctx.save();
      ctx.translate(768+x/unit,617);
      ctx.scale(size/768,size/768);
      ctx.translate(0,-617);
      inferno.chargeLight(ctx,35,330,charge,16,3,{...attacker.pose,x:0});
      ctx.restore();
    }
    if(t>=9)hurtFx.impact(ctx,768+hitX/unit,377,(t-9)/10,2,1,-1,.42);
    if(charge||t>=9)pair.push({effect:true,x:0,z:1.37,height:768*unit,cellAspect:2,
      footRatio:151/768,tex:crossTexture,uvRect:[0,0,1,1]});
    return {stageOpening:true,camera:{...camera,fov:camera.fov/inferno.chargeZoom(charge||0),dim:.68*inferno.chargeLevel(charge||0,16)},fighters:pair};
  }
  let lastCrossFrame=0;
  function render(now,camera,fighters){
    if(!active)return null;
    if(playing){
      // Start on the first visible frame. Loading and shader warmup must not skip the charge.
      const waiting=engine.pendingTextures>0||play.disabled||document.hidden||(night&&fighters?.length<2);
      const delta=waiting||previous===null?0:Math.max(0,now-previous);
      previous=waiting?null:now;
      const before=elapsed;
      elapsed=elapsed<0?Math.min(0,elapsed+Math.min(delta,100)):Math.min(duration(),elapsed+delta);
      if(audible){
        if(waiting)silence();
        else{
          charge.sync(chargeBuffers.get(superCharge.key(night?cross:c)),chargeBus,elapsed-inferno.chargeStart);
          playImpacts(before,elapsed);
        }
      }
      if(elapsed===duration()){toggle(false);pause.textContent='Rivedi'}
    }
    if(night){
      const sample=inferno.superSample(crossTrack,elapsed);
      if(sample.frame>15&&sample.frame===lastCrossFrame)return {camera:{insert:crossTexture},fighters:[]};
      lastCrossFrame=sample.frame;
      const ctx=crossLayer.getContext('2d');
      let live;
      if(sample.frame<=15&&camera){
        if(fighters.length<2)return null;
        live=opening(ctx,sample,camera,fighters);
      }else{
        ctx.fillStyle='#060308';ctx.fillRect(0,0,1536,768);
        burningCross.draw(ctx,crossCard,sample,true,2,true,renderStage);
      }
      const gl=engine.gl;
      gl.bindTexture(gl.TEXTURE_2D,crossTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,crossLayer);
      bar.value=sample.frame;
      const hits=cross.contacts.filter(f=>f<=sample.frame).length;
      status.textContent=sample.charge?'Carica · LV3':sample.frame+' / 150 · '+hits+(hits===1?' colpo':' colpi');
      return live||{camera:{insert:crossTexture},fighters:[]};
    }
    return frameAt(inferno.superSample(track,elapsed),true,2,Math.min(180,1+Math.max(0,elapsed)*.03));
  }
  function frameAt(sample,target,mode,time=sample.frame){
    const t=sample.frame;
    if(cached?.frame!==t||cached.target!==target||cached.mode!==mode||cached.charge!==sample.charge){
      g.setTransform(.75,0,0,.75,288,192);
      g.clearRect(-384,-256,2304,1024);
      if(t>=21&&t<=85){
        g.setTransform(layer.width/1536,0,0,layer.height/768,0,0);
        const camera=slaveSupers.cinematic(g,art,cutImages,t,target,mode);
        const rack=target?ease((t-43)/10):0;
        const focus=t<56?[4.6*(1-rack),2.6*rack,.24+.26*rack,.64+.13*rack]:[0,target?3.2:0,.51,.76];
        cached={frame:t,camera:camera?{...camera,overlay:fx,focus,defocus:3.1}:
          {insert:fx,focus:t<36?[0,3.8,-.25,.5]:null},fighters:[],shake:0};
      }else slaveSupers.draw(g,{c,assets,im:textures.get(c.textures[0])?.im},sample,target,mode,pose=>{
        const {x,ax,lift,tilt,index,victim,texture,region,shake}=pose;
        const grounded=victim.move==='HeavyKnockback'&&index>=34?ease((t-167)/3):0;
        const fighters=[actor(victim.file,victim.cells[index],x,false,lift,tilt,grounded),
          pose.angle?angleSprite(ax,pose.angle):actor(texture,region,ax,true),
          {effect:true,x:0,z:1.33,height:1024*unit,cellAspect:2.25,footRatio:151/1024,
           tex:fx,flipX:true,uvRect:[0,0,1,1]}];
        if(t>=86&&t<128){
          const windup=c.contacts.find(hit=>hit>t)-t;
          if(windup<=2)Object.assign(fighters[1],{motion:windup===1?-15:-7,punch:true});
        }
        // Stop the trail on both contacts, including the three-frame wall hold.
        if(t>133&&t<149)Object.assign(fighters[0],{motion:13,motionY:4});
        if(t>151&&t<169)Object.assign(fighters[0],{motion:-11,motionY:-8*ease((t-151)/16)});
        if(!target)fighters.shift();
        cached={frame:t,fighters,shake};
      });
      cached.target=target;
      cached.charge=sample.charge;
      cached.mode=mode;
      const gl=engine.gl;
      gl.bindTexture(gl.TEXTURE_2D,fx);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,layer);
      if(!embedded){
        bar.value=t;
        const hits=c.contacts.filter(f=>f<=t).length;
        status.textContent=sample.charge?'Carica · LV3':t+' / 180 · '+hits+(hits===1?' colpo':' colpi');
      }
    }
    return {camera:cached.camera||shot(time>=86?time-30:time,cached.shake,sample.charge),fighters:cached.fighters,shake:cached.shake};
  }
  return {render,prepare,frameAt,select,get title(){return title},get loading(){return play?.disabled},
    get playing(){return active&&playing},get charging(){return active&&elapsed<0}};
}
