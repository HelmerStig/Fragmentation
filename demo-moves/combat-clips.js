const fractureMoves=['DriveImpact','Surge','Deflect','PerfectDeflect','Overload','WallCrush'];
const combatClips = ['KKK','Slave'].flatMap(name=>
  [...fractureMoves,...(name==='KKK'?['FrontThrow','BackThrow']:['SkullCrusher','IronSwing'])].map(move=>({
    name,move,file:name+'/Trimmed/'+({Surge:'DashForward',Deflect:'Block',PerfectDeflect:'Block',Overload:'Idle',WallCrush:'DriveImpact'}[move]||move),ms:1000,paired:true,
    cells:Array.from({length:49},(_,i)=>[i%7*768,Math.floor(i/7)*768,768,768])
  })));
// Keep Godot's positions, opponent and hit stops. Sample Nazy's own atlas at
// the corresponding action tick instead of copying Slave's sheet coordinates.
function addNazyFracture(){
  const raw=clips.filter(c=>c.name==='Nazy');
  const shatter=raw.find(c=>c.move==='DriveImpact');
  if(!shatter)return;
  clips.splice(clips.indexOf(shatter),1);
  const tracks=new Map();
  for(const move of fractureMoves){
    const source=pairedData['Slave/'+move];
    let start=0,freeze=0;
    const rows=source.rows.map(([a,...others],tick)=>{
      const action=a[0];
      if(!tick||source.rows[tick-1][0][0]!==action){
        start=tick;
        freeze=0;
      }
      if(!tracks.has(action)){
        const c=raw.find(item=>item.move===action);
        tracks.set(action,{c,track:timing.make(c,timing.preset(c))});
      }
      const {c,track}=tracks.get(action);
      const contact=action==='StandingLightPunch'?(source.counter??source.hit):source.hit;
      if(track.cfg.activeEnd && tick>contact && start<=contact){
        const hit=source.rows[contact][0];
        if(a[1]===hit[1]&&a[2]===hit[2]&&tick===contact+freeze+1)freeze++;
      }
      const frame=action==='Block'?track.cfg.impact:timing.sample(track,(tick-start-freeze)*1000/60).frame;
      const [x,y]=c.cells[frame-1];
      return [[action,x/768,y/768,...a.slice(3)],...others];
    });
    pairedData['Nazy/'+move]={...source,rows};
    const template=combatClips.find(c=>c.name==='Slave'&&c.move===move);
    combatClips.push({...template,name:'Nazy',file:template.file.replace(/^Slave\//,'Nazy/')});
  }
}
// Slave's grab, flight and landing are baked in Godot. Retain the hit stop
// and side switch, but fit the grip to Nazy's longer reach.
function addNazyThrows(){
  const raw=new Map(clips.filter(c=>c.name==='Nazy').map(c=>[c.move,c]));
  if(!raw.has('FrontThrow')||!raw.has('BackThrow'))return;
  const idle=raw.get('Idle');
  const idleTrack=timing.make(idle,timing.preset(idle));
  for(const move of ['FrontThrow','BackThrow']){
    const clip=raw.get(move),back=move==='BackThrow';
    const source=pairedData['KKK/'+move];
    const rows=source.rows.map(([actor,victim],tick)=>{
      const opponent=victim.slice();
      const x=actor[3];
      function pose(action,index,face=1){
        const [u,v]=raw.get(action).cells[index];
        return [[action,u/768,v/768,x,0,face],opponent];
      }
      if(tick>=52){
        const frame=timing.sample(idleTrack,(tick-52)*1000/60).frame;
        return pose('Idle',frame-1,back?-1:1);
      }
      if(tick<5){
        opponent[3]=x+226;
        return pose('FrontThrow',tick);
      }
      if(!back){
        if(tick<23){
          opponent[3]=x+226+Math.min(12,(tick-5)*2);
          // GrabbedByNeck already lifts the victim's feet.
          opponent[4]=-Math.min(44,Math.max(0,tick-9)*11);
          return pose(move,5+Math.floor((tick-5)*9/18));
        }
        if(tick<31){
          const release=(31-tick)/8;
          opponent[3]+=130*release;
          opponent[4]=Math.round(opponent[4]*(1-release));
        }
        if(tick<34)return pose(move,14+Math.floor((tick-23)*5/11));
        return pose(move,19+Math.floor((tick-34)*8/18));
      }
      if(tick<12){
        opponent[3]=x+226;
        return pose('FrontThrow',5+Math.min(3,tick-5));
      }
      if(tick<16)opponent[3]+=20*(16-tick);
      if(tick<27)return pose(move,tick-12);
      if(tick<42)return pose(move,15+Math.floor((tick-27)/5));
      // The rear kick ends facing left. Recover without turning back.
      return pose('FrontThrow',20+Math.floor((tick-42)*7/10),-1);
    });
    pairedData['Nazy/'+move]={hit:source.hit,rows};
    clips.splice(clips.indexOf(clip),1);
    combatClips.push({...clip,paired:true,opponent:'Slave'});
  }
}
if(typeof module!=='undefined') module.exports=combatClips;
else {
  addNazyFracture();
  addNazyThrows();
  for(const c of combatClips){
    const pair=pairedData[c.name+'/'+c.move];
    c.cells=pair.rows.map(([a])=>[a[1]*768,a[2]*768,768,768]);
    c.ms=c.cells.length*1000/60;
    c.contact=pair.hit+1;
    clips.push(c);
  }
}
