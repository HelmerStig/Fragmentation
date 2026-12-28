const combatClips = ['KKK','Slave'].flatMap(name=>
  ['DriveImpact','Surge','Deflect','PerfectDeflect','Overload','WallCrush',...(name==='KKK'?['FrontThrow','BackThrow']:['SkullCrusher','IronSwing'])].map(move=>({
    name,move,file:name+'/Trimmed/'+({Surge:'DashForward',Deflect:'Block',PerfectDeflect:'Block',Overload:'Idle',WallCrush:'DriveImpact'}[move]||move),ms:1000,paired:true,
    cells:Array.from({length:49},(_,i)=>[i%7*768,Math.floor(i/7)*768,768,768])
  })));
if(typeof module!=='undefined') module.exports=combatClips;
else for(const c of combatClips){
  const pair=pairedData[c.name+'/'+c.move];
  c.cells=pair.rows.map(([a])=>[a[1]*768,a[2]*768,768,768]);
  c.ms=c.cells.length*1000/60;
  c.contact=pair.hit+1;
  clips.push(c);
}
