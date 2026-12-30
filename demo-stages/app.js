/* Controller interattivo per il demo degli stage 3D con parallasse (solo ambiente). */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const glCanvas = $('#gl');
  const crtCanvas = $('#crtOut');
  const wrap = $('#viewport-wrap');
  const loader=createLoader(wrap);
  const perfEl = $('#perf');
  const hudEl = $('#hudStatus');

  let engine, scene;
  const stageFactories = {
    'mississippi-night': () => Stages.mississippiNight(engine),
    'cotton-field-summer': () => Stages.cottonFieldSummer(engine),
    'warfront-dusk': () => Stages.warfrontDusk(engine)
  };
  const stageCache = {};
  const ambience=createAmbience();

  function selectStage() {
    const hash = location.hash.slice(1);
    const id = stageFactories[hash] ? hash : 'cotton-field-summer';
    if (!stageCache[id]) stageCache[id] = stageFactories[id]();
    scene = stageCache[id];
    ambience.select(id);
    const isDay = scene.skyMode === 'day';
    $('#stage-title').textContent = scene.name.split(' · ')[0];
    $('#crumb').textContent = scene.name;
    document.title = scene.name + ' · Fragmentation';
    $('#fireLabel').firstChild.textContent = isDay ? 'Intensità sole ' : 'Intensità fuochi ';
    $('#fogLabel').firstChild.textContent = isDay ? 'Polvere e calura ' : 'Foschia e nebbia ';
    for (const a of document.querySelectorAll('nav a[data-stage]')) {
      if (a.dataset.stage === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }

  try {
    engine = StageEngine3D.create(glCanvas);
    selectStage();
    window.addEventListener('hashchange', selectStage);
  } catch (err) {
    hudEl.textContent = 'Errore WebGL: ' + err.message;
    console.error(err);
    return;
  }

  // --- CRT WebGL condiviso da demo-moves ---
  const crtPreset = window.STAGE_CRT_PRESETS?.['villa-arduino'];
  const crtBase = window.StageEffects?.defaults;
  let crtProcessor = null;
  let crtEnabled = true;
  let crtWebglFailed = false;

  function applyCrtStyles() {
    wrap.classList.toggle('sprite-crt-enabled', crtEnabled);
    wrap.classList.toggle('crt-webgl-active', crtEnabled && !crtWebglFailed);
    const overlay = wrap.querySelector('.stage-crt');
    if (crtBase && overlay) {
      const vars = {
        '--crt-vignette-alpha': crtBase.vignette * 0.55,
        '--crt-scanline-alpha': crtBase.scanlines * 0.34,
        '--crt-scanline-highlight': crtBase.scanlines * 0.04,
        '--crt-mask-rb': crtBase.rgbMask * 0.10,
        '--crt-mask-g': crtBase.rgbMask * 0.055,
        '--crt-glass-opacity': crtBase.glass * 0.75,
        '--crt-frame-alpha': crtBase.glass * 0.42,
        '--crt-rim-alpha': crtBase.glass * 0.75
      };
      for (const [k, v] of Object.entries(vars)) overlay.style.setProperty(k, String(v));
    }
  }
  applyCrtStyles();

  // --- KKK e Slave in animazione Idle con ombra derivata dallo sprite ---
  function loadIdleFighter(name, { x, z, height, flipX }) {
    const clip = typeof clips !== 'undefined' ? clips.find(c => c.name === name && c.move === 'Idle') : null;
    const track = clip && typeof timing !== 'undefined' ? timing.make(clip, timing.preset(clip)) : null;
    const texState = { tex: null, width: 1, height: 1 };
    if (clip) {
      const img = new Image();
      texState.pending=true;
      img.onerror=()=>{texState.pending=false};
      img.decoding = 'async';
      img.onload = () => {
        texState.pending=false;
        texState.image=img;
        texState.width = img.naturalWidth;
        texState.height = img.naturalHeight;
        texState.tex = engine.uploadImageTexture(img);
      };
      img.src = '../' + clip.file + '.png';
    }
    return { name, clip, track, texState, x, z, height, flipX, footRatio: 0.197, elapsed: 0 };
  }

  const fighterPool = {
    KKK:   loadIdleFighter('KKK',   { x: -1.35, z: 1.35, height: 3.02, flipX: false }),
    Slave: loadIdleFighter('Slave', { x: 1.35,  z: 1.25, height: 3.11, flipX: true }),
    Nazy:  loadIdleFighter('Nazy',  { x: -1.35, z: 1.35, height: 3.05, flipX: false })
  };
  function activeIdleFighters() {
    if (scene?.id === 'warfront-dusk') {
      fighterPool.Nazy.x = -1.35; fighterPool.Nazy.flipX = false;
      fighterPool.Slave.x = 1.35; fighterPool.Slave.flipX = true;
      return [fighterPool.Nazy, fighterPool.Slave];
    }
    fighterPool.KKK.x = -1.35; fighterPool.KKK.flipX = false;
    fighterPool.Slave.x = 1.35; fighterPool.Slave.flipX = true;
    return [fighterPool.KKK, fighterPool.Slave];
  }
  const idleFighters = [fighterPool.KKK, fighterPool.Slave];

  // --- Stato controlli ---
  const state = {
    neutral: false,
    foreground: true,
    autoSweep: false,
    aspect1610: false,
    pixelScale: 0.75,
    pan: 0,
    zoom: 8.6,
    fov: 30,
    fireIntensity: 1.0,
    fogScale: 1.0
  };

  function applyResolution() {
    const baseW = 1280;
    const baseH = state.aspect1610 ? 800 : 720;
    const w = Math.round(baseW * state.pixelScale);
    const h = Math.round(baseH * state.pixelScale);
    glCanvas.width = crtCanvas.width = w;
    glCanvas.height = crtCanvas.height = h;
    wrap.classList.toggle('pixelated', state.pixelScale <= 0.5);
  }
  applyResolution();

  const camera = { x: 0, y: 1.72, z: 8.6, lookX: 0, lookY: 1.48, lookZ: 0, fov: 30 };
  const superDemo = createUnchained(engine,false,(camera,time,intensity)=>{
    engine.renderFrame(scene,camera,[],{time,neutral:state.neutral,foreground:state.foreground,
      fireIntensity:state.fireIntensity*intensity,fogScale:state.fogScale*.8});
    return glCanvas;
  });
  const syncSuper=()=>superDemo.select(scene.skyMode!=='day');
  syncSuper();
  window.addEventListener('hashchange',syncSuper);
  const turns={};
  let turn;
  const slider=$('#turnAngle'),turnPlay=$('#turnPlay');
  function rotate(on){
    turn.playing=on;
    turnPlay.textContent=on?'Pausa':'▶ Ruota';
  }
  function showTurn(on){
    turn.active=on;
    rotate(false);
    $('#turnToggle').setAttribute('aria-pressed',String(on));
    slider.disabled=turnPlay.disabled=$('#turnOrbit').disabled=!on;
    if(on)$('#superExit').click();
  }
  function syncTurn(selected){
    const name=typeof selected==='string'?selected:scene.skyMode==='day'?'Slave':'KKK';
    $('#turnCharacter').value=name;
    turn=turns[name]??={name,angle:0,orbit:false};
    showTurn(false);
    $('#turnToggle').textContent=name+' · 360°';
    $('#turnOrbit').setAttribute('aria-pressed',String(turn.orbit));
    slider.value=Math.round(turn.angle);
    $('#turnValue').textContent=slider.value+'°';
    $('#turnTools').hidden=false;
  }
  syncTurn();
  window.addEventListener('hashchange',syncTurn);
  $('#turnCharacter').onchange=e=>{
    syncTurn(e.target.value);
    $('#turnToggle').click();
  };
  $('#superPlay').addEventListener('click',()=>showTurn(false));
  $('#turnToggle').onclick=async()=>{
    showTurn(!turn.active);
    if(!turn.active||turn.tex||turn.loading)return;
    const current=turn;
    current.loading=true;
    try{
      const img=new Image();
      const base='../'+current.name+'/Trimmed/Guard360';
      img.src=base+'.png';
      const [atlas]=await Promise.all([fetch(base+'.json').then(r=>r.json()),img.decode()]);
      current.frames=atlas.frames;
      current.tex=engine.uploadImageTexture(img);
    }catch(error){
      if(current!==turn)return;
      showTurn(false);
      $('#turnValue').textContent='Errore sprite';
      console.error(error);
    }finally{current.loading=false}
  };
  slider.oninput=()=>{rotate(false);turn.angle=Number(slider.value)};
  turnPlay.onclick=()=>rotate(!turn.playing);
  $('#turnOrbit').onclick=()=>{
    turn.orbit=!turn.orbit;
    $('#turnOrbit').setAttribute('aria-pressed',String(turn.orbit));
  };
  function turnPreview(dt){
    if(!turn.active||!turn.tex)return null;
    if(turn.playing)turn.angle=(turn.angle+dt*60)%360;
    slider.value=Math.round(turn.angle);
    const index=Math.round(turn.angle*turn.frames.length/360)%turn.frames.length;
    const frame=turn.frames[index];
    $('#turnValue').textContent=frame.angle+'°';
    const yaw=turn.orbit?turn.angle*Math.PI/180:0;
    return {camera:{x:5.55*Math.sin(yaw),y:1.55,z:1.25+5.55*Math.cos(yaw),lookX:0,lookY:1.04,lookZ:1.25,fov:30},
      fighters:[{x:0,y:0,z:1.25,yaw,height:frame.height,footRatio:frame.foot,tex:turn.tex,uvRect:frame.uv}]};
  }

  function setAutoSweep(on) {
    state.autoSweep = on;
    const btn = $('#autoSweep');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? 'Panoramica auto: attiva' : 'Panoramica auto: ferma';
  }

  // Input tastiera per muovere la camera
  const keys = new Set();
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
    keys.add(e.code);
    if (e.code === 'KeyF') toggleFullscreen();
    if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight'].includes(e.code) && state.autoSweep) {
      setAutoSweep(false);
    }
  });
  window.addEventListener('keyup', e => keys.delete(e.code));

  // Drag sul canvas per pan manuale immediato
  let dragging = false, dragStartX = 0, panStart = 0;
  wrap.addEventListener('pointerdown', e => {
    dragging = true;
    dragStartX = e.clientX;
    panStart = camera.x;
    setAutoSweep(false);
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = (e.clientX - dragStartX) / Math.max(wrap.clientWidth, 1);
    state.pan = Math.max(-6.2, Math.min(6.2, panStart - dx * 12.5));
    $('#pan').value = state.pan.toFixed(2);
    $('#panOut').textContent = state.pan.toFixed(1) + ' m';
  });
  wrap.addEventListener('pointerup', () => { dragging = false; });

  // --- Wiring UI ---
  $('#autoSweep').onclick = () => setAutoSweep(!state.autoSweep);

  $('#neutral').onclick = () => {
    state.neutral = !state.neutral;
    $('#neutral').setAttribute('aria-pressed', String(state.neutral));
  };

  $('#foreground').onclick = () => {
    state.foreground = !state.foreground;
    $('#foreground').setAttribute('aria-pressed', String(state.foreground));
    $('#foreground').textContent = state.foreground ? 'Primo piano: attivo' : 'Primo piano: nascosto';
  };

  $('#crt').onclick = () => {
    crtEnabled = !crtEnabled;
    $('#crt').setAttribute('aria-pressed', String(crtEnabled));
    $('#crt').textContent = crtEnabled ? 'CRT stage: attivo' : 'CRT stage: disattivato';
    applyCrtStyles();
  };

  $('#pixelScale').onchange = e => {
    state.pixelScale = Number(e.target.value);
    applyResolution();
  };

  $('#aspect').onclick = () => {
    state.aspect1610 = !state.aspect1610;
    $('#aspect').setAttribute('aria-pressed', String(state.aspect1610));
    $('#aspect').textContent = state.aspect1610 ? 'Formato: 16:10' : 'Formato: 16:9';
    wrap.classList.toggle('ratio-16-10', state.aspect1610);
    wrap.classList.toggle('ratio-16-9', !state.aspect1610);
    applyResolution();
  };

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wrap.requestFullscreen?.();
  }
  function syncFullscreenBtn() {
    const fs = document.fullscreenElement === wrap;
    const btn = $('#fullscreen');
    btn.setAttribute('aria-pressed', String(fs));
    btn.textContent = fs ? 'Esci da schermo intero' : 'Schermo intero';
  }
  $('#fullscreen').onclick = toggleFullscreen;
  document.addEventListener('fullscreenchange', syncFullscreenBtn);

  $('#resetCam').onclick = () => {
    setAutoSweep(false);
    state.pan = 0;
    state.zoom = 8.6;
    state.fov = 30;
    $('#pan').value = '0'; $('#panOut').textContent = '0.0 m';
    $('#zoom').value = '8.6'; $('#zoomOut').textContent = '8.6 m';
    $('#fov').value = '30'; $('#fovOut').textContent = '30°';
  };

  $('#pan').oninput = e => {
    setAutoSweep(false);
    state.pan = Number(e.target.value);
    $('#panOut').textContent = state.pan.toFixed(1) + ' m';
  };
  $('#zoom').oninput = e => {
    setAutoSweep(false);
    state.zoom = Number(e.target.value);
    $('#zoomOut').textContent = state.zoom.toFixed(1) + ' m';
  };
  $('#fov').oninput = e => {
    state.fov = Number(e.target.value);
    $('#fovOut').textContent = state.fov + '°';
  };
  $('#fire').oninput = e => {
    state.fireIntensity = Number(e.target.value) / 100;
    $('#fireOut').textContent = e.target.value + '%';
  };
  $('#fog').oninput = e => {
    state.fogScale = Number(e.target.value) / 100;
    $('#fogOut').textContent = e.target.value + '%';
  };

  // --- Loop principale ---
  let lastTime = performance.now();
  let stageTime=lastTime/1000;
  let sweepTime = 0;
  let accMs = 0, frames = 0, avgFrameMs = 16.6;

  function tick(now) {
    // The first RAF timestamp can precede initialization after a long stage load.
    const dtMs = Math.max(0, now - lastTime);
    const dt = superDemo.charging || superDemo.loading ? 0 : Math.min(50,dtMs) / 1000;
    lastTime = now;
    if(dt>0){
      stageTime+=dt;
      scene.update(dt,stageTime);
    }
    const time=stageTime;

    const fighters = [];
    for (const f of activeIdleFighters()) {
      f.elapsed += dt*1000;
      if (!f.track || !f.texState.tex) continue;
      const s = timing.sample(f.track, f.elapsed);
      const [cx, cy, cw, ch] = f.track.frames[s.index].region;
      fighters.push({
        x: f.x,
        y: 0,
        z: f.z,
        height: f.height,
        footRatio: f.footRatio,
        cellAspect: cw / ch,
        tex: f.texState.tex,
        pose:{im:f.texState.image,region:[cx,cy,cw,ch]},
        uvRect: [cx / f.texState.width, cy / f.texState.height, (cx + cw) / f.texState.width, (cy + ch) / f.texState.height],
        flipX: f.flipX
      });
    }

    if (state.autoSweep) {
      sweepTime += dt;
      state.pan = Math.sin(sweepTime * 0.35) * 4.6;
      state.zoom = 8.6 + Math.sin(sweepTime * 0.22) * 0.9;
    } else {
      const moveX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const moveZ = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
      if (moveX) {
        state.pan = Math.max(-6.2, Math.min(6.2, state.pan + moveX * 4.2 * dt));
        $('#pan').value = state.pan.toFixed(2);
        $('#panOut').textContent = state.pan.toFixed(1) + ' m';
      }
      if (moveZ) {
        state.zoom = Math.max(6.2, Math.min(12.5, state.zoom + moveZ * 3.5 * dt));
        $('#zoom').value = state.zoom.toFixed(2);
        $('#zoomOut').textContent = state.zoom.toFixed(1) + ' m';
      }
    }

    const lerp = 1 - Math.exp(-dt * 6.5);
    camera.x += (state.pan - camera.x) * lerp;
    camera.z += (state.zoom - camera.z) * lerp;
    camera.lookX = camera.x;
    camera.fov = state.fov;

    const shot = superDemo.render(now,camera,fighters);
    ambience.duck(superDemo.playing);
    const preview=turnPreview(dt);
    loader(turn.loading&&turn.active?'Caricamento rotazione…':superDemo.loading?'Caricamento '+superDemo.title+'…':
      engine.pendingTextures?'Caricamento stage…':
      !shot&&idleFighters.some(f=>f.texState.pending)?'Caricamento personaggi…':'');
    engine.renderFrame(scene, shot?.camera || preview?.camera || camera, shot?.fighters || preview?.fighters || fighters, {
      time,
      neutral: state.neutral,
      foreground: state.foreground,
      fireIntensity: state.fireIntensity * (1 + (shot?.shake || 0) * 0.016),
      fogScale: state.fogScale * (shot && !shot.stageOpening ? 0.65 : 1),
      fighterLighting: true
    });

    // Passata CRT WebGL opzionale (stesso preset di demo-moves)
    if (crtEnabled && !crtWebglFailed && crtPreset && window.CrtWebGL) {
      if (!crtProcessor) {
        crtProcessor = window.CrtWebGL.create(glCanvas, crtCanvas, () => {
          crtWebglFailed = true;
          applyCrtStyles();
        });
        if (!crtProcessor.supported) {
          crtWebglFailed = true;
          applyCrtStyles();
        }
      }
      if (crtProcessor && !crtWebglFailed) {
        const settings = { ...crtPreset.settings, bloomIntensity: crtPreset.settings.bloomIntensity * 0.72 };
        crtProcessor.render(settings, crtPreset.strength, time);
      }
    }

    accMs += dtMs;
    frames++;
    if (accMs >= 400) {
      avgFrameMs = accMs / frames;
      const fps = Math.round(1000 / Math.max(avgFrameMs, 1));
      perfEl.textContent = `${fps} FPS · ${avgFrameMs.toFixed(1)} ms`;
      perfEl.classList.toggle('warn', avgFrameMs > 16.7);
      accMs = 0;
      frames = 0;
    }

    hudEl.textContent = `${state.neutral ? 'Fondale neutro' : scene.name} · Camera ${state.autoSweep ? 'Auto' : 'Manuale'} (X ${camera.x.toFixed(1)} m, Z ${camera.z.toFixed(1)} m) · FOV ${state.fov}°`;

    if (shot) hudEl.textContent = scene.name + ' · '+superDemo.title+' LV3';
    if (preview) hudEl.textContent=turn.name+' · Guardia · '+(turn.orbit?'Orbita camera':'Rotazione sul posto');
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
