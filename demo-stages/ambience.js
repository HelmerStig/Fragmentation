// Both demos use the same stage recordings, independent of combat playback.
function createAmbience(){
  const button=document.getElementById('ambience');
  const volume=document.getElementById('ambienceVolume');
  const files={
    'mississippi-night':['bonfire','crickets'],
    'cotton-field-summer':['leaves','birds'],
    'warfront-dusk':['bonfire']
  };
  const cache=new Map();
  let context,bus,current,stage,enabled=false,ducked=false,revision=0;
  function level(){
    if(!bus)return;
    const gain=document.hidden?0:Number(volume.value)/100*(ducked?.38:1);
    bus.gain.setTargetAtTime(gain,context.currentTime,ducked?.05:.18);
  }
  function retire(){
    if(!current)return;
    const now=context.currentTime;
    current.gain.gain.setTargetAtTime(0,now,.12);
    for(const node of current.nodes)node.stop(now+.7);
    current=null;
  }
  async function load(name){
    if(cache.has(name))return cache.get(name);
    const response=await fetch('../demo-stages/audio/'+name+'.wav');
    if(!response.ok)throw Error(name);
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    cache.set(name,buffer);
    return buffer;
  }
  async function refresh(){
    const token=++revision;
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent=enabled?'Ambiente ON':'Ambiente OFF';
    if(!stage||!enabled){retire();return}
    try{
      context??=new AudioContext();
      if(!bus){
        bus=context.createGain();
        bus.gain.value=0;
        bus.connect(context.destination);
      }
      button.textContent='Caricamento ambiente…';
      const [, ...buffers]=await Promise.all([context.resume(),...files[stage].map(load)]);
      if(token!==revision)return;
      retire();
      const gain=context.createGain();
      gain.gain.value=0;
      gain.connect(bus);
      const nodes=buffers.map(buffer=>{
        const node=context.createBufferSource();
        node.buffer=buffer;
        node.loop=true;
        node.connect(gain);
        node.start();
        return node;
      });
      current={gain,nodes};
      gain.gain.setTargetAtTime(1,context.currentTime,.25);
      level();
      button.textContent='Ambiente ON';
    }catch(error){
      if(token!==revision)return;
      retire();
      enabled=false;
      button.setAttribute('aria-pressed','false');
      button.textContent='Riprova ambiente';
      console.error(error);
    }
  }
  button.onclick=()=>{enabled=!enabled;return refresh()};
  volume.oninput=level;
  document.addEventListener('visibilitychange',level);
  return {
    select(id){
      button.hidden=volume.hidden=!id;
      if(stage===id)return;
      stage=id;
      return refresh();
    },
    duck(active){
      if(ducked===active)return;
      ducked=active;
      level();
    }
  };
}
