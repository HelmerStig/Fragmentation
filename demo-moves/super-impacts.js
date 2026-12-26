// Authored cinematics use absolute sprite frames. Fire attacks use editable hits.
const superImpacts=(()=>{
  const sounds=['punch-medium','kick-medium','punch-heavy','kick-heavy','fall-heavy','punch-light'];
  const frameAt=frame=>track=>track.frames[frame-track.cfg.start]?.at_tick*1000/60;
  const hitAt=i=>track=>track.hits?.[i]?.at_tick*1000/60;
  // One-based frames. The last flag keeps camera and cast sounds on a miss.
  const cross=[
    [5,'voice-kkk-effort',.57,1,'voice',false],
    [6,'whoosh-punch-medium',.53,1.04,'air',false],
    [10,'voice-slave-gasp',.51,1.08,'voice'],
    [16,'cross-pulse',.78,1,'camera',false],
    [29,'dash-air',.42,.84,'camera',false],
    [46,'cross-pulse',.39,1.25,'camera',false],
    [49,'voice-kkk-breath',.34,.83,'voice',false],
    [57,'fire-rumble',.42,.83,'fire',false],
    [62,'cross-rise',.76,1,'camera',false],
    [75,'fire-ignite',.39,.94,'fire',false],
    [79,'voice-kkk-power',.8,.95,'voice',false],
    [84,'whoosh-punch-heavy',.66,.94,'air',false],
    [88,'voice-slave-hurt',.57,1.08,'voice'],
    [90,'dash-air',.37,1.21],
    [102,'cross-crack',.72,1],
    [105,'chain-tension',.61,1.18,'chain'],
    [108,'chain-link',.51,1.1,'chain'],
    [109,'fire-ignite',.41,1.44,'fire',false],
    [115,'cross-blast',.81,1,'fire',false],
    [122,'fire-embers',.55,.83,'fire',false],
    [140,'fall-heavy',.72,.93],
    [145,'fall-settle',.35,1.18]
  ];
  const unchained=[
    [12,'voice-slave-effort',.55,1,'voice',false],
    [12,'chain-whip',.7,1,'chain',false],
    [19,'chain-tension',.57,1,'chain',false],
    [19,'punch-medium',.58,.96],
    [26,'chain-swing',.61,1,'chain',false],
    [27,'cross-pulse',.55,1.08,'camera',false],
    [40,'voice-slave-power',.65,.91,'voice',false],
    [44,'chain-tension',.75,1,'chain',false],
    [46,'chain-drag',.46,1.12,'chain'],
    [48,'dash-air',.35,1.31],
    [60,'voice-slave-effort',.64,1,'voice',false],
    [60,'chain-swing',.48,1,'chain',false],
    [61,'whoosh-punch-heavy',.53,1.16,'air'],
    [64,'punch-heavy',.84,.89],
    [65,'voice-kkk-gasp',.58,1.14,'voice'],
    [72,'cross-pulse',.44,.98,'camera',false],
    [86,'voice-slave-breath',.43,1,'voice',false],
    [89,'chain-link',.32,1,'chain',false],
    [102,'chain-swing',.33,1,'chain',false],
    [104,'voice-slave-effort',.56,1.1,'voice',false],
    [105,'voice-kkk-hurt',.45,1.19,'voice'],
    [116,'chain-loose',.4,1,'chain',false],
    [127,'voice-slave-power',.83,.94,'voice',false],
    [128,'chain-whip',.6,1,'chain',false],
    [129,'whoosh-punch-heavy',.61,.91,'air'],
    [133,'punch-heavy',.93,.84],
    [134,'voice-kkk-hurt',.69,.94,'voice'],
    [136,'dash-air',.48,.93],
    [149,'unchained-rebound',.86,1],
    [151,'dash-air',.44,1.26],
    [153,'chain-loose',.28,1,'chain',false],
    [169,'ground-crash',.82,.97,'ground'],
    [169,'fall-heavy',.72,.92],
    [174,'fall-settle',.4,1.15]
  ];
  // Shorten the tails as the interval drops to three frames.
  for(const [frame,name,gain,rate] of [
    [89,'punch-medium',.68,1.1],[97,'punch-heavy',.7,1.16],
    [105,'punch-medium',.74,.94],[112,'punch-heavy',.76,1.12],
    [118,'unchained-flurry',.72,1.15],[121,'unchained-flurry',.79,1.04],
    [124,'unchained-flurry',.88,.9]
  ]){
    unchained.push([frame-1,'whoosh-punch-light',.31,1.32,'air'],[frame,name,gain,rate]);
  }
  const cinematicSounds=[...new Set(['cross-opener',...cross.map(row=>row[1]),...unchained.map(row=>row[1])])];
  function cues(c){
    if(!c?.level)return [];
    if(c.move==='Unchained')return unchained.map(([frame,...args])=>[frameAt(frame),...args]);
    const count=c.contacts?.length||(c.move==='Inferno'?5:4);
    const rows=[];
    if(c.move==='IronBarrage'){
      const [first,second,third,uppercut]=c.contacts;
      return [
        [frameAt(first),'punch-light',.65,1.15],
        [frameAt(second),'punch-medium',.68,1.13],
        [frameAt(third),'punch-medium',.78,.93],
        [frameAt(uppercut),'punch-heavy',.94,.86],
        [frameAt(uppercut+21),'fall-heavy',.8,.96]
      ];
    }
    for(let i=0;i<count;i++){
      const last=i===count-1;
      const at=c.contacts?frameAt(c.contacts[i]):hitAt(i);
      if(c.move==='BurningCross'&&i===0){
        rows.push([at,'cross-opener',.81,1]);
        continue;
      }
      const high=c.highHits?.includes(c.contacts[i]);
      const name=last?'punch-heavy':high?'kick-heavy':sounds[i%2];
      rows.push([at,name,last?.91:.64,last?.88:[1.12,.97,1.18,1.04][i%4]]);
    }
    if(c.move==='BurningCross'){
      rows.push(...cross.map(([frame,...args])=>[frameAt(frame),...args]));
    }else if(c.move==='Inferno'){
      rows.push([t=>hitAt(4)(t)+(2+28*.7)*1000/60,'fall-heavy',.66,1.06]);
    }else if(c.name==='Slave'){
      const end=c.contacts.at(-1);
      rows.push([frameAt(end+21),'fall-heavy',.8,.96]);
    }
    return rows;
  }
  return {sounds,cinematicSounds,cues,hitAt};
})();
