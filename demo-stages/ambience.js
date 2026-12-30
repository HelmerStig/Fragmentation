// Both demos use the same stage recordings, independent of combat playback.
function createAmbience(){
  const button=document.getElementById('ambience');
  const volume=document.getElementById('ambienceVolume');
  const files={
    'mississippi-night':['bonfire','crickets'],
    'cotton-field-summer':['leaves','birds'],
    'warfront-dusk':['bonfire','warfront_bed','warfront_combat']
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
  // Sintetizzatore Web Audio in tempo reale per esplosioni sincronizzate con gli eventi visivi dello stage
  let noiseBuf = null;
  function getNoiseBuffer() {
    if (noiseBuf || !context) return noiseBuf;
    const len = context.sampleRate * 3;
    const buf = context.createBuffer(1, len, context.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function triggerExplosion({ pan = 0, power = 1.0, kind = 'artillery' } = {}) {
    if (!enabled || !context || !bus || document.hidden || context.state !== 'running') return;
    const now = context.currentTime;
    const out = context.createGain();
    out.gain.value = 0.85 * power;
    if (typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner();
      panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
      out.connect(panner);
      panner.connect(bus);
    } else {
      out.connect(bus);
    }

    // 1. Sub-bass impact pitch-drop (botta allo stomaco)
    const osc = context.createOscillator();
    const oscGain = context.createGain();
    osc.type = 'sine';
    const startHz = kind === 'cannon' ? 155 : 118;
    const endHz = kind === 'cannon' ? 38 : 28;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + (kind === 'cannon' ? 0.28 : 0.48));
    oscGain.gain.setValueAtTime(kind === 'cannon' ? 0.95 : 0.88, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'cannon' ? 0.65 : 1.15));
    osc.connect(oscGain);
    oscGain.connect(out);
    osc.start(now);
    osc.stop(now + 1.25);

    // 2. Rumore d'esplosione filtrato + coda di rombo lungo
    const nSrc = context.createBufferSource();
    nSrc.buffer = getNoiseBuffer();
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(kind === 'cannon' ? 1800 : 1250, now);
    filter.frequency.exponentialRampToValueAtTime(110, now + (kind === 'cannon' ? 1.3 : 2.5));
    filter.Q.value = 0.8;

    const nGain = context.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(kind === 'cannon' ? 0.92 : 1.0, now + 0.014);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'cannon' ? 1.6 : 2.7));

    nSrc.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    nSrc.start(now);
    nSrc.stop(now + 2.8);
  }

  button.onclick=()=>{enabled=!enabled;return refresh()};
  volume.oninput=level;
  document.addEventListener('visibilitychange',level);
  const api = {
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
    },
    triggerExplosion
  };
  window.StageAmbience = api;
  return api;
}
