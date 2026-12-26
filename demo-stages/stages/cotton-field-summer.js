/* Stage Slave: Campo di cotone in piena estate torrida (pomeriggio rovente dorato, parallasse 3D). */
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

  function makeNeutralFloorTexture(engine) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#313743';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(175, 188, 208, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);
    ctx.beginPath();
    ctx.moveTo(128, 0); ctx.lineTo(128, 256);
    ctx.moveTo(0, 128); ctx.lineTo(256, 128);
    ctx.stroke();
    return engine.createTextureFromCanvas(c, { repeat: true });
  }

  function createCottonFieldStage(engine, assetBase = 'assets/') {
    const { buildBox, buildPlane, buildQuad, buildWire, mat4TRS, uploadGeometry, loadTexture } = engine;
    const rand = mulberry32(1865);
    const base = assetBase + 'cotton/';

    // --- Texture PNG + normal map ---
    const groundTex = loadTexture(base + 'ground_dry.png', { repeat: true, fallback: [158, 106, 66, 255] });
    const groundNrm = loadTexture(base + 'ground_dry_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const woodTex = loadTexture(base + 'wood_sunbleached.png', { repeat: true, fallback: [148, 120, 88, 255] });
    const woodNrm = loadTexture(base + 'wood_sunbleached_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const tinTex = loadTexture(assetBase + 'roof_tin.png', { repeat: true, fallback: [120, 96, 78, 255] });
    const tinNrm = loadTexture(assetBase + 'roof_tin_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const cottonTex = loadTexture(base + 'cotton_bush.png', { repeat: false, nearest: false, fallback: [86, 98, 48, 0] });
    const sacksTex = loadTexture(base + 'cotton_sacks.png', { repeat: false, nearest: false, fallback: [176, 146, 104, 0] });
    const wagonTex = loadTexture(base + 'cotton_wagon.png', { repeat: false, nearest: false, fallback: [140, 102, 68, 0] });
    const mansionTex = loadTexture(base + 'plantation_mansion.png', { repeat: false, nearest: false, fallback: [232, 222, 200, 0] });
    const oaksTex = loadTexture(base + 'day_oaks.png', { repeat: true, nearest: true, fallback: [64, 82, 40, 0] });
    const toolsTex = loadTexture(base + 'farm_tools.png', { repeat: false, nearest: false, fallback: [128, 92, 58, 0] });
    const birdSheetTex = loadTexture(base + 'bird_flight_sheet.png', { repeat: false, nearest: false, fallback: [46, 32, 24, 0] });
    const houndSheetTex = loadTexture(base + 'hound_trot_sheet.png', { repeat: false, nearest: false, fallback: [148, 88, 48, 0] });
    const bellTex = loadTexture(base + 'field_bell.png', { repeat: false, nearest: true, fallback: [76, 72, 70, 0] });
    const leafTex = loadTexture(base + 'dry_leaf.png', { repeat: false, nearest: true, fallback: [168, 108, 48, 0] });

    // Helper UV per spritesheet 4x4 (AutoSprite 16 frame)
    function sheetUv(frameIdx, cols = 4, rows = 4) {
      const c = frameIdx % cols, r = Math.floor(frameIdx / cols);
      return [c / cols, r / rows, (c + 1) / cols, (r + 1) / rows];
    }

    const neutralFloorTex = makeNeutralFloorTexture(engine);
    const wireTex = engine.createSolidTexture(56, 44, 34, 255);
    const darkDoorTex = engine.createSolidTexture(28, 18, 14, 255);

    const meshes = [];
    const neutralMeshes = [];
    const shadows = [];
    const spriteShadows = [];

    // Sole basso pomeridiano a sinistra-indietro -> ombre lunghe diagonali verso destra-avanti
    const sunShadowDir = [0.68, 0.73];

    function groundHeight(x, z) {
      if (z > -3.4) return 0;
      const t = Math.min(1, (-z - 3.4) / 16);
      const hill = Math.sin(x * 0.11 - 0.6) * 0.65 + Math.cos(x * 0.07 + z * 0.06) * 0.45;
      return (t * t) * (1.35 + hill);
    }

    function groundSlope(x, z) {
      const eps = 0.35;
      return [
        (groundHeight(x + eps, z) - groundHeight(x - eps, z)) / (2 * eps),
        (groundHeight(x, z + eps) - groundHeight(x, z - eps)) / (2 * eps)
      ];
    }

    function addSpriteShadow(tex, x, z, w, h, { wind = 0, castLen = 0.92, alpha = 0.56 } = {}) {
      spriteShadows.push({
        tex,
        basePos: [x, groundHeight(x, z), z],
        size: [w, h],
        castDir: sunShadowDir,
        castLen,
        slope: groundSlope(x, z),
        footRatio: 0,
        wind,
        uvRect: [0, 0, 1, 1],
        flipX: false,
        alpha
      });
    }

    function addShadow(x, z, sx, sz, alpha = 0.58, rotY = 0) {
      const y = groundHeight(x, z) + 0.022;
      const [hx, hz] = groundSlope(x, z);
      shadows.push({
        model: mat4TRS(x, y, z, Math.atan(hz), rotY, -Math.atan(hx), sx, 1, sz),
        alpha
      });
    }

    function addSunCastShadow(x, z, baseW, baseD, castLen, alpha = 0.58) {
      addShadow(x, z, baseW, baseD, alpha, 0);
      if (castLen > 0.1) {
        const ang = Math.atan2(sunShadowDir[0], sunShadowDir[1]);
        addShadow(x + sunShadowDir[0] * castLen * 0.45, z + sunShadowDir[1] * castLen * 0.45, baseW * 0.85, castLen, alpha * 0.55, ang);
      }
    }

    // --- 1. Terreno secco e arido del campo di cotone (passa z-18 perché la mesh è traslata a z=-18!) ---
    const terrainGeo = uploadGeometry(buildPlane(72, 58, 48, 36, [22, 18], (x, z) => groundHeight(x, z - 18)));
    meshes.push({
      geo: terrainGeo,
      tex: groundTex,
      normalTex: groundNrm,
      normalStrength: 1.05,
      model: mat4TRS(0, 0, -18, 0, 0, 0, 1, 1, 1),
      color: [0.87, 0.9, 0.88, 1],
      desaturate: 0.32,
      puddles: false
    });

    const neutralGeo = uploadGeometry(buildPlane(48, 30, 1, 1, [24, 15]));
    neutralMeshes.push({
      geo: neutralGeo,
      tex: neutralFloorTex,
      model: mat4TRS(0, 0, -4, 0, 0, 0, 1, 1, 1),
      color: [0.85, 0.88, 0.94, 1]
    });

    // --- 2. Villa coloniale / casa padronale sulla collina (ancorata al punto più basso del pendio su tutta la larghezza) ---
    const mansionQuad = uploadGeometry(buildQuad(11.5, 8.6, true));
    const mX = 9.2, mZ = -23.0;
    const mBaseY = Math.min(groundHeight(mX - 5.4, mZ), groundHeight(mX, mZ), groundHeight(mX + 5.4, mZ));
    meshes.push({
      geo: mansionQuad,
      tex: mansionTex,
      desaturate: 0.31, shimmer: 0.0025,
      model: mat4TRS(mX, mBaseY - 1.15, mZ, 0, -0.06, 0, 1, 1, 1),
      color: [1.0, 0.93, 0.82, 1],
      alphaCutoff: 0.35
    });

    // --- 3. Torre d'acqua / mulino a vento in legno (sinistra sullo sfondo, pale rotanti) ---
    const towerX = -11.5, towerZ = -19.2;
    const towerY = groundHeight(towerX, towerZ) - 0.15;
    const towerLegGeo = uploadGeometry(buildBox(0.20, 7.6, 0.20, [0.5, 2.0]));
    const tankGeo = uploadGeometry(buildBox(2.2, 1.9, 2.2, [1.0, 0.8]));
    const tankRoofGeo = uploadGeometry(buildBox(2.6, 0.22, 2.6, [1.0, 1.0]));
    for (const [dx, dz, rx, rz] of [[-0.65, -0.65, 0.08, -0.08], [0.65, -0.65, 0.08, 0.08], [-0.65, 0.65, -0.08, -0.08], [0.65, 0.65, -0.08, 0.08]]) {
      meshes.push({
        geo: towerLegGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.2,
        model: mat4TRS(towerX + dx, towerY + 3.6, towerZ + dz, rx, 0, rz, 1, 1, 1),
        color: [0.88, 0.80, 0.70, 1]
      });
    }
    meshes.push({ geo: tankGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.3, model: mat4TRS(towerX, towerY + 5.3, towerZ, 0, 0, 0, 1, 1, 1), color: [0.90, 0.82, 0.72, 1] });
    meshes.push({ geo: tankRoofGeo, tex: tinTex, normalTex: tinNrm, normalStrength: 1.4, model: mat4TRS(towerX, towerY + 6.35, towerZ, 0, 0, 0, 1, 1, 1), color: [0.88, 0.78, 0.68, 1] });
    const vaneGeo = uploadGeometry(buildBox(3.4, 0.30, 0.08, [1.2, 0.5]));
    const windmillHub = {
      x: towerX + 0.1, y: towerY + 7.55, z: towerZ + 0.75,
      meshes: [
        { geo: vaneGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.1, model: mat4TRS(towerX + 0.1, towerY + 7.55, towerZ + 0.75, 0, 0, 0, 1, 1, 1), color: [0.92, 0.84, 0.72, 1] },
        { geo: vaneGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.1, model: mat4TRS(towerX + 0.1, towerY + 7.55, towerZ + 0.75, 0, 0, Math.PI / 2, 1, 1, 1), color: [0.92, 0.84, 0.72, 1] }
      ]
    };
    meshes.push(...windmillHub.meshes);
    addShadow(towerX + 1.2, towerZ + 1.4, 3.8, 3.8, 0.45, 0);

    // --- 4. Baracche di legno dei braccianti ai lati del campo ---
    const shackBodyGeo = uploadGeometry(buildBox(4.4, 2.8, 3.4, [1.2, 0.9]));
    const shackRoofGeo = uploadGeometry(buildBox(5.0, 0.16, 2.3, [1.2, 0.8]));
    const shackDoorGeo = uploadGeometry(buildBox(0.95, 1.85, 0.12, [0.5, 0.8]));
    for (const [sx, sz, rot] of [[-14.5, -13.2, 0.24], [15.4, -14.8, -0.22]]) {
      const sy = groundHeight(sx, sz) - 0.1;
      meshes.push({ geo: shackBodyGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.35, model: mat4TRS(sx, sy + 1.4, sz, 0, rot, 0, 1, 1, 1), color: [0.88, 0.80, 0.70, 1] });
      meshes.push({ geo: shackDoorGeo, tex: darkDoorTex, model: mat4TRS(sx + Math.sin(rot) * 1.72, sy + 0.92, sz + Math.cos(rot) * 1.72, 0, rot, 0, 1, 1, 1), color: [1, 1, 1, 1] });
      meshes.push({ geo: shackRoofGeo, tex: tinTex, normalTex: tinNrm, normalStrength: 1.6, specPower: 0.35, model: mat4TRS(sx, sy + 3.1, sz + 0.85, 0.38, rot, 0, 1, 1, 1), color: [0.92, 0.82, 0.72, 1] });
      meshes.push({ geo: shackRoofGeo, tex: tinTex, normalTex: tinNrm, normalStrength: 1.6, specPower: 0.35, model: mat4TRS(sx, sy + 3.1, sz - 0.85, -0.38, rot, 0, 1, 1, 1), color: [0.84, 0.74, 0.66, 1] });
      addShadow(sx + 1.4, sz + 1.4, 5.6, 4.6, 0.52, rot);
    }

    // --- 5. Pali del telegrafo con fili pendenti lungo il bordo del campo ---
    const telePoleGeo = uploadGeometry(buildBox(0.20, 7.2, 0.20, [0.5, 1.8]));
    const teleArmGeo = uploadGeometry(buildBox(1.8, 0.14, 0.14, [0.6, 0.5]));
    const teleTops = [];
    for (const [tx, tz, lean] of [[-18.0, -13.6, 0.025], [-7.4, -13.2, -0.03], [3.6, -13.0, 0.03], [14.4, -13.4, -0.025]]) {
      const ty = groundHeight(tx, tz) - 0.1;
      meshes.push({ geo: telePoleGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.3, model: mat4TRS(tx, ty + 3.5, tz, 0, 0.08, lean, 1, 1, 1), color: [0.82, 0.74, 0.64, 1] });
      meshes.push({ geo: teleArmGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.2, model: mat4TRS(tx + lean * 3.0, ty + 6.45, tz, 0, 0.08, lean, 1, 1, 1), color: [0.80, 0.72, 0.62, 1] });
      teleTops.push([tx + lean * 3.0, ty + 6.48, tz]);
      addSunCastShadow(tx, tz, 0.7, 0.7, 2.8, 0.45);
    }
    for (let i = 0; i < teleTops.length - 1; i++) {
      const a = teleTops[i], b = teleTops[i + 1];
      for (const off of [-0.6, 0.6]) {
        const wGeo = uploadGeometry(buildWire([a[0] + off * 0.4, a[1], a[2] + off * 0.3], [b[0] + off * 0.4, b[1], b[2] + off * 0.3], 0.7, 14, 0.022));
        meshes.push({ geo: wGeo, tex: wireTex, model: mat4TRS(0, 0, 0, 0, 0, 0, 1, 1, 1), color: [0.35, 0.28, 0.22, 1] });
      }
    }

    // --- 6. Carro di legno carico di balle di cotone + recinzione secca + sacchi & attrezzi ---
    const wagonQuad = uploadGeometry(buildQuad(4.8, 3.6, true));
    const wX = -5.6, wZ = -7.8;
    meshes.push({
      geo: wagonQuad,
      tex: wagonTex,
      model: mat4TRS(wX, groundHeight(wX, wZ) - 0.08, wZ, 0, 0.14, 0, 1, 1, 1),
      color: [1.0, 0.94, 0.86, 1],
      alphaCutoff: 0.35
    });
    addSpriteShadow(wagonTex, wX, wZ, 4.8, 3.6, { castLen: 0.95, alpha: 0.56 });

    // Recinzione di legno sbiancato dal sole lungo z = -4.25
    const fencePostGeo = uploadGeometry(buildBox(0.15, 1.22, 0.15, [0.45, 0.9]));
    const fenceRailGeo = uploadGeometry(buildBox(2.42, 0.11, 0.06, [0.85, 0.35]));
    for (let x = -14; x <= 14; x += 2.35) {
      const zOff = -4.25 + (rand() - 0.5) * 0.16;
      const lean = (rand() - 0.5) * 0.10;
      if (x > -0.8 && x < 2.2) continue; // varco centrale aperto sul campo di cotone
      meshes.push({
        geo: fencePostGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.3,
        model: mat4TRS(x, 0.54, zOff, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.14, lean, 1, 0.92 + rand() * 0.18, 1),
        color: [0.95, 0.88, 0.78, 1]
      });
      addSunCastShadow(x, zOff, 0.48, 0.42, 1.55, 0.52);
      if (x < 12.5 && !(x > -2.8 && x < 2.2)) {
        for (const ry of [0.44, 0.88]) {
          meshes.push({
            geo: fenceRailGeo,
            tex: woodTex,
            normalTex: woodNrm,
            normalStrength: 1.25,
            model: mat4TRS(x + 1.18, ry + (rand() - 0.5) * 0.04, zOff + 0.06, 0, 0, (rand() - 0.5) * 0.03, 1, 1, 1),
            color: [0.92, 0.85, 0.75, 1]
          });
        }
      }
    }

    // Sacchi di iuta stracolmi di cotone + secchio d'acqua e zappe (compensato il margine trasparente inferiore)
    const sacksQuad = uploadGeometry(buildQuad(1.35, 1.35, true));
    for (const [sx, sz, sc] of [[-3.7, -3.62, 1.05], [5.1, -3.72, 0.95], [-7.8, -3.85, 1.15]]) {
      meshes.push({ geo: sacksQuad, tex: sacksTex, model: mat4TRS(sx, -0.08 * sc, sz, 0, (rand() - 0.5) * 0.3, 0, sc, sc, 1), color: [1.0, 0.95, 0.88, 1], alphaCutoff: 0.35 });
      addSpriteShadow(sacksTex, sx, sz, 1.35 * sc, 1.35 * sc, { castLen: 0.85, alpha: 0.56 });
    }
    const toolsQuad = uploadGeometry(buildQuad(1.35, 1.35, true));
    meshes.push({ geo: toolsQuad, tex: toolsTex, model: mat4TRS(2.65, -0.14, -3.58, 0, -0.18, 0, 1, 1, 1), color: [1.0, 0.94, 0.86, 1], alphaCutoff: 0.35 });
    addSpriteShadow(toolsTex, 2.65, -3.58, 1.35, 1.35, { castLen: 0.95, alpha: 0.56 });

    // --- 6b. Campana da campo su palo di legno (oscilla leggermente al vento caldo) ---
    const bellX = -8.8, bellZ = -6.1;
    const bellBaseY = groundHeight(bellX, bellZ) - 0.08;
    const bellPostGeo = uploadGeometry(buildBox(0.18, 3.1, 0.18, [0.45, 1.4]));
    const bellCrossGeo = uploadGeometry(buildBox(1.05, 0.14, 0.14, [0.5, 0.5]));
    meshes.push({ geo: bellPostGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.3, model: mat4TRS(bellX, bellBaseY + 1.5, bellZ, 0, 0.08, 0.02, 1, 1, 1), color: [0.92, 0.82, 0.70, 1] });
    meshes.push({ geo: bellCrossGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.2, model: mat4TRS(bellX + 0.32, bellBaseY + 2.95, bellZ, 0, 0.08, 0.02, 1, 1, 1), color: [0.90, 0.80, 0.68, 1] });
    addSunCastShadow(bellX, bellZ, 0.6, 0.6, 2.2, 0.50);
    const bellQuad = uploadGeometry(buildQuad(0.76, 0.76, false));
    const bellPivot = { arm: 0.28, x: bellX + 0.64, y: bellBaseY + 2.88, z: bellZ + 0.04 };
    const bellMesh = {
      geo: bellQuad,
      tex: bellTex,
      model: mat4TRS(bellPivot.x, bellPivot.y - bellPivot.arm, bellPivot.z, 0, 0, 0, 1, 1, 1),
      color: [1.0, 0.92, 0.80, 1],
      alphaCutoff: 0.35
    };
    meshes.push(bellMesh);

    // --- 6c. Stormo di 6 avvoltoi 3D in volo (spritesheet AutoSprite 4x4) + ombre sul campo ---
    const birdQuad = uploadGeometry(buildQuad(1.65, 1.65, false));
    const birdFlock = [];
    for (let i = 0; i < 6; i++) {
      const dir = i % 3 === 0 ? -1 : 1;
      const sc = 0.72 + (i % 3) * 0.22;
      const bMesh = {
        geo: birdQuad,
        tex: birdSheetTex,
        uvRect: sheetUv(1),
        model: mat4TRS(0, 8, -16, 0, 0, 0, sc, sc, 1),
        color: [1.0, 0.92, 0.80, 1],
        alphaCutoff: 0.30
      };
      meshes.push(bMesh);
      const bSh = { model: mat4TRS(0, 0, -16, 0, 0, 0, 1.8 * sc, 1, 1.1 * sc), alpha: 0.28 };
      shadows.push(bSh);
      birdFlock.push({
        mesh: bMesh,
        shadow: bSh,
        x: (rand() - 0.5) * 34,
        baseY: 5.6 + rand() * 4.4,
        z: -11.5 - rand() * 11.5,
        speed: (1.9 + rand() * 1.6) * dir,
        dir,
        sc,
        phase: rand() * 13,
        flapSpeed: 9.0 + rand() * 3.5
      });
    }

    // --- 6d. Cane da fattoria (segugio) che trotta periodicamente dietro la recinzione (spritesheet AutoSprite 4x4) ---
    const houndQuad = uploadGeometry(buildQuad(1.55, 1.55, true));
    const houndMesh = {
      geo: houndQuad,
      tex: houndSheetTex,
      uvRect: sheetUv(2),
      model: mat4TRS(-25, 0, -4.55, 0, 0, 0, 1, 1, 1),
      color: [1.0, 0.92, 0.80, 1],
      alphaCutoff: 0.30
    };
    meshes.push(houndMesh);
    const houndShadow = {
      tex: houndSheetTex,
      basePos: [-25, 0, -4.55],
      size: [1.55, 1.55],
      castDir: sunShadowDir,
      castLen: 0.92,
      slope: [0, 0],
      footRatio: 0.06,
      wind: 0,
      uvRect: sheetUv(2),
      flipX: false,
      alpha: 0.56
    };
    spriteShadows.push(houndShadow);
    const houndState = {
      x: -16.5,
      z: -4.58,
      dir: 1,
      speed: 3.85,
      cooldown: 1.5, // entra quasi subito alla prima visione
      active: false,
      stepTimer: 0
    };

    // --- 6e. Foglie secche portate via dalle raffiche di vento ---
    const leafQuad = uploadGeometry(buildQuad(0.24, 0.24, false));
    const dryLeaves = [];
    for (let i = 0; i < 16; i++) {
      const lMesh = {
        geo: leafQuad,
        tex: leafTex,
        model: mat4TRS(0, 1, 0, 0, 0, 0, 1, 1, 1),
        color: [1.0, 0.90, 0.72, 1],
        alphaCutoff: 0.35
      };
      meshes.push(lMesh);
      dryLeaves.push({
        mesh: lMesh,
        x: (rand() - 0.5) * 18,
        y: 0.25 + rand() * 3.0,
        z: -5.5 + rand() * 7.8,
        vx: 2.2 + rand() * 2.4,
        vy: -0.35 + rand() * 0.5,
        spin: (rand() - 0.5) * 9.0,
        rot: rand() * 6.28,
        sc: 0.7 + rand() * 0.65,
        phase: rand() * 6.28
      });
    }

    // --- 7. Querce del sud diurne con muschio spagnolo all'orizzonte (ripetute 3x, leggero ondeggiamento al vento) ---
    const treeWallGeo = uploadGeometry(buildQuad(72, 13.5, true, 3));
    meshes.push({
      geo: treeWallGeo,
      tex: oaksTex,
      model: mat4TRS(-2.0, -1.55, -26.2, 0, 0, 0, 1, 1, 1),
      color: [0.68, 1.07, 0.87, 1],
      desaturate: 0.34, shimmer: 0.0012,
      alphaCutoff: 0.28,
      wind: 0.015
    });
    meshes.push({
      geo: treeWallGeo,
      tex: oaksTex,
      model: mat4TRS(11.0, -1.20, -33.0, 0, 0, 0, 1.12, 1.12, 1),
      color: [0.62, 0.96, 0.83, 1],
      desaturate: 0.43, shimmer: 0.0012,
      alphaCutoff: 0.28,
      wind: 0.011
    });

    // --- 8. Filari fitti di piante di cotone in prospettiva (compensato 11.4% di padding inferiore) ---
    const cottonQuad = uploadGeometry(buildQuad(1.38, 1.24, true));
    const rowZs = [-4.9, -6.2, -7.7, -9.4, -11.3, -13.6, -16.2];
    for (const rz of rowZs) {
      const step = rz > -8 ? 1.85 : 2.35;
      for (let rx = -14.5; rx <= 14.5; rx += step) {
        if (Math.abs(rx - wX) < 2.6 && Math.abs(rz - wZ) < 1.6) continue;
        const gx = rx + (rand() - 0.5) * 0.55;
        const gz = rz + (rand() - 0.5) * 0.35;
        const sc = 0.78 + rand() * 0.42;
        const gy = groundHeight(gx, gz) - 0.17 * sc;
        const windAmt = 0.13 + rand() * 0.075;
        meshes.push({
          geo: cottonQuad,
          tex: cottonTex,
          model: mat4TRS(gx, gy, gz, 0, (rand() - 0.5) * 0.4, 0, sc, sc, 1),
          color: [0.79, 1.08, 1.0, 1],
          desaturate: 0.29, shimmer: 0.005,
          alphaCutoff: 0.35,
          wind: windAmt
        });
        if (gz > -11.5) {
          addSpriteShadow(cottonTex, gx, gz, 1.38 * sc, 1.24 * sc, { wind: windAmt, castLen: 0.78, alpha: 0.48 });
        }
      }
    }

    // --- 9. Primo piano (z > +2.6): piante di cotone ai margini per forte parallasse ---
    const fgCottonQuad = uploadGeometry(buildQuad(1.55, 1.55, true));
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const fx = side * (2.6 + rand() * 7.5);
      const fz = 2.75 + rand() * 1.65;
      rand(); // Mantiene la sequenza originale dopo la rimozione della larghezza casuale.
      const scale = 0.75 + rand() * 0.4;
      meshes.push({
        geo: fgCottonQuad,
        tex: cottonTex,
        model: mat4TRS(fx, -0.52, fz, 0, 0, 0, scale, scale, 1),
        color: [0.46, 0.38, 0.28, 0.90],
        alphaCutoff: 0.30,
        blend: true,
        wind: 0.11
      });
    }

    // --- 10. Particelle estive: batuffoli di cotone bianchi e polvere dorata nel vento caldo ---
    const particles = [];

    // Batuffoli di cotone bianchi che fluttuano lentamente nel vento (dietro e davanti ai combattenti)
    for (let i = 0; i < 44; i++) {
      particles.push({
        type: 'cottonFluff',
        kind: 0,
        x: (rand() - 0.5) * 18,
        y: 0.3 + rand() * 4.4,
        z: -6.5 + rand() * 10.2,
        vx: 0.55 + rand() * 0.65,
        vy: (rand() - 0.42) * 0.25,
        vz: (rand() - 0.5) * 0.15,
        age: rand() * 6,
        life: 6 + rand() * 5,
        size: 0.024 + rand() * 0.028,
        r: 1.0, g: 0.97, b: 0.90, a: 0.82,
        phase: rand() * 6.28
      });
    }

    // Pulviscolo dorato controluce nel pomeriggio torrido
    for (let i = 0; i < 70; i++) {
      particles.push({
        type: 'dustMote',
        kind: 0,
        x: (rand() - 0.5) * 16,
        y: 0.2 + rand() * 4.2,
        z: -4.0 + rand() * 7.8,
        vx: 0.25 + rand() * 0.45,
        vy: 0.08 + rand() * 0.18,
        vz: (rand() - 0.5) * 0.12,
        age: rand() * 5,
        life: 4.5 + rand() * 4.5,
        size: 0.012 + rand() * 0.016,
        r: 1.0, g: 0.82, b: 0.44, a: 0.62,
        phase: rand() * 6.28
      });
    }

    // Nuvole di polvere rasoterra mosse a raffiche dal vento caldo sul sentiero (dietro e davanti ai piedi)
    for (let i = 0; i < 56; i++) {
      const z = -9.5 + rand() * 11.8;
      const gy = groundHeight(0, z);
      const life = 2.4 + rand() * 2.6;
      particles.push({
        type: 'groundDust',
        kind: 2,
        x: (rand() - 0.5) * 20,
        y: gy + 0.18 + rand() * 0.52,
        z,
        vx: 1.65 + rand() * 2.15,
        vy: 0.06 + rand() * 0.18,
        vz: (rand() - 0.5) * 0.25,
        age: rand() * life,
        life,
        baseSize: 0.55 + rand() * 0.95,
        size: 0.8,
        r: 0.82, g: 0.60, b: 0.36, a: 0.26,
        phase: rand() * 6.28
      });
    }

    // Granelli di sabbia e terra secca spazzati velocemente dal vento rasoterra (particles fini)
    for (let i = 0; i < 110; i++) {
      const z = -6.0 + rand() * 8.6;
      const gy = groundHeight(0, z);
      const life = 1.1 + rand() * 1.6;
      particles.push({
        type: 'windGrit',
        kind: 0,
        x: (rand() - 0.5) * 18,
        y: gy + 0.06 + rand() * 0.95,
        z,
        vx: 2.8 + rand() * 3.2,
        vy: -0.05 + rand() * 0.32,
        vz: (rand() - 0.5) * 0.35,
        age: rand() * life,
        life,
        size: 0.011 + rand() * 0.018,
        r: 0.96, g: 0.76, b: 0.44, a: 0.72,
        phase: rand() * 6.28
      });
    }

    // Insetti/mosche dorate controluce che ronzano attorno al secchio d'acqua e ai sacchi
    for (let i = 0; i < 18; i++) {
      const aroundBucket = i < 12;
      particles.push({
        type: 'insect',
        kind: 0,
        cx: aroundBucket ? 2.65 : -3.7,
        cy: aroundBucket ? 0.62 : 0.92,
        cz: aroundBucket ? -3.45 : -3.50,
        x: 2.65, y: 0.6, z: -3.45,
        vx: 0, vy: 0, vz: 0,
        age: 0, life: 99,
        size: 0.014 + rand() * 0.010,
        r: 1.0, g: 0.88, b: 0.48, a: 0.85,
        rad: 0.22 + rand() * 0.38,
        spd: 3.5 + rand() * 4.5,
        phase: rand() * 6.28
      });
    }

    // Sbuffi di polvere alzati dalle zampe del cane in corsa
    const houndDust = [];
    for (let i = 0; i < 10; i++) {
      const p = {
        type: 'houndDust',
        kind: 2,
        x: -30, y: -5, z: -4.5,
        vx: 0, vy: 0.3, vz: 0,
        age: 99, life: 0.85,
        baseSize: 0.24 + rand() * 0.22,
        size: 0.25,
        r: 0.86, g: 0.64, b: 0.38, a: 0,
        phase: rand() * 6.28
      };
      particles.push(p);
      houndDust.push(p);
    }
    let houndDustCursor = 0;

    // Luce calda diffusa del sole pomeridiano torrido
    const lights = [
      { pos: [-14.0, 9.5, -10.0], col: [1.55, 0.92, 0.36], radius: 36.0 },
      { pos: [6.0, 6.0, -8.0],    col: [0.68, 0.44, 0.22], radius: 28.0 }
    ];

    return {
      id: 'cotton-field-summer',
      name: 'Campo di Cotone · Estate Torrida',
      character: 'Slave',
      skyMode: 'day',
      skyTop: [0.36, 0.34, 0.42],
      skyMid: [0.86, 0.58, 0.34],
      skyHorizon: [1.0, 0.68, 0.30],
      fireGlow: [1.0, 0.68, 0.24],
      moonDir: [-0.72, 0.52, -0.45],
      moonColor: [1.32, 0.84, 0.36],
      ambientSky: [0.68, 0.50, 0.34],
      ambientGround: [0.48, 0.28, 0.16],
      fogColor: [0.94, 0.64, 0.34],
      fogDensity: 0.020,
      mistHeight: 1.8,
      mistDensity: 0.28,
      sunShadowDir,
      sunShadowLen: 1.05,
      // Illuminazione pomeridiana torrida ambrata e contrastata sui combattenti
      fighterLight: {
        ambient: [0.60, 0.44, 0.30],
        contrast: 1.26,
        fireScale: 0.72,
        sunSide: -0.95,
        sunColor: [1.0, 0.70, 0.26],
        moonColor: [0.64, 0.50, 0.38]
      },
      meshes,
      neutralMeshes,
      shadows,
      spriteShadows,
      lights,
      particles,
      update(dt, time) {
        // Rotazione lenta delle pale del mulino nel vento caldo
        const angle = time * 0.52;
        windmillHub.meshes[0].model = mat4TRS(windmillHub.x, windmillHub.y, windmillHub.z, 0, 0, angle, 1, 1, 1);
        windmillHub.meshes[1].model = mat4TRS(windmillHub.x, windmillHub.y, windmillHub.z, 0, 0, angle + Math.PI / 2, 1, 1, 1);

        // Raffiche di vento periodiche sul campo torrido
        const gustWave = 0.5 + 0.5 * Math.sin(time * 0.85) * Math.cos(time * 0.37 + 0.9);
        const gustMult = 0.72 + gustWave * 1.15;

        // Oscillazione leggera della campana da campo nel vento caldo
        const bSwing = Math.sin(time * 1.65) * 0.075 * gustMult;
        bellMesh.model = mat4TRS(bellPivot.x + Math.sin(bSwing) * bellPivot.arm, bellPivot.y - Math.cos(bSwing) * bellPivot.arm, bellPivot.z, 0, 0, bSwing, 1, 1, 1);

        // Stormo di avvoltoi 3D in volo (loop frame 1..13 dallo spritesheet AutoSprite) + ombre sul campo
        for (const b of birdFlock) {
          b.x += b.speed * dt;
          if (b.dir > 0 && b.x > 21) b.x = -21;
          if (b.dir < 0 && b.x < -21) b.x = 21;
          const by = b.baseY + Math.sin(time * 1.1 + b.phase) * 0.55;
          const frame = 1 + (Math.floor(time * b.flapSpeed + b.phase) % 13);
          b.mesh.uvRect = sheetUv(frame);
          b.mesh.model = mat4TRS(b.x, by, b.z, 0, 0, Math.sin(time * 1.4 + b.phase) * 0.06, b.dir * b.sc, b.sc, 1);
          const shX = b.x + sunShadowDir[0] * by * 0.55;
          const shZ = b.z + sunShadowDir[1] * by * 0.55;
          const shY = groundHeight(shX, shZ) + 0.026;
          b.shadow.model = mat4TRS(shX, shY, shZ, 0, 0, 0, 2.0 * b.sc, 1, 1.1 * b.sc);
        }

        // Cane da fattoria (segugio) che trotta periodicamente dietro la recinzione (loop frame 2..15 AutoSprite)
        if (!houndState.active) {
          houndState.cooldown -= dt;
          if (houndState.cooldown <= 0) {
            houndState.active = true;
            houndState.dir = rand() > 0.5 ? 1 : -1;
            houndState.x = houndState.dir > 0 ? -16.5 : 16.5;
          }
        } else {
          houndState.x += houndState.dir * houndState.speed * dt;
          const hY = groundHeight(houndState.x, houndState.z) - 0.10;
          const frame = 2 + (Math.floor(time * 12.5) % 14);
          const uv = sheetUv(frame);
          houndMesh.uvRect = uv;
          houndMesh.model = mat4TRS(houndState.x, hY, houndState.z, 0, 0, 0, houndState.dir, 1, 1);
          houndShadow.uvRect = uv;
          houndShadow.basePos = [houndState.x, groundHeight(houndState.x, houndState.z), houndState.z];
          houndShadow.flipX = houndState.dir < 0;
          houndShadow.alpha = 0.56;

          houndState.stepTimer += dt;
          if (houndState.stepTimer > 0.14) {
            houndState.stepTimer = 0;
            const d = houndDust[houndDustCursor++ % houndDust.length];
            d.age = 0;
            d.x = houndState.x - houndState.dir * 0.45;
            d.y = groundHeight(d.x, houndState.z) + 0.14;
            d.z = houndState.z + 0.08;
            d.vx = -houndState.dir * 0.45 + 0.8 * gustMult;
            d.vy = 0.35 + rand() * 0.25;
          }
          if (Math.abs(houndState.x) > 17.5) {
            houndState.active = false;
            houndState.cooldown = 7.5 + rand() * 6.5;
            houndMesh.model = mat4TRS(-40, -10, houndState.z, 0, 0, 0, 1, 1, 1);
            houndShadow.alpha = 0;
          }
        }

        // Foglie secche portate via durante le raffiche di vento
        for (const lf of dryLeaves) {
          lf.x += lf.vx * gustMult * dt;
          lf.y += (lf.vy + Math.sin(time * 3.8 + lf.phase) * 0.65 * gustWave) * dt;
          lf.rot += lf.spin * gustMult * dt;
          const gy = groundHeight(lf.x, lf.z);
          if (lf.y < gy + 0.08) lf.y = gy + 0.12 + gustWave * 0.4;
          if (lf.x > 11.5) {
            lf.x = -11.5 - rand() * 4;
            lf.y = gy + 0.25 + rand() * 2.4;
          }
          lf.mesh.model = mat4TRS(lf.x, lf.y, lf.z, Math.sin(lf.rot) * 0.4, Math.cos(lf.rot) * 0.5, lf.rot, lf.sc, lf.sc, 1);
        }

        // Aggiornamento batuffoli di cotone, pulviscolo dorato, polvere rasoterra, sabbia, insetti e polvere del cane
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.type === 'insect') {
            const a = time * p.spd + p.phase;
            p.x = p.cx + Math.cos(a) * p.rad + Math.sin(a * 1.7) * 0.08;
            p.y = p.cy + Math.sin(a * 1.3 + p.phase) * p.rad * 0.65;
            p.z = p.cz + Math.sin(a * 0.9) * p.rad * 0.5;
            p.a = 0.55 + 0.40 * Math.sin(time * 16.0 + p.phase);
            continue;
          }
          p.age += dt;
          if (p.type === 'houndDust') {
            if (p.age >= p.life) { p.a = 0; continue; }
            const t = p.age / p.life;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.size = p.baseSize * (0.6 + t * 1.6);
            p.a = Math.sin(t * Math.PI) * 0.34;
            continue;
          }
          if (p.type === 'groundDust') {
            if (p.age >= p.life || p.x > 11.5) {
              p.age = 0;
              p.x = -11.5 + rand() * 5.0;
              p.z = -9.5 + rand() * 11.8;
              p.y = groundHeight(p.x, p.z) + 0.12 + rand() * 0.35;
            }
            const t = p.age / p.life;
            p.x += p.vx * gustMult * dt;
            p.y += (p.vy + Math.sin(time * 2.4 + p.phase) * 0.08) * dt;
            p.z += p.vz * dt;
            p.size = p.baseSize * (0.65 + t * 1.35);
            p.a = Math.sin(t * Math.PI) * (0.18 + 0.18 * gustWave);
            continue;
          }
          if (p.type === 'windGrit') {
            if (p.age >= p.life || p.x > 10.5) {
              p.age = 0;
              p.x = -10.5 + rand() * 5.0;
              p.z = -6.0 + rand() * 8.6;
              p.y = groundHeight(p.x, p.z) + 0.05 + rand() * 0.55;
            }
            const t = p.age / p.life;
            p.x += p.vx * gustMult * dt;
            p.y += (p.vy + Math.sin(time * 5.5 + p.phase) * 0.16) * dt;
            p.z += p.vz * dt;
            p.a = Math.sin(t * Math.PI) * (0.45 + 0.40 * gustWave);
            continue;
          }
          if (p.age >= p.life || p.x > 10.5) {
            p.age = 0;
            p.x = -10.5 + rand() * 6;
            p.y = 0.2 + rand() * 3.8;
          }
          const t = p.age / p.life;
          const drift = Math.sin(time * 1.6 + p.phase) * (p.type === 'cottonFluff' ? 0.35 : 0.18);
          p.x += p.vx * dt;
          p.y += (p.vy + drift) * dt;
          p.z += p.vz * dt;
          p.a = Math.sin(t * Math.PI) * (p.type === 'cottonFluff' ? 0.82 : 0.65);
        }
      }
    };
  }

  root.Stages = root.Stages || {};
  root.Stages.cottonFieldSummer = createCottonFieldStage;
})(typeof globalThis !== 'undefined' ? globalThis : this);
