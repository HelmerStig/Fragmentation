const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'../..');
const sources = {
  KKK: { Idle: 'Trimmed/Idle', WalkForward: 'Trimmed/WalkForward', Crouch: 'Trimmed/Crouch', Jump: 'Trimmed/Jump',
    Purification:'Trimmed/Purification',
    Hellfire:'Trimmed/Hellfire',
    JudgmentDay:'Trimmed/JudgmentDay',
    SpectralMarch:'Trimmed/SpectralMarch',
    PhantomKick:'Trimmed/PhantomKick',
    Block: 'Trimmed/Block', CrouchBlock: 'Trimmed/CrouchBlock',
    HeavyKnockback:'Trimmed/HeavyKnockback', Dizzy:'Trimmed/Dizzy', KO:'Trimmed/KO',
    Intro:'Trimmed/Intro', TimeOver:'Trimmed/TimeOver',
    StandingLightPunch:'Trimmed/StandingLightPunch', StandingMediumPunch:'Trimmed/StandingMediumPunch',
    StandingHeavyPunch:'Trimmed/StandingHeavyPunch',
    StandingLightKick:'Trimmed/StandingLightKick', StandingMediumKick:'Trimmed/StandingMediumKick',
    StandingHeavyKick:'Trimmed/StandingHeavyKick',
    CrouchingLightPunch:'Trimmed/CrouchingLightPunch', CrouchingMediumPunch:'Trimmed/CrouchingMediumPunch',
    CrouchingHeavyPunch:'Trimmed/CrouchingHeavyPunch',
    JumpingLightPunch:'Trimmed/JumpingLightPunch', JumpingMediumPunch:'Trimmed/JumpingMediumPunch',
    JumpingHeavyPunch:'Trimmed/JumpingHeavyPunch',
    JumpingLightKick:'Trimmed/JumpingLightKick', JumpingMediumKick:'Trimmed/JumpingMediumKick',
    JumpingHeavyKick:'Trimmed/JumpingHeavyKick',
    CrouchingLightKick:'Trimmed/CrouchingLightKick', CrouchingMediumKick:'Trimmed/CrouchingMediumKick',
    CrouchingHeavyKick:'Trimmed/CrouchingHeavyKick',
    DashForward:'Trimmed/DashForward', DashBackward:'Trimmed/DashBackward',
    JumpForward:'Trimmed/JumpForward', JumpBackward:'Trimmed/JumpBackward', AirHurt:'Trimmed/AirHurt',
    HurtHigh:'Trimmed/HurtHigh', HurtMedium:'Trimmed/HurtMedium',
    HurtLow:'Trimmed/HurtLow', HurtCrouched:'Trimmed/HurtCrouched',
    SweepKnockdown:'Trimmed/SweepKnockdown', Grounded:'Trimmed/Grounded', WakeUp:'Trimmed/WakeUp',
    Victory01:'Trimmed/Victory01',Victory02:'Trimmed/Victory02',Victory03:'Trimmed/Victory03' },
  Slave: {Idle:'Trimmed/Idle', WalkForward:'Trimmed/WalkForward', Crouch:'Trimmed/Crouch', Jump:'Trimmed/Jump',
    ChainHook:'Trimmed/ChainHook',
    ChainUppercut:'Trimmed/ChainUppercut',
    IronCyclone:'Trimmed/IronCyclone',
    GroundBreaker:'Trimmed/GroundBreaker',
    Block:'Trimmed/Block', CrouchBlock:'Trimmed/CrouchBlock',
    HurtHigh:'Trimmed/HurtHigh', HurtMedium:'Trimmed/HurtMedium',
    HurtLow:'Trimmed/HurtLow', HurtCrouched:'Trimmed/HurtCrouched',
    SweepKnockdown:'Trimmed/SweepKnockdown', Grounded:'Trimmed/Grounded', WakeUp:'Trimmed/WakeUp',
    HeavyKnockback:'Trimmed/HeavyKnockback', KO:'Trimmed/KO',
    JumpForward:'Trimmed/JumpForward', JumpBackward:'Trimmed/JumpBackward', AirHurt:'Trimmed/AirHurt',
    DashForward:'Trimmed/DashForward', DashBackward:'Trimmed/DashBackward',
    Dizzy:'Trimmed/Dizzy', Intro:'Trimmed/Intro', TimeOver:'Trimmed/TimeOver',
    StandingLightPunch:'Trimmed/StandingLightPunch', StandingMediumPunch:'Trimmed/StandingMediumPunch',
    StandingHeavyPunch:'Trimmed/StandingHeavyPunch',
    StandingLightKick:'Trimmed/StandingLightKick', StandingMediumKick:'Trimmed/StandingMediumKick',
    StandingHeavyKick:'Trimmed/StandingHeavyKick',
    CrouchingLightPunch:'Trimmed/CrouchingLightPunch', CrouchingMediumPunch:'Trimmed/CrouchingMediumPunch',
    CrouchingHeavyPunch:'Trimmed/CrouchingHeavyPunch',
    CrouchingLightKick:'Trimmed/CrouchingLightKick', CrouchingMediumKick:'Trimmed/CrouchingMediumKick',
    CrouchingHeavyKick:'Trimmed/CrouchingHeavyKick',
    JumpingLightPunch:'Trimmed/JumpingLightPunch', JumpingMediumPunch:'Trimmed/JumpingMediumPunch',
    JumpingHeavyPunch:'Trimmed/JumpingHeavyPunch',
    JumpingLightKick:'Trimmed/JumpingLightKick', JumpingMediumKick:'Trimmed/JumpingMediumKick',
    JumpingHeavyKick:'Trimmed/JumpingHeavyKick',
    Victory01:'Trimmed/Victory01', Victory02:'Trimmed/Victory02', Victory03:'Trimmed/Victory03'},
  Nazy: Object.fromEntries(
    (fs.existsSync(path.join(root,'Nazy/Trimmed')) ? fs.readdirSync(path.join(root,'Nazy/Trimmed')) : [])
      .filter(f=>f.endsWith('.json')&&f!=='GrabbedByNeck.json')
      .map(f=>f.slice(0,-5))
      .sort((a,b)=>{
        const order=['Idle','WalkForward','Crouch','Jump','JumpForward','JumpBackward','DashForward','DashBackward'];
        if(a.startsWith('HellsBreath')&&b.startsWith('HellsBreath'))order.push('HellsBreath','HellsBreathMedium','HellsBreathHeavy');
        const ia=order.indexOf(a), ib=order.indexOf(b);
        return (ia<0?999:ia)-(ib<0?999:ib) || a.localeCompare(b);
      })
      .map(m=>[m,'Trimmed/'+m])
  )
};
const catalog = [];
for (const [name, moves] of Object.entries(sources)) {
  for (const [move, base] of Object.entries(moves)) {
    const file = name + '/' + base;
    const source = path.join(root,file);
    const {frames,meta} = JSON.parse(fs.readFileSync(source+'.json','utf8').replace(/^\uFEFF/,''));
    const bytes = fs.readFileSync(source+'.png');
    const w=bytes.readUInt32BE(16), h=bytes.readUInt32BE(20);
    const cells=Object.values(frames).map(({x,y,w,h})=>[x,y,w,h]);
    const turn=move==='Guard360';
    if (!cells.length || (turn ? cells.length!==16 || w!==3072 || h!==3072 : !meta.duration_s || w!==meta.size.w || h!==meta.size.h) ||
        cells.some(([x,y,a,b])=>x<0 || y<0 || x+a>w || y+b>h || a<=0 || b<=0)) throw Error(file);
    const entry = {name,move,file,ms:turn?2000:Math.round(meta.duration_s*1000),cells};
    if(name==='Nazy'&&move.startsWith('HellsBreath')){
      const [strength,angle,count,impact,muzzle,tilt]={
        HellsBreath:['Light',35,2,21,[699,98],0],
        HellsBreathMedium:['Medium',55,3,19,[666,64],18],
        HellsBreathHeavy:['Heavy',75,5,22,[658,76],39]
      }[move];
      const activeEnd=impact+6*(count-1);
      entry.jet={strength,angle,count,muzzle,tilt};
      entry.attack={revision:'jet1',description:'\u2192 \u2193 \u2198 + Pugno '+strength+' - '+angle+'\u00b0 / '+count+' colpi',
        start:1,impact,activeEnd,end:cells.length,startup:impact-1,active:activeEnd-impact+1,
        recovery:cells.length-activeEnd,onHit:'AirHurt'};
    }
    if(name==='Nazy'&&move==='ToxicCurtain'){
      for(const [suffix,impact,count,size,rate,label] of [
        ['',31,1,.65,1.35,'leggero - nube rapida'],
        ['Medium',40,2,.92,1,'medio - nube persistente'],
        ['Heavy',51,3,1.22,.78,'forte - tre colpi']
      ]){
        const activeEnd=impact+10*(count-1),end=activeEnd+32;
        const sequence=cells.slice();
        const rest=cells.slice(37);
        while(sequence.length<end)sequence.push(rest[(sequence.length-cells.length)%rest.length]);
        catalog.push({...entry,move:move+suffix,cells:sequence,ms:Math.round(end*1000/60),
          cloud:{land:20,count,size,rate},attack:{revision:'gas1',
            description:'\u2193 \u2199 \u2190 + Pugno '+label,start:1,impact,activeEnd,end,
            startup:impact-1,active:activeEnd-impact+1,recovery:32,onHit:'HurtMedium'}});
      }
      continue;
    }
    if(name==='Nazy'&&move==='FinalWarning'){
      // Reuse the clean recoil and return to aim before the second shot.
      for(const [suffix,startup,recovery,onHit,label] of [
        ['',17,30,'HurtHigh','leggero - tiro rapido'],
        ['Medium',27,36,'HurtMedium','medio - tiro mirato'],
        ['Heavy',24,42,'HurtMedium','forte - doppio tiro']
      ]){
        const heavy=suffix==='Heavy', active=heavy?13:1;
        const sequence=heavy?[...cells.slice(0,29),...cells.slice(29,35),...cells.slice(23,29),...cells.slice(29)]:cells;
        catalog.push({...entry,move:move+suffix,cells:sequence,shots:heavy?[29,41]:[29],
          ms:Math.round(sequence.length*1000/60),
          attack:{revision:'luger1',description:'\u2193 \u2198 \u2192 + Pugno '+label,start:1,impact:29,
            activeEnd:heavy?41:29,end:sequence.length,startup,active,recovery,onHit}});
      }
      continue;
    }
    catalog.push(entry);
    if(move==='WalkForward' && !moves.WalkBackward) catalog.push({...entry,move:'WalkBackward',cells:[...cells].reverse()});
  }
}
// Inferno uses the two existing atlases without duplicating texture memory.
const dash=catalog.find(c=>c.name==='KKK'&&c.move==='SpectralMarch');
const fire=catalog.find(c=>c.name==='KKK'&&c.move==='Purification');
const sequence=Array.from({length:132},(_,i)=>{
  if(i<18)return 0;
  if(i<48)return Math.round((i-18)*55/29);
  if(i<70)return Math.round(6+(i-48)*22/21);
  if(i<99)return 28+Math.floor((i-70)*15/29);
  return Math.min(55,43+Math.floor((i-99)*13/24));
});
catalog.push({name:'KKK',move:'Inferno',level:1,file:dash.file,second:fire.file,turn:40,split:48,
  sequence,ms:2200,cells:sequence.map((index,i)=>(i<48?dash:fire).cells[index])});
const judgment=catalog.find(c=>c.name==='KKK'&&c.move==='JudgmentDay');
judgment.level=2;
judgment.offsetY=-48;
const rear={name:'KKK',move:'RearRitual',file:'KKK/Trimmed/RearRitual',
  cells:Object.values(JSON.parse(fs.readFileSync(path.join(root,'KKK/Trimmed/RearRitual.json'))).frames).map(r=>[r.x,r.y,r.w,r.h])};
const entry=catalog.find(c=>c.name==='KKK'&&c.move==='StandingMediumPunch');
const guard=name=>({name,move:'Guard360',file:name+'/Trimmed/Guard360',
  cells:JSON.parse(fs.readFileSync(path.join(root,name,'Trimmed/Guard360.json'))).frames.map(r=>[r.x,r.y,r.w,r.h])});
const angles=[guard('KKK'),guard('Slave')];
const rearEnd=134; // Cut on the fall, after the last cross fragment.
const ritualClip=i=>i<28?entry:i<56?angles[0]:i<rearEnd?rear:judgment;
const ritual=Array.from({length:150},(_,i)=>{
  if(i<28)return Math.min(16,Math.round(i*12/9));
  if(i<56)return 15;
  if(i<76)return i-56;
  if(i<87)return Math.round(20+(i-76)*1.5);
  if(i===87)return 36;
  if(i<rearEnd)return Math.round(37+(i-88)*11/(rearEnd-89));
  return Math.round(47+8*(i-rearEnd)/(149-rearEnd));
});
const recoilFile='Slave/Trimmed/FrontAirRecoil';
const recoilFrames=JSON.parse(fs.readFileSync(path.join(root,recoilFile+'.json'))).frames;
const recoil={file:recoilFile,name:'Slave',move:'FrontAirRecoil',
  cells:Object.values(recoilFrames).map(r=>[r.x,r.y,r.w,r.h])};
catalog.push({name:'KKK',move:'BurningCross',level:3,file:entry.file,second:judgment.file,recoil,angles,
  rear,rearEnd,contacts:[10,88,102,115],textures:ritual.map((_,i)=>ritualClip(i).file),
  sequence:ritual,ms:5000,cells:ritual.map((n,i)=>ritualClip(i).cells[n])});
// Slave supers reuse source regions directly, including the final uppercut.
function slaveSuper(move,level,first,second,sequence,split,contacts){
  const [a,b]=[first,second].map(key=>catalog.find(c=>c.name==='Slave'&&c.move===key));
  const file='Slave/Trimmed/'+first;
  const cells=a?.cells||Object.values(JSON.parse(fs.readFileSync(path.join(root,file+'.json'))).frames).map(r=>[r.x,r.y,r.w,r.h]);
  catalog.push({name:'Slave',move,level,file,second:b.file,sequence,split,contacts,
    ms:sequence.length*1000/30,cells:sequence.map((n,i)=>(i<split?cells:b.cells)[n])});
}
const span=(a,b,n)=>Array.from({length:n},(_,i)=>Math.round(a+(b-a)*i/(n-1)));
slaveSuper('IronBarrage',1,'IronBarrage','ChainUppercut',[
  ...span(0,7,13),8,12,13,14,15,16,19,20,21,22,...span(25,30,9),...span(42,46,6),...span(47,68,28)
],32,[14,18,22,38]);
slaveSuper('Tempest',2,'IronCyclone','GroundBreaker',[
  ...span(0,12,16),...span(13,40,30),...span(10,19,11),...span(20,55,33)
],46,[16,26,36,46,57]);
const cuts=['UnchainedHaul','UnchainedDrag','UnchainedBody','UnchainedGut'].map((move,i)=>{
  const name=i%2?'KKK':'Slave',file=name+'/Trimmed/'+move;
  const cells=Object.values(JSON.parse(fs.readFileSync(path.join(root,file+'.json'))).frames).map(r=>[r.x,r.y,r.w,r.h]);
  return {name,move,file,cells};
});
const combo=[
  ['ChainUppercut',[...span(0,15,19),...Array(16).fill(15)]],
  ['UnchainedHaul',span(0,19,20)],
  ['UnchainedBody',[...span(0,14,15),...Array(15).fill(14)]],
  ['StandingLightPunch',[2,4,6,8,10,12,15]],
  ['StandingMediumPunch',[7,12,15,16,18,24,32,35,40]],
  ['StandingLightPunch',[3,5,6,9,10,12,15]],
  ['StandingMediumPunch',[12,15,16,19,30,35,41]],
  // Iron Barrage has its own timeline. Use its mapped regions, not raw atlas indices.
  ['IronBarrage',[11,12,13,14,16,17,19,20,21,23,26,31]],
  ['ChainUppercut',[...span(42,46,6),...span(47,68,47)]]
];
const unchained={name:'Slave',move:'Unchained',level:3,file:'Slave/Trimmed/ChainUppercut',
  contacts:[19,64,89,97,105,112,118,121,124,133],highHits:[89,105,118,121,124],
  ms:6000,cuts,sequence:[],cells:[],textures:[]};
for(const [move,indices] of combo){
  const clip=cuts.find(c=>c.move===move)||catalog.find(c=>c.name==='Slave'&&c.move===move);
  for(const n of indices){
    unchained.sequence.push(n);
    unchained.cells.push(clip.cells[n]);
    unchained.textures.push(clip.file);
  }
}
catalog.push(unchained);
fs.writeFileSync(path.join(__dirname,'../catalog.js'),'const clips = '+JSON.stringify(catalog)+';\n');
console.log(catalog.map(c=>[c.name,c.move,c.cells.length,c.ms]));

