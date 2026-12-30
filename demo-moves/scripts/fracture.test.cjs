const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const scripts=['catalog','paired-data','timing','combat-clips','move-groups','paired'];
const source=scripts.map(name=>fs.readFileSync(path.join(root,name+'.js'),'utf8')).join('\n');
const images=new Map();
class Sprite {
  set src(file){
    if(!images.has(file))images.set(file,fs.readFileSync(path.join(root,file)));
    const png=images.get(file);
    this.naturalWidth=png.readUInt32BE(16);
    this.naturalHeight=png.readUInt32BE(20);
    this.file=file;
  }
}
const {clips,pairedData,paired,timing,moveGroup}=vm.runInNewContext(
  source+';({clips,pairedData,paired,timing,moveGroup})',
  {Image:Sprite,hurtFx:{impact(){}},chainHook:{links(){}},specialWidths:{}}
);
const ctx=new Proxy({
  createRadialGradient:()=>({addColorStop(){}}),
  drawImage(img,x,y,w,h){
    assert.ok(x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight,img.file);
  }
},{get:(target,key)=>target[key]??(()=>{})});
const moves=clips.filter(c=>c.name==='Nazy'&&c.paired);
const throws=clips.filter(c=>c.paired&&moveGroup(c)==='Prese');
assert.equal(throws.length,6);
for(const c of throws){
  const pair=paired.data(c);
  const names=paired.opponents(c);
  assert.equal(new Set([c.name,...names]).size,3);
  const im=new Sprite();
  im.src='assets/previews/'+c.file.replace('/Trimmed/','/')+'.png';
  const card={c,im,ratio:1/3};
  for(const name of names){
    paired.selectOpponent(card,name);
    paired.load(card);
    const alt=paired.data(card.c);
    assert.equal(alt.hit,pair.hit);
    assert.equal(alt.rows.length,pair.rows.length);
    for(const [i,[actor,opponent]] of alt.rows.entries()){
      assert.deepEqual(actor,pair.rows[i][0]);
      assert.equal(opponent[0],pair.rows[i][1][0]);
      const key='assets/previews/'+name+'/'+opponent[0]+'.png';
      assert.ok(card.assets.some(a=>a.im.file===key),key);
      paired.draw(ctx,card,{frame:i+1},true,1);
      paired.draw(ctx,card,{frame:i+1},false,1);
    }
    console.log('OK',timing.key(c),'vs',name);
  }
  paired.selectOpponent(card,names[0]);
  assert.equal(card.c,c);
  assert.throws(()=>paired.selectOpponent(card,c.name));
}
assert.equal(moves.filter(c=>moveGroup(c)==='Fracture').length,6);
assert.equal(moves.filter(c=>moveGroup(c)==='Prese').length,2);
for(const c of moves){
  const key=timing.key(c),pair=pairedData[key];
  assert.equal(clips.filter(item=>timing.key(item)===key).length,1);
  const track=timing.make(c,timing.preset(c));
  assert.equal(track.impactTick,pair.hit);
  const im=new Sprite();
  im.src='assets/previews/'+c.file.replace('/Trimmed/','/')+'.png';
  const card={c,im,ratio:1/3};
  paired.load(card);
  for(const sample of track.frames)paired.draw(ctx,card,sample,true,1);
  const at=t=>pair.rows[t][0];
  if(moveGroup(c)==='Prese'){
    const back=c.move==='BackThrow';
    assert.equal(c.opponent,'Slave');
    assert.equal(pair.hit,34);
    assert.equal(pair.rows[5][1][0],back?'HurtMedium':'GrabbedByNeck');
    assert.equal(pair.rows[pair.hit][1][4],0);
    assert.equal(pair.rows.at(-1)[1][0],'WakeUp');
    assert.equal(at(69)[0],'Idle');
    assert.equal(at(69)[5],back?-1:1);
    assert.equal(Math.sign(pair.rows.at(-1)[1][3]-at(69)[3]),at(69)[5]);
  }
  if(['WallCrush','DriveImpact'].includes(c.move)){
    assert.equal(pair.hit,26);
    assert.equal(at(pair.hit)[0],'DriveImpact');
    assert.equal(at(pair.hit)[2]*6+at(pair.hit)[1],10);
  }
  if(c.move==='WallCrush')assert.ok(pair.hit<pair.crash&&pair.crash<pair.landing);
  if(c.move.endsWith('Deflect'))assert.equal(at(pair.hit)[0],'Block');
  if(c.move==='Surge'||c.move==='PerfectDeflect'){
    const punch=at(pair.counter??pair.hit);
    assert.equal(punch[0],'StandingLightPunch');
    assert.equal(punch[2]*5+punch[1],8);
  }
  if(c.move==='Overload')assert.ok(pair.recovery>pair.hit);
  console.log('OK',key,track.frames.length);
}
