/* Stage KKK: Campo rurale del Mississippi di notte, con croci in fiamme e parallasse 3D. */
(function (root) {
  'use strict';

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // --- Texture procedurali pittoriche ---
  function makeDirtTexture(engine) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    const rand = mulberry32(1042);

    ctx.fillStyle = '#33241b';
    ctx.fillRect(0, 0, 512, 512);

    // Chiazze di terra rossa del Mississippi, zolle e tracce di ruote
    for (let i = 0; i < 1600; i++) {
      const x = rand() * 512, y = rand() * 512;
      const r = 4 + rand() * 24;
      const tone = rand();
      ctx.fillStyle = tone < 0.35
        ? `rgba(74, 46, 30, ${0.12 + rand() * 0.16})`
        : tone < 0.7
          ? `rgba(28, 19, 14, ${0.14 + rand() * 0.2})`
          : `rgba(54, 48, 28, ${0.08 + rand() * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.4 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Solchi orizzontali del campo / sentiero
    for (let y = 0; y < 512; y += 26) {
      ctx.fillStyle = `rgba(18, 12, 9, ${0.12 + rand() * 0.14})`;
      ctx.fillRect(0, y, 512, 5 + rand() * 6);
    }

    // Granulometria fine (sassolini e steli secchi)
    for (let i = 0; i < 2400; i++) {
      const x = rand() * 512, y = rand() * 512;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(115, 86, 62, 0.16)' : 'rgba(12, 8, 6, 0.24)';
      ctx.fillRect(x, y, 2, 2);
    }
    return engine.createTextureFromCanvas(c, { repeat: true });
  }

  function makeWoodTexture(engine, charred = false) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    const rand = mulberry32(charred ? 77 : 204);

    ctx.fillStyle = charred ? '#261a14' : '#4a382c';
    ctx.fillRect(0, 0, 256, 512);

    // Venature verticali del legno grezzo
    for (let i = 0; i < 190; i++) {
      const x = rand() * 256;
      const w = 1 + rand() * 4;
      ctx.fillStyle = charred
        ? (rand() > 0.35 ? 'rgba(12, 8, 7, 0.55)' : 'rgba(120, 44, 14, 0.25)')
        : (rand() > 0.5 ? 'rgba(26, 18, 13, 0.38)' : 'rgba(104, 84, 66, 0.22)');
      ctx.fillRect(x, 0, w, 512);
    }
    // Crepe / fasciatura di tela imbevuta sulle croci
    if (charred) {
      for (let y = 20; y < 500; y += 36) {
        ctx.strokeStyle = 'rgba(255, 108, 30, 0.26)';
        ctx.lineWidth = 2 + rand() * 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y + (rand() - 0.5) * 18);
        ctx.stroke();
      }
    }
    return engine.createTextureFromCanvas(c, { repeat: true });
  }

  function makeGrassClumpTexture(engine, dark = false) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const rand = mulberry32(dark ? 909 : 313);

    for (let i = 0; i < 65; i++) {
      const bx = 24 + rand() * 208;
      const h = 75 + rand() * 165;
      const lean = (rand() - 0.5) * 70;
      const w = 3 + rand() * 5;
      ctx.strokeStyle = dark
        ? `rgba(${10 + Math.floor(rand() * 12)}, ${14 + Math.floor(rand() * 14)}, ${16 + Math.floor(rand() * 12)}, 0.94)`
        : `rgba(${46 + Math.floor(rand() * 34)}, ${48 + Math.floor(rand() * 28)}, ${26 + Math.floor(rand() * 18)}, 0.95)`;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, 256);
      ctx.quadraticCurveTo(bx + lean * 0.4, 256 - h * 0.55, bx + lean, 256 - h);
      ctx.stroke();
    }
    return engine.createTextureFromCanvas(c, { repeat: false });
  }

  function makeTreelineTexture(engine) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 384;
    const ctx = c.getContext('2d');
    const rand = mulberry32(551);

    // Profilo di cipressi e pini del sud con muschio spagnolo pendente
    ctx.fillStyle = '#0c1018';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    for (let x = 0; x <= 1024; x += 16) {
      const ridge = 240 - Math.sin(x * 0.011) * 35 - rand() * 35;
      ctx.lineTo(x, ridge);
    }
    ctx.lineTo(1024, 384);
    ctx.closePath();
    ctx.fill();

    // Alberi più alti e chiome irregolari
    for (let i = 0; i < 34; i++) {
      const cx = rand() * 1024;
      const h = 140 + rand() * 190;
      const baseY = 384;
      const topY = baseY - h;

      // Tronco
      ctx.fillStyle = '#090c12';
      ctx.fillRect(cx - 5, topY + 45, 10, h - 45);

      // Chioma a macchie sovrapposte
      const puffs = 4 + Math.floor(rand() * 5);
      for (let p = 0; p < puffs; p++) {
        const px = cx + (rand() - 0.5) * 76;
        const py = topY + 25 + rand() * 75;
        const rx = 24 + rand() * 36;
        const ry = 18 + rand() * 24;
        ctx.fillStyle = p % 2 === 0 ? '#0d131d' : '#090d14';
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Filamenti di muschio spagnolo pendenti dai rami
        for (let m = 0; m < 3; m++) {
          const mx = px + (rand() - 0.5) * rx * 1.3;
          ctx.strokeStyle = 'rgba(13, 18, 26, 0.85)';
          ctx.lineWidth = 2 + rand() * 2;
          ctx.beginPath();
          ctx.moveTo(mx, py + ry * 0.5);
          ctx.lineTo(mx + (rand() - 0.5) * 6, py + ry * 0.5 + 22 + rand() * 38);
          ctx.stroke();
        }
      }
    }
    return engine.createTextureFromCanvas(c, { repeat: true });
  }

  function makeNeutralFloorTexture(engine) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#313743';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(175, 188, 208, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);
    ctx.beginPath();
    ctx.moveTo(128, 0); ctx.lineTo(128, 256);
    ctx.moveTo(0, 128); ctx.lineTo(256, 128);
    ctx.stroke();
    return engine.createTextureFromCanvas(c, { repeat: true });
  }

  function createMississippiNightStage(engine) {
    const { buildBox, buildPlane, buildQuad, mat4TRS, uploadGeometry } = engine;
    const rand = mulberry32(2026);

    const dirtTex = makeDirtTexture(engine);
    const woodTex = makeWoodTexture(engine, false);
    const charredTex = makeWoodTexture(engine, true);
    const grassTex = makeGrassClumpTexture(engine, false);
    const fgGrassTex = makeGrassClumpTexture(engine, true);
    const treelineTex = makeTreelineTexture(engine);
    const neutralFloorTex = makeNeutralFloorTexture(engine);

    const meshes = [];
    const neutralMeshes = [];

    // --- 1. Piano di combattimento & campo ondulato ---
    // Piatto nella fascia di lotta (|z| <= 3.2), leggermente ondulato sullo sfondo
    const terrainGeo = uploadGeometry(buildPlane(68, 56, 48, 36, [18, 15], (x, z) => {
      if (z > -3.2) return 0;
      const t = Math.min(1, (-z - 3.2) / 14);
      const hill = Math.sin(x * 0.14 + 0.5) * 0.75 + Math.cos(x * 0.08 - z * 0.09) * 0.55;
      return (t * t) * (1.35 + hill);
    }));
    meshes.push({
      geo: terrainGeo,
      tex: dirtTex,
      model: mat4TRS(0, 0, -18, 0, 0, 0, 1, 1, 1),
      color: [0.95, 0.88, 0.82, 1],
      puddles: true
    });

    // Pavimento neutro per la "Regola di confronto"
    const neutralGeo = uploadGeometry(buildPlane(48, 30, 1, 1, [24, 15]));
    neutralMeshes.push({
      geo: neutralGeo,
      tex: neutralFloorTex,
      model: mat4TRS(0, 0, -4, 0, 0, 0, 1, 1, 1),
      color: [0.85, 0.88, 0.94, 1]
    });

    // --- 2. Croce in fiamme (helper 3D + posizione luci/particelle) ---
    const crossSources = [];
    const postGeo = uploadGeometry(buildBox(0.32, 1, 0.32, [0.5, 0.5]));
    const beamGeo = uploadGeometry(buildBox(1, 0.28, 0.28, [0.5, 0.5]));
    const braceGeo = uploadGeometry(buildBox(0.16, 0.9, 0.16, [0.5, 0.5]));

    function addBurningCross(x, y, z, scale, rotY, tiltZ, isHero) {
      const h = 4.6 * scale;
      const armW = 2.65 * scale;
      const armY = y + h * 0.72;
      const emissive = isHero ? [0.65, 0.22, 0.04] : [0.55, 0.18, 0.03];

      // Palo verticale
      meshes.push({
        geo: postGeo,
        tex: charredTex,
        model: mat4TRS(x, y + h / 2, z, 0, rotY, tiltZ, scale, h, scale),
        color: [0.9, 0.8, 0.72, 1],
        emissive
      });
      // Traversa orizzontale
      meshes.push({
        geo: beamGeo,
        tex: charredTex,
        model: mat4TRS(x, armY, z, 0, rotY, tiltZ, armW, scale, scale),
        color: [0.9, 0.8, 0.72, 1],
        emissive
      });
      // Due puntelli alla base
      meshes.push({
        geo: braceGeo,
        tex: woodTex,
        model: mat4TRS(x - 0.35 * scale, y + 0.35 * scale, z, 0, rotY, -0.55, scale, scale, scale),
        color: [0.7, 0.62, 0.55, 1]
      });
      meshes.push({
        geo: braceGeo,
        tex: woodTex,
        model: mat4TRS(x + 0.35 * scale, y + 0.35 * scale, z, 0, rotY, 0.55, scale, scale, scale),
        color: [0.7, 0.62, 0.55, 1]
      });

      crossSources.push({
        x, y, z, scale, h, armW, armY, rotY, isHero,
        phase: rand() * Math.PI * 2
      });
    }

    // Disposizione bilanciata: corridoio centrale pulito dietro i combattenti,
    // due croci principali ai lati nel midground e due più lontane sul pendio.
    addBurningCross(-4.4, 0.12, -8.2, 1.18, 0.16, 0.025, true);
    addBurningCross(5.6, 0.28, -11.4, 1.05, -0.22, -0.02, true);
    addBurningCross(-11.8, 1.05, -19.5, 0.92, 0.1, 0.03, false);
    addBurningCross(12.2, 1.25, -22.5, 0.88, -0.14, -0.025, false);

    // --- 3. Recinzione rurale in legno lungo il bordo posteriore dell'arena (z ≈ -4.3) ---
    const fencePostGeo = uploadGeometry(buildBox(0.14, 1.15, 0.14, [0.5, 1]));
    const fenceRailGeo = uploadGeometry(buildBox(2.45, 0.10, 0.07, [1, 0.3]));
    for (let x = -14; x <= 14; x += 2.35) {
      const zOff = -4.25 + (rand() - 0.5) * 0.16;
      const lean = (rand() - 0.5) * 0.08;
      // Un varco irregolare al centro-destra per rompere la simmetria
      if (x > 1.5 && x < 4.0) continue;
      meshes.push({
        geo: fencePostGeo,
        tex: woodTex,
        model: mat4TRS(x, 0.52, zOff, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.15, lean, 1, 0.92 + rand() * 0.18, 1),
        color: [0.76, 0.68, 0.60, 1]
      });
      if (x < 12.5 && !(x > -0.5 && x < 4.0)) {
        for (const ry of [0.42, 0.84]) {
          meshes.push({
            geo: fenceRailGeo,
            tex: woodTex,
            model: mat4TRS(x + 1.18, ry + (rand() - 0.5) * 0.04, zOff + 0.05, 0, 0, (rand() - 0.5) * 0.03, 1, 1, 1),
            color: [0.72, 0.64, 0.56, 1]
          });
        }
      }
    }

    // --- 4. Vecchio fienile rurale (sinistra in lontananza) + mulino a vento (destra) ---
    const barnBodyGeo = uploadGeometry(buildBox(5.8, 3.6, 4.4, [1.5, 1]));
    const barnRoofGeo = uploadGeometry(buildBox(6.3, 0.25, 3.0, [1.5, 1]));
    const barnX = -15.5, barnY = 0.85, barnZ = -21.0;
    meshes.push({
      geo: barnBodyGeo,
      tex: woodTex,
      model: mat4TRS(barnX, barnY + 1.8, barnZ, 0, 0.28, 0, 1, 1, 1),
      color: [0.46, 0.30, 0.26, 1]
    });
    meshes.push({
      geo: barnRoofGeo,
      tex: woodTex,
      model: mat4TRS(barnX - 0.2, barnY + 4.05, barnZ + 0.9, 0.55, 0.28, 0, 1, 1, 1),
      color: [0.28, 0.24, 0.24, 1]
    });
    meshes.push({
      geo: barnRoofGeo,
      tex: woodTex,
      model: mat4TRS(barnX + 0.25, barnY + 4.05, barnZ - 0.9, -0.55, 0.28, 0, 1, 1, 1),
      color: [0.28, 0.24, 0.24, 1]
    });

    // Mulino / torre d'acqua stilizzata sulla destra
    const towerLegGeo = uploadGeometry(buildBox(0.16, 7.2, 0.16, [0.5, 2]));
    const towerX = 16.0, towerY = 0.9, towerZ = -23.5;
    for (const [dx, dz, rx, rz] of [[-0.6, -0.6, 0.08, -0.08], [0.6, -0.6, 0.08, 0.08], [-0.6, 0.6, -0.08, -0.08], [0.6, 0.6, -0.08, 0.08]]) {
      meshes.push({
        geo: towerLegGeo,
        tex: woodTex,
        model: mat4TRS(towerX + dx, towerY + 3.5, towerZ + dz, rx, 0, rz, 1, 1, 1),
        color: [0.38, 0.34, 0.32, 1]
      });
    }
    const vaneGeo = uploadGeometry(buildBox(2.8, 0.22, 0.08, [1, 1]));
    const windmillHub = {
      x: towerX, y: towerY + 7.1, z: towerZ + 0.45,
      meshes: [
        { geo: vaneGeo, tex: woodTex, model: mat4TRS(towerX, towerY + 7.1, towerZ + 0.45, 0, 0, 0, 1, 1, 1), color: [0.42, 0.38, 0.36, 1] },
        { geo: vaneGeo, tex: woodTex, model: mat4TRS(towerX, towerY + 7.1, towerZ + 0.45, 0, 0, Math.PI / 2, 1, 1, 1), color: [0.42, 0.38, 0.36, 1] }
      ]
    };
    meshes.push(...windmillHub.meshes);

    // --- 5. Fascia di alberi / cipressi del Mississippi all'orizzonte (doppia profondità) ---
    const treeWallGeo = uploadGeometry(buildQuad(64, 11.5, true));
    meshes.push({
      geo: treeWallGeo,
      tex: treelineTex,
      model: mat4TRS(0, 0.4, -27.5, 0, 0, 0, 1, 1, 1),
      color: [0.55, 0.62, 0.78, 1],
      alphaCutoff: 0.25
    });
    meshes.push({
      geo: treeWallGeo,
      tex: treelineTex,
      model: mat4TRS(6, 0.9, -34.0, 0, 0, 0, 1.15, 1.15, 1),
      color: [0.36, 0.42, 0.56, 1],
      alphaCutoff: 0.25
    });

    // --- 6. Ciuffi d'erba secca oscillanti nel vento (midground & bordi arena) ---
    const grassQuad = uploadGeometry(buildQuad(1.35, 1.05, true));
    for (let i = 0; i < 64; i++) {
      const gx = (rand() - 0.5) * 28;
      const gz = -2.8 - rand() * 14.5;
      const gy = gz < -3.2 ? Math.pow(Math.min(1, (-gz - 3.2) / 14), 2) * 1.15 : 0;
      const sc = 0.65 + rand() * 0.95;
      meshes.push({
        geo: grassQuad,
        tex: grassTex,
        model: mat4TRS(gx, gy - 0.05, gz, 0, (rand() - 0.5) * 0.5, 0, sc, sc, 1),
        color: [0.85, 0.78, 0.68, 1],
        alphaCutoff: 0.35,
        wind: 0.12 + rand() * 0.08
      });
    }

    // --- 7. Livello di primo piano (z > +2.6) per forte senso di parallasse ---
    // Erba scura bassa lungo il bordo inferiore e pali laterali fuori dalla zona di lotta
    const fgGrassQuad = uploadGeometry(buildQuad(1.9, 1.15, true));
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const fx = side * (2.2 + rand() * 8.5);
      const fz = 2.6 + rand() * 1.9;
      meshes.push({
        geo: fgGrassQuad,
        tex: fgGrassTex,
        model: mat4TRS(fx, -0.35, fz, 0, 0, 0, 0.85 + rand() * 0.6, 0.65 + rand() * 0.45, 1),
        color: [0.65, 0.6, 0.55, 0.82],
        alphaCutoff: 0.2,
        blend: true,
        wind: 0.16
      });
    }
    // Due pali di recinzione scuri in primo piano ai margini estremi
    for (const [fx, fz, tilt] of [[-7.6, 3.1, 0.07], [7.9, 3.3, -0.06]]) {
      meshes.push({
        geo: fencePostGeo,
        tex: woodTex,
        model: mat4TRS(fx, 0.35, fz, 0, 0.1, tilt, 1.45, 1.35, 1.45),
        color: [0.22, 0.19, 0.18, 0.92],
        blend: true
      });
    }

    // --- 8. Sistema particellare 3D: fiamme, fumo, foschia rasoterra e braci ---
    const particles = [];

    // Particelle persistenti per ogni croce
    for (const c of crossSources) {
      const flameCount = c.isHero ? 56 : 32;
      for (let i = 0; i < flameCount; i++) {
        particles.push(spawnCrossParticle(c, 'flame', rand, true));
      }
      const smokeCount = c.isHero ? 18 : 10;
      for (let i = 0; i < smokeCount; i++) {
        particles.push(spawnCrossParticle(c, 'smoke', rand, true));
      }
      const emberCount = c.isHero ? 26 : 12;
      for (let i = 0; i < emberCount; i++) {
        particles.push(spawnCrossParticle(c, 'ember', rand, true));
      }
    }

    // Braci vaganti in primo piano (davanti ai combattenti, z da +0.4 a +4.0)
    for (let i = 0; i < 36; i++) {
      particles.push({
        type: 'fgEmber',
        kind: 1,
        x: (rand() - 0.5) * 16,
        y: rand() * 4.5,
        z: 0.4 + rand() * 3.6,
        vx: 0.45 + rand() * 0.65,
        vy: 0.25 + rand() * 0.45,
        vz: (rand() - 0.5) * 0.2,
        age: rand() * 5,
        life: 3.5 + rand() * 4.0,
        size: 0.04 + rand() * 0.06,
        r: 1.0, g: 0.55 + rand() * 0.35, b: 0.15, a: 0.85,
        phase: rand() * 6.28
      });
    }

    // Banchi di foschia bassa che scorrono sul campo (tra z = -18 e z = -3.5)
    for (let i = 0; i < 24; i++) {
      particles.push({
        type: 'mist',
        kind: 2,
        x: (rand() - 0.5) * 28,
        y: 0.55 + rand() * 1.1,
        z: -4.0 - rand() * 15.0,
        vx: 0.28 + rand() * 0.32,
        vy: 0,
        vz: 0,
        age: rand() * 10,
        life: 12,
        size: 2.8 + rand() * 3.4,
        r: 0.36, g: 0.34, b: 0.40, a: 0.13 + rand() * 0.08,
        phase: rand() * 6.28
      });
    }

    function spawnCrossParticle(c, type, rng, initial = false) {
      // Sceglie un punto lungo il palo verticale o la traversa orizzontale
      const onArm = rng() < 0.42;
      let px, py;
      if (onArm) {
        px = c.x + (rng() - 0.5) * c.armW * 0.92;
        py = c.armY + (rng() - 0.5) * 0.2 * c.scale;
      } else {
        px = c.x + (rng() - 0.5) * 0.26 * c.scale;
        py = c.y + (0.28 + rng() * 0.72) * c.h;
      }
      const pz = c.z + (rng() - 0.5) * 0.24 * c.scale;
      const life = type === 'flame'
        ? (0.45 + rng() * 0.55)
        : type === 'smoke'
          ? (2.2 + rng() * 2.4)
          : (1.6 + rng() * 2.6);
      const age = initial ? rng() * life : 0;
      const p = {
        type,
        source: c,
        kind: type === 'flame' ? 0 : type === 'ember' ? 1 : 2,
        x: px, y: py, z: pz,
        vx: type === 'flame' ? 0.18 + (rng() - 0.3) * 0.35 : 0.35 + rng() * 0.55,
        vy: type === 'flame' ? (1.3 + rng() * 1.4) * c.scale : type === 'smoke' ? (0.8 + rng() * 0.7) * c.scale : (0.9 + rng() * 1.5),
        vz: (rng() - 0.5) * 0.25,
        age, life,
        baseSize: type === 'flame' ? (0.34 + rng() * 0.38) * c.scale : type === 'smoke' ? (0.75 + rng() * 0.85) * c.scale : (0.045 + rng() * 0.05) * c.scale,
        size: 0.2,
        r: 1, g: 0.6, b: 0.15, a: 1,
        phase: rng() * 6.28
      };
      if (initial) {
        p.x += p.vx * age;
        p.y += p.vy * age;
        p.z += p.vz * age;
      }
      return p;
    }

    const lights = crossSources.map(c => ({
      pos: [c.x, c.armY, c.z + 0.6],
      col: [1.0, 0.45, 0.12],
      radius: c.isHero ? 10.5 : 8.0
    }));

    const scene = {
      id: 'mississippi-night',
      name: 'Campo del Mississippi · Notte',
      character: 'KKK',
      skyTop: [0.025, 0.038, 0.075],
      skyMid: [0.055, 0.072, 0.125],
      skyHorizon: [0.13, 0.095, 0.085],
      fireGlow: [1.0, 0.42, 0.10],
      moonDir: [-0.45, 0.72, -0.52],
      moonColor: [0.24, 0.31, 0.46],
      ambientSky: [0.11, 0.15, 0.24],
      ambientGround: [0.08, 0.06, 0.05],
      fogColor: [0.075, 0.068, 0.082],
      fogDensity: 0.034,
      mistHeight: 2.2,
      mistDensity: 0.42,
      meshes,
      neutralMeshes,
      lights,
      particles,
      update(dt, time) {
        // Rotazione lenta delle pale del mulino
        const angle = time * 0.42;
        windmillHub.meshes[0].model = mat4TRS(windmillHub.x, windmillHub.y, windmillHub.z, 0, 0, angle, 1, 1, 1);
        windmillHub.meshes[1].model = mat4TRS(windmillHub.x, windmillHub.y, windmillHub.z, 0, 0, angle + Math.PI / 2, 1, 1, 1);

        // Sfarfallio organico delle luci delle croci
        for (let i = 0; i < crossSources.length; i++) {
          const c = crossSources[i];
          const f = 0.84 + 0.16 * Math.sin(time * 9.5 + c.phase) * Math.sin(time * 4.3 + c.phase * 1.7)
            + 0.08 * Math.sin(time * 17.2 + c.phase * 0.6);
          const power = (c.isHero ? 2.55 : 1.75) * f;
          lights[i].pos[0] = c.x + Math.sin(time * 6.0 + c.phase) * 0.12;
          lights[i].pos[1] = c.armY + Math.cos(time * 7.5 + c.phase) * 0.1;
          lights[i].col[0] = 1.0 * power;
          lights[i].col[1] = (0.43 + 0.06 * f) * power;
          lights[i].col[2] = 0.10 * power;
        }

        // Aggiornamento particelle 3D
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.age += dt;

          if (p.type === 'mist') {
            p.x += p.vx * dt;
            if (p.x > 16) p.x = -16;
            p.size = 3.2 + Math.sin(time * 0.4 + p.phase) * 0.5;
            continue;
          }

          if (p.type === 'fgEmber') {
            p.x += (p.vx + Math.sin(time * 1.7 + p.phase) * 0.35) * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.age >= p.life || p.x > 9.5 || p.y > 4.8) {
              p.age = 0;
              p.x = -9.5 + rand() * 14;
              p.y = -0.2 + rand() * 1.4;
              p.z = 0.4 + rand() * 3.6;
            }
            const t = p.age / p.life;
            p.a = Math.sin(t * Math.PI) * 0.9;
            continue;
          }

          if (p.age >= p.life) {
            particles[i] = spawnCrossParticle(p.source, p.type, rand, false);
            continue;
          }

          const t = p.age / p.life;
          p.x += (p.vx + Math.sin(time * 4.5 + p.phase) * (p.type === 'ember' ? 0.55 : 0.22)) * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;

          if (p.type === 'flame') {
            p.size = p.baseSize * (1.0 - t * 0.65);
            // Dal giallo-bianco caldo alla base all'arancio-rosso in punta
            p.r = 1.0;
            p.g = Math.max(0.14, 0.88 - t * 0.78);
            p.b = Math.max(0.02, 0.35 - t * 0.45);
            p.a = (1.0 - t) * 0.85;
          } else if (p.type === 'ember') {
            p.size = p.baseSize * (1.0 - t * 0.5);
            p.r = 1.0;
            p.g = 0.58 - t * 0.3;
            p.b = 0.14;
            p.a = Math.sin(t * Math.PI) * 0.95;
          } else {
            // Fumo: si espande e prende un leggero riflesso caldo alla base
            p.size = p.baseSize * (0.7 + t * 1.65);
            const warm = Math.max(0, 1 - t * 2.2);
            p.r = 0.12 + warm * 0.24;
            p.g = 0.10 + warm * 0.10;
            p.b = 0.12;
            p.a = Math.sin(t * Math.PI) * 0.30;
          }
        }
      }
    };

    return scene;
  }

  root.Stages = root.Stages || {};
  root.Stages.mississippiNight = createMississippiNightStage;
})(typeof globalThis !== 'undefined' ? globalThis : this);
