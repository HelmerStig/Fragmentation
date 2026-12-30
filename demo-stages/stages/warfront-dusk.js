/* Stage Nazy: Fronte di Guerra al Crepuscolo — HD-2D 3D con carro armato attivo,
 * bunker di cemento, filo spinato, fari antiaerei, esplosioni sull'orizzonte,
 * palloni frenati, squadriglia aerea, macerie, braci e cenere. */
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

  function createWarfrontDuskStage(engine, assetBase = 'assets/') {
    const { buildBox, buildPlane, buildQuad, buildWire, mat4TRS, uploadGeometry, loadTexture } = engine;
    const rand = mulberry32(1944);
    const wf = assetBase + 'warfront/';

    // --- Texture albedo + normal map ---
    const groundTex = loadTexture(wf + 'ground_warfront.png', { repeat: true, fallback: [86, 76, 66, 255] });
    const groundNrm = loadTexture(wf + 'ground_warfront_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const concreteTex = loadTexture(wf + 'concrete_ruin.png', { repeat: true, fallback: [106, 102, 98, 255] });
    const concreteNrm = loadTexture(wf + 'concrete_ruin_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const tankTex = loadTexture(wf + 'tank_armor.png', { repeat: true, fallback: [68, 74, 68, 255] });
    const tankNrm = loadTexture(wf + 'tank_armor_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const sandbagTex = loadTexture(wf + 'sandbag_burlap.png', { repeat: true, fallback: [126, 110, 82, 255] });
    const sandbagNrm = loadTexture(wf + 'sandbag_burlap_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const crateTex = loadTexture(wf + 'ammo_crate.png', { repeat: true, fallback: [74, 82, 54, 255] });
    const crateNrm = loadTexture(wf + 'ammo_crate_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const woodTex = loadTexture(assetBase + 'wood_weathered.png', { repeat: true, fallback: [76, 58, 44, 255] });
    const woodNrm = loadTexture(assetBase + 'wood_weathered_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const fireTex = loadTexture(assetBase + 'fire_spritesheet.png', { repeat: false, nearest: true, fallback: [0, 0, 0, 0] });

    const ruinsTex = loadTexture(wf + 'ruins_skyline.png', { repeat: true, nearest: true, fallback: [24, 22, 26, 0] });
    const barbedFgTex = loadTexture(wf + 'barbed_wire_fg.png', { repeat: true, nearest: false, fallback: [22, 18, 18, 0] });
    const searchlightTex = loadTexture(wf + 'searchlight_beam.png', { repeat: false, nearest: false, fallback: [220, 234, 255, 0] });
    const explosionTex = loadTexture(wf + 'explosion_flash.png', { repeat: false, nearest: false, fallback: [255, 140, 40, 0] });
    const balloonTex = loadTexture(wf + 'barrage_balloon.png', { repeat: false, nearest: false, fallback: [44, 46, 54, 0] });
    const planeTex = loadTexture(wf + 'warplane.png', { repeat: false, nearest: true, fallback: [26, 28, 34, 0] });
    const bannerTex = loadTexture(wf + 'tattered_banner.png', { repeat: false, nearest: false, fallback: [120, 28, 26, 0] });
    const craterTex = loadTexture(wf + 'shell_crater.png', { repeat: false, nearest: false, fallback: [28, 22, 20, 0] });
    const helmetTex = loadTexture(wf + 'helmet_prop.png', { repeat: false, nearest: false, fallback: [48, 52, 48, 0] });

    const neutralFloorTex = makeNeutralFloorTexture(engine);
    const darkMetalTex = engine.createSolidTexture(24, 25, 28, 255);
    const slitGlowTex = engine.createSolidTexture(255, 168, 72, 255);
    const wireTex = engine.createSolidTexture(36, 30, 26, 255);

    const meshes = [];
    const neutralMeshes = [];
    const shadows = [];
    const spriteShadows = [];
    const fireSprites = [];

    // --- 1. Terreno ondulato di trincea/strada bombardata (con pozzanghere riflettenti) ---
    function groundHeight(x, z) {
      if (z > -2.8) return 0;
      const t = Math.min(1, (-z - 2.8) / 15);
      const ridge = Math.sin(x * 0.16 - 0.4) * 0.55 + Math.cos(x * 0.09 + z * 0.08) * 0.35;
      return (t * t) * (1.05 + ridge);
    }

    function groundSlope(x, z) {
      const eps = 0.35;
      return [
        (groundHeight(x + eps, z) - groundHeight(x - eps, z)) / (2 * eps),
        (groundHeight(x, z + eps) - groundHeight(x, z - eps)) / (2 * eps)
      ];
    }

    function addShadow(x, z, sx, sz, alpha = 0.74, rotY = 0) {
      const y = groundHeight(x, z) + 0.022;
      const [hx, hz] = groundSlope(x, z);
      shadows.push({
        model: mat4TRS(x, y, z, Math.atan(hz), rotY, -Math.atan(hx), sx, 1, sz),
        alpha
      });
    }

    const terrainGeo = uploadGeometry(buildPlane(72, 58, 48, 36, [20, 16], (x, z) => groundHeight(x, z - 18)));
    meshes.push({
      geo: terrainGeo,
      tex: groundTex,
      normalTex: groundNrm,
      normalStrength: 1.45,
      model: mat4TRS(0, 0, -18, 0, 0, 0, 1, 1, 1),
      color: [0.95, 0.91, 0.87, 1],
      puddles: true
    });

    const neutralGeo = uploadGeometry(buildPlane(48, 30, 1, 1, [24, 15]));
    neutralMeshes.push({
      geo: neutralGeo,
      tex: neutralFloorTex,
      model: mat4TRS(0, 0, -4, 0, 0, 0, 1, 1, 1),
      color: [0.85, 0.88, 0.94, 1]
    });

    // Passerelle di legno da trincea (duckboards) sul piano di combattimento
    const duckboardGeo = uploadGeometry(buildBox(2.2, 0.055, 0.85, [0.9, 0.6]));
    for (const db of [
      { x: -4.4, z: 0.7, ry: 0.06 },
      { x: -2.0, z: 0.6, ry: -0.04 },
      { x: 2.3, z: 0.55, ry: 0.05 },
      { x: 4.8, z: 0.72, ry: -0.07 }
    ]) {
      meshes.push({
        geo: duckboardGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.2,
        model: mat4TRS(db.x, 0.02, db.z, 0, db.ry, 0, 1, 1, 1),
        color: [0.64, 0.56, 0.48, 1]
      });
    }

    // Cratere d'obice al centro-sinistra del campo
    const craterGeo = uploadGeometry(buildPlane(2.7, 2.2, 1, 1, [1, 1]));
    meshes.push({
      geo: craterGeo,
      tex: craterTex,
      model: mat4TRS(-0.85, 0.026, -1.35, 0, 0.25, 0, 1, 1, 1),
      color: [0.95, 0.90, 0.85, 1],
      alphaCutoff: 0.22
    });

    // --- 2. Muri di sacchi di sabbia, casse munizioni e barile in fiamme ---
    const sandbagWallGeo = uploadGeometry(buildBox(2.5, 0.88, 0.78, [1.2, 0.85]));
    const sandbagTopGeo = uploadGeometry(buildBox(2.0, 0.42, 0.62, [1.0, 0.5]));
    const crateGeo = uploadGeometry(buildBox(0.95, 0.62, 0.72, [1, 1]));
    const barrelGeo = uploadGeometry(buildBox(0.56, 0.98, 0.56, [0.8, 1.0]));

    function addSandbagCluster(x, z, rotY, withCrates = true) {
      const y = groundHeight(x, z);
      meshes.push({
        geo: sandbagWallGeo,
        tex: sandbagTex,
        normalTex: sandbagNrm,
        normalStrength: 1.45,
        model: mat4TRS(x, y + 0.40, z, 0, rotY, 0, 1, 1, 1),
        color: [0.88, 0.83, 0.74, 1]
      });
      meshes.push({
        geo: sandbagTopGeo,
        tex: sandbagTex,
        normalTex: sandbagNrm,
        normalStrength: 1.4,
        model: mat4TRS(x + Math.sin(rotY) * 0.08, y + 0.98, z - Math.cos(rotY) * 0.05, 0, rotY + 0.04, 0, 1, 1, 1),
        color: [0.84, 0.79, 0.70, 1]
      });
      addShadow(x, z, 2.8, 1.3, 0.72, rotY);
      if (withCrates) {
        meshes.push({
          geo: crateGeo,
          tex: crateTex,
          normalTex: crateNrm,
          normalStrength: 1.25,
          model: mat4TRS(x + 1.55 * Math.cos(rotY), y + 0.30, z + 0.25, 0, rotY + 0.28, 0, 1, 1, 1),
          color: [0.82, 0.80, 0.72, 1]
        });
        addShadow(x + 1.55 * Math.cos(rotY), z + 0.25, 1.15, 0.95, 0.65, rotY + 0.28);
      }
    }

    addSandbagCluster(-5.8, -3.2, 0.22, true);
    addSandbagCluster(5.6, -3.4, -0.24, true);
    addSandbagCluster(-0.9, -4.6, 0.06, false);

    // Barile d'acciaio bruciacchiato sul lato sinistro con fuoco vivo
    const drumX = -3.7, drumZ = -3.65, drumY = groundHeight(drumX, drumZ);
    meshes.push({
      geo: barrelGeo,
      tex: tankTex,
      normalTex: tankNrm,
      normalStrength: 1.3,
      model: mat4TRS(drumX, drumY + 0.46, drumZ, 0.04, 0.35, -0.05, 1, 1, 1),
      color: [0.58, 0.46, 0.40, 1],
      emissive: [0.22, 0.06, 0.01]
    });
    addShadow(drumX, drumZ, 1.1, 1.0, 0.72);
    for (let i = 0; i < 4; i++) {
      fireSprites.push({
        x: drumX + (rand() - 0.5) * 0.22,
        y: drumY + 0.92 + i * 0.14,
        z: drumZ + 0.06,
        w: 0.68 + rand() * 0.32,
        h: 0.95 + rand() * 0.48,
        fps: 12 + rand() * 4,
        phase: rand() * 10,
        flip: rand() > 0.5,
        alpha: 0.90
      });
    }

    // --- 3. Cavalli di Frisia 3D (travi incrociate + filo spinato) lungo il perimetro ---
    const stakeGeo = uploadGeometry(buildBox(0.11, 1.48, 0.11, [0.4, 1.2]));
    const railGeo = uploadGeometry(buildBox(2.45, 0.12, 0.12, [1.8, 0.4]));
    function addChevalDeFrise(x, z, rotY) {
      const y = groundHeight(x, z);
      const ca = Math.cos(rotY), sa = Math.sin(rotY);
      const place = (lx, ly, lz, rx, ry, rz, geo) => {
        meshes.push({
          geo,
          tex: woodTex,
          normalTex: woodNrm,
          normalStrength: 1.3,
          model: mat4TRS(x + lx * ca + lz * sa, y + ly, z - lx * sa + lz * ca, rx, rotY + ry, rz, 1, 1, 1),
          color: [0.58, 0.50, 0.44, 1]
        });
      };
      place(0, 0.62, 0, 0, 0, 0, railGeo);
      for (const sx of [-0.95, 0, 0.95]) {
        place(sx, 0.62, 0, 0.62, 0, 0.08, stakeGeo);
        place(sx, 0.62, 0, -0.62, 0, -0.08, stakeGeo);
      }
      // Filo spinato teso lungo le punte
      const pL = [x - 1.25 * ca, y + 0.95, z + 1.25 * sa];
      const pR = [x + 1.25 * ca, y + 0.95, z - 1.25 * sa];
      meshes.push({ geo: uploadGeometry(buildWire(pL, pR, 0.18, 10, 0.024)), tex: wireTex, model: mat4TRS(0, 0, 0, 0, 0, 0, 1, 1, 1), color: [0.22, 0.18, 0.16, 1] });
      meshes.push({ geo: uploadGeometry(buildWire([pL[0], y + 0.42, pL[2]], [pR[0], y + 0.42, pR[2]], 0.12, 10, 0.022)), tex: wireTex, model: mat4TRS(0, 0, 0, 0, 0, 0, 1, 1, 1), color: [0.20, 0.16, 0.15, 1] });
      addShadow(x, z, 2.5, 0.9, 0.62, rotY);
    }

    addChevalDeFrise(-2.6, -4.4, 0.10);
    addChevalDeFrise(2.4, -4.5, -0.12);
    addChevalDeFrise(-8.8, -4.8, 0.24);
    addChevalDeFrise(8.9, -4.9, -0.22);

    // --- 4. CARRO ARMATO PESANTE ATTIVO 3D (destra, torretta rotante + sparo periodico!) ---
    const tankX = 6.2, tankZ = -9.6, tankY = groundHeight(tankX, tankZ);
    const tankBaseRot = -0.46; // Rivolto verso sinistra-avanti
    const hullGeo = uploadGeometry(buildBox(4.3, 1.02, 2.35, [1.8, 0.9]));
    const glacisGeo = uploadGeometry(buildBox(1.25, 0.78, 2.18, [0.9, 0.7]));
    const trackGeo = uploadGeometry(buildBox(4.55, 0.74, 0.54, [2.4, 0.6]));
    const turretGeo = uploadGeometry(buildBox(2.05, 0.76, 1.65, [1.0, 0.7]));
    const mantletGeo = uploadGeometry(buildBox(0.45, 0.48, 0.92, [0.5, 0.5]));
    const cannonBarrelGeo = uploadGeometry(buildBox(2.95, 0.18, 0.18, [1.4, 0.3]));
    const cupolaGeo = uploadGeometry(buildBox(0.62, 0.26, 0.62, [0.5, 0.4]));

    function tankLocal(lx, ly, lz, rx = 0, ry = 0, rz = 0, ox = 0, oz = 0) {
      const ca = Math.cos(tankBaseRot), sa = Math.sin(tankBaseRot);
      const wx = tankX + ox + lx * ca + lz * sa;
      const wz = tankZ + oz - lx * sa + lz * ca;
      return mat4TRS(wx, tankY + ly, wz, rx, tankBaseRot + ry, rz, 1, 1, 1);
    }

    const tankHullMesh = { geo: hullGeo, tex: tankTex, normalTex: tankNrm, normalStrength: 1.5, model: tankLocal(0, 0.98, 0), color: [0.84, 0.86, 0.82, 1], specPower: 14 };
    const tankGlacisMesh = { geo: glacisGeo, tex: tankTex, normalTex: tankNrm, normalStrength: 1.5, model: tankLocal(-2.05, 0.88, 0, 0, 0, 0.48), color: [0.80, 0.82, 0.78, 1], specPower: 14 };
    const tankTrackL = { geo: trackGeo, tex: darkMetalTex, model: tankLocal(0, 0.38, 1.15), color: [0.35, 0.33, 0.32, 1] };
    const tankTrackR = { geo: trackGeo, tex: darkMetalTex, model: tankLocal(0, 0.38, -1.15), color: [0.30, 0.29, 0.28, 1] };
    const tankTurretMesh = { geo: turretGeo, tex: tankTex, normalTex: tankNrm, normalStrength: 1.55, model: tankLocal(-0.15, 1.82, 0), color: [0.88, 0.90, 0.85, 1], specPower: 16 };
    const tankCupolaMesh = { geo: cupolaGeo, tex: tankTex, normalTex: tankNrm, normalStrength: 1.3, model: tankLocal(0.25, 2.30, -0.22), color: [0.78, 0.80, 0.76, 1] };
    const tankMantletMesh = { geo: mantletGeo, tex: tankTex, normalTex: tankNrm, normalStrength: 1.4, model: tankLocal(-1.25, 1.80, 0), color: [0.76, 0.78, 0.74, 1] };
    const tankBarrelMesh = { geo: cannonBarrelGeo, tex: darkMetalTex, model: tankLocal(-2.75, 1.84, 0), color: [0.46, 0.48, 0.46, 1], specPower: 22 };
    meshes.push(tankHullMesh, tankGlacisMesh, tankTrackL, tankTrackR, tankTurretMesh, tankCupolaMesh, tankMantletMesh, tankBarrelMesh);
    addShadow(tankX, tankZ, 5.4, 3.2, 0.82, tankBaseRot);

    // Muzzle flash sprite del carro armato (nascosto finché non spara)
    const flashQuad = uploadGeometry(buildQuad(1, 1, false));
    const tankMuzzleMesh = {
      geo: flashQuad,
      tex: explosionTex,
      model: mat4TRS(tankX, tankY + 1.85, tankZ, 0, 0, 0, 0.001, 0.001, 1),
      color: [1.0, 0.88, 0.55, 0],
      emissive: [2.2, 1.1, 0.3],
      blend: true
    };
    meshes.push(tankMuzzleMesh);

    // --- 5. RELITTO DI CARRO IN FIAMME (sinistra-fondo) + BUNKER DI CEMENTO ARMATO ---
    const wreckX = -7.8, wreckZ = -10.8, wreckY = groundHeight(wreckX, wreckZ);
    meshes.push({
      geo: hullGeo,
      tex: tankTex,
      normalTex: tankNrm,
      normalStrength: 1.5,
      model: mat4TRS(wreckX, wreckY + 0.72, wreckZ, 0.14, 0.52, -0.18, 0.92, 0.92, 0.92),
      color: [0.42, 0.38, 0.36, 1],
      emissive: [0.16, 0.04, 0.01]
    });
    meshes.push({
      geo: turretGeo,
      tex: tankTex,
      normalTex: tankNrm,
      normalStrength: 1.5,
      model: mat4TRS(wreckX + 0.5, wreckY + 1.38, wreckZ + 0.3, -0.22, 1.15, 0.25, 0.88, 0.88, 0.88),
      color: [0.36, 0.33, 0.32, 1],
      emissive: [0.20, 0.05, 0.01]
    });
    addShadow(wreckX, wreckZ, 4.8, 3.0, 0.82, 0.52);

    // Fiamme pixelate sul relitto del carro
    for (let i = 0; i < 8; i++) {
      fireSprites.push({
        x: wreckX + (rand() - 0.5) * 1.9,
        y: wreckY + 1.05 + rand() * 0.65,
        z: wreckZ + 0.25 + (rand() - 0.5) * 0.7,
        w: 1.05 + rand() * 0.75,
        h: 1.45 + rand() * 0.95,
        fps: 11 + rand() * 5,
        phase: rand() * 12,
        flip: rand() > 0.5,
        alpha: 0.92
      });
    }

    // Bunker di cemento armato sfondato (centro-sinistra arretrato)
    const bnkX = -2.2, bnkZ = -13.2, bnkY = groundHeight(bnkX, bnkZ);
    const bnkRot = 0.14;
    const bnkBodyGeo = uploadGeometry(buildBox(4.8, 2.35, 3.2, [1.6, 1.0]));
    const bnkRoofGeo = uploadGeometry(buildBox(5.3, 0.45, 3.65, [1.8, 1.2]));
    const bnkSlitGeo = uploadGeometry(buildBox(2.4, 0.34, 0.12, [1, 1]));
    meshes.push({
      geo: bnkBodyGeo,
      tex: concreteTex,
      normalTex: concreteNrm,
      normalStrength: 1.5,
      model: mat4TRS(bnkX, bnkY + 1.08, bnkZ, 0, bnkRot, 0, 1, 1, 1),
      color: [0.76, 0.74, 0.72, 1]
    });
    meshes.push({
      geo: bnkRoofGeo,
      tex: concreteTex,
      normalTex: concreteNrm,
      normalStrength: 1.5,
      model: mat4TRS(bnkX, bnkY + 2.38, bnkZ, 0.03, bnkRot, -0.02, 1, 1, 1),
      color: [0.68, 0.66, 0.64, 1]
    });
    // Feritoia illuminata dall'interno del bunker
    const bunkerSlitMesh = {
      geo: bnkSlitGeo,
      tex: slitGlowTex,
      model: mat4TRS(bnkX + Math.sin(bnkRot) * 1.62, bnkY + 1.48, bnkZ + Math.cos(bnkRot) * 1.62, 0, bnkRot, 0, 1, 1, 1),
      color: [1.0, 0.66, 0.24, 1],
      emissive: [1.4, 0.72, 0.18]
    };
    meshes.push(bunkerSlitMesh);
    addShadow(bnkX, bnkZ, 5.6, 3.8, 0.80, bnkRot);

    // Stendardi militari strappati che sventolano nel vento
    const bannerQuad = uploadGeometry(buildQuad(1.35, 2.75, true));
    for (const bn of [
      { x: bnkX + 2.55, z: bnkZ + 0.8, s: 1.05, ry: 0.12 },
      { x: -11.2, z: -12.6, s: 1.15, ry: 0.25 },
      { x: 11.4, z: -14.2, s: 1.08, ry: -0.20 }
    ]) {
      meshes.push({
        geo: bannerQuad,
        tex: bannerTex,
        model: mat4TRS(bn.x, groundHeight(bn.x, bn.z) + 0.1, bn.z, 0, bn.ry, 0, bn.s, bn.s, 1),
        color: [0.88, 0.82, 0.78, 1],
        alphaCutoff: 0.35,
        wind: 0.28
      });
    }

    // Lampione piegato dai bombardamenti sul lato destro
    const poleGeo = uploadGeometry(buildBox(0.11, 4.1, 0.11, [0.4, 2.0]));
    meshes.push({
      geo: poleGeo,
      tex: darkMetalTex,
      model: mat4TRS(8.2, groundHeight(8.2, -5.8) + 1.9, -5.8, 0.12, -0.2, 0.24, 1, 1, 1),
      color: [0.28, 0.29, 0.32, 1]
    });

    // --- 6. SKYLINE MACERIE EUROPEE + FARI ANTIAEREI + ESPLOSIONI + PALLONI FRENATI + AEREI ---
    const skylineQuad = uploadGeometry(buildQuad(56, 13.5, true, 2));
    meshes.push({
      geo: skylineQuad,
      tex: ruinsTex,
      model: mat4TRS(0, 1.4, -26.5, 0, 0, 0, 1, 1, 1),
      color: [0.92, 0.86, 0.84, 1],
      emissive: [0.14, 0.05, 0.02],
      alphaCutoff: 0.35
    });

    // 3 Fari antiaerei (searchlights) che spazzano il cielo in diagonale
    const beamQuad = uploadGeometry(buildQuad(3.6, 22.0, true));
    const searchlights = [
      { x: -11.5, z: -22.5, baseAng: -0.34, amp: 0.38, speed: 0.36, phase: 0.4 },
      { x: 1.5,   z: -24.0, baseAng: 0.18,  amp: 0.44, speed: 0.29, phase: 2.3 },
      { x: 12.8,  z: -21.8, baseAng: 0.36,  amp: 0.34, speed: 0.42, phase: 4.5 }
    ];
    for (const sl of searchlights) {
      sl.mesh = {
        geo: beamQuad,
        tex: searchlightTex,
        model: mat4TRS(sl.x, 1.2, sl.z, 0, 0, sl.baseAng, 1, 1, 1),
        color: [0.76, 0.86, 1.0, 0.42],
        emissive: [0.42, 0.50, 0.65],
        blend: true
      };
      meshes.push(sl.mesh);
    }

    // 3 Zone di esplosioni d'artiglieria intermittenti sull'orizzonte
    const explosions = [
      { x: -10.5, y: 4.2, z: -24.8, period: 5.4, offset: 0.8, scale: 6.2 },
      { x: 0.6,   y: 4.6, z: -25.4, period: 6.8, offset: 3.1, scale: 7.0 },
      { x: 10.8,  y: 4.0, z: -24.6, period: 4.9, offset: 2.0, scale: 5.8 }
    ];
    for (const ex of explosions) {
      ex.mesh = {
        geo: flashQuad,
        tex: explosionTex,
        model: mat4TRS(ex.x, ex.y, ex.z, 0, 0, 0, 0.01, 0.01, 1),
        color: [1.0, 0.72, 0.34, 0],
        emissive: [2.4, 1.15, 0.28],
        blend: true
      };
      meshes.push(ex.mesh);
    }

    // 3 Palloni frenati (barrage balloons) sospesi tra le nuvole di fumo
    const balloonQuad = uploadGeometry(buildQuad(3.6, 2.25, false));
    const balloons = [
      { x: -9.8, y: 11.2, z: -24.5, s: 1.05, phase: 0.3 },
      { x: 3.6,  y: 12.6, z: -26.0, s: 0.90, phase: 2.1 },
      { x: 12.4, y: 10.5, z: -23.5, s: 1.12, phase: 4.4 }
    ];
    for (const bl of balloons) {
      bl.mesh = {
        geo: balloonQuad,
        tex: balloonTex,
        model: mat4TRS(bl.x, bl.y, bl.z, 0, 0, 0, bl.s, bl.s, 1),
        color: [0.85, 0.80, 0.78, 1],
        alphaCutoff: 0.32
      };
      meshes.push(bl.mesh);
    }

    // Squadriglia di 3 aerei da bombardamento in formazione lontana
    const planeQuad = uploadGeometry(buildQuad(2.4, 1.2, false));
    const planes = [
      { ox: 0,    oy: 0,    z: -24.2, s: 0.95 },
      { ox: -2.8, oy: 0.85, z: -24.8, s: 0.82 },
      { ox: -2.5, oy: -0.7, z: -23.8, s: 0.88 }
    ];
    for (const pl of planes) {
      pl.mesh = {
        geo: planeQuad,
        tex: planeTex,
        model: mat4TRS(-24 + pl.ox, 11.5 + pl.oy, pl.z, 0, 0, 0, pl.s, pl.s, 1),
        color: [0.75, 0.72, 0.74, 1],
        alphaCutoff: 0.35
      };
      meshes.push(pl.mesh);
    }

    // --- 7. PRIMO PIANO (Foreground parallasse veloce: filo spinato + elmetto) ---
    const fgWireQuad = uploadGeometry(buildQuad(4.8, 1.85, true, 1.5));
    meshes.push({
      geo: fgWireQuad,
      tex: barbedFgTex,
      model: mat4TRS(-5.3, -0.35, 3.15, 0, 0.14, 0.04, 1, 1, 1),
      color: [0.22, 0.19, 0.18, 0.96],
      blend: true
    });
    meshes.push({
      geo: fgWireQuad,
      tex: barbedFgTex,
      model: mat4TRS(5.4, -0.38, 3.2, 0, -0.16, -0.05, 1, 1, 1),
      color: [0.22, 0.19, 0.18, 0.96],
      blend: true
    });
    const helmetQuad = uploadGeometry(buildQuad(0.76, 0.76, true));
    meshes.push({
      geo: helmetQuad,
      tex: helmetTex,
      model: mat4TRS(-3.85, -0.06, 2.75, 0, 0.18, -0.12, 1, 1, 1),
      color: [0.52, 0.54, 0.52, 1],
      alphaCutoff: 0.35
    });

    // --- 8. Particelle 3D: fumo nero dal carro/cratere, braci, cenere in primo piano, foschia ---
    const particles = [];

    // Colonna di fumo nero denso dal relitto in fiamme
    for (let i = 0; i < 34; i++) {
      const life = 3.2 + rand() * 2.4;
      const age = rand() * life;
      particles.push({
        type: 'wreckSmoke',
        kind: 2,
        x: wreckX + (rand() - 0.5) * 1.4,
        y: wreckY + 1.5 + age * 1.15,
        z: wreckZ,
        vx: 0.45 + rand() * 0.4,
        vy: 0.95 + rand() * 0.55,
        vz: (rand() - 0.5) * 0.25,
        age, life,
        baseSize: 0.95 + rand() * 0.65,
        size: 1.2,
        r: 0.12, g: 0.11, b: 0.12, a: 0.42,
        phase: rand() * 6.28
      });
    }

    // Fumo leggero dal cratere d'obice e dal barile
    for (let i = 0; i < 16; i++) {
      const isDrum = i < 8;
      const ox = isDrum ? drumX : -0.85;
      const oy = isDrum ? drumY + 1.3 : 0.18;
      const oz = isDrum ? drumZ : -1.35;
      const life = 2.4 + rand() * 1.8;
      const age = rand() * life;
      particles.push({
        type: 'ventSmoke',
        ox, oy, oz,
        kind: 2,
        x: ox + age * 0.25,
        y: oy + age * 0.65,
        z: oz,
        vx: 0.22 + rand() * 0.24,
        vy: 0.52 + rand() * 0.32,
        vz: 0,
        age, life,
        baseSize: isDrum ? 0.34 : 0.46,
        size: 0.4,
        r: 0.18, g: 0.16, b: 0.17, a: 0.26,
        phase: rand() * 6.28
      });
    }

    // Scintille/braci dal relitto e dal barile
    for (let i = 0; i < 75; i++) {
      const isDrum = i < 24;
      const ox = isDrum ? drumX : wreckX;
      const oy = isDrum ? drumY + 1.0 : wreckY + 1.4;
      const oz = isDrum ? drumZ : wreckZ;
      const life = 1.6 + rand() * 2.2;
      const age = rand() * life;
      particles.push({
        type: 'ember',
        ox, oy, oz,
        kind: 0,
        x: ox + (rand() - 0.5) * 1.2,
        y: oy + age * 1.2,
        z: oz + (rand() - 0.5) * 0.8,
        vx: 0.45 + (rand() - 0.3) * 0.8,
        vy: 0.9 + rand() * 1.1,
        vz: (rand() - 0.5) * 0.35,
        age, life,
        baseSize: 0.025 + rand() * 0.028,
        size: 0.03,
        r: 1.0, g: 0.55, b: 0.12, a: 0.9,
        phase: rand() * 6.28
      });
    }

    // Cenere e faville in primo piano (davanti ai combattenti, z > 0)
    for (let i = 0; i < 58; i++) {
      const isAsh = i % 2 === 0;
      particles.push({
        type: 'fgAsh',
        isAsh,
        kind: 0,
        x: (rand() - 0.5) * 17,
        y: rand() * 4.8,
        z: 0.35 + rand() * 3.6,
        vx: (isAsh ? 0.55 : 0.85) + rand() * 0.65,
        vy: isAsh ? (-0.22 - rand() * 0.25) : (0.25 + rand() * 0.45),
        vz: (rand() - 0.5) * 0.18,
        age: rand() * 5,
        life: 3.0 + rand() * 4.0,
        size: isAsh ? (0.022 + rand() * 0.024) : (0.014 + rand() * 0.018),
        r: isAsh ? 0.62 : 1.0,
        g: isAsh ? 0.58 : (0.55 + rand() * 0.35),
        b: isAsh ? 0.56 : 0.14,
        a: isAsh ? 0.58 : 0.92,
        phase: rand() * 6.28
      });
    }

    // Foschia di fumo di guerra rasoterra
    for (let i = 0; i < 22; i++) {
      particles.push({
        type: 'mist',
        kind: 2,
        x: (rand() - 0.5) * 28,
        y: 0.65 + rand() * 1.2,
        z: -4.2 - rand() * 16.0,
        vx: 0.36 + rand() * 0.34,
        vy: 0, vz: 0,
        age: rand() * 10, life: 12,
        size: 3.2 + rand() * 3.5,
        r: 0.36, g: 0.32, b: 0.31, a: 0.15 + rand() * 0.08,
        phase: rand() * 6.28
      });
    }

    // --- 9. Luci dinamiche (max 6) ---
    const wreckFireLight = { pos: [wreckX, wreckY + 2.4, wreckZ + 1.2], col: [2.4, 0.95, 0.24], radius: 13.5 };
    const drumFireLight  = { pos: [drumX, drumY + 1.5, drumZ + 0.5], col: [1.85, 0.78, 0.20], radius: 7.5 };
    const bunkerLight    = { pos: [bnkX, bnkY + 1.5, bnkZ + 2.0], col: [1.35, 0.74, 0.24], radius: 7.2 };
    const tankCannonLight = { pos: [tankX - 3.5, tankY + 2.0, tankZ + 1.0], col: [0, 0, 0], radius: 16.0 };
    const horizonBlastLight = { pos: [0, 5.5, -18.0], col: [0, 0, 0], radius: 28.0 };
    const lights = [wreckFireLight, drumFireLight, bunkerLight, tankCannonLight, horizonBlastLight];

    return {
      id: 'warfront-dusk',
      name: 'Fronte di Guerra · Crepuscolo',
      character: 'Nazy',
      // Cielo plumbeo al crepuscolo di guerra, illuminato dal basso dagli incendi
      skyTop: [0.048, 0.058, 0.086],
      skyMid: [0.115, 0.095, 0.105],
      skyHorizon: [0.275, 0.145, 0.095],
      fireGlow: [1.0, 0.44, 0.12],
      moonDir: [-0.32, 0.76, -0.56],
      moonColor: [0.36, 0.42, 0.54],
      ambientSky: [0.18, 0.20, 0.26],
      ambientGround: [0.12, 0.09, 0.08],
      fogColor: [0.115, 0.092, 0.088],
      fogDensity: 0.028,
      mistHeight: 2.4,
      mistDensity: 0.36,
      // Profilo luce studiato per far staccare bene sia Nazy (divisa scura) sia KKK/Slave
      fighterLight: {
        ambient: [0.54, 0.54, 0.60],
        contrast: 1.22,
        fireScale: 0.48,
        moonColor: [0.46, 0.54, 0.70]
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
        // 1. Flicker luci fuoco relitto, barile e feritoia bunker
        const wfFlick = 0.85 + 0.15 * Math.sin(time * 10.2) * Math.cos(time * 4.7);
        wreckFireLight.col[0] = 2.55 * wfFlick;
        wreckFireLight.col[1] = 1.02 * wfFlick;
        wreckFireLight.col[2] = 0.24 * wfFlick;

        const dfFlick = 0.86 + 0.14 * Math.sin(time * 13.1 + 1.4);
        drumFireLight.col[0] = 1.85 * dfFlick;
        drumFireLight.col[1] = 0.82 * dfFlick;
        drumFireLight.col[2] = 0.22 * dfFlick;

        const bkFlick = 0.88 + 0.12 * Math.sin(time * 7.8 + 0.6);
        bunkerLight.col[0] = 1.35 * bkFlick;
        bunkerLight.col[1] = 0.72 * bkFlick;
        bunkerLight.col[2] = 0.22 * bkFlick;

        // 2. Carro armato attivo: rotazione lenta torretta + sparo periodico ogni 7.5s con rinculo!
        const turretYaw = Math.sin(time * 0.42) * 0.22;
        const shotCycle = (time + 2.2) % 7.5;
        const recoil = shotCycle < 0.42 ? Math.sin((shotCycle / 0.42) * Math.PI) * 0.36 : 0;
        const flashAmt = shotCycle < 0.22 ? Math.pow(1 - shotCycle / 0.22, 1.5) : 0;

        const totalYaw = tankBaseRot + turretYaw;
        const ca = Math.cos(totalYaw), sa = Math.sin(totalYaw);
        tankTurretMesh.model = mat4TRS(tankX - 0.12 * Math.cos(tankBaseRot), tankY + 1.82, tankZ + 0.12 * Math.sin(tankBaseRot), 0, totalYaw, 0, 1, 1, 1);
        tankCupolaMesh.model = mat4TRS(tankX + 0.25 * ca - 0.22 * sa, tankY + 2.30, tankZ - 0.25 * sa - 0.22 * ca, 0, totalYaw, 0, 1, 1, 1);
        tankMantletMesh.model = mat4TRS(tankX - 1.20 * ca, tankY + 1.80, tankZ + 1.20 * sa, 0, totalYaw, 0, 1, 1, 1);
        const barrelDist = 2.65 - recoil;
        tankBarrelMesh.model = mat4TRS(tankX - barrelDist * ca, tankY + 1.84, tankZ + barrelDist * sa, 0, totalYaw, 0, 1, 1, 1);

        const muzzleX = tankX - 4.25 * ca;
        const muzzleZ = tankZ + 4.25 * sa;
        if (flashAmt > 0.01) {
          const ms = 1.6 + (1 - flashAmt) * 2.2;
          tankMuzzleMesh.model = mat4TRS(muzzleX, tankY + 1.92, muzzleZ, 0, 0, time * 8, ms, ms, 1);
          tankMuzzleMesh.color[3] = flashAmt * 0.95;
          tankCannonLight.pos[0] = muzzleX;
          tankCannonLight.pos[1] = tankY + 2.0;
          tankCannonLight.pos[2] = muzzleZ + 0.6;
          tankCannonLight.col[0] = 4.2 * flashAmt;
          tankCannonLight.col[1] = 2.4 * flashAmt;
          tankCannonLight.col[2] = 0.75 * flashAmt;
        } else {
          tankMuzzleMesh.color[3] = 0;
          tankCannonLight.col[0] = tankCannonLight.col[1] = tankCannonLight.col[2] = 0;
        }

        // 3. Fari antiaerei che spazzano lentamente il cielo
        for (const sl of searchlights) {
          const ang = sl.baseAng + Math.sin(time * sl.speed + sl.phase) * sl.amp;
          sl.mesh.model = mat4TRS(sl.x, 1.2, sl.z, 0, 0, ang, 1, 1, 1);
        }

        // 4. Esplosioni d'artiglieria sull'orizzonte + lampo arancione sincronizzato
        let peakBlast = 0, blastX = 0;
        for (const ex of explosions) {
          const cyc = (time + ex.offset) % ex.period;
          if (cyc < 0.85) {
            const p = cyc / 0.85;
            const env = p < 0.18 ? (p / 0.18) : Math.pow(1 - (p - 0.18) / 0.82, 1.6);
            const sc = ex.scale * (0.45 + p * 0.85);
            ex.mesh.model = mat4TRS(ex.x, ex.y + p * 1.1, ex.z, 0, 0, 0, sc, sc * 0.85, 1);
            ex.mesh.color[3] = env * 0.92;
            if (env > peakBlast) { peakBlast = env; blastX = ex.x; }
          } else {
            ex.mesh.color[3] = 0;
          }
        }
        horizonBlastLight.pos[0] = blastX * 0.5;
        horizonBlastLight.col[0] = 3.2 * peakBlast;
        horizonBlastLight.col[1] = 1.45 * peakBlast;
        horizonBlastLight.col[2] = 0.42 * peakBlast;

        // 5. Palloni frenati che ondeggiano leggermente nel vento
        for (const bl of balloons) {
          const bob = Math.sin(time * 0.55 + bl.phase) * 0.28;
          const sway = Math.sin(time * 0.35 + bl.phase) * 0.05;
          bl.mesh.model = mat4TRS(bl.x + Math.cos(time * 0.25 + bl.phase) * 0.22, bl.y + bob, bl.z, 0, 0, sway, bl.s, bl.s, 1);
        }

        // 6. Squadriglia aerea che attraversa lentamente il cielo in loop
        const flightX = ((time * 1.45) % 62) - 31;
        for (let i = 0; i < planes.length; i++) {
          const pl = planes[i];
          const py = 11.4 + pl.oy + Math.sin(time * 0.9 + i) * 0.14;
          pl.mesh.model = mat4TRS(flightX + pl.ox, py, pl.z, 0, 0, -0.04, pl.s, pl.s, 1);
        }

        // 7. Aggiornamento particelle
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.age += dt;

          if (p.type === 'mist') {
            p.x += p.vx * dt;
            if (p.x > 16) p.x = -16;
            p.size = 3.2 + Math.sin(time * 0.4 + p.phase) * 0.5;
            continue;
          }

          if (p.type === 'fgAsh') {
            p.x += (p.vx + Math.sin(time * 1.7 + p.phase) * 0.35) * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            if (p.age >= p.life || p.x > 9.5 || p.y < -0.3 || p.y > 5.2) {
              p.age = 0;
              p.x = -9.5 + rand() * 14;
              p.y = p.isAsh ? (3.2 + rand() * 2.0) : (-0.1 + rand() * 1.4);
              p.z = 0.35 + rand() * 3.6;
            }
            p.a = Math.sin((p.age / p.life) * Math.PI) * (p.isAsh ? 0.60 : 0.95);
            continue;
          }

          if (p.type === 'wreckSmoke') {
            if (p.age >= p.life) {
              p.age = 0;
              p.x = wreckX + (rand() - 0.5) * 1.4;
              p.y = wreckY + 1.4;
              p.z = wreckZ + (rand() - 0.5) * 0.6;
            }
            const t = p.age / p.life;
            p.x += (p.vx + Math.sin(time * 1.8 + p.phase) * 0.25) * dt;
            p.y += p.vy * dt;
            p.size = p.baseSize * (0.75 + t * 2.3);
            const warm = Math.max(0, 1 - t * 2.6);
            p.r = 0.09 + warm * 0.28;
            p.g = 0.09 + warm * 0.10;
            p.b = 0.10;
            p.a = Math.sin(t * Math.PI) * 0.42;
            continue;
          }

          if (p.type === 'ventSmoke') {
            if (p.age >= p.life) {
              p.age = 0;
              p.x = p.ox; p.y = p.oy; p.z = p.oz;
            }
            const t = p.age / p.life;
            p.x += (p.vx + Math.sin(time * 2.2 + p.phase) * 0.14) * dt;
            p.y += p.vy * dt;
            p.size = p.baseSize * (0.7 + t * 2.2);
            p.a = Math.sin(t * Math.PI) * 0.28;
            continue;
          }

          if (p.type === 'ember') {
            if (p.age >= p.life) {
              p.age = 0;
              p.x = p.ox + (rand() - 0.5) * 1.0;
              p.y = p.oy;
              p.z = p.oz + (rand() - 0.5) * 0.6;
            }
            const t = p.age / p.life;
            p.x += (p.vx + Math.sin(time * 5.2 + p.phase) * 0.65) * dt;
            p.y += p.vy * (1 - t * 0.35) * dt;
            p.z += p.vz * dt;
            p.size = p.baseSize * (1 - t * 0.55);
            p.r = 1.0;
            p.g = Math.max(0.18, 0.92 - t * 0.72);
            p.b = Math.max(0.02, 0.48 - t * 0.55);
            p.a = Math.sin(t * Math.PI) * (0.72 + 0.28 * Math.sin(time * 16 + p.phase));
          }
        }
      }
    };
  }

  root.Stages = root.Stages || {};
  root.Stages.warfrontDusk = createWarfrontDuskStage;
})(typeof globalThis !== 'undefined' ? globalThis : this);
