/* Stage KKK: Campo rurale del Mississippi di notte — HD-2D con texture PNG, normal map e fiamme pixelate. */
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

  function createMississippiNightStage(engine, assetBase = 'assets/') {
    const { buildBox, buildPlane, buildQuad, buildWire, mat4TRS, uploadGeometry, loadTexture } = engine;
    const rand = mulberry32(2026);

    // --- Caricamento texture PNG reali + normal map da demo-stages/assets/ ---
    const dirtTex = loadTexture(assetBase + 'ground_mud.png', { repeat: true, fallback: [54, 36, 26, 255] });
    const dirtNrm = loadTexture(assetBase + 'ground_mud_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const woodTex = loadTexture(assetBase + 'wood_weathered.png', { repeat: true, fallback: [76, 58, 44, 255] });
    const woodNrm = loadTexture(assetBase + 'wood_weathered_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const charredTex = loadTexture(assetBase + 'wood_charred.png', { repeat: true, fallback: [32, 22, 18, 255] });
    const charredNrm = loadTexture(assetBase + 'wood_charred_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const tinTex = loadTexture(assetBase + 'roof_tin.png', { repeat: true, fallback: [90, 74, 62, 255] });
    const tinNrm = loadTexture(assetBase + 'roof_tin_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const fireTex = loadTexture(assetBase + 'fire_spritesheet.png', { repeat: false, nearest: true, fallback: [0, 0, 0, 0] });
    const treelineTex = loadTexture(assetBase + 'cypress_trees.png', { repeat: true, nearest: true, fallback: [12, 16, 22, 0] });
    const grassTex = loadTexture(assetBase + 'field_grass.png', { repeat: false, nearest: false, fallback: [40, 44, 24, 0] });
    const wheelTex = loadTexture(assetBase + 'wagon_wheel.png', { repeat: false, nearest: false, fallback: [70, 50, 35, 0] });
    const scarecrowTex = loadTexture(assetBase + 'scarecrow.png', { repeat: false, nearest: false, fallback: [60, 52, 44, 0] });
    const crowTex = loadTexture(assetBase + 'crow.png', { repeat: false, nearest: false, fallback: [18, 20, 26, 0] });
    const canTex = loadTexture(assetBase + 'kerosene_can.png', { repeat: false, nearest: false, fallback: [110, 45, 30, 0] });
    const lanternTex = loadTexture(assetBase + 'oil_lantern.png', { repeat: false, nearest: false, fallback: [255, 180, 60, 0] });
    const signTex = loadTexture(assetBase + 'wood_sign.png', { repeat: false, nearest: false, fallback: [80, 62, 45, 0] });
    const crossTex = loadTexture(assetBase + 'cross_wood.png', { repeat: false, nearest: false, fallback: [48, 32, 22, 0] });

    const neutralFloorTex = makeNeutralFloorTexture(engine);
    const darkInteriorTex = engine.createSolidTexture(10, 8, 9, 255);
    const wireTex = engine.createSolidTexture(24, 26, 32, 255);

    const meshes = [];
    const neutralMeshes = [];
    const shadows = [];
    const spriteShadows = [];
    const fireSprites = [];

    function lightDirFromNearestCross(x, z) {
      const d1 = Math.hypot(x + 4.4, z + 8.2);
      const d2 = Math.hypot(x - 5.5, z + 10.8);
      const lx = d1 < d2 ? -4.4 : 5.5;
      const lz = d1 < d2 ? -8.2 : -10.8;
      const dx = x - lx, dz = z - lz;
      const len = Math.hypot(dx, dz) || 1;
      return [dx / len, dz / len];
    }

    function groundSlope(x, z) {
      const eps = 0.35;
      const hx = (groundHeight(x + eps, z) - groundHeight(x - eps, z)) / (2 * eps);
      const hz = (groundHeight(x, z + eps) - groundHeight(x, z - eps)) / (2 * eps);
      return [hx, hz];
    }

    // Aggiunge ombra derivata direttamente dallo sprite (silhouette + vento + pendio terreno)
    function addSpriteShadow(tex, x, z, w, h, { wind = 0, castLen = 0.72, alpha = 0.64, footRatio = 0 } = {}) {
      spriteShadows.push({
        tex,
        basePos: [x, groundHeight(x, z), z],
        size: [w, h],
        castDir: lightDirFromNearestCross(x, z),
        castLen,
        slope: groundSlope(x, z),
        footRatio,
        wind,
        uvRect: [0, 0, 1, 1],
        flipX: false,
        alpha
      });
    }

    // Aggiunge ombra di contatto + ombra proiettata orientata sul pendio per volumi 3D (fienile, pali, croci)
    function addShadow(x, z, sx, sz, alpha = 0.72, rotY = 0) {
      const y = groundHeight(x, z) + 0.022;
      const [hx, hz] = groundSlope(x, z);
      const rx = Math.atan(hz);
      const rz = -Math.atan(hx);
      shadows.push({
        model: mat4TRS(x, y, z, rx, rotY, rz, sx, 1, sz),
        alpha
      });
    }

    function addPropShadow(x, z, baseW, baseD, castLen = 0, alpha = 0.78) {
      addShadow(x, z, baseW, baseD, alpha, 0);
      if (castLen > 0.1) {
        const [ux, uz] = lightDirFromNearestCross(x, z);
        const ang = Math.atan2(ux, uz);
        addShadow(x + ux * castLen * 0.42, z + uz * castLen * 0.42, baseW * 0.85, castLen, alpha * 0.52, ang);
      }
    }

    // --- 1. Terreno fangoso del Mississippi (solchi + pendio sullo sfondo + pozzanghere) ---
    function groundHeight(x, z) {
      if (z > -3.4) return 0;
      const t = Math.min(1, (-z - 3.4) / 14);
      const hill = Math.sin(x * 0.14 + 0.5) * 0.65 + Math.cos(x * 0.08 - z * 0.09) * 0.45;
      return (t * t) * (1.2 + hill);
    }

    const terrainGeo = uploadGeometry(buildPlane(68, 56, 48, 36, [22, 18], (x, z) => groundHeight(x, z - 18)));
    meshes.push({
      geo: terrainGeo,
      tex: dirtTex,
      normalTex: dirtNrm,
      normalStrength: 1.35,
      model: mat4TRS(0, 0, -18, 0, 0, 0, 1, 1, 1),
      color: [0.96, 0.90, 0.84, 1],
      puddles: true
    });

    const neutralGeo = uploadGeometry(buildPlane(48, 30, 1, 1, [24, 15]));
    neutralMeshes.push({
      geo: neutralGeo,
      tex: neutralFloorTex,
      model: mat4TRS(0, 0, -4, 0, 0, 0, 1, 1, 1),
      color: [0.85, 0.88, 0.94, 1]
    });

    // --- 2. Croci in fiamme (sprite cross_wood.png con braci pulsanti, ombra derivata e fiamme AutoSprite) ---
    const crossSources = [];
    const crossQuad = uploadGeometry(buildQuad(1, 1, true));

    function addBurningCross(x, z, scale, rotY, tiltZ, isHero) {
      const y = groundHeight(x, z) - 0.12;
      const quadSize = 5.15 * scale;
      const h = quadSize;
      const armW = quadSize * 0.54;
      const armY = y + h * 0.71;
      const emissive = isHero ? [0.18, 0.05, 0.01] : [0.14, 0.04, 0.01];

      meshes.push({
        geo: crossQuad,
        tex: crossTex,
        model: mat4TRS(x, y, z, 0, rotY, tiltZ, quadSize, quadSize, 1),
        color: [0.96, 0.90, 0.84, 1],
        emissive,
        emberGlow: isHero ? 1.55 : 1.15,
        alphaCutoff: 0.30
      });

      // Sprite fiamme PIXELATE realistiche ancorati lungo tutta la struttura della croce
      const addFlame = (fx, fy, fz, fw, fh, alpha = 0.96) => {
        fireSprites.push({
          x: fx, y: fy, z: fz,
          w: fw * scale, h: fh * scale,
          fps: 11 + rand() * 5,
          phase: rand() * 12,
          flip: rand() > 0.5,
          alpha: alpha * 0.87
        });
      };

      // Lingue di fuoco lungo il palo verticale: mix organico di fiamme grandi, medie e piccole
      const vSteps = isHero ? 10 : 6;
      for (let i = 0; i < vSteps; i++) {
        const t = i / (vSteps - 1);
        const fy = y + (0.14 + t * 0.82) * h;
        const jitterX = (rand() - 0.5) * 0.34 * scale;
        const tier = (i === vSteps - 1 || Math.abs(t - 0.7) < 0.14) ? 1.45
          : (i % 3 === 0) ? 0.52
          : (i % 2 === 0) ? 1.15 : 0.78;
        const sizeW = (0.48 + rand() * 0.62) * tier;
        const sizeH = (0.65 + rand() * 1.15) * tier;
        addFlame(x + jitterX, fy, z + 0.18 * scale, sizeW, sizeH, 0.92);
        // A lower, slower flame bed spans the gaps without changing the stage RNG.
        const flame = fireSprites[fireSprites.length-1];
        fireSprites.push({...flame, x:x-jitterX*0.35, y:fy-h*0.052,
          w:scale*0.54, h:h*1.95/vSteps, alpha:0.60, fps:10.7, phase:flame.phase+5});
        if (isHero && i % 2 === 0) {
          addFlame(x - jitterX * 0.9, fy + (rand() - 0.3) * 0.25 * scale, z - 0.16 * scale, sizeW * (0.6 + rand() * 0.55), sizeH * (0.65 + rand() * 0.6), 0.80);
        }
      }
      // Lingue di fuoco lungo la traversa orizzontale (più piccole verso le punte, più alte verso l'incrocio)
      const aSteps = isHero ? 9 : 6;
      for (let i = 0; i < aSteps; i++) {
        const t = (i / (aSteps - 1)) - 0.5;
        const fx = x + t * armW * 0.98;
        const centerBoost = 1.25 - Math.abs(t) * 1.15;
        const randScale = (i % 3 === 0) ? 0.50 : (0.85 + rand() * 0.70);
        const sizeW = (0.42 + rand() * 0.45) * centerBoost * randScale;
        const sizeH = (0.55 + rand() * 0.95) * centerBoost * randScale;
        addFlame(fx, armY - (0.04 + rand() * 0.12) * scale, z + 0.20 * scale, sizeW, sizeH, 0.94);
        if (i) {
          const flame = fireSprites[fireSprites.length-1];
          fireSprites.push({...flame, x:fx-armW*0.49/(aSteps-1), y:armY-scale*0.12,
            w:armW*2.7/aSteps, h:scale*(0.39+0.18*centerBoost), phase:flame.phase+3, alpha:0.69});
        }
      }
      // Fiammata larga alla base + 2 fiammelle laterali sulla legna
      addFlame(x, y + 0.08 * scale, z + 0.24 * scale, 1.35, 1.45, 0.90);
      addFlame(x - 0.48 * scale, y + 0.04 * scale, z + 0.28 * scale, 0.55, 0.62, 0.84);
      addFlame(x + 0.45 * scale, y + 0.05 * scale, z + 0.22 * scale, 0.48, 0.78, 0.84);
      // Ombra derivata dallo sprite della croce + contatto scuro sotto la legna
      addSpriteShadow(crossTex, x, z, quadSize, quadSize, { castLen: 0.62, alpha: 0.52 });
      addShadow(x, z, 2.5 * scale, 1.4 * scale, 0.65, rotY);

      crossSources.push({
        x, y, z, scale, h, armW, armY, rotY, isHero,
        phase: rand() * Math.PI * 2
      });
    }

    // Due croci hero laterali nel midground + due croci lontane sul pendio
    addBurningCross(-4.4, -8.2, 1.16, 0.16, 0.025, true);
    addBurningCross(5.5, -10.8, 1.04, -0.20, -0.02, true);
    addBurningCross(-11.4, -19.2, 0.92, 0.10, 0.03, false);
    addBurningCross(11.8, -21.8, 0.88, -0.14, -0.025, false);

    // --- 3. Fienile rurale rovinato con tetto in lamiera ondulata arrugginita (sinistra) ---
    const barnX = -12.6, barnZ = -15.8;
    const barnY = groundHeight(barnX, barnZ) - 0.15;
    const barnRot = 0.26;
    const wallSideGeo = uploadGeometry(buildBox(0.24, 3.8, 4.6, [0.5, 0.45]));
    const wallFrontPartGeo = uploadGeometry(buildBox(2.0, 3.8, 0.24, [0.5, 0.45]));
    const wallLintelGeo = uploadGeometry(buildBox(2.1, 1.25, 0.24, [0.5, 0.45]));
    const wallBackGeo = uploadGeometry(buildBox(6.0, 3.8, 0.24, [0.5, 0.45]));
    const roofSlopeGeo = uploadGeometry(buildBox(6.7, 0.14, 3.2, [0.65, 0.65]));
    const beamRafterGeo = uploadGeometry(buildBox(0.20, 0.20, 5.2, [0.5, 0.5]));
    const plankLooseGeo = uploadGeometry(buildBox(1.85, 0.26, 0.08, [0.6, 0.5]));

    function barnModel(lx, ly, lz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
      const ca = Math.cos(barnRot), sa = Math.sin(barnRot);
      const wx = barnX + lx * ca + lz * sa;
      const wz = barnZ - lx * sa + lz * ca;
      return mat4TRS(wx, barnY + ly, wz, rx, barnRot + ry, rz, sx, sy, sz);
    }

    // Pareti esterne con portone centrale aperto (interno buio)
    meshes.push({ geo: wallFrontPartGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(-2.0, 1.9, 2.2), color: [0.66, 0.56, 0.50, 1] });
    meshes.push({ geo: wallFrontPartGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(2.0, 1.9, 2.2), color: [0.66, 0.56, 0.50, 1] });
    meshes.push({ geo: wallLintelGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(0, 3.18, 2.2), color: [0.64, 0.54, 0.48, 1] });
    meshes.push({ geo: wallSideGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(-2.9, 1.9, 0), color: [0.58, 0.50, 0.46, 1] });
    meshes.push({ geo: wallSideGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(2.9, 1.9, 0), color: [0.62, 0.52, 0.46, 1] });
    meshes.push({ geo: wallBackGeo, tex: darkInteriorTex, model: barnModel(0, 1.9, 1.2), color: [1, 1, 1, 1] });

    // Assi inchiodate di traverso sul portone semi-distrutto
    meshes.push({ geo: plankLooseGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(-0.1, 1.65, 2.34, 0, 0, 0.14), color: [0.74, 0.64, 0.54, 1] });
    meshes.push({ geo: plankLooseGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.4, model: barnModel(0.15, 0.85, 2.34, 0, 0, -0.18), color: [0.70, 0.60, 0.52, 1] });

    // Tetto a doppia falda in lamiera ondulata arrugginita (con riflessi caldi dei fuochi)
    meshes.push({ geo: roofSlopeGeo, tex: tinTex, normalTex: tinNrm, normalStrength: 1.8, specPower: 0.45, model: barnModel(0, 4.35, 1.25, 0.48, 0, 0), color: [0.85, 0.78, 0.74, 1] });
    meshes.push({ geo: roofSlopeGeo, tex: tinTex, normalTex: tinNrm, normalStrength: 1.8, specPower: 0.45, model: barnModel(0, 4.35, -1.25, -0.48, 0, 0), color: [0.78, 0.72, 0.70, 1] });
    // Travi di colmo e tettoia
    meshes.push({ geo: beamRafterGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.2, model: barnModel(-2.6, 3.7, 0.2), color: [0.55, 0.46, 0.40, 1] });
    meshes.push({ geo: beamRafterGeo, tex: woodTex, normalTex: woodNrm, normalStrength: 1.2, model: barnModel(2.6, 3.7, 0.2), color: [0.55, 0.46, 0.40, 1] });
    addShadow(barnX, barnZ, 8.2, 6.4, 0.82, barnRot);

    // --- 4. Pali del telegrafo con traverse e fili 3D a catenaria pendente ---
    const telePoleGeo = uploadGeometry(buildBox(0.20, 7.4, 0.20, [0.5, 1.8]));
    const teleArmGeo = uploadGeometry(buildBox(1.85, 0.14, 0.14, [0.6, 0.5]));
    const telePositions = [
      [-18.0, -13.4, 0.03],
      [-7.2, -13.1, -0.04],
      [3.4, -12.9, 0.035],
      [14.2, -13.3, -0.03]
    ];
    const teleTops = [];
    for (const [tx, tz, lean] of telePositions) {
      const ty = groundHeight(tx, tz) - 0.1;
      meshes.push({
        geo: telePoleGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.4,
        model: mat4TRS(tx, ty + 3.6, tz, 0, 0.08, lean, 1, 1, 1),
        color: [0.62, 0.54, 0.48, 1]
      });
      meshes.push({
        geo: teleArmGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.2,
        model: mat4TRS(tx + lean * 3.0, ty + 6.65, tz, 0, 0.08, lean, 1, 1, 1),
        color: [0.60, 0.52, 0.46, 1]
      });
      teleTops.push([tx + lean * 3.0, ty + 6.68, tz]);
      addPropShadow(tx, tz, 0.8, 0.8, 2.4, 0.65);
    }
    // Fili pendenti tra un palo e l'altro (due cavi paralleli con catenaria)
    for (let i = 0; i < teleTops.length - 1; i++) {
      const a = teleTops[i], b = teleTops[i + 1];
      for (const offset of [-0.65, 0.65]) {
        const wireGeo = uploadGeometry(buildWire(
          [a[0] + offset * 0.4, a[1], a[2] + offset * 0.3],
          [b[0] + offset * 0.4, b[1], b[2] + offset * 0.3],
          0.72 + (i % 2) * 0.18, 14, 0.022
        ));
        meshes.push({ geo: wireGeo, tex: wireTex, model: mat4TRS(0, 0, 0, 0, 0, 0, 1, 1, 1), color: [0.45, 0.5, 0.58, 1] });
      }
    }

    // --- 5. Recinzione rurale rotta (z ≈ -4.25) con pali inclinati e assi cadute ---
    const perches = [];
    const fencePostGeo = uploadGeometry(buildBox(0.15, 1.22, 0.15, [0.45, 0.9]));
    const fenceRailGeo = uploadGeometry(buildBox(2.42, 0.11, 0.06, [0.85, 0.35]));
    for (let x = -14; x <= 14; x += 2.35) {
      const zOff = -4.25 + (rand() - 0.5) * 0.18;
      const lean = (rand() - 0.5) * 0.14;
      if (x > 1.4 && x < 4.1) continue; // varco rotto nella recinzione
      meshes.push({
        geo: fencePostGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.4,
        model: mat4TRS(x, 0.54, zOff, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.15, lean, 1, 0.9 + rand() * 0.22, 1),
        color: [0.80, 0.72, 0.64, 1]
      });
      const post = meshes[meshes.length-1].model;
      perches.push([0,1,2].map(i=>post[12+i]+.61*post[4+i]));
      addPropShadow(x, zOff, 0.55, 0.45, 1.35, 0.68);
      if (x < 12.5 && !(x > -0.6 && x < 4.1)) {
        for (const [idxR, ry] of [0.44, 0.88].entries()) {
          // Qualche asse spezzata e pendente verso terra
          const broken = (Math.abs(x + 4.6) < 0.8 && idxR === 1) || (Math.abs(x - 6.9) < 0.8 && idxR === 0);
          meshes.push({
            geo: fenceRailGeo,
            tex: woodTex,
            normalTex: woodNrm,
            normalStrength: 1.35,
            model: mat4TRS(x + 1.18, broken ? 0.34 : ry + (rand() - 0.5) * 0.04, zOff + 0.06, 0, 0, broken ? -0.28 : (rand() - 0.5) * 0.04, broken ? 0.75 : 1, 1, 1),
            color: [0.76, 0.68, 0.60, 1]
          });
        }
      }
    }

    // --- 6. Ruota di carro, cassa, teschio di mucca, spaventapasseri, lanterna, corvi, tanica/torce, cartello e filo spinato ---
    const wheelQuad = uploadGeometry(buildQuad(1.35, 1.35, true));
    meshes.push({
      geo: wheelQuad,
      tex: wheelTex,
      model: mat4TRS(3.25, -0.14, -3.75, -0.22, -0.35, 0.12, 1, 1, 1),
      color: [0.92, 0.84, 0.76, 1],
      alphaCutoff: 0.35
    });
    addSpriteShadow(wheelTex, 3.25, -3.75, 1.35, 1.35, { castLen: 0.78, alpha: 0.68 });
    const crateGeo = uploadGeometry(buildBox(0.85, 0.62, 0.72, [0.5, 0.5]));
    meshes.push({
      geo: crateGeo,
      tex: woodTex,
      normalTex: woodNrm,
      normalStrength: 1.4,
      model: mat4TRS(-6.8, 0.28, -3.5, 0, 0.34, 0, 1, 1, 1),
      color: [0.78, 0.68, 0.58, 1]
    });
    addPropShadow(-6.8, -3.5, 1.3, 1.1, 1.5, 0.80);

    // 6b. Spaventapasseri sbilenco controluce nel campo dietro la recinzione (1:1)
    const scarecrowQuad = uploadGeometry(buildQuad(2.65, 2.65, true));
    const scX = 1.6, scZ = -6.85;
    meshes.push({
      geo: scarecrowQuad,
      tex: scarecrowTex,
      model: mat4TRS(scX, groundHeight(scX, scZ) - 0.08, scZ, 0, -0.14, 0.04, 1, 1, 1),
      color: [0.82, 0.76, 0.72, 1],
      alphaCutoff: 0.35,
      wind: 0.042
    });
    addSpriteShadow(scarecrowTex, scX, scZ, 2.65, 2.65, { wind: 0.042, castLen: 0.85, alpha: 0.66 });

    // 6c. Lanterna a olio oscillante appesa a un palo alto della recinzione (con luce dedicata)
    const lanternPostX = -4.70, lanternPostZ = -4.22;
    const lanternPostGeo = uploadGeometry(buildBox(0.16, 2.05, 0.16, [0.45, 1.2]));
    const lanternHookGeo = uploadGeometry(buildBox(0.55, 0.10, 0.10, [0.5, 0.5]));
    meshes.push({
      geo: lanternPostGeo,
      tex: woodTex,
      normalTex: woodNrm,
      normalStrength: 1.4,
      model: mat4TRS(lanternPostX, 0.98, lanternPostZ, 0, 0.06, -0.03, 1, 1, 1),
      color: [0.80, 0.72, 0.64, 1]
    });
    meshes.push({
      geo: lanternHookGeo,
      tex: woodTex,
      normalTex: woodNrm,
      normalStrength: 1.3,
      model: mat4TRS(lanternPostX + 0.22, 1.88, lanternPostZ + 0.10, 0, -0.35, 0.06, 1, 1, 1),
      color: [0.76, 0.68, 0.60, 1]
    });
    const lanternQuad = uploadGeometry(buildQuad(0.46, 0.46, false));
    const lanternPivot = { x: lanternPostX + 0.42, y: 1.84, z: lanternPostZ + 0.18 };
    const lanternMesh = {
      geo: lanternQuad,
      tex: lanternTex,
      model: mat4TRS(lanternPivot.x, lanternPivot.y - 0.24, lanternPivot.z, 0, 0, 0, 1, 1, 1),
      color: [1.0, 0.95, 0.85, 1],
      emissive: [0.95, 0.52, 0.14],
      alphaCutoff: 0.30
    };
    meshes.push(lanternMesh);

    // 6d. Tanica di cherosene, secchio arrugginito + 2 torce spente/fumanti piantate nel fango
    const canQuad = uploadGeometry(buildQuad(0.76, 0.76, true));
    meshes.push({
      geo: canQuad,
      tex: canTex,
      model: mat4TRS(-5.35, -0.02, -3.72, 0, 0.18, 0, 1, 1, 1),
      color: [0.92, 0.84, 0.78, 1],
      alphaCutoff: 0.35
    });
    addSpriteShadow(canTex, -5.35, -3.72, 0.76, 0.76, { castLen: 0.72, alpha: 0.66 });
    const torchStickGeo = uploadGeometry(buildBox(0.06, 1.15, 0.06, [0.4, 1.0]));
    const torchHeadGeo = uploadGeometry(buildBox(0.13, 0.24, 0.13, [0.5, 0.5]));
    const torchTops = [];
    for (const [tx, tz, tilt] of [[-3.75, -3.82, 0.22], [4.55, -3.95, -0.19]]) {
      addPropShadow(tx, tz, 0.35, 0.35, 0.9, 0.62);
      meshes.push({
        geo: torchStickGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.2,
        model: mat4TRS(tx, 0.48, tz, 0.08, 0.2, tilt, 1, 1, 1),
        color: [0.74, 0.64, 0.54, 1]
      });
      meshes.push({
        geo: torchHeadGeo,
        tex: charredTex,
        normalTex: charredNrm,
        normalStrength: 1.5,
        model: mat4TRS(tx - Math.sin(tilt) * 0.52, 0.98, tz + 0.04, 0.08, 0.2, tilt, 1, 1, 1),
        color: [0.85, 0.75, 0.68, 1],
        emberGlow: 0.75
      });
      torchTops.push({ x: tx - Math.sin(tilt) * 0.56, y: 1.08, z: tz + 0.04 });
    }

    // 6e. Cartello di legno sbilenco + filo spinato teso sulla recinzione
    const signQuad = uploadGeometry(buildQuad(1.65, 1.65, true));
    meshes.push({
      geo: signQuad,
      tex: signTex,
      model: mat4TRS(6.35, -0.04, -3.35, 0, -0.28, -0.09, 1, 1, 1),
      color: [0.88, 0.80, 0.72, 1],
      alphaCutoff: 0.35
    });
    addSpriteShadow(signTex, 6.35, -3.35, 1.65, 1.65, { castLen: 0.82, alpha: 0.66 });
    for (const [x0, x1, yWire, sag] of [[-11.6, -4.6, 1.02, 0.16], [-4.6, 1.2, 0.66, 0.22], [4.4, 11.4, 0.98, 0.18], [4.4, 11.4, 0.52, 0.14]]) {
      const barbGeo = uploadGeometry(buildWire([x0, yWire, -4.18], [x1, yWire, -4.18], sag, 12, 0.013));
      meshes.push({ geo: barbGeo, tex: wireTex, model: mat4TRS(0, 0, 0, 0, 0, 0, 1, 1, 1), color: [0.55, 0.52, 0.50, 1] });
    }

    // 6f. Corvi posati sui pali della recinzione e sui fili del telegrafo
    const crowQuad = uploadGeometry(buildQuad(0.46, 0.46, true));
    function crowModel(c, tilt=0, hop=0) {
      const dx=.035*c.dir*c.scale, dy=.091*c.scale;
      const x=c.x+dx*(1-Math.cos(tilt))+dy*Math.sin(tilt);
      const y=c.y+dy*(1-Math.cos(tilt))-dx*Math.sin(tilt);
      return mat4TRS(x, y+hop, c.z, 0, 0, tilt, c.dir*c.scale, c.scale, 1);
    }
    const perchedCrows = [
      { x: -2.35, y: 1.08, z: -4.20, dir: 1, phase: 0.4, scale: 1.0 },
      { x: 6.95,  y: 1.12, z: -4.22, dir: -1, phase: 2.1, scale: 0.95 },
      { x: -9.35, y: 1.06, z: -4.24, dir: 1, phase: 3.7, scale: 0.92 },
      { x: -2.10, y: 6.12, z: -13.0, dir: 1, phase: 1.3, scale: 1.35 },
      { x: 8.60,  y: 6.08, z: -13.1, dir: -1, phase: 4.8, scale: 1.35 }
    ].map(c => {
      if(c.z>-5){
        const top=perches.reduce((a,b)=>Math.abs(a[0]-c.x)<Math.abs(b[0]-c.x)?a:b);
        c.x=top[0]-.035*c.dir*c.scale;
        c.y=top[1]-.091*c.scale;
        c.z=top[2]+.06;
      }
      const m = {
        geo: crowQuad,
        tex: crowTex,
        model: crowModel(c),
        color: [0.85, 0.88, 0.96, 1],
        alphaCutoff: 0.35
      };
      meshes.push(m);
      return { ...c, mesh: m };
    });

    // --- 7. Doppia fascia di alberi del Mississippi (ripetute 2x per mantenere il rapporto 16:9 naturale) ---
    const treeWallGeo = uploadGeometry(buildQuad(66, 16.5, true, 2));
    meshes.push({
      geo: treeWallGeo,
      tex: treelineTex,
      model: mat4TRS(0, -1.75, -24.8, 0, 0, 0, 1, 1, 1),
      wind: 0.006,
      color: [0.95, 0.98, 1.0, 1],
      alphaCutoff: 0.25
    });
    meshes.push({
      geo: treeWallGeo,
      tex: treelineTex,
      model: mat4TRS(8.0, -1.45, -32.2, 0, 0, 0, 1.18, 1.18, 1),
      wind: 0.003,
      color: [0.58, 0.64, 0.78, 1],
      alphaCutoff: 0.25
    });

    // --- 8. Ciuffi di erba alta e steli di cotone (con ombra derivata dallo sprite oscillante al vento) ---
    const grassQuad = uploadGeometry(buildQuad(1.35, 1.12, true));
    for (let i = 0; i < 74; i++) {
      const gx = (rand() - 0.5) * 29;
      const gz = -2.6 - rand() * 14.5;
      const gy = groundHeight(gx, gz) - 0.06;
      const sc = 0.62 + rand() * 0.95;
      const windAmt = 0.12 + rand() * 0.08;
      meshes.push({
        geo: grassQuad,
        tex: grassTex,
        model: mat4TRS(gx, gy, gz, 0, (rand() - 0.5) * 0.55, 0, sc, sc, 1),
        color: [0.88, 0.80, 0.70, 1],
        alphaCutoff: 0.35,
        wind: windAmt
      });
      addSpriteShadow(grassTex, gx, gz, 1.35 * sc, 1.12 * sc, { wind: windAmt, castLen: 0.62, alpha: 0.56 });
    }

    // --- 9. Primo piano (z > +2.6) per forte parallasse ---
    // field_grass.png is square. Keep its proportions at every depth.
    const fgGrassQuad = uploadGeometry(buildQuad(1.18, 1.18, true));
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const fx = side * (2.1 + rand() * 8.5);
      const fz = 2.65 + rand() * 1.85;
      rand(); // Preserve the seeded layout after removing the independent width.
      const scale = 0.65 + rand() * 0.45;
      meshes.push({
        geo: fgGrassQuad,
        tex: grassTex,
        model: mat4TRS(fx, -0.34, fz, 0, 0, 0, scale, scale, 1),
        color: [0.16, 0.14, 0.13, 0.88],
        alphaCutoff: 0.25,
        blend: true,
        wind: 0.15
      });
    }
    for (const [fx, fz, tilt] of [[-7.6, 3.15, 0.07], [7.9, 3.3, -0.06]]) {
      meshes.push({
        geo: fencePostGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.2,
        model: mat4TRS(fx, 0.35, fz, 0, 0.1, tilt, 1.45, 1.35, 1.45),
        color: [0.22, 0.19, 0.18, 0.92],
        blend: true
      });
    }

    // --- 10. Particelle 3D: fumo denso, foschia rasoterra e scintille PIXELATE ---
    const particles = [];

    for (const c of crossSources) {
      const smokeCount = c.isHero ? 28 : 14;
      for (let i = 0; i < smokeCount; i++) particles.push(spawnCrossParticle(c, 'smoke', rand, true));
      const emberCount = c.isHero ? 115 : 48;
      for (let i = 0; i < emberCount; i++) particles.push(spawnCrossParticle(c, 'ember', rand, true));
    }

    // Filo di fumo sottile dalle 2 torce spente conficcate nel terreno
    for (const tt of torchTops) {
      for (let i = 0; i < 6; i++) {
        const life = 1.8 + rand() * 1.4;
        const age = rand() * life;
        particles.push({
          type: 'torchSmoke',
          origin: tt,
          kind: 2,
          x: tt.x + age * 0.2,
          y: tt.y + age * 0.55,
          z: tt.z,
          vx: 0.18 + rand() * 0.18,
          vy: 0.45 + rand() * 0.28,
          vz: 0,
          age, life,
          baseSize: 0.14 + rand() * 0.14,
          size: 0.18,
          r: 0.24, g: 0.22, b: 0.24, a: 0.22,
          phase: rand() * 6.28
        });
      }
    }

    // Braci tonde e fini in primo piano (z > 0)
    for (let i = 0; i < 48; i++) {
      particles.push({
        type: 'fgEmber',
        kind: 0,
        x: (rand() - 0.5) * 16,
        y: rand() * 4.6,
        z: 0.35 + rand() * 3.7,
        vx: 0.5 + rand() * 0.7,
        vy: 0.28 + rand() * 0.5,
        vz: (rand() - 0.5) * 0.2,
        age: rand() * 5,
        life: 3.2 + rand() * 3.8,
        size: 0.014 + rand() * 0.018,
        r: 1.0, g: 0.58 + rand() * 0.36, b: 0.14, a: 0.92,
        phase: rand() * 6.28
      });
    }

    // Foschia bassa scorrevole
    for (let i = 0; i < 24; i++) {
      particles.push({
        type: 'mist',
        kind: 2,
        x: (rand() - 0.5) * 28,
        y: 0.55 + rand() * 1.1,
        z: -4.0 - rand() * 15.0,
        vx: 0.28 + rand() * 0.32,
        vy: 0, vz: 0,
        age: rand() * 10, life: 12,
        size: 2.9 + rand() * 3.4,
        r: 0.34, g: 0.32, b: 0.39, a: 0.13 + rand() * 0.08,
        phase: rand() * 6.28
      });
    }

    function spawnCrossParticle(c, type, rng, initial = false) {
      const onArm = rng() < 0.48;
      let px, py;
      if (onArm) {
        px = c.x + (rng() - 0.5) * c.armW * 1.05;
        py = c.armY + (rng() - 0.5) * 0.32 * c.scale;
      } else {
        px = c.x + (rng() - 0.5) * 0.42 * c.scale;
        py = c.y + (0.18 + rng() * 0.85) * c.h;
      }
      const pz = c.z + (rng() - 0.5) * 0.42 * c.scale;
      const life = type === 'smoke' ? (2.4 + rng() * 2.5) : (1.2 + rng() * 2.4);
      const age = initial ? rng() * life : 0;
      const isEmber = type === 'ember';
      const p = {
        type,
        source: c,
        // Scintille tonde incandescenti sulle fiamme delle croci (kind 0), fumo (kind 2)
        kind: isEmber ? 0 : 2,
        x: px, y: py, z: pz,
        vx: isEmber ? (0.45 + rng() * 1.15) : (0.35 + rng() * 0.55),
        vy: isEmber ? (1.45 + rng() * 2.35) * c.scale : (0.9 + rng() * 0.8) * c.scale,
        vz: (rng() - 0.5) * (isEmber ? 0.65 : 0.25),
        age, life,
        baseSize: isEmber ? (0.022 + rng() * 0.048) * c.scale : (0.9 + rng() * 1.0) * c.scale,
        size: 0.1,
        r: 1, g: 0.82, b: 0.35, a: 1,
        phase: rng() * 6.28,
        swirl: 0.6 + rng() * 1.4
      };
      if (initial) {
        p.x += p.vx * age; p.y += p.vy * age; p.z += p.vz * age;
      }
      return p;
    }

    const lights = crossSources.map(c => ({
      pos: [c.x, c.armY, c.z + 0.65],
      col: [1.0, 0.44, 0.12],
      radius: c.isHero ? 11.2 : 8.5
    }));
    // 5ª luce dinamica: lanterna a olio oscillante sulla recinzione
    const lanternLight = {
      pos: [lanternPivot.x, lanternPivot.y - 0.24, lanternPivot.z + 0.2],
      col: [1.55, 0.88, 0.28],
      radius: 5.4
    };
    lights.push(lanternLight);

    return {
      id: 'mississippi-night',
      name: 'Campo del Mississippi · Notte',
      character: 'KKK',
      skyTop: [0.022, 0.035, 0.072],
      skyMid: [0.052, 0.070, 0.122],
      skyHorizon: [0.135, 0.095, 0.082],
      fireGlow: [1.0, 0.42, 0.10],
      moonDir: [-0.45, 0.72, -0.52],
      moonColor: [0.29, 0.39, 0.57],
      ambientSky: [0.11, 0.15, 0.24],
      ambientGround: [0.08, 0.06, 0.05],
      fogColor: [0.072, 0.066, 0.080],
      fogDensity: 0.032,
      mistHeight: 2.2,
      mistDensity: 0.40,
      // Profilo luce notturna scura e contrastata per i combattenti su questo stage
      fighterLight: {
        ambient: [0.34, 0.38, 0.50],
        contrast: 1.32,
        fireScale: 0.52,
        moonColor: [0.36, 0.50, 0.78]
      },
      meshes,
      neutralMeshes,
      shadows,
      spriteShadows,
      lights,
      particles,
      fireSprites,
      fireTex,
      fireGrid: [4, 3],
      update(dt, time) {
        for (let i = 0; i < crossSources.length; i++) {
          const c = crossSources[i];
          const f = 0.84 + 0.16 * Math.sin(time * 9.5 + c.phase) * Math.sin(time * 4.3 + c.phase * 1.7)
            + 0.08 * Math.sin(time * 17.2 + c.phase * 0.6);
          const power = (c.isHero ? 2.75 : 1.85) * f;
          lights[i].pos[0] = c.x + Math.sin(time * 6.0 + c.phase) * 0.12;
          lights[i].pos[1] = c.armY + Math.cos(time * 7.5 + c.phase) * 0.1;
          lights[i].col[0] = 1.0 * power;
          lights[i].col[1] = (0.43 + 0.06 * f) * power;
          lights[i].col[2] = 0.10 * power;
        }

        // Oscillazione pendolare della lanterna a olio + luce ambrata
        const swing = Math.sin(time * 1.85) * 0.14 + Math.sin(time * 0.72) * 0.05;
        const lx = lanternPivot.x + Math.sin(swing) * 0.26;
        const ly = lanternPivot.y - Math.cos(swing) * 0.26;
        lanternMesh.model = mat4TRS(lx, ly, lanternPivot.z, 0, 0, swing, 1, 1, 1);
        const lFlicker = 0.88 + 0.12 * Math.sin(time * 12.4) * Math.cos(time * 5.7);
        lanternLight.pos[0] = lx;
        lanternLight.pos[1] = ly;
        lanternLight.col[0] = 1.6 * lFlicker;
        lanternLight.col[1] = 0.88 * lFlicker;
        lanternLight.col[2] = 0.26 * lFlicker;

        // Piccoli movimenti naturali dei corvi posati
        for (const cr of perchedCrows) {
          const hop = Math.max(0, Math.sin(time * 1.4 + cr.phase) - 0.92) * 0.65;
          const tilt = Math.sin(time * 2.2 + cr.phase) * 0.05;
          cr.mesh.model = crowModel(cr,tilt,hop);
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.age += dt;

          if (p.type === 'torchSmoke') {
            if (p.age >= p.life) {
              p.age = 0;
              p.x = p.origin.x; p.y = p.origin.y; p.z = p.origin.z;
            }
            const ts = p.age / p.life;
            p.x += (p.vx + Math.sin(time * 2.6 + p.phase) * 0.12) * dt;
            p.y += p.vy * dt;
            p.size = p.baseSize * (0.7 + ts * 2.2);
            p.a = Math.sin(ts * Math.PI) * 0.26;
            continue;
          }

          if (p.type === 'mist') {
            p.x += p.vx * dt;
            if (p.x > 16) p.x = -16;
            p.size = 3.2 + Math.sin(time * 0.4 + p.phase) * 0.5;
            continue;
          }

          if (p.type === 'fgEmber') {
            p.x += (p.vx + Math.sin(time * 1.9 + p.phase) * 0.35) * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.age >= p.life || p.x > 9.5 || p.y > 4.8) {
              p.age = 0;
              p.x = -9.5 + rand() * 14;
              p.y = -0.2 + rand() * 1.4;
              p.z = 0.35 + rand() * 3.7;
            }
            p.a = Math.sin((p.age / p.life) * Math.PI) * 0.95;
            continue;
          }

          if (p.age >= p.life) {
            particles[i] = spawnCrossParticle(p.source, p.type, rand, false);
            continue;
          }

          const t = p.age / p.life;
          const gust = p.type === 'ember' ? Math.sin(time * 5.8 + p.phase + t * 6.0) * (p.swirl || 1.0) : Math.sin(time * 3.5 + p.phase) * 0.24;
          p.x += (p.vx + gust) * dt;
          p.y += p.vy * (p.type === 'ember' ? (1.0 - t * 0.35) : 1.0) * dt;
          p.z += (p.vz + (p.type === 'ember' ? Math.cos(time * 4.2 + p.phase) * 0.35 : 0)) * dt;

          if (p.type === 'ember') {
            p.size = p.baseSize * (1.0 - t * 0.55);
            // Dal giallo-bianco incandescente alla partenza, verso arancio vivo e rosso brace salendo
            p.r = 1.0;
            p.g = Math.max(0.18, 0.95 - t * 0.78);
            p.b = Math.max(0.02, 0.52 - t * 0.62);
            const flicker = 0.72 + 0.28 * Math.sin(time * 18.0 + p.phase * 3.0);
            p.a = Math.sin(t * Math.PI) * flicker;
          } else {
            p.size = p.baseSize * (0.7 + t * 1.7);
            const warm = Math.max(0, 1 - t * 2.2);
            p.r = 0.10 + warm * 0.26;
            p.g = 0.09 + warm * 0.10;
            p.b = 0.11;
            p.a = Math.sin(t * Math.PI) * 0.32;
          }
        }
      }
    };
  }

  root.Stages = root.Stages || {};
  root.Stages.mississippiNight = createMississippiNightStage;
})(typeof globalThis !== 'undefined' ? globalThis : this);
