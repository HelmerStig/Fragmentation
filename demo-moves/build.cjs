const fs = require('node:fs');
const path = require('node:path');
const root = path.dirname(__dirname);
const sources = {
  KKK: { Idle: 'Trimmed/Idle', WalkForward: 'Trimmed/WalkForward', Crouch: 'Trimmed/Crouch', Jump: 'Trimmed/Jump',
    Purification:'Trimmed/Purification',
    Hellfire:'Trimmed/Hellfire',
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
    Victory01:'Trimmed/Victory01', Victory02:'Trimmed/Victory02', Victory03:'Trimmed/Victory03'}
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
    if (!cells.length || !meta.duration_s || w!==meta.size.w || h!==meta.size.h ||
        cells.some(([x,y,a,b])=>x<0 || y<0 || x+a>w || y+b>h || a<=0 || b<=0)) throw Error(file);
    const entry = {name,move,file,ms:Math.round(meta.duration_s*1000),cells};
    catalog.push(entry);
    if(move==='WalkForward' && !moves.WalkBackward) catalog.push({...entry,move:'WalkBackward',cells:[...cells].reverse()});
  }
}
fs.writeFileSync(path.join(__dirname,'catalog.js'),'const clips = '+JSON.stringify(catalog)+';\n');
console.log(catalog.map(c=>[c.name,c.move,c.cells.length,c.ms]));

