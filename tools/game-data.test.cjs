const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {manifest,dependencies,publish}=require('./game-data.cjs');

const data=manifest(),files=dependencies(data);
for(const filename of ['Nazy/Trimmed/DominionBash.png','Nazy/Trimmed/TotalWarCap.png',
 'Nazy/Trimmed/GrabbedByNeck.png','Slave/Trimmed/GrabbedByNeck.png',
 'KKK/Trimmed/FrontThrow.png','KKK/Trimmed/BackThrow.png',
 'Slave/Trimmed/SkullCrusher.png','Slave/Trimmed/IronSwing.png',
 'demo-stages/assets/unchained-angles.png']){
 assert.ok(files.includes(filename),filename);
}
for(const id of ['KKK','Slave']){
 assert.equal(data.moves.find(m=>m.character===id&&m.move==='DriveImpact').on_hit,4);
}
const move=structuredClone(data.moves[0]);
move.frames[0].texture='KKK/Trimmed/MissingAtlasForTest.png';
assert.throws(()=>dependencies({moves:[move]}),/ENOENT/);
delete move.frames[0].texture;
move.frames[0].region=[0,0,999999,768];
assert.throws(()=>dependencies({moves:[move]}),/outside/);

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-test-'));
try{
 const stage=path.join(tmp,'stage'),dest=path.join(tmp,'dest');
 fs.mkdirSync(stage);
 fs.mkdirSync(dest);
 const write=(dir,file,value)=>fs.writeFileSync(path.join(dir,file),value);
 const read=file=>fs.readFileSync(path.join(dest,file),'utf8');
 write(dest,'one.png','old');
 write(dest,'moves.json','old');
 write(stage,'one.png','new');
 write(stage,'two.png','new');
 assert.throws(()=>publish(stage,dest,['one.png','two.png']),/ENOENT/);
 assert.equal(read('one.png'),'old');
 assert.equal(read('moves.json'),'old');
 assert.ok(!fs.existsSync(path.join(dest,'two.png')));
 write(stage,'one.png','new');
 write(stage,'moves.json','new');
 publish(stage,dest,['one.png']);
 assert.equal(read('one.png'),'new');
 assert.equal(read('moves.json'),'new');
}finally{fs.rmSync(tmp,{recursive:true})}
console.log('OK atlas dependencies, bounds, rollback and publication');
