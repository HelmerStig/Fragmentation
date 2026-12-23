/* Controller interattivo per il demo degli stage 3D con parallasse (solo ambiente). */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const glCanvas = $('#gl');
  const crtCanvas = $('#crtOut');
  const wrap = $('#viewport-wrap');
  const perfEl = $('#perf');
  const hudEl = $('#hudStatus');

  let engine, scene;
  try {
    engine = StageEngine3D.create(glCanvas);
    scene = Stages.mississippiNight(engine);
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
      img.decoding = 'async';
      img.onload = () => {
        texState.width = img.naturalWidth;
        texState.height = img.naturalHeight;
        texState.tex = engine.uploadImageTexture(img);
      };
      img.src = '../' + clip.file + '.png';
    }
    return { name, clip, track, texState, x, z, height, flipX, footRatio: 0.197, elapsed: 0 };
  }

  const idleFighters = [
    loadIdleFighter('KKK',   { x: -1.35, z: 1.35, height: 3.02, flipX: false }),
    loadIdleFighter('Slave', { x: 1.35,  z: 1.25, height: 3.11, flipX: true })
  ];

  // --- Stato controlli ---
  const state = {
    neutral: false,
    autoSweep: true,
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
    setAutoSweep(true);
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
  let sweepTime = 0;
  let accMs = 0, frames = 0, avgFrameMs = 16.6;

  function tick(now) {
    const dtMs = Math.min(50, now - lastTime);
    const dt = dtMs / 1000;
    lastTime = now;
    const time = now / 1000;

    scene.update(dt, time);

    const fighters = [];
    for (const f of idleFighters) {
      f.elapsed += dtMs;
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

    engine.renderFrame(scene, camera, fighters, {
      time,
      neutral: state.neutral,
      fireIntensity: state.fireIntensity,
      fogScale: state.fogScale,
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

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
})();
