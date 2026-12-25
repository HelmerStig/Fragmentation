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
    await Promise.all([im.decode(),...images.map(a=>a.im.decode()),load(cross.file),load(images[5].c.file)]);
    crossCard={c:cross,im,assets:images};
    crossLayer=document.createElement('canvas');
    crossLayer.width=1536;crossLayer.height=768;
    crossTexture=engine.uploadImageTexture(crossLayer);
  }
  function select(isNight){
    generation++;
    night=isNight;
    title=night?'Burning Cross':'Unchained';
    exit.onclick();
    bar.setAttribute('aria-label','Fotogramma di '+title);
    if(new URLSearchParams(location.search).get('super')===(night?cross:c).move)start();
  }
  const assets=['HurtMedium','HeavyKnockback',null,'HurtHigh'].map(move=>
    clips.find(v=>v.name==='KKK'&&v.move===move));
  const textures=new Map();
  const art=new Image();
  const angles='../demo-stages/assets/unchained-angles.png';
  const layer=document.createElement('canvas');
  layer.width=1152; layer.height=512;
  const g=layer.getContext('2d');
  const unit=3.08/768, world=x=>(768-x)*unit;
  let fx,loading,active=false,playing=false,elapsed=0,previous=0;
  const $=id=>document.getElementById('super'+id);
  const play=$('Play'), pause=$('Pause'), bar=$('Frame'), status=$('Status'), exit=$('Exit');
  async function load(file){
    if(textures.has(file))return;
    const im=new Image();
    im.src=file===angles?file:'../demo-moves/previews/'+file.replace('/Trimmed/','/')+'.png';
    await im.decode();
    textures.set(file,{tex:engine.uploadImageTexture(im),w:im.width*3,h:im.height*3});
  }
  function toggle(on){
    playing=on; previous=null;
    pause.textContent=on?'Pausa':'Riprendi';
  }
  const duration=()=>night?crossTrack.ms:track.ms;
  async function prepare(){
    if(!loading){
      const files=new Set([...c.textures,...assets.filter(Boolean).map(a=>a.file)]);
      art.src='../demo-moves/unchained.png';
      loading=Promise.all([art.decode(),load(angles),...[...files].map(load)]);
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
    play.textContent='▶ '+title+' · LV3';status.textContent=(night?'KKK':'Slave')+' · 5,5 s';bar.value=1;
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
    return {x:cx+r*Math.sin(angle),y,z:1.3+r*Math.cos(angle),dim:.65*inferno.chargeLevel(charge||0,16),
      lookX:cx+shake*.003*Math.sin(t*7),lookY:cy+shake*.003*Math.cos(t*3),lookZ:1.3,fov:30};
  }
  function actor(file,[x,y,w,h],center,flipX,lift=0,tilt=0,groundSquash=0){
    const a=textures.get(file);
    return {x:world(center),y:lift*unit,z:flipX?1.31:1.3,height:768*unit,
      footRatio:151/768,flipX,tilt,groundSquash,tex:a.tex,uvRect:[x/a.w,y/a.h,(x+w)/a.w,(y+h)/a.h]};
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
    if(charge)inferno.chargeLight(ctx,768+x/unit+70,330,charge,16);
    if(t>=9)hurtFx.impact(ctx,768+hitX/unit,377,(t-9)/10,2,1,-1,.42);
    if(charge||t>=9)pair.push({effect:true,x:0,z:1.37,height:768*unit,cellAspect:2,
      footRatio:151/768,tex:crossTexture,uvRect:[0,0,1,1]});
    return {stageOpening:true,camera:{...camera,dim:.68*inferno.chargeLevel(charge||0,16)},fighters:pair};
  }
  function render(now,camera,fighters){
    if(!active)return null;
    if(playing){
      // Start on the first visible frame. Loading and shader warmup must not skip the charge.
      const waiting=engine.pendingTextures>0||play.disabled||document.hidden||(night&&fighters?.length<2);
      const delta=waiting||previous===null?0:Math.max(0,now-previous);
      previous=waiting?null:now;
      elapsed=elapsed<0?Math.min(0,elapsed+Math.min(delta,100)):Math.min(duration(),elapsed+delta);
      if(elapsed===duration()){toggle(false);pause.textContent='Rivedi'}
    }
    if(night){
      const sample=inferno.superSample(crossTrack,elapsed);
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
    return frameAt(inferno.superSample(track,elapsed),true,2,Math.min(150,1+Math.max(0,elapsed)*.03));
  }
  function frameAt(sample,target,mode,time=sample.frame){
    const t=sample.frame;
    if(cached?.frame!==t||cached.target!==target||cached.mode!==mode||cached.charge!==sample.charge){
      g.setTransform(.5,0,0,.5,192,128);
      g.clearRect(-384,-256,2304,1024);
      if(t>=21&&t<38){
        // Slave is on the right, facing left in the 3D demo.
        g.setTransform(-layer.width/1536,0,0,layer.height/768,layer.width,0);
        g.fillStyle='#080916';g.fillRect(0,0,1536,768);
        slaveSupers.closeup(g,art,t);
        cached={frame:t,insert:fx,fighters:[],shake:0};
      }else slaveSupers.draw(g,{c,assets},sample,target,mode,pose=>{
        const {x,ax,lift,tilt,index,victim,texture,region,shake}=pose;
        const grounded=victim.move==='HeavyKnockback'&&index>=34?ease((t-137)/3):0;
        const fighters=[actor(victim.file,victim.cells[index],x,false,lift,tilt,grounded),
          pose.angle?angleSprite(ax,pose.angle):actor(texture,region,ax,true),
          {effect:true,x:0,z:1.33,height:1024*unit,cellAspect:2.25,footRatio:151/1024,
           tex:fx,flipX:true,uvRect:[0,0,1,1]}];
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
        status.textContent=sample.charge?'Carica · LV3':t+' / 150 · '+hits+(hits===1?' colpo':' colpi');
      }
    }
    return {camera:cached.insert?{insert:fx}:shot(time,cached.shake,sample.charge),fighters:cached.fighters,shake:cached.shake};
  }
  return {render,prepare,frameAt,select,get title(){return title},get loading(){return play?.disabled},
    get charging(){return active&&elapsed<0}};
}
