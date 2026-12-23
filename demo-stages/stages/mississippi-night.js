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

  function createMississippiNightStage(engine) {
    const { buildBox, buildPlane, buildQuad, buildWire, mat4TRS, uploadGeometry, loadTexture } = engine;
    const rand = mulberry32(2026);

    // --- Caricamento texture PNG reali + normal map da demo-stages/assets/ ---
    const dirtTex = loadTexture('assets/ground_mud.png', { repeat: true, fallback: [54, 36, 26, 255] });
    const dirtNrm = loadTexture('assets/ground_mud_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const woodTex = loadTexture('assets/wood_weathered.png', { repeat: true, fallback: [76, 58, 44, 255] });
    const woodNrm = loadTexture('assets/wood_weathered_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const charredTex = loadTexture('assets/wood_charred.png', { repeat: true, fallback: [32, 22, 18, 255] });
    const charredNrm = loadTexture('assets/wood_charred_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const tinTex = loadTexture('assets/roof_tin.png', { repeat: true, fallback: [90, 74, 62, 255] });
    const tinNrm = loadTexture('assets/roof_tin_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    const fireTex = loadTexture('assets/fire_spritesheet.png', { repeat: false, nearest: true, fallback: [0, 0, 0, 0] });
    const treelineTex = loadTexture('assets/cypress_trees.png', { repeat: true, nearest: false, fallback: [12, 16, 22, 0] });
    const grassTex = loadTexture('assets/field_grass.png', { repeat: false, nearest: false, fallback: [40, 44, 24, 0] });
    const wheelTex = loadTexture('assets/wagon_wheel.png', { repeat: false, nearest: false, fallback: [70, 50, 35, 0] });

    const neutralFloorTex = makeNeutralFloorTexture(engine);
    const darkInteriorTex = engine.createSolidTexture(10, 8, 9, 255);
    const wireTex = engine.createSolidTexture(24, 26, 32, 255);

    const meshes = [];
    const neutralMeshes = [];
    const fireSprites = [];

    // --- 1. Terreno fangoso del Mississippi (solchi + pendio sullo sfondo + pozzanghere) ---
    function groundHeight(x, z) {
      if (z > -3.4) return 0;
      const t = Math.min(1, (-z - 3.4) / 14);
      const hill = Math.sin(x * 0.14 + 0.5) * 0.65 + Math.cos(x * 0.08 - z * 0.09) * 0.45;
      return (t * t) * (1.2 + hill);
    }

    const terrainGeo = uploadGeometry(buildPlane(68, 56, 48, 36, [22, 18], groundHeight));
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

    // --- 2. Croci in fiamme dettagliate (travi carbonizzate + staffe + fasciature + sprite fuoco pixelati) ---
    const crossSources = [];
    const postGeo = uploadGeometry(buildBox(0.34, 1, 0.30, [0.45, 0.35]));
    const beamGeo = uploadGeometry(buildBox(1, 0.30, 0.26, [0.35, 0.45]));
    const collarGeo = uploadGeometry(buildBox(0.46, 0.44, 0.36, [0.6, 0.6]));
    const braceGeo = uploadGeometry(buildBox(0.16, 1.05, 0.14, [0.6, 0.6]));
    const logGeo = uploadGeometry(buildBox(0.95, 0.18, 0.18, [0.5, 0.5]));

    function addBurningCross(x, z, scale, rotY, tiltZ, isHero) {
      const y = groundHeight(x, z) - 0.06;
      const h = 4.75 * scale;
      const armW = 2.75 * scale;
      const armY = y + h * 0.72;
      const emissive = isHero ? [0.22, 0.06, 0.01] : [0.16, 0.04, 0.01];

      // Palo verticale carbonizzato
      meshes.push({
        geo: postGeo,
        tex: charredTex,
        normalTex: charredNrm,
        normalStrength: 1.6,
        model: mat4TRS(x, y + h / 2, z, 0, rotY, tiltZ, scale, h, scale),
        color: [0.95, 0.88, 0.82, 1],
        emissive,
        emberGlow: isHero ? 1.25 : 0.95
      });

      // Traversa orizzontale
      meshes.push({
        geo: beamGeo,
        tex: charredTex,
        normalTex: charredNrm,
        normalStrength: 1.6,
        model: mat4TRS(x, armY, z + 0.05 * scale, 0, rotY, tiltZ, armW, scale, scale),
        color: [0.95, 0.88, 0.82, 1],
        emissive,
        emberGlow: isHero ? 1.25 : 0.95
      });

      // Giunto / fasciatura rinforzata all'incrocio
      meshes.push({
        geo: collarGeo,
        tex: charredTex,
        normalTex: charredNrm,
        normalStrength: 1.5,
        model: mat4TRS(x, armY, z + 0.02 * scale, 0, rotY, tiltZ + 0.08, scale, scale, scale),
        color: [0.85, 0.72, 0.62, 1],
        emberGlow: 1.4
      });

      // Puntelli diagonali alla base + fascina di legna bruciata
      meshes.push({
        geo: braceGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.3,
        model: mat4TRS(x - 0.42 * scale, y + 0.42 * scale, z, 0, rotY, -0.58, scale, scale, scale),
        color: [0.74, 0.65, 0.58, 1]
      });
      meshes.push({
        geo: braceGeo,
        tex: woodTex,
        normalTex: woodNrm,
        normalStrength: 1.3,
        model: mat4TRS(x + 0.42 * scale, y + 0.42 * scale, z, 0, rotY, 0.58, scale, scale, scale),
        color: [0.74, 0.65, 0.58, 1]
      });
      for (let l = 0; l < 3; l++) {
        meshes.push({
          geo: logGeo,
          tex: charredTex,
          normalTex: charredNrm,
          normalStrength: 1.4,
          model: mat4TRS(x + (l - 1) * 0.34 * scale, y + 0.1 * scale, z + (l === 1 ? 0.25 : -0.1) * scale, 0.1, rotY + l * 0.9, 0.08 * (l - 1), scale, scale, scale),
          color: [0.85, 0.78, 0.72, 1],
          emberGlow: 0.9
        });
      }

      // Sprite fiamme PIXELATE realistiche ancorati lungo tutta la struttura della croce
      const addFlame = (fx, fy, fz, fw, fh, alpha = 0.96) => {
        fireSprites.push({
          x: fx, y: fy, z: fz,
          w: fw * scale, h: fh * scale,
          fps: 13 + rand() * 7,
          phase: rand() * 16,
          flip: rand() > 0.5,
          alpha
        });
      };

      // Lingue di fuoco lungo il palo verticale
      const vSteps = isHero ? 8 : 5;
      for (let i = 0; i < vSteps; i++) {
        const t = i / (vSteps - 1);
        const fy = y + (0.20 + t * 0.78) * h;
        const jitterX = (rand() - 0.5) * 0.26 * scale;
        const sizeW = (0.78 + rand() * 0.42) * (t > 0.85 ? 1.15 : 0.95);
        const sizeH = (1.15 + rand() * 0.65) * (t > 0.85 ? 1.25 : 1.0);
        addFlame(x + jitterX, fy, z + 0.18 * scale, sizeW, sizeH, 0.94);
        if (isHero && i % 2 === 0) {
          addFlame(x - jitterX * 0.8, fy + 0.1 * scale, z - 0.16 * scale, sizeW * 0.9, sizeH * 0.95, 0.82);
        }
      }
      // Lingue di fuoco lungo la traversa orizzontale
      const aSteps = isHero ? 7 : 5;
      for (let i = 0; i < aSteps; i++) {
        const t = (i / (aSteps - 1)) - 0.5;
        const fx = x + t * armW * 0.96;
        const sizeW = 0.72 + rand() * 0.38;
        const sizeH = 1.05 + rand() * 0.65;
        addFlame(fx, armY - 0.08 * scale, z + 0.20 * scale, sizeW, sizeH, 0.95);
      }
      // Fiammata alla base sulla legna
      addFlame(x, y + 0.04 * scale, z + 0.24 * scale, 1.1, 1.05, 0.88);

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

    // --- 6. Ruota di carro nel fango + vecchia cassa di legno sul bordo dell'arena ---
    const wheelQuad = uploadGeometry(buildQuad(1.35, 1.35, true));
    meshes.push({
      geo: wheelQuad,
      tex: wheelTex,
      model: mat4TRS(3.25, -0.14, -3.75, -0.22, -0.35, 0.12, 1, 1, 1),
      color: [0.92, 0.84, 0.76, 1],
      alphaCutoff: 0.35
    });
    const crateGeo = uploadGeometry(buildBox(0.85, 0.62, 0.72, [0.5, 0.5]));
    meshes.push({
      geo: crateGeo,
      tex: woodTex,
      normalTex: woodNrm,
      normalStrength: 1.4,
      model: mat4TRS(-6.8, 0.28, -3.5, 0, 0.34, 0, 1, 1, 1),
      color: [0.78, 0.68, 0.58, 1]
    });

    // --- 7. Doppia fascia di alberi del Mississippi (cipressi & querce con muschio spagnolo) ---
    const treeWallGeo = uploadGeometry(buildQuad(66, 13.5, true));
    meshes.push({
      geo: treeWallGeo,
      tex: treelineTex,
      model: mat4TRS(0, 0.2, -26.0, 0, 0, 0, 1, 1, 1),
      color: [0.72, 0.78, 0.90, 1],
      alphaCutoff: 0.28
    });
    meshes.push({
      geo: treeWallGeo,
      tex: treelineTex,
      model: mat4TRS(7.5, 0.7, -33.5, 0, 0, 0, 1.18, 1.18, 1),
      color: [0.44, 0.50, 0.64, 1],
      alphaCutoff: 0.28
    });

    // --- 8. Ciuffi di erba alta e steli di cotone in filari prospettici ---
    const grassQuad = uploadGeometry(buildQuad(1.35, 1.12, true));
    for (let i = 0; i < 74; i++) {
      const gx = (rand() - 0.5) * 29;
      const gz = -2.6 - rand() * 14.5;
      const gy = groundHeight(gx, gz) - 0.06;
      const sc = 0.62 + rand() * 0.95;
      meshes.push({
        geo: grassQuad,
        tex: grassTex,
        model: mat4TRS(gx, gy, gz, 0, (rand() - 0.5) * 0.55, 0, sc, sc, 1),
        color: [0.88, 0.80, 0.70, 1],
        alphaCutoff: 0.35,
        wind: 0.12 + rand() * 0.08
      });
    }

    // --- 9. Primo piano (z > +2.6) per forte parallasse ---
    const fgGrassQuad = uploadGeometry(buildQuad(2.0, 1.18, true));
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const fx = side * (2.1 + rand() * 8.5);
      const fz = 2.65 + rand() * 1.85;
      meshes.push({
        geo: fgGrassQuad,
        tex: grassTex,
        model: mat4TRS(fx, -0.34, fz, 0, 0, 0, 0.85 + rand() * 0.6, 0.65 + rand() * 0.45, 1),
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
      const smokeCount = c.isHero ? 22 : 12;
      for (let i = 0; i < smokeCount; i++) particles.push(spawnCrossParticle(c, 'smoke', rand, true));
      const emberCount = c.isHero ? 42 : 18;
      for (let i = 0; i < emberCount; i++) particles.push(spawnCrossParticle(c, 'ember', rand, true));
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
      const onArm = rng() < 0.44;
      let px, py;
      if (onArm) {
        px = c.x + (rng() - 0.5) * c.armW * 0.94;
        py = c.armY + (rng() - 0.5) * 0.22 * c.scale;
      } else {
        px = c.x + (rng() - 0.5) * 0.28 * c.scale;
        py = c.y + (0.24 + rng() * 0.76) * c.h;
      }
      const pz = c.z + (rng() - 0.5) * 0.28 * c.scale;
      const life = type === 'smoke' ? (2.4 + rng() * 2.5) : (1.4 + rng() * 2.4);
      const age = initial ? rng() * life : 0;
      const p = {
        type,
        source: c,
        kind: type === 'ember' ? 1 : 2,
        x: px, y: py, z: pz,
        vx: 0.38 + rng() * 0.58,
        vy: type === 'smoke' ? (0.85 + rng() * 0.75) * c.scale : (1.1 + rng() * 1.65),
        vz: (rng() - 0.5) * 0.25,
        age, life,
        baseSize: type === 'smoke' ? (0.85 + rng() * 0.95) * c.scale : (0.032 + rng() * 0.038) * c.scale,
        size: 0.1,
        r: 1, g: 0.65, b: 0.18, a: 1,
        phase: rng() * 6.28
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

    return {
      id: 'mississippi-night',
      name: 'Campo del Mississippi · Notte',
      character: 'KKK',
      skyTop: [0.022, 0.035, 0.072],
      skyMid: [0.052, 0.070, 0.122],
      skyHorizon: [0.135, 0.095, 0.082],
      fireGlow: [1.0, 0.42, 0.10],
      moonDir: [-0.45, 0.72, -0.52],
      moonColor: [0.25, 0.33, 0.48],
      ambientSky: [0.11, 0.15, 0.24],
      ambientGround: [0.08, 0.06, 0.05],
      fogColor: [0.072, 0.066, 0.080],
      fogDensity: 0.032,
      mistHeight: 2.2,
      mistDensity: 0.40,
      meshes,
      neutralMeshes,
      lights,
      particles,
      fireSprites,
      fireTex,
      fireGrid: [8, 2],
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
          p.x += (p.vx + Math.sin(time * 4.5 + p.phase) * (p.type === 'ember' ? 0.55 : 0.22)) * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;

          if (p.type === 'ember') {
            p.size = p.baseSize * (1.0 - t * 0.45);
            p.r = 1.0;
            p.g = Math.max(0.25, 0.85 - t * 0.55);
            p.b = Math.max(0.04, 0.32 - t * 0.28);
            p.a = Math.sin(t * Math.PI);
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
