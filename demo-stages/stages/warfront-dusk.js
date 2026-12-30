/* Stage Nazy: Fronte di Guerra al Crepuscolo — HD-2D 3D con asset pixel-art dettagliati:
 * carro armato attivo con sparo e rinculo, relitto di carro in fiamme, bunker di cemento,
 * cavalli di Frisia, sacchi di sabbia e casse munizioni, skyline di macerie europee,
 * fari antiaerei, esplosioni a fungo sull'orizzonte, palloni frenati, squadriglia aerea,
 * filo spinato ed elmetto in primo piano, braci, cenere e pozzanghere riflettenti. */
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
    const { buildBox, buildPlane, buildQuad, mat4TRS, uploadGeometry, loadTexture } = engine;
    const rand = mulberry32(1944);
    const wf = assetBase + 'warfront/';

    // --- Texture tileable + normal map ---
    const groundTex   = loadTexture(wf + 'ground_warfront.png',     { repeat: true, fallback: [76, 66, 56, 255] });
    const groundNrm   = loadTexture(wf + 'ground_warfront_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });
    const sandbagTex  = loadTexture(wf + 'sandbag_burlap.png',      { repeat: true, fallback: [126, 110, 82, 255] });
    const sandbagNrm  = loadTexture(wf + 'sandbag_burlap_nrm.png',  { repeat: true, fallback: [128, 128, 255, 255] });
    const crateTex    = loadTexture(wf + 'ammo_crate.png',          { repeat: true, fallback: [74, 82, 54, 255] });
    const crateNrm    = loadTexture(wf + 'ammo_crate_nrm.png',      { repeat: true, fallback: [128, 128, 255, 255] });
    const tankArmTex  = loadTexture(wf + 'tank_armor.png',          { repeat: true, fallback: [68, 74, 68, 255] });
    const tankArmNrm  = loadTexture(wf + 'tank_armor_nrm.png',      { repeat: true, fallback: [128, 128, 255, 255] });
    const woodTex     = loadTexture(assetBase + 'wood_weathered.png',     { repeat: true, fallback: [76, 58, 44, 255] });
    const woodNrm     = loadTexture(assetBase + 'wood_weathered_nrm.png', { repeat: true, fallback: [128, 128, 255, 255] });

    // --- Sprite HD-2D dettagliati (pixel art nitida) ---
    const fireTex        = loadTexture(assetBase + 'fire_spritesheet.png', { repeat: false, nearest: true, fallback: [0, 0, 0, 0] });
    const tankHeavyTex   = loadTexture(wf + 'tank_heavy.png',       { repeat: false, nearest: true, fallback: [68, 74, 68, 0] });
    const tankWreckTex   = loadTexture(wf + 'tank_wreck.png',       { repeat: false, nearest: true, fallback: [48, 44, 42, 0] });
    const bunkerTex      = loadTexture(wf + 'bunker_concrete.png',  { repeat: false, nearest: true, fallback: [106, 102, 98, 0] });
    const chevauxTex     = loadTexture(wf + 'chevaux_de_frise.png', { repeat: false, nearest: true, fallback: [80, 62, 46, 0] });
    const sandbagsTex    = loadTexture(wf + 'sandbags_crates.png',  { repeat: false, nearest: true, fallback: [110, 96, 72, 0] });
    const ruinsTex       = loadTexture(wf + 'ruins_skyline.png',    { repeat: true,  nearest: true, fallback: [24, 22, 26, 0] });
    const bannerTex      = loadTexture(wf + 'tattered_banner.png',  { repeat: false, nearest: true, fallback: [120, 28, 26, 0] });
    const craterTex      = loadTexture(wf + 'shell_crater.png',     { repeat: false, nearest: true, fallback: [28, 22, 20, 0] });
    const barbedFgTex    = loadTexture(wf + 'barbed_wire_fg.png',   { repeat: false, nearest: true, fallback: [22, 18, 18, 0] });
    const balloonTex     = loadTexture(wf + 'barrage_balloon.png',  { repeat: false, nearest: true, fallback: [44, 46, 54, 0] });
    const planeTex       = loadTexture(wf + 'warplane.png',         { repeat: false, nearest: true, fallback: [26, 28, 34, 0] });
    const helmetTex      = loadTexture(wf + 'helmet_prop.png',      { repeat: false, nearest: true, fallback: [48, 52, 48, 0] });
    const plumeTex       = loadTexture(wf + 'explosion_plume.png',  { repeat: false, nearest: true, fallback: [255, 130, 36, 0] });
    const flashTex       = loadTexture(wf + 'explosion_flash.png',  { repeat: false, nearest: false, fallback: [255, 160, 48, 0] });

    const neutralFloorTex = makeNeutralFloorTexture(engine);
    const darkMetalTex = engine.createSolidTexture(24, 25, 28, 255);

    const meshes = [];
    const neutralMeshes = [];
    const shadows = [];
    const spriteShadows = [];
    const fireSprites = [];

    // --- 1. Terreno ondulato di trincea/ciottoli fangosi (con pozzanghere riflettenti) ---
    function groundHeight(x, z) {
      if (z > -2.8) return 0;
      const t = Math.min(1, (-z - 2.8) / 15);
      const ridge = Math.sin(x * 0.16 - 0.4) * 0.48 + Math.cos(x * 0.09 + z * 0.08) * 0.30;
      return (t * t) * (0.95 + ridge);
    }

    function groundSlope(x, z) {
      const eps = 0.35;
      return [
        (groundHeight(x + eps, z) - groundHeight(x - eps, z)) / (2 * eps),
        (groundHeight(x, z + eps) - groundHeight(x, z - eps)) / (2 * eps)
      ];
    }

    function addShadow(x, z, sx, sz, alpha = 0.72, rotY = 0) {
      const y = groundHeight(x, z) + 0.022;
      const [hx, hz] = groundSlope(x, z);
      shadows.push({
        model: mat4TRS(x, y, z, Math.atan(hz), rotY, -Math.atan(hx), sx, 1, sz),
        alpha
      });
    }

    function addSpriteShadow(tex, x, z, w, h, { wind = 0, castLen = 0.60, alpha = 0.56, footRatio = 0.04, flipX = false } = {}) {
      spriteShadows.push({
        tex,
        basePos: [x, groundHeight(x, z), z],
        size: [w, h],
        castDir: [0.32, 0.94],
        castLen,
        slope: groundSlope(x, z),
        footRatio,
        wind,
        uvRect: [0, 0, 1, 1],
        flipX,
        alpha
      });
    }

    const terrainGeo = uploadGeometry(buildPlane(72, 58, 48, 36, [18, 15], (x, z) => groundHeight(x, z - 18)));
    meshes.push({
      geo: terrainGeo,
      tex: groundTex,
      normalTex: groundNrm,
      normalStrength: 0.92,
      model: mat4TRS(0, 0, -18, 0, 0, 0, 1, 1, 1),
      color: [0.96, 0.92, 0.88, 1],
      puddles: 0.67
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
      { x: -4.5, z: 0.72, ry: 0.06 },
      { x: -2.1, z: 0.62, ry: -0.04 },
      { x: 2.3,  z: 0.58, ry: 0.05 },
      { x: 4.8,  z: 0.74, ry: -0.07 }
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

    // Cratere d'obice dipinto sul terreno (shell_crater.png)
    const craterGeo = uploadGeometry(buildPlane(2.8, 2.3, 1, 1, [1, 1]));
    meshes.push({
      geo: craterGeo,
      tex: craterTex,
      model: mat4TRS(-0.85, 0.026, -1.35, 0, 0.22, 0, 1, 1, 1),
      color: [0.96, 0.92, 0.88, 1],
      alphaCutoff: 0.30
    });

    // Quad unitario (ancorato in basso) e aspetto standard 16:9 (1376/768 = 1.7917)
    const unitQuad = uploadGeometry(buildQuad(1, 1, true));
    const centerQuad = uploadGeometry(buildQuad(1, 1, false));
    const A169 = 1376 / 768;

    // --- 2. Postazioni 3D di sacchi di sabbia, casse munizioni e barile (perfettamente in piano sul terreno!) ---
    const sbWallGeo = uploadGeometry(buildBox(2.45, 0.78, 0.72, [1.1, 0.75]));
    const sbTopGeo  = uploadGeometry(buildBox(1.95, 0.36, 0.56, [0.9, 0.45]));
    const sbWingGeo = uploadGeometry(buildBox(0.70, 0.72, 1.35, [0.65, 0.72]));
    const crateGeo  = uploadGeometry(buildBox(0.92, 0.58, 0.68, [1, 1]));
    const barrelGeo = uploadGeometry(buildBox(0.56, 0.96, 0.56, [0.85, 1.0]));

    function addFortification3D(x, z, rotY, mirror = false) {
      const y = groundHeight(x, z);
      const ca = Math.cos(rotY), sa = Math.sin(rotY);
      const side = mirror ? -1 : 1;
      const toW = (lx, lz) => [x + lx * ca + lz * sa, z - lx * sa + lz * ca];

      // Muro frontale di sacchi di sabbia (2 livelli)
      meshes.push({
        geo: sbWallGeo, tex: sandbagTex, normalTex: sandbagNrm, normalStrength: 1.5,
        model: mat4TRS(x, y + 0.36, z, 0, rotY, 0, 1, 1, 1),
        color: [0.90, 0.85, 0.78, 1]
      });
      meshes.push({
        geo: sbTopGeo, tex: sandbagTex, normalTex: sandbagNrm, normalStrength: 1.45,
        model: mat4TRS(x, y + 0.88, z - 0.04, 0, rotY + 0.065, side * 0.042, 0.93, 1, 1),
        color: [0.86, 0.81, 0.74, 1]
      });
      // Ala laterale di sacchi
      const [wx, wz] = toW(-1.15 * side, -0.58);
      meshes.push({
        geo: sbWingGeo, tex: sandbagTex, normalTex: sandbagNrm, normalStrength: 1.45,
        model: mat4TRS(wx, groundHeight(wx, wz) + 0.34, wz, 0, rotY, 0, 1, 1, 1),
        color: [0.84, 0.79, 0.72, 1]
      });
      addShadow(x, z, 2.9, 1.5, 0.76, rotY);

      // 2 Casse munizioni impilate di fianco
      const [cx1, cz1] = toW(1.55 * side, 0.10);
      meshes.push({
        geo: crateGeo, tex: crateTex, normalTex: crateNrm, normalStrength: 1.35,
        model: mat4TRS(cx1, groundHeight(cx1, cz1) + 0.28, cz1, 0, rotY + 0.22 * side, 0, 1, 1, 1),
        color: [0.88, 0.86, 0.78, 1]
      });
      const [cx2, cz2] = toW(1.42 * side, -0.22);
      meshes.push({
        geo: crateGeo, tex: crateTex, normalTex: crateNrm, normalStrength: 1.35,
        model: mat4TRS(cx2, groundHeight(cx2, cz2) + 0.82, cz2, 0, rotY - 0.16 * side, 0, 0.88, 0.88, 0.88),
        color: [0.82, 0.80, 0.72, 1]
      });
      addShadow(cx1, cz1, 1.35, 1.15, 0.72, rotY);
    }

    addFortification3D(-5.6, -3.2, 0.16, false);
    addFortification3D(5.7,  -3.4, -0.18, true);

    // Barile d'acciaio arrugginito con fuoco vivo sul lato sinistro
    const drumX = -3.45, drumZ = -3.15, drumY = groundHeight(drumX, drumZ);
    meshes.push({
      geo: barrelGeo, tex: tankArmTex, normalTex: tankArmNrm, normalStrength: 1.4,
      model: mat4TRS(drumX, drumY + 0.46, drumZ, 0.02, 0.35, -0.02, 1, 1, 1),
      color: [0.64, 0.48, 0.40, 1],
      emissive: [0.22, 0.06, 0.01]
    });
    addShadow(drumX, drumZ, 1.05, 1.0, 0.74);
    for (let i = 0; i < 4; i++) {
      fireSprites.push({
        x: drumX + (rand() - 0.5) * 0.22,
        y: drumY + 0.76 + i * 0.034,
        z: drumZ + 0.08,
        w: 0.51 + rand() * 0.22,
        h: 0.79 + rand() * 0.45,
        fps: 12 + rand() * 4,
        phase: rand() * 10,
        flip: rand() > 0.5,
        alpha: 0.68
      });
    }

    // --- 3. Cavalli di Frisia con filo spinato (chevaux_de_frise.png) ---
    // bottomPad=0.069 + base 3/4 -> affonda di 0.12*h
    for (const cf of [
      { x: -2.4, z: -4.4, h: 1.70, ry: 0.08, flip: false },
      { x: 2.3,  z: -4.5, h: 1.70, ry: -0.10, flip: true },
      { x: -8.6, z: -4.8, h: 1.78, ry: 0.18, flip: false },
      { x: 8.7,  z: -4.9, h: 1.78, ry: -0.16, flip: true }
    ]) {
      const w = cf.h * A169;
      const foot = 0.12;
      const y = groundHeight(cf.x, cf.z) - cf.h * foot;
      meshes.push({
        geo: unitQuad,
        tex: chevauxTex,
        model: mat4TRS(cf.x, y, cf.z, 0, cf.ry, 0, cf.flip ? -w : w, cf.h, 1),
        color: [0.90, 0.86, 0.82, 1],
        alphaCutoff: 0.35
      });
      addSpriteShadow(chevauxTex, cf.x, cf.z, w, cf.h, { castLen: 0.45, alpha: 0.56, footRatio: foot, flipX: cf.flip });
      addShadow(cf.x, cf.z, w * 0.72, 1.05, 0.62, cf.ry);
    }

    // --- 4. CARRO ARMATO PESANTE ATTIVO (tank_heavy.png, destra, spara con rinculo!) ---
    // bottomPad=0.047 + cingoli 3/4 -> affonda di 0.095*h
    const tankX = 5.8, tankZ = -8.4;
    const tankH = 3.70, tankW = tankH * A169;
    const tankFoot = 0.095;
    const tankY = groundHeight(tankX, tankZ) - tankH * tankFoot;
    const tankMesh = {
      geo: unitQuad,
      tex: tankHeavyTex,
      model: mat4TRS(tankX, tankY, tankZ, 0, -0.06, 0, tankW, tankH, 1),
      color: [1.12, 1.14, 1.19, 1],
      alphaCutoff: 0.35
    };
    meshes.push(tankMesh);
    addSpriteShadow(tankHeavyTex, tankX, tankZ, tankW, tankH, { castLen: 0.52, alpha: 0.68, footRatio: tankFoot });
    addShadow(tankX, tankZ, tankW * 0.82, 2.35, 0.80, -0.06);

    // Lampo di sparo alla bocca del cannone (lato sinistro dello sprite tank_heavy.png)
    const muzzleBaseX = tankX - tankW * 0.44;
    const muzzleBaseY = tankY + tankH * 0.68;
    const muzzleBaseZ = tankZ + 0.18;
    const tankMuzzleMesh = {
      geo: centerQuad,
      tex: flashTex,
      model: mat4TRS(muzzleBaseX, muzzleBaseY, muzzleBaseZ, 0, 0, 0, 0.001, 0.001, 1),
      color: [1.0, 0.88, 0.56, 0],
      emissive: [2.4, 1.2, 0.32],
      blend: true
    };
    meshes.push(tankMuzzleMesh);

    // --- 5. RELITTO DI CARRO IN FIAMME (tank_wreck.png, sinistra) ---
    // bottomPad=0.0964 + cingoli spezzati 3/4 -> affonda di 0.175*h così i cingoli poggiano bene nel fango
    const wreckX = -6.8, wreckZ = -9.2;
    const wreckH = 3.75, wreckW = wreckH * A169;
    const wreckFoot = 0.175;
    const wreckY = groundHeight(wreckX, wreckZ) - wreckH * wreckFoot;
    meshes.push({
      geo: unitQuad,
      tex: tankWreckTex,
      model: mat4TRS(wreckX, wreckY, wreckZ, 0, 0.06, 0.055, wreckW, wreckH, 1),
      color: [0.88, 0.84, 0.82, 1],
      emissive: [0.16, 0.04, 0.01],
      alphaCutoff: 0.35
    });
    addSpriteShadow(tankWreckTex, wreckX, wreckZ, wreckW, wreckH, { castLen: 0.52, alpha: 0.68, footRatio: wreckFoot });
    addShadow(wreckX, wreckZ, wreckW * 0.82, 2.4, 0.82, 0.08);

    // Fiamme pixelate che escono dalla torretta sventrata del relitto
    for (let i = 0; i < 8; i++) {
      fireSprites.push({
        x: wreckX - 0.55 + (rand() - 0.5) * 1.55,
        y: wreckY + 1.52 + rand() * 0.31,
        z: wreckZ + 0.22 + (rand() - 0.5) * 0.35,
        w: 0.79 + rand() * 0.58,
        h: 1.18 + rand() * 1.04,
        fps: 11 + rand() * 5,
        phase: rand() * 12,
        flip: rand() > 0.5,
        alpha: 0.71
      });
    }

    // --- 6. BUNKER DI CEMENTO ARMATO (bunker_concrete.png) + STENDARDI + LAMPIONE ---
    // bottomPad=0.0807 + base 3/4 in cemento -> affonda di 0.155*h per incastrarsi nella collina
    const bnkX = -1.1, bnkZ = -12.6;
    const bnkH = 3.60, bnkW = bnkH * A169;
    const bnkFoot = 0.206;
    const bnkY = groundHeight(bnkX, bnkZ) - bnkH * bnkFoot;
    meshes.push({
      geo: unitQuad,
      tex: bunkerTex,
      model: mat4TRS(bnkX, bnkY, bnkZ, 0, 0.05, 0, bnkW, bnkH, 1),
      color: [0.69, 0.73, 0.80, 1],
      emissive: [0.025, 0.018, 0.013],
      alphaCutoff: 0.35
    });
    addSpriteShadow(bunkerTex, bnkX, bnkZ, bnkW, bnkH, { castLen: 0.50, alpha: 0.66, footRatio: bnkFoot });
    addShadow(bnkX, bnkZ, bnkW * 0.86, 2.5, 0.80);

    // Stendardi militari strappati (tattered_banner.png, 768x1376 -> aspect 0.558)
    const ABAN = 768 / 1376;
    for (const bn of [
      { x: bnkX + 3.15, z: bnkZ + 0.9, h: 3.1, ry: 0.10 },
      { x: -10.8,       z: -11.6,      h: 3.3, ry: 0.22 },
      { x: 11.2,        z: -12.8,      h: 3.2, ry: -0.18 }
    ]) {
      const bw = bn.h * ABAN;
      meshes.push({
        geo: unitQuad,
        tex: bannerTex,
        model: mat4TRS(bn.x, groundHeight(bn.x, bn.z) - 0.05, bn.z, 0, bn.ry, 0, bw, bn.h, 1),
        color: [0.92, 0.86, 0.84, 1],
        alphaCutoff: 0.35,
        wind: 0.36
      });
      addSpriteShadow(bannerTex, bn.x, bn.z, bw, bn.h, { wind: 0.36, castLen: 0.55, alpha: 0.45 });
    }

    // Lampione piegato dai bombardamenti sul lato destro
    const poleGeo = uploadGeometry(buildBox(0.10, 4.0, 0.10, [0.4, 2.0]));
    meshes.push({
      geo: poleGeo,
      tex: darkMetalTex,
      model: mat4TRS(8.4, groundHeight(8.4, -5.8) + 1.85, -5.8, 0.12, -0.2, 0.24, 1, 1, 1),
      color: [0.26, 0.27, 0.30, 1]
    });

    // --- 7. SKYLINE MACERIE EUROPEE + FARI ANTIAEREI + ESPLOSIONI A FUNGO + PALLONI + AEREI ---
    const skylineQuad = uploadGeometry(buildQuad(62, 17.3, true, 2));
    meshes.push({
      geo: skylineQuad,
      tex: ruinsTex,
      model: mat4TRS(0, 0.85, -26.5, 0, 0, 0, 1, 1, 1),
      color: [0.94, 0.88, 0.85, 1],
      emissive: [0.16, 0.06, 0.02],
      alphaCutoff: 0.35
    });

    // 3 Fari antiaerei (searchlights) che spazzano il cielo in diagonale
    const searchlights = new Float32Array(12);
    const sweeps = [
      [-8.7,-18.4,-0.36,0.42,0.36,0.4],
      [1.5,-25.9,0.18,0.52,0.29,2.3],
      [6.4,-8.65,0.33,0.47,0.42,4.5]
    ];

    // 3 Esplosioni d'artiglieria a fungo ancorate a TERRA sulla piana davanti alle macerie (explosion_plume.png)
    const explosions = [
      { x: -10.8, z: -19.5, period: 4.8, offset: 0.4, scale: 7.2, prevCyc: 99 },
      { x: 1.2,   z: -21.0, period: 6.1, offset: 2.6, scale: 8.4, prevCyc: 99 },
      { x: 10.4,  z: -19.0, period: 4.4, offset: 1.5, scale: 6.8, prevCyc: 99 }
    ];
    let prevShotCycle = 99;
    for (const ex of explosions) {
      ex.groundY = groundHeight(ex.x, ex.z);
      ex.mesh = {
        geo: unitQuad,
        tex: plumeTex,
        model: mat4TRS(ex.x, ex.groundY, ex.z, 0, 0, 0, 0.01, 0.01, 1),
        color: [1.0, 0.94, 0.88, 0],
        emissive: [1.55, 0.70, 0.18],
        blend: true
      };
      meshes.push(ex.mesh);
    }

    // 3 Palloni frenati antiaerei (barrage_balloon.png)
    const balloons = [
      { x: -10.2, y: 11.4, z: -24.5, h: 2.45, phase: 0.3, flip: false },
      { x: 3.8,   y: 12.8, z: -26.0, h: 2.05, phase: 2.1, flip: true },
      { x: 12.6,  y: 10.8, z: -23.5, h: 2.55, phase: 4.4, flip: false }
    ];
    for (const bl of balloons) {
      bl.w = bl.h * A169;
      bl.mesh = {
        geo: centerQuad,
        tex: balloonTex,
        model: mat4TRS(bl.x, bl.y, bl.z, 0, 0, 0, bl.flip ? -bl.w : bl.w, bl.h, 1),
        color: [0.90, 0.86, 0.84, 1],
        alphaCutoff: 0.35
      };
      meshes.push(bl.mesh);
    }

    // Squadriglia di 3 bombardieri in formazione (warplane.png)
    const planes = [
      { ox: 0,    oy: 0,    z: -24.2, h: 1.55 },
      { ox: -3.2, oy: 0.90, z: -24.8, h: 1.32 },
      { ox: -2.8, oy: -0.75, z: -23.8, h: 1.42 }
    ];
    for (const pl of planes) {
      pl.w = pl.h * A169;
      pl.mesh = {
        geo: centerQuad,
        tex: planeTex,
        model: mat4TRS(-24 + pl.ox, 11.5 + pl.oy, pl.z, 0, 0, 0, pl.w, pl.h, 1),
        color: [0.88, 0.85, 0.84, 1],
        alphaCutoff: 0.35
      };
      meshes.push(pl.mesh);
    }

    // --- 8. PRIMO PIANO (Foreground parallasse veloce: filo spinato + elmetto) ---
    const fgWireH = 1.43, fgWireW = fgWireH * A169;
    meshes.push({
      geo: unitQuad,
      tex: barbedFgTex,
      model: mat4TRS(-5.0, -0.42, 3.15, 0, 0.14, 0.04, fgWireW, fgWireH, 1),
      color: [0.85, 0.80, 0.78, 0.73],
      blend: true
    });
    meshes.push({
      geo: unitQuad,
      tex: barbedFgTex,
      model: mat4TRS(5.1, -0.45, 3.20, 0, -0.16, -0.04, -fgWireW, fgWireH, 1),
      color: [0.85, 0.80, 0.78, 0.73],
      blend: true
    });
    // Elmetto abbandonato (bottomPad=0.1689 -> affonda di 0.19*h)
    meshes.push({
      geo: unitQuad,
      tex: helmetTex,
      model: mat4TRS(-3.55, -0.22, 2.72, 0, 0.12, -0.05, 0.95, 0.95, 1),
      color: [0.86, 0.84, 0.82, 1],
      alphaCutoff: 0.35
    });

    // --- 9. Particelle 3D: fumo nero dal carro/cratere, braci, cenere in primo piano, foschia ---
    const particles = [];

    for (let i = 0; i < 36; i++) {
      const life = 3.2 + rand() * 2.4;
      const age = rand() * life;
      particles.push({
        type: 'wreckSmoke',
        kind: 2,
        x: wreckX - 0.5 + (rand() - 0.5) * 1.4,
        y: wreckY + 1.8 + age * 1.15,
        z: wreckZ + 0.1,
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

    for (let i = 0; i < 16; i++) {
      const isDrum = i < 8;
      const ox = isDrum ? drumX : -0.85;
      const oy = isDrum ? drumY + 1.45 : 0.18;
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

    for (let i = 0; i < 75; i++) {
      const isDrum = i < 24;
      const ox = isDrum ? drumX : (wreckX - 0.5);
      const oy = isDrum ? drumY + 1.15 : (wreckY + 1.7);
      const oz = isDrum ? drumZ : wreckZ;
      const life = 1.6 + rand() * 2.2;
      const age = rand() * life;
      particles.push({
        type: 'ember',
        ox, oy, oz,
        kind: 1,
        x: ox + (rand() - 0.5) * 1.2,
        y: oy + age * 1.2,
        z: oz + (rand() - 0.5) * 0.8,
        vx: 0.45 + (rand() - 0.3) * 0.8,
        vy: 0.9 + rand() * 1.1,
        vz: (rand() - 0.5) * 0.35,
        age, life,
        baseSize: 0.014 + rand() * 0.018,
        size: 0.03,
        r: 1.0, g: 0.55, b: 0.12, a: 0.9,
        phase: rand() * 6.28
      });
    }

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
        size: isAsh ? (0.014 + rand() * 0.012) : (0.009 + rand() * 0.011),
        r: isAsh ? 0.62 : 1.0,
        g: isAsh ? 0.58 : (0.55 + rand() * 0.35),
        b: isAsh ? 0.56 : 0.14,
        a: isAsh ? 0.58 : 0.92,
        phase: rand() * 6.28
      });
    }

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

    // --- 10. Luci dinamiche (max 6) ---
    const wreckFireLight    = { pos: [wreckX - 0.4, wreckY + 2.4, wreckZ + 1.4], col: [2.5, 1.0, 0.25], radius: 14.0 };
    const drumFireLight     = { pos: [drumX, drumY + 1.5, drumZ + 0.6],          col: [1.85, 0.80, 0.22], radius: 7.8 };
    const bunkerLight       = { pos: [bnkX + 0.6, bnkY + 1.4, bnkZ + 1.8],       col: [1.4, 0.76, 0.24], radius: 4.8 };
    const tankCannonLight   = { pos: [muzzleBaseX, muzzleBaseY, muzzleBaseZ + 0.6], col: [0, 0, 0], radius: 16.5 };
    const horizonBlastLight = { pos: [0, 5.5, -18.0],                            col: [0, 0, 0], radius: 28.0 };
    const lights = [wreckFireLight, drumFireLight, bunkerLight, tankCannonLight, horizonBlastLight];
    // Reuse a small burst of dust and grit for each recoil.
    for(let i=0;i<24;i++){
      const dust=i<10;
      particles.push({
        type:'recoil', kind:dust?2:1, age:0, a:0, x:tankX, y:0, z:tankZ+0.65,
        ox:tankX-1.6+rand()*2.9, vx:-0.6-rand()*1.7, life:dust?1.15:0.35+rand()*0.43,
        r:0.46,g:0.32,b:0.21,size:dust?0.35:0.014+rand()*0.019
      });
    }

    return {
      id: 'warfront-dusk',
      name: 'Fronte di Guerra · Crepuscolo',
      character: 'Nazy',
      skyTop: [0.048, 0.058, 0.086],
      skyMid: [0.16, 0.095, 0.165],
      skyHorizon: [0.285, 0.148, 0.095],
      fireGlow: [1.0, 0.44, 0.12],
      moonDir: [-0.32, 0.76, -0.56],
      moonColor: [0.38, 0.44, 0.56],
      ambientSky: [0.255, 0.28, 0.36],
      ambientGround: [0.13, 0.10, 0.08],
      fogColor: [0.133, 0.108, 0.147],
      fogDensity: 0.021,
      mistHeight: 2.3,
      mistDensity: 0.22,
      foregroundFog: 0.52,
      fighterLight: {
        ambient: [0.56, 0.56, 0.62],
        contrast: 1.22,
        fireScale: 0.48,
        moonColor: [0.46, 0.54, 0.70]
      },
      meshes,
      neutralMeshes,
      shadows,
      spriteShadows,
      lights, searchlights,
      particles,
      fireSprites,
      fireTex,
      fireGrid: [4, 3],
      update(dt, time, sequence) {
        // 1. Flicker luci fuoco relitto, barile e feritoia bunker
        const wfFlick = 0.85 + 0.15 * Math.sin(time * 10.2) * Math.cos(time * 4.7);
        wreckFireLight.col[0] = 2.6 * wfFlick;
        wreckFireLight.col[1] = 1.05 * wfFlick;
        wreckFireLight.col[2] = 0.26 * wfFlick;

        const dfFlick = 0.86 + 0.14 * Math.sin(time * 13.1 + 1.4);
        drumFireLight.col[0] = 1.85 * dfFlick;
        drumFireLight.col[1] = 0.82 * dfFlick;
        drumFireLight.col[2] = 0.22 * dfFlick;

        const bkFlick = 0.88 + 0.12 * Math.sin(time * 7.8 + 0.6);
        bunkerLight.col[0] = 0.58 * bkFlick;
        bunkerLight.col[1] = 0.34 * bkFlick;
        bunkerLight.col[2] = 0.16 * bkFlick;

        // 2. Carro armato attivo: sparo periodico ogni 7.5s con rinculo, lampo e suono sincronizzato!
        const shotCycle = sequence?.shotCycle ?? (time + 2.2) % 7.5;
        if (!sequence && shotCycle < prevShotCycle && prevShotCycle !== 99) {
          window.StageAmbience?.triggerExplosion({ pan: 0.55, power: 1.05, kind: 'cannon' });
        }
        prevShotCycle = shotCycle;
        const recoil = shotCycle < 0.45 ? Math.sin((shotCycle / 0.45) * Math.PI) * 0.22 : 0;
        const tiltKick = shotCycle < 0.45 ? Math.sin((shotCycle / 0.45) * Math.PI) * -0.025 : 0;
        const flashAmt = shotCycle < 0.24 ? Math.pow(1 - shotCycle / 0.24, 1.4) : 0;

        tankMesh.model = mat4TRS(tankX + recoil, tankY, tankZ, 0, -0.06, tiltKick, tankW, tankH, 1);

        if (flashAmt > 0.01) {
          const ms = 1.8 + (1 - flashAmt) * 2.4;
          tankMuzzleMesh.model = mat4TRS(muzzleBaseX + recoil * 0.5, muzzleBaseY, muzzleBaseZ, 0, 0, time * 7, ms, ms, 1);
          tankMuzzleMesh.color[3] = flashAmt * 0.96;
          tankCannonLight.col[0] = 4.4 * flashAmt;
          tankCannonLight.col[1] = 2.5 * flashAmt;
          tankCannonLight.col[2] = 0.80 * flashAmt;
        } else {
          tankMuzzleMesh.color[3] = 0;
          tankCannonLight.col[0] = tankCannonLight.col[1] = tankCannonLight.col[2] = 0;
        }

        // 3. Fari antiaerei che spazzano lentamente il cielo
        for(let i=0;i<sweeps.length;i++){
          const [x,z,base,amp,speed,phase]=sweeps[i];
          const a=base+Math.sin(time*speed+phase)*amp;
          searchlights[i*4]=x;
          searchlights[i*4+1]=z;
          searchlights[i*4+2]=-Math.sin(a);
          searchlights[i*4+3]=Math.cos(a);
        }

        // 4. Esplosioni d'artiglieria a fungo ancorate a terra + lampo + suono sincronizzato!
        let peakBlast = 0, blastX = 0;
        for (const ex of explosions) {
          const cyc = (time + ex.offset) % ex.period;
          if (!sequence && cyc < ex.prevCyc && ex.prevCyc !== 99) {
            window.StageAmbience?.triggerExplosion({
              pan: Math.max(-0.85, Math.min(0.85, ex.x / 12.0)),
              power: 1.05,
              kind: 'artillery'
            });
          }
          ex.prevCyc = cyc;
          if (cyc < 1.55) {
            const p = cyc / 1.55;
            const grow = p < 0.16 ? (p / 0.16) : 1.0;
            const fade = p < 0.28 ? 1.0 : Math.pow(1 - (p - 0.28) / 0.72, 1.35);
            const sc = ex.scale * (0.42 + grow * 0.45 + p * 0.28);
            // Compensa il margine inferiore trasparente (~9%) così la base resta incollata al terreno
            ex.mesh.model = mat4TRS(ex.x, ex.groundY - sc * 0.09, ex.z, 0, 0, 0, sc, sc, 1);
            ex.mesh.color[3] = fade * 0.96;
            const flashEnv = p < 0.22 ? (1 - p / 0.22) : 0;
            if (flashEnv > peakBlast) { peakBlast = flashEnv; blastX = ex.x; }
          } else {
            ex.mesh.color[3] = 0;
          }
        }
        horizonBlastLight.pos[0] = blastX * 0.5;
        horizonBlastLight.col[0] = 3.4 * peakBlast;
        horizonBlastLight.col[1] = 1.55 * peakBlast;
        horizonBlastLight.col[2] = 0.44 * peakBlast;

        // 5. Palloni frenati che ondeggiano nel vento
        for (const bl of balloons) {
          const bob = Math.sin(time * 0.55 + bl.phase) * 0.28;
          const sway = Math.sin(time * 0.35 + bl.phase) * 0.04;
          bl.mesh.model = mat4TRS(
            bl.x + Math.cos(time * 0.25 + bl.phase) * 0.22,
            bl.y + bob,
            bl.z,
            0, 0, sway,
            bl.flip ? -bl.w : bl.w, bl.h, 1
          );
        }

        // 6. Squadriglia aerea in volo continuo
        const flightX = sequence?.flightX ?? ((time * 1.45) % 64) - 32;
        for (let i = 0; i < planes.length; i++) {
          const pl = planes[i];
          const py = (sequence?.altitude ?? 11.4) + pl.oy + Math.sin(time * 0.9 + i) * 0.14;
          pl.mesh.model = mat4TRS(flightX + pl.ox, py, pl.z, 0, 0, -0.03, pl.w, pl.h, 1);
        }

        // 7. Particelle
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.age += dt;
          if(p.type==='recoil'){
            const u=shotCycle/p.life;
            if(u>=1){p.a=0;continue;}
            p.x=p.ox+p.vx*shotCycle;
            p.y=groundHeight(p.x,p.z)+0.08;
            if(p.kind===2){
              p.size=0.36+0.94*u;
              p.y+=0.48*u;
              p.a=0.37*Math.sin(Math.PI*u);
            }else{
              p.y+=4.9*shotCycle*(p.life-shotCycle);
              p.a=0.88*(1-u*u);
            }
            continue;
          }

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
              p.x = wreckX - 0.5 + (rand() - 0.5) * 1.4;
              p.y = wreckY + 1.8;
              p.z = wreckZ + 0.1 + (rand() - 0.5) * 0.5;
            }
            const t = p.age / p.life;
            p.x += (p.vx + Math.sin(time * 1.8 + p.phase) * 0.25) * dt;
            p.y += p.vy * dt;
            p.size = p.baseSize * (0.75 + t * 2.3);
            const warm = Math.max(0, 1 - t * 2.6);
            p.r = 0.09 + warm * 0.28;
            p.g = 0.09 + warm * 0.10;
            p.b = 0.10;
            p.a = Math.sin(t * Math.PI) * 0.55;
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
            p.a = Math.sin(t * Math.PI) * 0.17;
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
