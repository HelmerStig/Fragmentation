const paired = (() => {
  const sheets=new Map();
  const enemy=name=>name==='KKK'?'Slave':'KKK';
  const data=c=>pairedData[c.name+'/'+c.move];
  function load(card){
    const c=card.c;
    for(const row of data(c).rows)row.forEach(([move],i)=>{
      const key=(i?enemy(c.name):c.name)+'/'+move;
      if(sheets.has(key)||!i&&move===c.move)return;
      const im=new Image();
      im.onload=()=>{card.shown=-1};
      im.src='assets/previews/'+key+'.png';
      sheets.set(key,im);
    });
  }
  function birds(ctx,x,t){
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3+t*.14;
      ctx.save();ctx.translate(x+64*Math.cos(a),-386+14*Math.sin(a));
      ctx.scale(Math.sin(a)>0?-1:1,1);
      ctx.fillStyle='#ffda37';ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#331704';ctx.fillRect(3,-5,4,4);
      ctx.fillStyle='#ff8d10';ctx.fillRect(9,-2,7,4);
      ctx.fillStyle='#fff4a8';ctx.rotate(Math.sin(t*.7+i)*.65);ctx.fillRect(-15,-3,12,6);
      ctx.restore();
    }
  }
  function draw(ctx,card,sample,target,mode){
    const {c,im}=card,{rows,hit}=data(c);
    const t=sample.frame-1,[a,b]=rows[t],di=c.move==='DriveImpact',dt=t-hit;
    ctx.save();ctx.translate(768,610);ctx.scale(1.05,1.05);ctx.translate(-640,0);
    function sprite(p,other=false,mask=false){
      const [move,col,row,x,y,face,poly]=p;
      const img=!other&&move===c.move?im:sheets.get((other?enemy(c.name):c.name)+'/'+move);
      if(!img?.naturalWidth)return;
      const size=img===im?768*(card.ratio||1):256;
      ctx.save();ctx.translate(x,-y-234*.74);ctx.scale(face*.74,.74);
      if(mask){
        ctx.beginPath();for(const [px,py] of poly)ctx.lineTo(px,py);
        ctx.closePath();ctx.clip();
      }
      ctx.drawImage(img,col*size,row*size,size,size,-384,-384,768,768);
      ctx.restore();
    }
    for(const p of target?[a,b]:[a]){
      ctx.fillStyle='#120b1b66';ctx.beginPath();ctx.ellipse(p[3],0,123,15,0,0,Math.PI*2);ctx.fill();
    }
    if(!target)sprite(a);
    else if(a[6]){
      sprite(a);sprite(b,true);if(a[6].length)sprite(a,false,true);
    }else{sprite(b,true);sprite(a)}
    if(di&&t<53){
      const power=Math.min(1,t/26,Math.max(0,1-(t-39)/14));
      ctx.save();ctx.globalAlpha=power;ctx.globalCompositeOperation='lighter';
      for(let j=0;j<35;j++){
        const k=(j*.618+t*.035)%1,h=Math.sin(j*3.1+1)*135;
        const x=a[3]+158*power-k*360,y=-225+h*(.35+k)+16*Math.sin(t*.4+j);
        ctx.strokeStyle=c.name==='KKK'?'#ff3b1688':'#288fff99';
        ctx.lineWidth=2+j%5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-(45+86*k)*power,y-h*.2);ctx.stroke();
      }
      ctx.restore();
    }
    if(target&&c.move==='IronSwing'&&t>=5&&t<30){
      const q=1.25*Math.min(1,Math.max(0,(t-17)/7)),x=b[3],y=-184-b[4];
      const dx=63*Math.cos(q),dy=63*Math.sin(q)-6;
      ctx.save();ctx.scale(.74,.74);chainHook.links(ctx,(x-dx)/.74,(y-dy)/.74,(x+dx)/.74,(y+dy)/.74,16);ctx.restore();
    }
    if(target&&mode&&dt>=0&&dt<17){
      const head=c.move==='SkullCrusher';
      hurtFx.impact(ctx,b[3]-(head?40:0),head?-250:di?-227:-48,dt/17,di?'classic':mode,1.1,a[5]);
    }
    if(target&&b[0]==='Dizzy')birds(ctx,b[3],t);
    ctx.restore();
  }
  return {load,draw,birds};
})();
