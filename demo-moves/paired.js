const paired = (() => {
  const sheets=new Map();
  const enemy=c=>c.opponent||(c.name==='KKK'?'Slave':'KKK');
  const data=c=>c.throwPair||pairedData[c.name+'/'+c.move];
  const opponents=c=>[enemy(c),...['KKK','Slave','Nazy'].filter(n=>n!==c.name&&n!==enemy(c))];
  const cellsFor=(name,move)=>clips.find(item=>item.name===name&&item.move===move).cells;
  function selectOpponent(card,name){
    const c=card.baseClip??=card.c;
    if(!opponents(c).includes(name))throw Error('Avversario non valido');
    card.shown=-1;
    if(name===enemy(c)){card.c=c;return;}
    const source=data(c);
    // Keep the baked throw trajectory and freezes. Retarget only the victim.
    const rows=source.rows.map(([actor,b],tick)=>{
      const [move,col,row,x,y,face]=b;
      const nazy=name==='Nazy';
      let px=x,py=y;
      if(move==='GrabbedByNeck'){
        const frame=tick-5;
        if(nazy){
          px+=Math.round(30*Math.min(1,frame/5));
          py=Math.round(y*.65)-Math.min(16,frame*4);
        }else{
          px-=10;
          py=Math.round(12*Math.max(0,frame-10)/7);
        }
        return [actor,[move,frame%5,Math.floor(frame/5),px,py,face]];
      }
      const old=cellsFor(enemy(c),move).findIndex(([u,v])=>u===col*768&&v===row*768);
      let frame=old;
      if(move==='HurtMedium'){
        frame=nazy?Math.min(17,old+1):Math.min(20,old+8);
      }else if(move==='AirHurt'){
        const from=enemy(c)==='Slave'?31:29;
        const land=nazy?34:29;
        frame=old<=from?Math.round(old*land/from):land+old-from;
        if(nazy&&c.move==='FrontThrow')px+=Math.max(0,28-(tick-23)*7);
      }else if(move==='Grounded'&&nazy){
        frame+=25;
      }else if(move==='HurtHigh'&&nazy){
        frame=Math.max(2,old-5);
      }else if(move==='HeavyKnockback'&&nazy){
        frame=16+old;
      }
      const cell=cellsFor(name,move)[frame];
      return [actor,[move,cell[0]/768,cell[1]/768,px,py,face]];
    });
    card.c={...c,opponent:name,throwPair:{...source,rows}};
  }
  const primary=c=>c.file.split('/').pop();
  function load(card){
    const c=card.c;
    const needed=new Set();
    for(const row of data(c).rows)row.forEach(([move],i)=>{
      const key=(i?enemy(c):c.name)+'/'+move;
      if(!i&&move===primary(c))return;
      needed.add(key);
      if(sheets.has(key))return;
      const im=new Image();
      im.onload=()=>{card.shown=-1};
      im.src='assets/previews/'+key+'.png';
      sheets.set(key,im);
    });
    card.assets=Array.from(needed,key=>({im:sheets.get(key)}));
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
    const {c,im}=card,{rows,hit,surge:trail}=data(c);
    const wall=c.move==='WallCrush';
    const t=sample.frame-1,[a,b]=rows[t],di=c.move==='DriveImpact'||wall,dt=t-hit;
    const wallAge=t-data(c).crash;
    const surge=c.move==='Surge',block=c.move.endsWith('Deflect'),perfect=c.move==='PerfectDeflect';
    const flash=perfect&&target&&dt>=0?Math.max(0,1-Math.max(0,dt-8)/17):0;
    ctx.save();ctx.translate(b?768:384,610);ctx.scale(1.05,1.05);ctx.translate(-640,0);
    if(wall){
      ctx.translate(-260,0);
      if(target&&wallAge>=0&&wallAge<14){
        const shake=18*(1-wallAge/14)**2;
        ctx.translate(Math.cos(wallAge*2.56)*shake,Math.sin(wallAge*2.1)*shake*.6);
      }
    }
    if(flash){
      ctx.fillStyle='rgba(6,23,54,'+.38*flash+')';ctx.fillRect(-200,-640,1700,800);
      ctx.translate(640,-220);ctx.scale(1+.15*flash,1+.15*flash);ctx.translate(-640,220);
    }
    function sprite(p,other=false,mask=false){
      const [move,col,row,x,y,face,poly]=p;
      const img=!other&&move===primary(c)?im:sheets.get((other?enemy(c):c.name)+'/'+move);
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
    if(c.move==='Overload'){
      const end=data(c).recovery,active=t>=hit&&t<end;
      const level=active?dt/(end-hit):t>=end?1:Math.min(.1,-dt/600);
      ctx.fillStyle='#100b1f80';ctx.beginPath();ctx.ellipse(640,0,133,14,0,0,Math.PI*2);ctx.fill();
      if(active)ctx.filter='grayscale(54%)';
      sprite(a);ctx.filter='none';
      if(active)for(let j=0;j<35;j++){
        const u=(dt*(.008+.002*(j%4))+j*.618)%1;
        const x=640+(j%2?1:-1)*(52+104*u+22*Math.sin(j+u*5)),y=-26-j*79%260-105*u;
        ctx.globalAlpha=Math.sin(u*Math.PI)*(.6+.4*Math.cos(j+u*8));
        ctx.fillStyle='#ff330037';ctx.beginPath();ctx.arc(x,y,6+j%5,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffae3c';ctx.beginPath();ctx.arc(x,y,1.5+j%3,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
      const ink=active?'hsl('+(26+14*Math.sin(dt/6))+' 100% 65%)':'#57f7d1';
      ctx.textAlign='center';ctx.font='900 30px sans-serif';ctx.fillStyle=ink;
      ctx.fillText(active?'OVERLOAD   '+((end-t)/60).toFixed(1)+' s':t>=end?'FRACTURE READY':'FRACTURE',640,-509);
      for(let j=0;j<6;j++){
        ctx.fillStyle='#111520';ctx.fillRect(400+80*j,-487,74,10);
        ctx.fillStyle=ink;ctx.fillRect(400+80*j,-487,74*Math.min(1,Math.max(0,level*6-j)),10);
      }
      ctx.font='600 21px sans-serif';ctx.fillStyle='#fff';
      ctx.fillText(active?'Shatter, Surge e Deflect bloccati':t>=end?'Abilità ripristinate':'Deflect mantenuto',640,69);
      if(active)ctx.fillText('Guardia +4 frame  ·  Danno in parata 20% su Special e Super',640,100);
      ctx.restore();return;
    }
    for(const p of target?[a,b]:[a]){
      ctx.fillStyle='#120b1b66';ctx.beginPath();ctx.ellipse(p[3],0,123,15,0,0,Math.PI*2);ctx.fill();
    }
    const [energy,tick]=trail?.[t]||[0,0];
    if(energy){
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(let j=3;j>=1;j--){
        const index=trail.findIndex(([power,at])=>power>0&&at===tick-2*j);
        if(index<0)continue;
        const past=rows[index][0];
        ctx.save();
        if(a[0]!=='DashForward')ctx.translate(Math.min(0,a[3]-past[3]-18*j),0);
        ctx.globalAlpha=energy*(.52-.115*j);ctx.filter='sepia(1) hue-rotate(95deg) saturate(5)';
        sprite(past);
        ctx.restore();
      }
      ctx.restore();
    }
    if(flash)ctx.filter='grayscale(80%)';
    if(!target)sprite(a);
    else if(block){sprite(b,true);sprite(a)}
    else if(a[6]){
      sprite(a);sprite(b,true);if(a[6].length)sprite(a,false,true);
    }else{sprite(b,true);sprite(a)}
    ctx.filter='none';
    if(energy){
      ctx.save();ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=.32*energy;
      ctx.filter='sepia(1) hue-rotate(95deg) saturate(5)';
      ctx.shadowColor='#12ff79';ctx.shadowBlur=14*energy;
      sprite(a);
      ctx.restore();
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle='#22ff91';
      for(let j=0;j<44;j++){
        const u=(j*.618+(tick-9)*.055)%1;
        ctx.globalAlpha=energy*(1-u)*.86;
        ctx.fillRect(a[3]+56-410*u,-12-j*113%349-u*u*36,12+j%9*8,2+j%3);
      }
      ctx.restore();
    }
    if(block){
      ctx.save();ctx.globalCompositeOperation='lighter';
      function spark(x,y,r,alpha){
        ctx.globalAlpha=alpha;ctx.fillStyle='#147aff60';
        ctx.beginPath();ctx.arc(x,y,r*2.35,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#75eaff';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }
      if(a[0]==='Block')for(let j=0;j<108;j++){
        const u=(Math.min(t,hit)*(.009+.002*(j%5))+j*.618)%1,angle=1.42-2.84*u;
        const r=180+32*Math.sin(j*51.7+Math.min(t,hit)*.09);
        spark(a[3]-48+Math.cos(angle)*r,-197+Math.sin(angle)*r,1+j%6*.68,Math.sin(Math.PI*u)*.8);
      }
      if(target&&mode&&dt>=0&&dt<21){
        const u=dt/21;
        for(let j=0;j<(perfect?168:86);j++){
          const angle=j*2.39996+.17*Math.sin(j*91);
          const r=10+(perfect?352:180)*(1-(1-u)**3)*(.62+.42*Math.sin(j*43.2));
          spark(a[3]+49+Math.cos(angle)*r,-227+Math.sin(angle)*r+u*u*(52+j%93)-38*u,2+j%5,1-u*u);
        }
      }
      ctx.restore();
    }
    if(di&&t<53){
      const power=Math.min(1,t/26,Math.max(0,1-(t-39)/14));
      ctx.save();ctx.globalAlpha=power;ctx.globalCompositeOperation='lighter';
      const [halo,core]=c.name==='KKK'?['#ff461866','#ffe593']:
        c.name==='Nazy'?['#ff185577','#ffdf81']:['#187aff77','#9afaff'];
      function ember(x,y,r,alpha){
        ctx.globalAlpha=alpha;
        ctx.fillStyle=halo;
        ctx.beginPath();ctx.arc(x,y,r*1.9,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=core;
        ctx.beginPath();ctx.arc(x,y,r*.68,0,Math.PI*2);ctx.fill();
      }
      for(let j=0;j<125;j++){
        const k=(j*.618+t*.035)%1,h=Math.sin(j*3.1+1)*135;
        const x=a[3]+158*power-k*360,y=-225+h*(.35+k)+16*Math.sin(t*.4+j);
        ember(x,y+28*Math.sin(j*16.1+t*.15)-36*k*k,2+j%6,power*(1-k));
      }
      if(target&&mode&&dt>=0&&dt<21){
        const u=dt/21;
        for(let j=0;j<168;j++){
          const angle=j*2.39996+.17*Math.sin(j*91);
          const r=10+350*(1-(1-u)**3)*(.62+.42*Math.sin(j*43.2));
          ember(b[3]-49+Math.cos(angle)*r,-227+Math.sin(angle)*r+u*u*(52+j%93)-38*u,2+j%6,1-u*u);
        }
      }
      ctx.restore();
    }
    if(wall&&target&&wallAge>=0&&wallAge<37){
      ctx.save();ctx.translate(1244,-258);
      for(let j=0;j<80;j++){
        const age=wallAge-j%5;
        if(age<0)continue;
        const x=-(2+j*6.37%12)*age;
        const y=116*Math.sin(j*7.2)+(11*Math.sin(j*3.77)-2)*age+.45*age*age;
        if(y>258)continue;
        ctx.globalAlpha=Math.max(0,1-age/(22+j%12));
        if(j%4===0){
          const haze=ctx.createRadialGradient(x,y,0,x,y,40+age*3);
          haze.addColorStop(0,'#ffcb8c99');haze.addColorStop(1,'#ffcb8c00');
          ctx.fillStyle=haze;ctx.fillRect(x-150,y-150,300,300);
        }else{
          ctx.fillStyle=j%3?'#ffdc9b':'#6d4031';
          ctx.save();ctx.translate(x,y);ctx.rotate(j+age*.24);
          ctx.fillRect(-3,-2,5+j%6,4+j%4);ctx.restore();
        }
      }
      ctx.restore();
    }
    if(target&&c.move==='IronSwing'&&t>=5&&t<30){
      const q=1.25*Math.min(1,Math.max(0,(t-17)/7)),x=b[3],y=-184-b[4];
      const dx=63*Math.cos(q),dy=63*Math.sin(q)-6;
      ctx.save();ctx.scale(.74,.74);chainHook.links(ctx,(x-dx)/.74,(y-dy)/.74,(x+dx)/.74,(y+dy)/.74,16);ctx.restore();
    }
    const punch=t-(surge?hit:data(c).counter);
    if((surge||perfect)&&target&&mode&&punch>=0&&punch<17){
      hurtFx.impact(ctx,b[3]-40,-259,punch/17,mode,1,a[5]);
    }else if(!di&&!block&&!surge&&target&&mode&&dt>=0&&dt<17){
      const head=c.move==='SkullCrusher';
      hurtFx.impact(ctx,b[3]-(head?40:0),head?-250:-48,dt/17,mode,1.1,a[5]);
    }
    if(target&&b[0]==='Dizzy')birds(ctx,b[3],t);
    ctx.restore();
  }
  return {load,draw,birds,opponents,selectOpponent,data};
})();
