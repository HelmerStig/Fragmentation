const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
process.chdir(path.join(__dirname,'..'));
const dir='game/.godot/special-bake';
fs.mkdirSync(dir,{recursive:true});
const scripts=['purification','chain-hook','spectral-march','iron-cyclone','ground-breaker'].map(file=>fs.readFileSync('demo-moves/'+file+'.js','utf8')).join('\n');
function render(m){
 const name=m.move, track={...m,cfg:m,ms:m.duration_ticks*1000/60,impactMs:m.impact_tick*1000/60,followUp:m.follow_up};
 const sheet=document.createElement('canvas'), blank=document.createElement('canvas');
 sheet.width=4096; sheet.height=Math.ceil(m.duration_ticks/16)*320;
 const ctx=sheet.getContext('2d');
 for(let i=0;i<m.duration_ticks;i+=2){
  const x=i/2%8*512,y=Math.floor(i/16)*320;
  ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,512,320);ctx.clip();
  ctx.scale(1/3,1/3);ctx.translate(0,192);
  const sample={time:i*1000/60,frame:m.frames.findLast(f=>f.at_tick<=i).frame};
  const args=[ctx,blank,[0,0,1,1],sample,track];
  if(name==='IronCyclone'){
   ctx.translate(200,0);ironCyclone.vortex(ctx,sample.time,sample.frame,false);
   ironCyclone.vortex(ctx,sample.time,sample.frame,true);ironCyclone.trails(ctx,sample.time,sample.frame);
  }else if(name==='GroundBreaker')groundBreaker.draw(...args,false,false);
  else if(name.startsWith('Chain'))chainHook.draw(...args,false,false);
  else if(name==='SpectralMarch'||name==='PhantomKick')spectralMarch.draw(...args,true,name==='PhantomKick');
  else purification.draw(ctx,sample,track,name);
  ctx.restore();
 }
 return sheet.toDataURL().split(',')[1];
}
for(const m of require('../game/generated/moves.json').moves){
 if(!/^(Purification|Hellfire|SpectralMarch|PhantomKick|ChainHook|ChainUppercut|GroundBreaker|IronCyclone)$/.test(m.move))continue;
 const out='game/generated/fx-'+m.move+'.png';
 const html=path.resolve(dir,'render.html');
 fs.writeFileSync(html,'<body><script>window.onerror=msg=>document.body.textContent=msg;const clips=[];\n'+scripts+'\n document.body.textContent=('+render+')('+JSON.stringify(m)+')</script>');
 const dom=execFileSync(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-background-networking','--no-first-run','--enable-unsafe-swiftshader','--user-data-dir='+path.resolve(dir,'profile'),'--dump-dom',require('node:url').pathToFileURL(html).href],{windowsHide:true,maxBuffer:64000000,stdio:['ignore','pipe','ignore']}).toString();
 const data=dom.match(/<body>([A-Za-z0-9+/=]+)<\/body>/);
 if(!data)throw Error(dom.slice(0,220));
 fs.writeFileSync(out,Buffer.from(data[1],'base64'));console.log(out,data[1].length);
}
