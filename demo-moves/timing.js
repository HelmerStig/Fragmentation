/* Frame numbers in the editor start at 1. Durations are expressed in 60 Hz ticks. */
const timing = (() => {
  const hz=60;
  const key=c=>c.name+'/'+c.move;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function preset(c,source=false){
    const n=c.cells.length;
    const cfg={fps:Math.round(n*1000/c.ms),start:1,end:n,loop:true,impact:0,hold:0,extra:0};
    const impact={Block:13,CrouchBlock:19,HurtHigh:11,HurtMedium:9,HurtLow:11,HurtCrouched:2}[c.move]||0;
    cfg.impact=impact<=n?impact:0;
    if(source)return cfg;
    if(c.move.startsWith('Victory'))return normalize(c,{...cfg,fps:30,loop:false});
    if(c.move.startsWith('Hurt')){
      // Skip the incoming streak baked into Medium frames 6 and 7.
      const start={HurtHigh:8,HurtMedium:8,HurtLow:8,HurtCrouched:1}[c.move];
      return normalize(c,{...cfg,start,end:48,fps:120,loop:false,hold:impact,extra:4});
    }
    // Fragmentation playback choices. Only the jump uses Ryu's 4+38+3 reference.
    const options={
      Idle:{fps:30},WalkForward:{fps:60},WalkBackward:{fps:48},
      Crouch:{fps:120,start:8,loop:false},
      Jump:{fps:60,loop:false,phases:true},
      SweepKnockdown:{fps:90,loop:false},
      Grounded:{fps:24,loop:true},
      WakeUp:{fps:90,loop:false},
      Block:{fps:120,start:11,end:50,loop:false},
      CrouchBlock:{fps:120,start:17,end:42,loop:false}
    };
    return normalize(c,{...cfg,...options[c.move]});
  }
  function normalize(c,v){
    const read=(k,a,b)=>clamp(Math.round(Number(v[k])||0),a,b);
    const start=read('start',1,c.cells.length),end=read('end',start,c.cells.length);
    const marker=k=>v[k]>=start&&v[k]<=end?read(k,start,end):0;
    return {start,end,fps:read('fps',1,120),loop:!!v.loop,impact:marker('impact'),hold:marker('hold'),extra:read('extra',0,600),phases:c.move==='Jump'&&c.cells.length===51&&!!v.phases};
  }
  function make(c,config){
    const cfg=normalize(c,config), frames=[];
    let ticks=0;
    for(let i=cfg.start;i<=cfg.end;i++){
      let weight=1,phase=null;
      if(cfg.phases){
        // Original sheet: 1–7 takeoff, 8–42 air, 43–51 landing.
        [phase,weight]=i<=7?['takeoff',4/7]:i<=42?['air',38/35]:['landing',3/9];
      }
      const duration=weight*hz/cfg.fps+(i===cfg.hold?cfg.extra:0);
      frames.push({frame:i,region:c.cells[i-1],at_tick:ticks,duration_ticks:duration,phase});
      ticks+=duration;
    }
    const ms=Math.round(ticks*1000/hz*1e6)/1e6;
    const impact=frames.find(f=>f.frame===cfg.impact);
    return {cfg,frames,ms,ticks:Number(ticks.toFixed(9)),impactTick:impact?.at_tick??null,impactMs:impact?impact.at_tick*1000/hz:null};
  }
  function sample(track,elapsed){
    const time=track.cfg.loop?elapsed%track.ms:Math.min(track.ms,elapsed);
    const tick=time*hz/1000;
    let index=track.frames.length-1;
    while(index>0 && track.frames[index].at_tick>tick+1e-8)index--;
    return {index,time,frame:track.frames[index].frame,ended:!track.cfg.loop&&elapsed>=track.ms};
  }
  function exportData(clips,get){
    return {schema:'fragmentation.moves.v1',ticks_per_second:hz,frame_base:1,moves:clips.map(c=>{
      const t=make(c,get(c));
      return {character:c.name,move:c.move,texture:c.file+'.png',...t.cfg,duration_ticks:t.ticks,
        impact_tick:t.impactTick,frames:t.frames};
    })};
  }
  return {key,preset,normalize,make,sample,exportData};
})();
if(typeof module!=='undefined')module.exports=timing;
