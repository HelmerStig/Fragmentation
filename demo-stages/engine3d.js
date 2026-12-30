/* Motore WebGL 3D HD-2D (zero dipendenze) con normal mapping, sprite fiamme pixelate e parallasse reale. */
(function (root) {
  'use strict';

  function mat4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) * nf;
    m[11] = -1;
    m[14] = 2 * far * near * nf;
    return m;
  }

  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    m[15] = 1;
    return m;
  }

  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[r] * b[c * 4] +
          a[4 + r] * b[c * 4 + 1] +
          a[8 + r] * b[c * 4 + 2] +
          a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function mat4TRS(x, y, z, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);
    const r00 = cy * cz + syr * sxr * szr;
    const r01 = -cy * szr + syr * sxr * cz;
    const r02 = syr * cx;
    const r10 = cx * szr;
    const r11 = cx * cz;
    const r12 = -sxr;
    const r20 = -syr * cz + cy * sxr * szr;
    const r21 = syr * szr + cy * sxr * cz;
    const r22 = cy * cx;
    const m = new Float32Array(16);
    m[0] = r00 * sx; m[1] = r10 * sx; m[2] = r20 * sx; m[3] = 0;
    m[4] = r01 * sy; m[5] = r11 * sy; m[6] = r21 * sy; m[7] = 0;
    m[8] = r02 * sz; m[9] = r12 * sz; m[10] = r22 * sz; m[11] = 0;
    m[12] = x; m[13] = y; m[14] = z; m[15] = 1;
    return m;
  }

  // --- Generatori di geometria 3D ---
  function buildBox(w, h, d, uvScale = [1, 1]) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const [us, vs] = uvScale;
    const faces = [
      { n: [0, 0, 1],  p: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]],   u: [w * us, h * vs] },
      { n: [0, 0, -1], p: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], u: [w * us, h * vs] },
      { n: [1, 0, 0],  p: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]],   u: [d * us, h * vs] },
      { n: [-1, 0, 0], p: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], u: [d * us, h * vs] },
      { n: [0, 1, 0],  p: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]],   u: [w * us, d * vs] },
      { n: [0, -1, 0], p: [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd]], u: [w * us, d * vs] }
    ];
    const pos = [], nor = [], uv = [], idx = [];
    let base = 0;
    for (const f of faces) {
      const [uw, vh] = f.u;
      const uvs = [[0, vh], [uw, vh], [uw, 0], [0, 0]];
      for (let i = 0; i < 4; i++) {
        pos.push(...f.p[i]);
        nor.push(...f.n);
        uv.push(...uvs[i]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      base += 4;
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
  }

  function buildPlane(w, d, segX = 1, segZ = 1, uvScale = [1, 1], heightFn = null) {
    const pos = [], nor = [], uv = [], idx = [];
    const cols = segX + 1, rows = segZ + 1;
    for (let r = 0; r < rows; r++) {
      const tz = r / segZ;
      const z = (tz - 0.5) * d;
      for (let c = 0; c < cols; c++) {
        const tx = c / segX;
        const x = (tx - 0.5) * w;
        const y = heightFn ? heightFn(x, z) : 0;
        pos.push(x, y, z);
        if (heightFn) {
          const eps = 0.2;
          const hx = (heightFn(x + eps, z) - heightFn(x - eps, z)) / (2 * eps);
          const hz = (heightFn(x, z + eps) - heightFn(x, z - eps)) / (2 * eps);
          const l = Math.hypot(-hx, 1, -hz) || 1;
          nor.push(-hx / l, 1 / l, -hz / l);
        } else {
          nor.push(0, 1, 0);
        }
        uv.push(tx * uvScale[0], tz * uvScale[1]);
      }
    }
    for (let r = 0; r < segZ; r++) {
      for (let c = 0; c < segX; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const cc = a + cols;
        const dd = cc + 1;
        idx.push(a, cc, b, b, cc, dd);
      }
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
  }

  function buildQuad(w, h, anchorBottom = true, uvRepeatX = 1) {
    const hw = w / 2;
    const y0 = anchorBottom ? 0 : -h / 2;
    const y1 = anchorBottom ? h : h / 2;
    return {
      pos: new Float32Array([-hw, y0, 0, hw, y0, 0, hw, y1, 0, -hw, y1, 0]),
      nor: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
      uv: new Float32Array([0, 1, uvRepeatX, 1, uvRepeatX, 0, 0, 0]),
      idx: new Uint16Array([0, 1, 2, 0, 2, 3])
    };
  }

  // Costruisce una catenaria 3D sottile (filo del telegrafo pendente tra due punti)
  function buildWire(p0, p1, sag = 0.65, segments = 12, thickness = 0.025) {
    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = p0[0] + (p1[0] - p0[0]) * t;
      const z = p0[2] + (p1[2] - p0[2]) * t;
      const y = p0[1] + (p1[1] - p0[1]) * t - Math.sin(t * Math.PI) * sag;
      pos.push(x, y - thickness, z, x, y + thickness, z);
      nor.push(0, 0, 1, 0, 0, 1);
      uv.push(t, 0, t, 1);
      if (i < segments) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
  }

  // --- Shader WebGL ---
  const MAX_LIGHTS = 6;

  const SKY_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.9999, 1.0);
    }
  `;

  // Closest approach of the view ray to each searchlight axis. Limit the
  // visible chord to the first surface, including when it cuts through a beam.
  const SEARCHLIGHT_FS = `
    uniform vec4 uBeams[3]; // origin XZ, unit direction XY
    uniform float uBeamFog;
    vec3 searchlight(vec3 eye, vec3 ray, float depth, vec3 surface) {
      vec3 sum = vec3(0.0);
      for(int i=0;i<3;i++){
        vec3 delta = eye - vec3(uBeams[i].x, 0.32, uBeams[i].y);
        vec3 axis = vec3(uBeams[i].zw, 0.0);
        float c = dot(ray,axis);
        float along = dot(delta,axis);
        float d = (c*along-dot(delta,ray))/max(0.001,1.0-c*c);
        float h = along+d*c;
        if(d<=0.0 || h<=0.0) continue;
        float width = 0.14+0.105*h;
        float r = length(delta+d*ray-h*axis)/width;
        float visibility = smoothstep(d-width,d+width,depth);
        float haze = (1.0-smoothstep(0.18,1.15,r))*visibility*uBeamFog;
        float hit = (1.0-smoothstep(0.2,1.1,length(delta+depth*ray-h*axis)/width));
        float fade = smoothstep(0.0,0.65,h)*(1.0-smoothstep(5.0,22.0,h));
        sum += vec3(0.56,0.74,1.0)*fade*(haze*0.145+surface*hit*0.72);
      }
      return sum;
    }
  `;
  const SKY_FS = `
    precision highp float;
    ${SEARCHLIGHT_FS}
    uniform vec3 uEye;
    uniform mat3 uSkyRay;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uCamX;
    uniform float uFireIntensity;
    uniform float uNeutral;
    uniform float uDayMode;
    uniform vec3 uSkyTop;
    uniform vec3 uSkyMid;
    uniform vec3 uSkyHorizon;
    uniform vec3 uFireGlow;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.04;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      if (uNeutral > 0.5) {
        float g = smoothstep(0.0, 1.0, vUv.y);
        vec3 col = mix(vec3(0.16, 0.19, 0.24), vec3(0.27, 0.31, 0.38), g);
        float horizon = smoothstep(0.004, 0.0, abs(vUv.y - 0.34));
        col += vec3(0.09) * horizon;
        gl_FragColor = vec4(col, 1.0);
        return;
      }

      float y = clamp((vUv.y - 0.24) / 0.76, 0.0, 1.0);
      vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.45, y));
      col = mix(col, uSkyTop, smoothstep(0.4, 1.0, y));

      float pan = uCamX * 0.012;

      if (uDayMode > 0.5) {
        // --- POMERIGGIO ROVENTE DORATO (sole basso accecante, nubi estive, riverbero calore, uccelli) ---
        float heatWarp = sin(vUv.y * 55.0 - uTime * 5.2 + vUv.x * 14.0) * 0.0028 * smoothstep(0.55, 0.25, vUv.y);
        vec2 sunPos = vec2(0.24 - pan * 0.65, 0.64);
        vec2 sUv = vec2((vUv.x + heatWarp - sunPos.x) * 1.77, vUv.y - sunPos.y);
        float sd = length(sUv);
        float sunDisc = smoothstep(0.068, 0.056, sd);
        float sunHalo = exp(-sd * 5.2) * 0.65 + exp(-sd * 1.7) * 0.34 + exp(-sd * 0.7) * 0.16;
        col += vec3(1.0, 0.76, 0.36) * sunHalo * (0.7 + 0.3 * uFireIntensity);
        col = mix(col, vec3(1.0, 0.98, 0.88), sunDisc);

        // Nubi estive alte e sfilacciate illuminate d'oro dal sole basso
        vec2 cUv = vec2((vUv.x + pan * 1.35) * 3.1 + uTime * 0.009, vUv.y * 4.6 + 0.6);
        float cw = fbm(cUv * 1.5 + vec2(2.1, 1.4));
        float cl = fbm(cUv + vec2(cw * 0.5, -cw * 0.2));
        float clTop = fbm(cUv + vec2(cw * 0.5, -cw * 0.2) + vec2(0.0, 0.06));
        float cMask = smoothstep(0.44, 0.78, cl) * smoothstep(0.32, 0.54, vUv.y) * smoothstep(0.98, 0.62, vUv.y);
        float rim = clamp((cl - clTop) * 3.5, 0.0, 1.0);
        vec3 cloudBase = mix(vec3(0.84, 0.64, 0.44), vec3(1.0, 0.91, 0.72), rim * 0.7 + exp(-sd * 2.2) * 0.45);
        col = mix(col, cloudBase, cMask * 0.68);

        // Riverbero caldo bianco-ocra lungo l'orizzonte
        float hGlow = exp(-pow((vUv.y - 0.31) * 5.8, 2.0));
        col += vec3(0.42, 0.28, 0.12) * hGlow * (0.65 + 0.35 * uFireIntensity);

        // Uccelli lontani che volteggiano nel cielo (5 silhouette a V con battito d'ali)
        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float bx = fract(0.18 + fi * 0.17 + uTime * (0.012 + fi * 0.0025) - pan * 1.2);
          float by = 0.68 + 0.16 * sin(fi * 2.3 + uTime * 0.35) + (fi - 2.0) * 0.025;
          vec2 bp = vec2((vUv.x - bx) * 1.77, vUv.y - by);
          float wing = sin(uTime * (5.2 + fi * 0.7) + fi * 1.9) * 0.0045;
          float bDist = abs(bp.y - abs(bp.x) * (0.45 + wing * 35.0));
          float bird = smoothstep(0.0024, 0.0008, bDist) * smoothstep(0.014, 0.010, abs(bp.x));
          col = mix(col, vec3(0.24, 0.16, 0.12), bird * 0.72);
        }

        gl_FragColor = vec4(col, 1.0);
        return;
      }

      // Stelle discrete nella parte alta del cielo
      vec2 starCell = floor(vec2((vUv.x + pan) * 190.0, vUv.y * 108.0));
      float starRand = hash(starCell);
      if (starRand > 0.992 && y > 0.36) {
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + starRand * 80.0);
        col += vec3(0.75, 0.84, 0.96) * twinkle * smoothstep(0.36, 0.85, y) * 0.65;
      }

      // Luna piena grande e dettagliata con mari lunari, alone atmosferico e parallasse
      vec2 moonPos = vec2(0.27 - pan * 0.65, 0.77);
      vec2 aspectUv = vec2((vUv.x - moonPos.x) * 1.77, vUv.y - moonPos.y);
      float md = length(aspectUv);
      float moonDisc = smoothstep(0.070, 0.064, md);
      float moonHalo = exp(-md * 7.5) * 0.48 + exp(-md * 2.4) * 0.20 + exp(-md * 1.1) * 0.08;
      float maria = fbm(aspectUv * 26.0 + vec2(2.3, 1.1));
      float craters = fbm(aspectUv * 62.0);
      vec3 moonSurface = vec3(0.95, 0.96, 0.99) * (0.76 + 0.24 * smoothstep(0.32, 0.68, maria)) - craters * 0.12;
      // Leggero scurimento ai bordi del disco lunare
      moonSurface *= 1.0 - smoothstep(0.035, 0.068, md) * 0.16;
      col += vec3(0.42, 0.58, 0.84) * moonHalo;
      col = mix(col, moonSurface, moonDisc);

      // Strato 1: velature alte che scorrono davanti e attorno alla luna (silver lining)
      vec2 highUv = vec2((vUv.x + pan * 1.15) * 2.8 + uTime * 0.008, vUv.y * 4.2 + 1.3);
      float highN = fbm(highUv + vec2(fbm(highUv * 1.6) * 0.45, 0.0));
      float highMask = smoothstep(0.42, 0.78, highN) * smoothstep(0.34, 0.58, vUv.y);
      float nearMoon = exp(-md * 4.2);
      vec3 highCol = mix(vec3(0.11, 0.16, 0.26), vec3(0.72, 0.82, 0.96), nearMoon * 0.85);
      col = mix(col, highCol, highMask * (0.48 + 0.22 * nearMoon));

      // Strato 2: banchi di nubi basse drammatiche con bordi argentati dalla luna e base accesa dai fuochi
      vec2 cloudUv = vec2((vUv.x + pan * 1.85) * 3.6 + uTime * 0.015, vUv.y * 5.2);
      float warpC = fbm(cloudUv * 1.5 + vec2(3.2, 1.7));
      float clouds = fbm(cloudUv + vec2(warpC * 0.55, -warpC * 0.25));
      float cloudsTop = fbm(cloudUv + vec2(warpC * 0.55, -warpC * 0.25) + vec2(0.0, 0.07));
      float cloudBand = smoothstep(0.26, 0.46, vUv.y) * smoothstep(0.96, 0.54, vUv.y);
      float cloudMask = smoothstep(0.38, 0.72, clouds) * cloudBand;

      // Bordo superiore illuminato dalla luna + pancia inferiore arrossata dai fuochi
      float silverRim = clamp((clouds - cloudsTop) * 3.8, 0.0, 1.0) * (0.45 + 0.75 * exp(-md * 2.5));
      float underLit = smoothstep(0.70, 0.30, vUv.y);
      float flicker = 0.88 + 0.12 * sin(uTime * 6.7) * sin(uTime * 3.1 + 1.2);
      vec3 cloudBase = mix(vec3(0.07, 0.10, 0.17), vec3(0.24, 0.32, 0.46), silverRim);
      vec3 fireUnder = uFireGlow * (0.62 * uFireIntensity * flicker) * underLit;
      vec3 cloudColor = cloudBase + fireUnder * (0.45 + 0.55 * (1.0 - silverRim));
      col = mix(col, cloudColor, cloudMask * 0.84);

      // Bagliore caldo diffuso all'orizzonte dai roghi nel campo
      float glowL = exp(-pow((vUv.x + pan * 2.0 - 0.32) * 3.3, 2.0));
      float glowR = exp(-pow((vUv.x + pan * 2.0 - 0.72) * 3.6, 2.0));
      float hBand = exp(-pow((vUv.y - 0.34) * 6.2, 2.0));
      col += uFireGlow * (glowL * 0.48 + glowR * 0.35) * hBand * uFireIntensity * flicker;
      if(uBeamFog>=0.0)
        col += searchlight(uEye,normalize(uSkyRay*vec3(vUv*2.0-1.0,1.0)),140.0,vec3(0.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  // Same gust phase for the foliage and its projected silhouette.
  const WIND = `
    float gust(vec2 p, float time) {
      float phase = dot(p, vec2(0.9, 0.6));
      return 0.66*sin(time*1.65 + phase) + 0.25*sin(time*0.83 + phase*0.42)
           + 0.13*sin(time*3.25 + phase*2.15);
    }
  `;
  const MESH_VS = `
    ${WIND}
    attribute vec3 aPos;
    attribute vec3 aNor;
    attribute vec2 aUv;
    uniform mat4 uProjView;
    uniform mat4 uModel;
    uniform vec4 uUvRect;
    uniform float uWind;
    uniform float uTime;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;
    void main() {
      vec3 localPos = aPos;
      if (uWind > 0.0 && localPos.y > 0.02) {
        localPos.x += gust(uModel[3].xz, uTime) * uWind * localPos.y;
      }
      vec4 wp = uModel * vec4(localPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize((uModel * vec4(aNor, 0.0)).xyz);
      vUv = vec2(mix(uUvRect.x, uUvRect.z, aUv.x), mix(uUvRect.y, uUvRect.w, aUv.y));
      gl_Position = uProjView * wp;
    }
  `;

  const MESH_FS = `
    precision highp float;
    ${SEARCHLIGHT_FS}
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform sampler2D uNormalTex;
    uniform float uNormalStrength;
    uniform vec4 uColor;
    uniform vec3 uEmissive;
    uniform float uEmberGlow;
    uniform float uAlphaCutoff;
    uniform float uSpecPower;
    uniform vec3 uCamPos;

    uniform vec3 uMoonDir;
    uniform vec3 uMoonColor;
    uniform vec3 uAmbientSky;
    uniform vec3 uAmbientGround;

    uniform vec3 uLightPos[${MAX_LIGHTS}];
    uniform vec3 uLightCol[${MAX_LIGHTS}];
    uniform float uLightRad[${MAX_LIGHTS}];
    uniform int uLightCount;

    uniform vec3 uFogColor;
    uniform float uFogDensity;
    uniform float uMistHeight;
    uniform float uMistDensity;
    uniform float uGroundPuddles;
    uniform vec2 uAtmosphere; // distant desaturation, heat shimmer in UV units
    uniform vec3 uSkyTop;
    uniform vec3 uSkyHorizon;
    uniform float uTime;

    float gHash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float gNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x),
        mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float gFbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * gNoise(p);
        p = p * 2.05 + vec2(11.3, 6.7);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = vUv;
      if (uAtmosphere.y > 0.0) {
        float low = 1.0 - smoothstep(0.35, 2.6, vWorldPos.y);
        float wave = sin(vWorldPos.y*17.0 - uTime*3.1 + vWorldPos.x*1.7)
                   + 0.45*sin(vWorldPos.y*29.0 - uTime*4.3 - vWorldPos.x*2.6);
        uv.x += wave * low * uAtmosphere.y;
      }
      vec4 tex = texture2D(uTex, uv);
      if (tex.a < uAlphaCutoff) discard;
      vec3 albedo = tex.rgb * uColor.rgb;
      vec3 N = normalize(vNormal);

      // Perturbazione normal map in spazio tangente derivato dalla normale geometrica
      if (uNormalStrength > 0.01) {
        vec3 mapN = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
        mapN.xy *= uNormalStrength;
        vec3 upRef = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, -1.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        N = normalize(T * mapN.x + B * mapN.y + N * mapN.z);
      }

      vec3 V = normalize(uCamPos - vWorldPos);

      // Pozze d'acqua integrate direttamente nel terreno (seguono i solchi e le zolle di ground_mud.png)
      float wetMask = 0.0;
      float waterMask = 0.0;
      float deepMask = 0.0;
      vec3 waterN = vec3(0.0, 1.0, 0.0);
      if (uGroundPuddles > 0.01) {
        // Altezza locale derivata dalla texture del fango (i solchi scuri raccolgono l'acqua)
        float mudHeight = dot(tex.rgb, vec3(0.35, 0.45, 0.20));
        // Frequenza più alta -> più pozze, più piccole e fortemente frastagliate nei solchi
        vec2 wp = vWorldPos.xz * vec2(0.62, 1.05);
        vec2 warp = vec2(gFbm(wp * 1.2 + vec2(1.7, 3.1)), gFbm(wp * 1.2 + vec2(6.2, 2.4))) - 0.5;
        float basin = gFbm(wp * 1.35 + warp * 1.65);
        float fineEdge = gFbm(vWorldPos.xz * vec2(2.6, 3.8) + warp * 1.15);
        // Fascia del piano di lotta e bordo recinzione
        float laneMask = smoothstep(-6.2, -2.4, vWorldPos.z) * smoothstep(3.6, 1.1, vWorldPos.z);
        float depth = (basin - 0.54) * 1.55 + (fineEdge - 0.5) * 0.42 - (mudHeight - 0.23) * 0.92;
        depth = mix(-1.0, depth, laneMask);

        wetMask = smoothstep(-0.14, 0.01, depth) * uGroundPuddles;
        waterMask = smoothstep(0.0, 0.065, depth) * uGroundPuddles;
        deepMask = smoothstep(0.03, 0.24, depth) * uGroundPuddles;

        // Il fango bagnato attorno e sotto la pozza diventa più scuro e saturo
        albedo *= mix(1.0, 0.42, wetMask * 0.85);
        albedo *= mix(1.0, 0.55, waterMask);

        // Superficie acqua con micro-increspature naturali del vento
        float w1 = gNoise(vWorldPos.xz * vec2(4.2, 7.0) + vec2(uTime * 0.8, uTime * 0.3));
        float w2 = gNoise(vWorldPos.xz * vec2(8.5, 12.5) - vec2(uTime * 1.1, -uTime * 0.55));
        waterN = normalize(vec3((w1 - 0.5) * 0.042 + (w2 - 0.5) * 0.022, 1.0, (w2 - w1) * 0.036));
        // Transizione continua dalla normale scabra del fango alla superficie piatta dell'acqua
        N = normalize(mix(N, waterN, waterMask));
      }

      // Luce emisferica notturna
      float hemi = N.y * 0.5 + 0.5;
      vec3 lit = albedo * mix(uAmbientGround, uAmbientSky, hemi);

      // Luce direzionale della luna
      vec3 moonL = normalize(uMoonDir);
      float ndl = max(dot(N, moonL), 0.0);
      lit += albedo * uMoonColor * ndl;

      // Riflesso del cielo notturno e della luna dentro le pozze (Fresnel)
      if (waterMask > 0.01) {
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.22 + 0.78 * pow(1.0 - ndv, 3.0);
        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uSkyHorizon * 1.05, uSkyTop * 1.55, clamp(R.y * 1.9, 0.0, 1.0));
        lit = mix(lit, skyRefl, waterMask * fresnel * (0.48 + 0.42 * deepMask));

        vec3 Hmoon = normalize(moonL + V);
        float moonSpec = pow(max(dot(N, Hmoon), 0.0), 52.0);
        lit += uMoonColor * moonSpec * waterMask * (1.1 + 0.9 * deepMask);
      }

      for (int i = 0; i < ${MAX_LIGHTS}; i++) {
        if (i >= uLightCount) break;
        vec3 toL = uLightPos[i] - vWorldPos;
        float dist = length(toL);
        float atten = 1.0 / (1.0 + (dist * dist) / max(uLightRad[i] * uLightRad[i], 0.1));
        atten *= smoothstep(uLightRad[i] * 2.9, 0.0, dist);
        vec3 L = toL / max(dist, 0.001);
        float diff = max(dot(N, L), 0.0);
        float wrap = max((dot(N, L) + 0.22) / 1.22, 0.0);
        lit += albedo * uLightCol[i] * mix(diff, wrap, 0.32) * atten;

        // Speculare caldo: fango bagnato, pozze riflettenti o lamiera arrugginita
        float waterSpec = waterMask * (1.15 + 0.85 * deepMask);
        float wetGloss = wetMask * (1.0 - waterMask) * 0.28;
        float specStrength = max(max(waterSpec, wetGloss), uSpecPower);
        if (specStrength > 0.02) {
          vec3 H = normalize(L + V);
          float shininess = waterMask > 0.1 ? 40.0 : (wetMask > 0.1 ? 14.0 : 18.0);
          float spec = pow(max(dot(N, H), 0.0), shininess);
          float broad = waterMask > 0.1 ? pow(max(dot(N, H), 0.0), 8.0) * 0.24 * waterMask : 0.0;
          float shimmer = waterMask > 0.1 ? (0.72 + 0.28 * sin(vWorldPos.z * 15.0 + vWorldPos.x * 5.0 + uTime * 7.0 + float(i) * 2.1)) : 1.0;
          lit += uLightCol[i] * (spec * specStrength + broad) * atten * shimmer;
        }
      }

      // Emissivo base + braci pulsanti nelle crepe del legno carbonizzato
      lit += uEmissive * tex.rgb;
      if (uEmberGlow > 0.01) {
        float hotMask = smoothstep(0.28, 0.65, tex.r - tex.b * 1.35);
        float pulse = 0.75 + 0.25 * sin(uTime * 8.5 + vWorldPos.y * 2.4 + vWorldPos.x * 1.7);
        lit += vec3(1.5, 0.48, 0.08) * hotMask * uEmberGlow * pulse;
      }

      // Nebbia in profondità + foschia rasoterra
      float distCam = length(uCamPos - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 1.65));
      float mist = smoothstep(uMistHeight, 0.0, vWorldPos.y) * uMistDensity * smoothstep(3.8, 22.0, distCam);
      float totalFog = clamp(fogFactor + mist * 0.65, 0.0, 0.92);

      vec3 fogTint = uFogColor;
      fogTint += uMoonColor * 0.19 * smoothstep(10.0, 29.0, distCam)
               * smoothstep(0.0, 3.8, vWorldPos.y);
      if (uLightCount > 0) {
        fogTint += uLightCol[0] * 0.055 * smoothstep(2.6, 0.0, vWorldPos.y);
      }
      vec3 finalCol = mix(lit, fogTint, totalFog);
      if (uAtmosphere.x > 0.0) {
        float farMix = smoothstep(10.0, 34.0, distCam);
        float luma = dot(finalCol, vec3(0.2126,0.7152,0.0722));
        finalCol = mix(finalCol, vec3(luma), uAtmosphere.x * farMix);
      }

      if(uBeamFog>=0.0 && vWorldPos.z < -3.0)
        finalCol += searchlight(uCamPos,-V,distCam,albedo);
      gl_FragColor = vec4(finalCol, tex.a * uColor.a);
    }
  `;

  // Shader fumo in primo piano ancorato al bordo inferiore dello schermo (zero linee di taglio sul terreno!)
  const FG_SMOKE_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uCamX;
    uniform float uFogScale;
    uniform float uFireIntensity;
    uniform float uDayMode;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      for (int i = 0; i < 5; i++) {
        v += a * noise(p);
        p = p * 2.04 + vec2(9.2, 5.7);
        a *= 0.5;
      }
      return v;
    }

    void main() {
      // Ancorato al bordo inferiore (vUv.y = 0) e sale organicamente in volute ben visibili
      if (vUv.y > 0.72) discard;
      float pan = uCamX * 0.14;

      // Strato 1: volute larghe e morbide che salgono dal basso
      vec2 uv1 = vec2(vUv.x * 3.1 + pan - uTime * 0.05, vUv.y * 2.2 - uTime * 0.18);
      vec2 warp1 = vec2(fbm(uv1 + vec2(1.3, 2.7)), fbm(uv1 + vec2(4.8, 1.1))) - 0.5;
      float s1 = fbm(uv1 + warp1 * 1.25);

      // Strato 2: lingue di fumo più veloci e frastagliate in primo piano
      vec2 uv2 = vec2(vUv.x * 5.2 + pan * 1.45 - uTime * 0.09, vUv.y * 3.3 - uTime * 0.28);
      vec2 warp2 = vec2(fbm(uv2 + vec2(3.1, 0.9)), fbm(uv2 + vec2(7.2, 4.4))) - 0.5;
      float s2 = fbm(uv2 + warp2 * 1.05);

      // Profilo verticale: denso al bordo inferiore, si apre in volute alte ben leggibili
      float heightFade = smoothstep(0.64, 0.0, vUv.y + (s1 - 0.5) * 0.34);
      float wispMask = smoothstep(0.24, 0.72, s1 * 0.58 + s2 * 0.54);
      float baseAnchor = smoothstep(0.20, 0.0, vUv.y) * (0.68 + 0.32 * s2);

      float density = max(heightFade * wispMask, baseAnchor) * clamp(uFogScale, 0.0, 1.6);
      float alpha = 0.75 * clamp(density * 0.78, 0.0, 0.80);
      if (alpha < 0.005) discard;

      if (uDayMode > 0.5) {
        // Polvere dorata e riverbero di calore che salgono dal bordo inferiore nel pomeriggio rovente
        float dustAlpha = clamp(density * 0.36, 0.0, 0.40);
        vec3 dustDark = vec3(0.76, 0.54, 0.30);
        vec3 dustLight = vec3(1.0, 0.86, 0.58);
        vec3 col = mix(dustDark, dustLight, smoothstep(0.30, 0.75, s2));
        gl_FragColor = vec4(col, dustAlpha);
        return;
      }

      // Alternanza organica tra banchi di fumo scuro fuligginoso e volute chiare lunari/calde
      float flicker = 0.88 + 0.12 * sin(uTime * 6.4);
      float warmZone = smoothstep(0.38, 0.0, vUv.y) * uFireIntensity * flicker;
      float bandWave = sin((vUv.x * 3.2 + pan * 1.2) * 3.14159 - uTime * 0.28 + (s2 - s1) * 3.2) * 0.5 + 0.5;
      float lightMix = smoothstep(0.32, 0.72, bandWave * 0.65 + s2 * 0.45);

      vec3 darkSmoke = mix(vec3(0.06, 0.07, 0.10), vec3(0.24, 0.11, 0.05), warmZone * 0.35);
      vec3 lightSmoke = mix(vec3(0.42, 0.46, 0.54), vec3(0.76, 0.42, 0.22), warmZone * 0.52);
      vec3 col = mix(darkSmoke, lightSmoke, lightMix);

      gl_FragColor = vec4(col, alpha);
    }
  `;

  // Shader per SPRITE 2D sul piano 3D (combattenti come KKK) con illuminazione adattiva allo stage
  const SPRITE_VS = `
    attribute vec3 aPos;
    attribute vec2 aUv;
    uniform mat4 uProjView;
    uniform mat4 uModel;
    uniform vec4 uUvRect;
    uniform float uFlipX;
    varying vec2 vUv;
    varying vec2 vLocal;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vLocal = aPos.xy; // x in [-0.5..0.5], y in [0..1]
      float u = uFlipX > 0.5 ? (1.0 - aUv.x) : aUv.x;
      vUv = vec2(mix(uUvRect.x, uUvRect.z, u), mix(uUvRect.y, uUvRect.w, aUv.y));
      gl_Position = uProjView * wp;
    }
  `;

  const SPRITE_FS = `
    precision highp float;
    varying vec2 vUv;
    varying vec2 vLocal;
    varying vec3 vWorldPos;
    uniform sampler2D uTex;
    uniform float uUseStageLight;
    uniform vec2 uEdgeStep;
    uniform vec3 uAmbient;
    uniform float uContrast;
    uniform vec3 uFireCol;
    uniform float uFireSide;
    uniform float uFirePower;
    uniform vec3 uMoonCol;
    uniform float uOpacity;
    uniform vec3 uMotion;
    void main() {
      vec4 tex = texture2D(uTex, vUv);
      if(uMotion.x!=0.0){
        float reach=uMotion.z>0.0?smoothstep(0.05,0.26,-vLocal.x)*(1.0-smoothstep(.22,.38,abs(vLocal.y-.52))):1.0;
        vec4 sum=vec4(tex.rgb*tex.a,tex.a)*5.0;
        for(int i=1;i<=4;i++){
          vec4 tap=texture2D(uTex,vUv+uMotion.xy*reach*float(i));
          sum+=vec4(tap.rgb*tap.a,tap.a)*(5.0-float(i));
        }
        tex=vec4(sum.rgb/max(sum.a,0.001),sum.a/15.0);
      }
      if (tex.a < 0.06) discard;
      vec3 col = tex.rgb;
      if (uUseStageLight > 0.5) {
        // 1. Aumenta il contrasto locale per far staccare pieghe e ombre scure nella notte
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        float contrast = mix(1.0, uContrast, smoothstep(0.23, 0.43, vLocal.y));
        col = clamp((col - 0.5) * contrast + 0.5, 0.0, 1.0);
        // Scurisce le ombre profonde verso il blu-notte dello stage
        vec3 base = col * uAmbient;

        // 2. Luce calda direzionale + sfarfallante dai fuochi sul lato esposto alla croce
        float sideGrad = clamp(0.5 + vLocal.x * uFireSide * 1.9, 0.0, 1.0);
        float heightGrad = smoothstep(0.05, 0.85, vLocal.y);
        float highlightMask = smoothstep(0.22, 0.88, luma);
        vec3 fireKey = col * uFireCol * uFirePower * (0.28 + 0.72 * sideGrad) * (0.55 + 0.45 * heightGrad);
        // Rim caldo sui bordi/pieghe chiare rivolte verso il fuoco
        vec3 fireRim = uFireCol * uFirePower * highlightMask * pow(sideGrad, 1.6) * 0.42;

        // 3. Rim freddo lunare leggero sul lato opposto in alto (cappuccio e spalle)
        float oppSide = 1.0 - sideGrad;
        vec3 moonRim = uMoonCol * highlightMask * smoothstep(0.45, 0.95, vLocal.y) * (0.35 + 0.65 * oppSide) * 0.48;

        // 4. Leggero scurimento ai piedi per integrarsi nel fango in ombra
        float footAO = mix(0.82, 1.0, smoothstep(0.18, 0.42, vLocal.y));
        float left = 1.0-texture2D(uTex, vUv-vec2(uEdgeStep.x,0.0)).a;
        float right = 1.0-texture2D(uTex, vUv+vec2(uEdgeStep.x,0.0)).a;
        float top = 1.0-texture2D(uTex, vUv-vec2(0.0,uEdgeStep.y)).a;
        float facing = 0.5+0.5*uFireSide;
        float warm = mix(left,right,facing);
        float cool = max(top,mix(right,left,facing));
        vec3 edge = warm*uFireCol*uFirePower*0.38 + cool*uMoonCol*0.26;
        col = (base + fireKey + fireRim + moonRim + edge) * footAO;
      }
      gl_FragColor = vec4(col, tex.a * uOpacity);
    }
  `;

  // Shader per OMBRE DERIVATE DALLO SPRITE proiettate sul terreno (segue animazione, silhouette e vento)
  const SPRITE_SHADOW_VS = `
    ${WIND}
    attribute vec3 aPos;
    attribute vec2 aUv;
    uniform mat4 uProjView;
    uniform vec3 uBasePos;
    uniform vec2 uSize;
    uniform vec2 uCastDir;
    uniform float uCastLen;
    uniform vec2 uShadowRight;
    uniform vec2 uSlope;
    uniform float uFootRatio;
    uniform float uWind;
    uniform float uTime;
    uniform vec4 uUvRect;
    uniform float uFlipX;
    varying vec2 vUv;
    varying float vHeightNorm;
    varying vec3 vWorldPos;
    void main() {
      // Senza max(0.0): così l'interpolazione lineare porta h esattamente a 0.0 sui piedi (aPos.y == uFootRatio)
      float h = aPos.y - uFootRatio;
      float sway = uWind > 0.0 ? gust(uBasePos.xz, uTime)*uWind*max(0.0,h)*uSize.x : 0.0;
      float dx = uShadowRight.x * aPos.x * uSize.x + sway + uCastDir.x * h * uSize.y * uCastLen;
      float dz = uShadowRight.y * aPos.x * uSize.x + uCastDir.y * h * uSize.y * uCastLen;
      float wx = uBasePos.x + dx;
      float wz = uBasePos.z + dz;
      float wy = uBasePos.y + 0.024 + dx * uSlope.x + dz * uSlope.y;
      vWorldPos = vec3(wx, wy, wz);
      vHeightNorm = clamp(h / max(1.0 - uFootRatio, 0.1), 0.0, 1.0);
      float u = uFlipX > 0.5 ? (1.0 - aUv.x) : aUv.x;
      vUv = vec2(mix(uUvRect.x, uUvRect.z, u), mix(uUvRect.y, uUvRect.w, aUv.y));
      gl_Position = uProjView * vec4(vWorldPos, 1.0);
    }
  `;

  const SPRITE_SHADOW_FS = `
    precision highp float;
    varying vec2 vUv;
    varying float vHeightNorm;
    varying vec3 vWorldPos;
    uniform sampler2D uTex;
    uniform float uAlpha;
    uniform float uContact;
    uniform vec3 uCamPos;
    uniform vec3 uFogColor;
    uniform float uFogDensity;
    void main() {
      vec4 tex = texture2D(uTex, vUv);
      if (tex.a < 0.25) discard;
      float distCam = length(uCamPos - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 1.65));
      float fade = mix(1.0, 0.32, vHeightNorm) * (1.0 - clamp(fogFactor * 0.85, 0.0, 0.85));
      if (uContact > 0.5) fade *= 1.0 - smoothstep(0.04, 0.23, vHeightNorm);
      gl_FragColor = vec4(0.03, 0.02, 0.02, tex.a * uAlpha * fade);
    }
  `;

  // Shader dedicato agli SPRITE FIAMMA PIXELATI 3D (campiona fire_spritesheet.png con NEAREST)
  const FIRE_VS = `
    uniform float uTime;
    attribute vec3 aCenter;
    attribute vec2 aCorner;
    attribute vec2 aSize;
    attribute vec4 aUvRect;
    attribute float aAlpha;
    uniform mat4 uProjView;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    varying vec2 vUv;
    varying float vAlpha;
    void main() {
      // Billboard ancorato alla base (aCorner.y in [0..1]) così le fiamme salgono dal legno
      vec3 wp = aCenter + uCamRight * (aCorner.x * aSize.x) + uCamUp * (aCorner.y * aSize.y);
      float draft = sin(uTime*3.1 + aCenter.x*1.7) + 0.42*sin(uTime*7.7 + aCenter.y*4.8);
      wp += uCamRight * (draft * aCorner.y * aSize.y * 0.115);
      vUv = vec2(mix(aUvRect.x, aUvRect.z, aCorner.x + 0.5), mix(aUvRect.w, aUvRect.y, aCorner.y));
      vAlpha = aAlpha;
      gl_Position = uProjView * vec4(wp, 1.0);
    }
  `;

  const FIRE_FS = `
    precision highp float;
    varying vec2 vUv;
    varying float vAlpha;
    uniform sampler2D uFireTex;
    uniform float uIntensity;
    void main() {
      vec4 tex = texture2D(uFireTex, vUv);
      if (tex.a < 0.08) discard;
      // Spinge leggermente il nucleo bianco-oro mantenendo i pixel netti
      vec3 col = tex.rgb * vec3(1.05, 0.85, 0.64) * (0.95 + 0.22 * uIntensity);
      gl_FragColor = vec4(col, tex.a * vAlpha * clamp(uIntensity, 0.0, 1.35));
    }
  `;

  // Particelle 3D: scintille PIXELATE (quadrati netti) e fumo/foschia morbida
  const PARTICLE_VS = `
    attribute vec3 aCenter;
    attribute vec2 aCorner;
    attribute float aSize;
    attribute vec4 aColor;
    attribute float aKind;
    uniform mat4 uProjView;
    uniform vec3 uCamRight;
    uniform vec3 uCamUp;
    varying vec2 vCorner;
    varying vec4 vColor;
    varying float vKind;
    void main() {
      vec3 wp = aCenter + (uCamRight * aCorner.x + uCamUp * aCorner.y) * aSize;
      vCorner = aCorner;
      vColor = aColor;
      vKind = aKind;
      gl_Position = uProjView * vec4(wp, 1.0);
    }
  `;

  const PARTICLE_FS = `
    precision highp float;
    varying vec2 vCorner;
    varying vec4 vColor;
    varying float vKind;
    void main() {
      float alpha = 0.0;
      if (vKind < 0.5) {
        // Brace tonda in primo piano con nucleo luminoso e bordo morbido
        float d = length(vCorner);
        if (d > 1.0) discard;
        alpha = smoothstep(1.0, 0.2, d);
      } else if (vKind < 1.5) {
        // Scintilla / brace PIXELATA sulle croci
        float box = max(abs(vCorner.x), abs(vCorner.y));
        if (box > 0.78) discard;
        alpha = 1.0;
      } else {
        // Fumo / foschia organica con bordi leggermente frastagliati
        float d = length(vCorner);
        float wisp = 0.85 + 0.15 * sin(vCorner.x * 5.0 + vCorner.y * 4.0) * cos(vCorner.y * 6.0 - vCorner.x * 3.0);
        alpha = smoothstep(1.0, 0.05, d / wisp);
        alpha = pow(alpha, 1.5) * 0.92;
      }
      if (alpha < 0.01) discard;
      gl_FragColor = vec4(vColor.rgb, vColor.a * alpha);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error('Shader compile error: ' + log);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
    }
    return p;
  }

  function createTextureFromSource(gl, source, { repeat = true, nearest = false } = {}) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
    return tex;
  }

  function createSolidTexture(gl, r, g, b, a = 255) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return tex;
  }

  function createEngine(canvas, onTextureReady) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: true,
      preserveDrawingBuffer: true
    });
    if (!gl) throw new Error('WebGL non supportato in questo browser.');

    const skyProg = createProgram(gl, SKY_VS, SKY_FS);
    const fgSmokeProg = createProgram(gl, SKY_VS, FG_SMOKE_FS);
    const insertProg = createProgram(gl, SKY_VS, `
      precision mediump float;
      varying vec2 vUv;
      uniform sampler2D uInsert;
      void main(){ gl_FragColor=texture2D(uInsert,vec2(vUv.x,1.0-vUv.y)); }
    `);
    // Sample the composited actors and links together to keep their focus continuous.
    const focusProg=createProgram(gl,SKY_VS,`
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uInsert;
      uniform vec4 uFocus;
      uniform bool uStage;
      void main(){
        vec2 uv=uStage?vUv:vec2(vUv.x,1.0-vUv.y);
        float x=uFocus.z<0.0?abs(uv.x-.5):uv.x;
        float radius=mix(uFocus.x,uFocus.y,smoothstep(abs(uFocus.z),uFocus.w,x));
        vec4 src=texture2D(uInsert,uv);
        if(radius<.15){gl_FragColor=src;return;}
        vec4 sum=vec4(src.rgb*src.a,src.a)*2.0;
        vec2 d=vec2(1.,0.);
        for(int i=0;i<12;i++){
          vec2 offset=d*sqrt((float(i)+.5)/12.)*radius/vec2(1536.,768.);
          vec4 tap=texture2D(uInsert,uv+offset);
          sum+=vec4(tap.rgb*tap.a,tap.a);
          d=mat2(-.73737,.67549,-.67549,-.73737)*d;
        }
        gl_FragColor=vec4(sum.rgb/max(.001,sum.a),sum.a/14.);
      }
    `);
    const meshProg = createProgram(gl, MESH_VS, MESH_FS);
    const spriteProg = createProgram(gl, SPRITE_VS, SPRITE_FS);
    const spriteShadowProg = createProgram(gl, SPRITE_SHADOW_VS, SPRITE_SHADOW_FS);
    const fireProg = createProgram(gl, FIRE_VS, FIRE_FS);
    const particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);

    const spriteGeo = uploadGeometry(buildQuad(1, 1, true));

    const skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const whiteTex = createSolidTexture(gl, 255, 255, 255, 255);
    const flatNormalTex = createSolidTexture(gl, 128, 128, 255, 255);
    const shadowGeo = uploadGeometry(buildPlane(1, 1, 1, 1, [1, 1]));
    const shadowTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, 'rgba(6,4,4,0.82)');
      g.addColorStop(0.45, 'rgba(8,5,5,0.48)');
      g.addColorStop(0.8, 'rgba(8,5,5,0.16)');
      g.addColorStop(1, 'rgba(8,5,5,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return createTextureFromSource(gl, c, { repeat: false, nearest: false });
    })();

    // Buffer dinamico sprite fiamme pixelate
    const MAX_FIRES = 260;
    const fCenterBuf = gl.createBuffer();
    const fCornerBuf = gl.createBuffer();
    const fSizeBuf = gl.createBuffer();
    const fUvBuf = gl.createBuffer();
    const fAlphaBuf = gl.createBuffer();
    const fIdxBuf = gl.createBuffer();

    const fIdx = new Uint16Array(MAX_FIRES * 6);
    const fCorners = new Float32Array(MAX_FIRES * 8);
    for (let i = 0; i < MAX_FIRES; i++) {
      const v = i * 4;
      fIdx[i * 6 + 0] = v; fIdx[i * 6 + 1] = v + 1; fIdx[i * 6 + 2] = v + 2;
      fIdx[i * 6 + 3] = v; fIdx[i * 6 + 4] = v + 2; fIdx[i * 6 + 5] = v + 3;
      const c = i * 8;
      // Ancorato in basso (y = 0..1), centrato in x (-0.5..+0.5)
      fCorners[c + 0] = -0.5; fCorners[c + 1] = 0.0;
      fCorners[c + 2] = 0.5;  fCorners[c + 3] = 0.0;
      fCorners[c + 4] = 0.5;  fCorners[c + 5] = 1.0;
      fCorners[c + 6] = -0.5; fCorners[c + 7] = 1.0;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fIdxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, fIdx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, fCornerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, fCorners, gl.STATIC_DRAW);

    const fCenterArr = new Float32Array(MAX_FIRES * 12);
    const fSizeArr = new Float32Array(MAX_FIRES * 8);
    const fUvArr = new Float32Array(MAX_FIRES * 16);
    const fAlphaArr = new Float32Array(MAX_FIRES * 4);

    // Buffer dinamico particelle (braci/scintille + fumo/foschia)
    const MAX_PARTICLES = 1400;
    const pCenterBuf = gl.createBuffer();
    const pCornerBuf = gl.createBuffer();
    const pSizeBuf = gl.createBuffer();
    const pColorBuf = gl.createBuffer();
    const pKindBuf = gl.createBuffer();
    const pIdxBuf = gl.createBuffer();

    const pIdx = new Uint16Array(MAX_PARTICLES * 6);
    const pCorners = new Float32Array(MAX_PARTICLES * 8);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const v = i * 4;
      pIdx[i * 6 + 0] = v; pIdx[i * 6 + 1] = v + 1; pIdx[i * 6 + 2] = v + 2;
      pIdx[i * 6 + 3] = v; pIdx[i * 6 + 4] = v + 2; pIdx[i * 6 + 5] = v + 3;
      const c = i * 8;
      pCorners[c + 0] = -1; pCorners[c + 1] = -1;
      pCorners[c + 2] = 1;  pCorners[c + 3] = -1;
      pCorners[c + 4] = 1;  pCorners[c + 5] = 1;
      pCorners[c + 6] = -1; pCorners[c + 7] = 1;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pIdxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pIdx, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, pCornerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, pCorners, gl.STATIC_DRAW);

    const pCenterArr = new Float32Array(MAX_PARTICLES * 12);
    const pSizeArr = new Float32Array(MAX_PARTICLES * 4);
    const pColorArr = new Float32Array(MAX_PARTICLES * 16);
    const pKindArr = new Float32Array(MAX_PARTICLES * 4);

    function uploadGeometry(geo) {
      const pos = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, pos);
      gl.bufferData(gl.ARRAY_BUFFER, geo.pos, gl.STATIC_DRAW);
      const nor = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, nor);
      gl.bufferData(gl.ARRAY_BUFFER, geo.nor, gl.STATIC_DRAW);
      const uv = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uv);
      gl.bufferData(gl.ARRAY_BUFFER, geo.uv, gl.STATIC_DRAW);
      const idx = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
      return { pos, nor, uv, idx, count: geo.idx.length };
    }

    let pendingTextures=0;
    function loadTexture(url, { repeat = true, nearest = false, fallback = [60, 50, 45, 255] } = {}) {
      const tex = createSolidTexture(gl, fallback[0], fallback[1], fallback[2], fallback[3]);
      const isPOT = n => n > 0 && (n & (n - 1)) === 0;
      const toPOT = n => Math.min(2048, Math.max(64, 1 << Math.round(Math.log2(n))));
      const img = new Image();
      pendingTextures++;
      img.onerror=()=>{pendingTextures--;onTextureReady?.()};
      img.decoding = 'async';
      img.onload = () => {
        pendingTextures--;
        let source = img;
        const w = img.naturalWidth, h = img.naturalHeight;
        // WebGL 1 richiede dimensioni potenza di 2 per gl.REPEAT: adatta automaticamente le texture NPOT.
        if (repeat && (!isPOT(w) || !isPOT(h))) {
          const c = document.createElement('canvas');
          c.width = toPOT(w);
          c.height = toPOT(h);
          const ctx = c.getContext('2d');
          ctx.imageSmoothingEnabled = !nearest;
          ctx.drawImage(img, 0, 0, c.width, c.height);
          source = c;
        }
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
        onTextureReady?.();
      };
      img.src = url;
      return tex;
    }

    function uploadImageTexture(img) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    }

    function loc(prog, name) {
      return gl.getUniformLocation(prog, name);
    }

    const dimTex=createSolidTexture(gl,5,9,24);
    let backdrop,backW,backH;
    function fullscreenTexture(texture,focus,stage=false){
        const program=focus?focusProg:insertProg;
        gl.useProgram(program);
        if(focus){
          gl.uniform4fv(loc(program,'uFocus'),focus);
          gl.uniform1i(loc(program,'uStage'),stage?1:0);
        }
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.uniform1i(loc(program,'uInsert'),0);
        const pos=gl.getAttribLocation(program,'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);
        gl.enableVertexAttribArray(pos);
        gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        gl.disableVertexAttribArray(pos);
    }
    function renderFrame(scene, camera, fighters, options) {
      const w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.03, 0.04, 0.07, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if(camera.insert){
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        fullscreenTexture(camera.insert,camera.focus);
        return;
      }

      const aspect = camera.aspect ?? w / Math.max(h, 1);
      const proj = mat4Perspective((camera.fov || 30) * Math.PI / 180, aspect, 0.2, 140);
      const eye = [camera.x, camera.y, camera.z];
      const target = [camera.lookX ?? camera.x, camera.lookY ?? 1.55, camera.lookZ ?? 0];
      const view = mat4LookAt(eye, target, [0, 1, 0]);
      const projView = mat4Mul(proj, view);

      const camRight = [view[0], view[4], view[8]];
      const camUp = [view[1], view[5], view[9]];

      const neutral = !!options.neutral;
      const showForeground = options.foreground ?? true;
      const fireIntensity = neutral ? 0 : (options.fireIntensity ?? 1);
      const fogScale = neutral ? 0 : (options.fogScale ?? 1);
      const beams = !neutral && scene.searchlights;
      function bindSearchlights(program) {
        gl.uniform1f(loc(program,'uBeamFog'),beams ? fogScale : -1);
        if(beams) gl.uniform4fv(loc(program,'uBeams[0]'),beams);
      }

      // 1. Cielo
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(skyProg);
      bindSearchlights(skyProg);
      if(beams){
        gl.uniform3fv(loc(skyProg,'uEye'),eye);
        gl.uniformMatrix3fv(loc(skyProg,'uSkyRay'),false,[
          ...camRight.map(v=>v/proj[0]), ...camUp.map(v=>v/proj[5]),
          -view[2],-view[6],-view[10]
        ]);
      }
      const aSky = gl.getAttribLocation(skyProg, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      gl.enableVertexAttribArray(aSky);
      gl.vertexAttribPointer(aSky, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(loc(skyProg, 'uTime'), options.time);
      gl.uniform1f(loc(skyProg, 'uCamX'), camera.x);
      gl.uniform1f(loc(skyProg, 'uFireIntensity'), fireIntensity);
      gl.uniform1f(loc(skyProg, 'uNeutral'), neutral ? 1 : 0);
      gl.uniform1f(loc(skyProg, 'uDayMode'), scene.skyMode === 'day' ? 1 : 0);
      gl.uniform3fv(loc(skyProg, 'uSkyTop'), scene.skyTop);
      gl.uniform3fv(loc(skyProg, 'uSkyMid'), scene.skyMid);
      gl.uniform3fv(loc(skyProg, 'uSkyHorizon'), scene.skyHorizon);
      gl.uniform3fv(loc(skyProg, 'uFireGlow'), scene.fireGlow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(aSky);

      // 2. Mesh 3D con normal mapping
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);

      const lights = neutral ? [] : (scene.lights || []);
      const lightPos = new Float32Array(MAX_LIGHTS * 3);
      const lightCol = new Float32Array(MAX_LIGHTS * 3);
      const lightRad = new Float32Array(MAX_LIGHTS);
      const lightCount = Math.min(lights.length, MAX_LIGHTS);
      for (let i = 0; i < lightCount; i++) {
        const L = lights[i];
        lightPos[i * 3] = L.pos[0]; lightPos[i * 3 + 1] = L.pos[1]; lightPos[i * 3 + 2] = L.pos[2];
        lightCol[i * 3] = L.col[0] * fireIntensity;
        lightCol[i * 3 + 1] = L.col[1] * fireIntensity;
        lightCol[i * 3 + 2] = L.col[2] * fireIntensity;
        lightRad[i] = L.radius;
      }

      gl.useProgram(meshProg);
      gl.uniformMatrix4fv(loc(meshProg, 'uProjView'), false, projView);
      gl.uniform3fv(loc(meshProg, 'uCamPos'), eye);
      bindSearchlights(meshProg);
      gl.uniform3fv(loc(meshProg, 'uMoonDir'), scene.moonDir);
      gl.uniform3fv(loc(meshProg, 'uMoonColor'), neutral ? [0.7, 0.72, 0.76] : scene.moonColor);
      gl.uniform3fv(loc(meshProg, 'uAmbientSky'), neutral ? [0.45, 0.48, 0.54] : scene.ambientSky);
      gl.uniform3fv(loc(meshProg, 'uAmbientGround'), neutral ? [0.3, 0.32, 0.36] : scene.ambientGround);
      gl.uniform3fv(loc(meshProg, 'uLightPos[0]'), lightPos);
      gl.uniform3fv(loc(meshProg, 'uLightCol[0]'), lightCol);
      gl.uniform1fv(loc(meshProg, 'uLightRad[0]'), lightRad);
      gl.uniform1i(loc(meshProg, 'uLightCount'), lightCount);
      gl.uniform3fv(loc(meshProg, 'uFogColor'), scene.fogColor);
      gl.uniform1f(loc(meshProg, 'uFogDensity'), scene.fogDensity * fogScale);
      gl.uniform1f(loc(meshProg, 'uMistHeight'), scene.mistHeight);
      gl.uniform1f(loc(meshProg, 'uMistDensity'), scene.mistDensity * fogScale);
      gl.uniform3fv(loc(meshProg, 'uSkyTop'), scene.skyTop);
      gl.uniform3fv(loc(meshProg, 'uSkyHorizon'), scene.skyHorizon);
      gl.uniform1f(loc(meshProg, 'uTime'), options.time);

      const aMPos = gl.getAttribLocation(meshProg, 'aPos');
      const aMNor = gl.getAttribLocation(meshProg, 'aNor');
      const aMUv = gl.getAttribLocation(meshProg, 'aUv');
      gl.enableVertexAttribArray(aMPos);
      gl.enableVertexAttribArray(aMNor);
      gl.enableVertexAttribArray(aMUv);

      const drawList = neutral ? scene.neutralMeshes : scene.meshes;
      const opaque = [];
      const blended = [];
      for (const m of drawList) {
        if (m.blend) blended.push(m);
        else opaque.push(m);
      }

      function drawMeshItem(m) {
        gl.bindBuffer(gl.ARRAY_BUFFER, m.geo.pos);
        gl.vertexAttribPointer(aMPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.geo.nor);
        gl.vertexAttribPointer(aMNor, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.geo.uv);
        gl.vertexAttribPointer(aMUv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.geo.idx);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, m.tex || whiteTex);
        gl.uniform1i(loc(meshProg, 'uTex'), 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, m.normalTex || flatNormalTex);
        gl.uniform1i(loc(meshProg, 'uNormalTex'), 1);
        gl.uniform1f(loc(meshProg, 'uNormalStrength'), m.normalTex ? (m.normalStrength ?? 1.0) : 0.0);

        gl.uniformMatrix4fv(loc(meshProg, 'uModel'), false, m.model);
        gl.uniform4fv(loc(meshProg, 'uUvRect'), m.uvRect || [0, 0, 1, 1]);
        gl.uniform4fv(loc(meshProg, 'uColor'), m.color || [1, 1, 1, 1]);
        const em = m.emissive ? [m.emissive[0] * fireIntensity, m.emissive[1] * fireIntensity, m.emissive[2] * fireIntensity] : [0, 0, 0];
        gl.uniform3fv(loc(meshProg, 'uEmissive'), em);
        gl.uniform1f(loc(meshProg, 'uEmberGlow'), m.emberGlow ? m.emberGlow * fireIntensity : 0.0);
        gl.uniform1f(loc(meshProg, 'uAlphaCutoff'), m.alphaCutoff ?? 0.01);
        gl.uniform1f(loc(meshProg, 'uSpecPower'), m.specPower ?? 0.0);
        gl.uniform1f(loc(meshProg, 'uWind'), m.wind ?? 0);
        gl.uniform1f(loc(meshProg, 'uGroundPuddles'), Number(m.puddles || 0));
        gl.uniform2f(loc(meshProg,'uAtmosphere'),m.desaturate ?? 0,m.shimmer ?? 0);
        gl.drawElements(gl.TRIANGLES, m.geo.count, gl.UNSIGNED_SHORT, 0);
      }

      gl.disable(gl.BLEND);
      for (const m of opaque) drawMeshItem(m);

      // 2b. Ombre a terra per volumi 3D (fienile, croci, pali)
      if (!neutral && scene.shadows && scene.shadows.length) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const sh of scene.shadows) {
          drawMeshItem({
            geo: shadowGeo,
            tex: shadowTex,
            model: sh.model,
            color: [0.04, 0.03, 0.03, sh.alpha ?? 0.72],
            alphaCutoff: 0.01
          });
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }

      // 2c. Ombre DERIVATE DAGLI SPRITE (piante, prop e combattenti — seguono silhouette, animazione e vento!)
      const hasSpriteShadows = (!neutral && scene.spriteShadows && scene.spriteShadows.length) || (fighters && fighters.length);
      if (hasSpriteShadows) {
        gl.useProgram(spriteShadowProg);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.uniformMatrix4fv(loc(spriteShadowProg, 'uProjView'), false, projView);
        gl.uniform1f(loc(spriteShadowProg, 'uTime'), options.time);
        gl.uniform3fv(loc(spriteShadowProg, 'uCamPos'), eye);
        gl.uniform3fv(loc(spriteShadowProg, 'uFogColor'), scene.fogColor);
        gl.uniform1f(loc(spriteShadowProg, 'uFogDensity'), neutral ? 0 : scene.fogDensity * fogScale);

        const aSSPos = gl.getAttribLocation(spriteShadowProg, 'aPos');
        const aSSUv = gl.getAttribLocation(spriteShadowProg, 'aUv');
        gl.enableVertexAttribArray(aSSPos);
        gl.enableVertexAttribArray(aSSUv);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteGeo.pos);
        gl.vertexAttribPointer(aSSPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteGeo.uv);
        gl.vertexAttribPointer(aSSUv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spriteGeo.idx);

        const drawDerivedShadow = (s) => {
          if (!s.tex) return;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, s.tex);
          gl.uniform1i(loc(spriteShadowProg, 'uTex'), 0);
          gl.uniform3fv(loc(spriteShadowProg, 'uBasePos'), s.basePos);
          gl.uniform2fv(loc(spriteShadowProg, 'uSize'), s.size);
          gl.uniform2fv(loc(spriteShadowProg, 'uCastDir'), s.castDir);
          gl.uniform1f(loc(spriteShadowProg, 'uCastLen'), s.castLen);
          gl.uniform2f(loc(spriteShadowProg,'uShadowRight'),Math.cos(s.yaw||0),-Math.sin(s.yaw||0));
          gl.uniform2fv(loc(spriteShadowProg, 'uSlope'), s.slope || [0, 0]);
          gl.uniform1f(loc(spriteShadowProg, 'uFootRatio'), s.footRatio || 0);
          gl.uniform1f(loc(spriteShadowProg, 'uWind'), s.wind || 0);
          gl.uniform4fv(loc(spriteShadowProg, 'uUvRect'), s.uvRect || [0, 0, 1, 1]);
          gl.uniform1f(loc(spriteShadowProg, 'uFlipX'), s.flipX ? 1 : 0);
          gl.uniform1f(loc(spriteShadowProg, 'uAlpha'), s.alpha ?? 0.68);
          gl.uniform1f(loc(spriteShadowProg, 'uContact'), s.contact ? 1 : 0);
          gl.drawElements(gl.TRIANGLES, spriteGeo.count, gl.UNSIGNED_SHORT, 0);
        };

        if (!neutral && scene.spriteShadows) {
          for (const s of scene.spriteShadows) drawDerivedShadow(s);
        }
        if (fighters && fighters.length) {
          for (const f of fighters) {
            if (!f.tex || f.effect) continue;
            const height = f.height || 3.45;
            const width = height * (f.cellAspect || 1);
            // Direzione ombra proiettata: dal sole (se stage diurno) o dalla croce principale più vicina
            let cx = 0.28, cz = 0.96;
            if (!neutral && scene.sunShadowDir) {
              cx = scene.sunShadowDir[0];
              cz = scene.sunShadowDir[1];
            } else if (!neutral && lights.length) {
              const d0 = Math.hypot(f.x - lights[0].pos[0], f.z - lights[0].pos[2]);
              const d1 = lights.length > 1 ? Math.hypot(f.x - lights[1].pos[0], f.z - lights[1].pos[2]) : 999;
              const L = d0 <= d1 ? lights[0].pos : lights[1].pos;
              const dx = f.x - L[0], dz = f.z - L[2];
              const len = Math.hypot(dx, dz) || 1;
              cx = dx / len; cz = dz / len;
            }
            const prone = f.groundSquash || 0;
            const cast = {
              yaw: f.yaw,
              tex: f.tex,
              basePos: [f.x, 0, f.z],
              size: [width * (1 + 0.08 * prone), height * (1 - 0.18 * prone)],
              castDir: prone > 0.2 ? [0, 1] : [cx, cz],
              castLen: neutral ? 0.42 : prone > 0.2 ? 0.24 : (scene.sunShadowLen ?? 0.72),
              slope: [0, 0],
              footRatio: f.footRatio || 0,
              wind: 0,
              uvRect: f.uvRect,
              flipX: f.flipX,
              alpha: (neutral ? 0.36 : (prone > 0.2 ? 0.82 : 0.68)) / (1 + (f.y || 0)*2)
            };
            drawDerivedShadow(cast);
            if (!neutral && !f.y) {
              drawDerivedShadow({...cast, contact: true, castLen: 0.48, castDir: [0,1], alpha: 0.78});
            }
          }
        }
        gl.disableVertexAttribArray(aSSPos);
        gl.disableVertexAttribArray(aSSUv);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }

      // 3. Fumo e foschia dietro le fiamme
      if (!neutral && scene.particles && scene.particles.length) {
        renderParticles(scene.particles, projView, camRight, camUp, -999, -0.2, false, fireIntensity, fogScale);
      }

      // 4. Sprite fiamme PIXELATE realistiche (fire_spritesheet.png)
      if (!neutral && scene.fireSprites && scene.fireSprites.length && scene.fireTex && fireIntensity > 0.01) {
        renderFireSprites(scene.fireSprites, scene.fireTex, scene.fireGrid || [8, 2], projView, camRight, camUp, options.time, fireIntensity);
      }

      // 5. Scintille pixelate dietro il primo piano
      if (!neutral && scene.particles && scene.particles.length) {
        renderParticles(scene.particles, projView, camRight, camUp, -999, -0.2, true, fireIntensity, fogScale);
      }

      // 5b. Combattenti 2D ancorati sul piano 3D (es. KKK in Idle)
      if(camera.defocus>.15){
        gl.activeTexture(gl.TEXTURE0);
        backdrop??=createSolidTexture(gl,0,0,0);
        gl.bindTexture(gl.TEXTURE_2D,backdrop);
        if(w!==backW||h!==backH){
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          backW=w;backH=h;
        }
        gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
        gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
        fullscreenTexture(backdrop,[camera.defocus,camera.defocus,0,1],true);
        gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
      }
      if(camera.dim>0){
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendColor(0,0,0,camera.dim);
        gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);
        fullscreenTexture(dimTex);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
      }
      if (fighters && fighters.length) {
        gl.useProgram(spriteProg);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(true);
        gl.uniformMatrix4fv(loc(spriteProg, 'uProjView'), false, projView);
        const aSPos = gl.getAttribLocation(spriteProg, 'aPos');
        const aSUv = gl.getAttribLocation(spriteProg, 'aUv');
        gl.enableVertexAttribArray(aSPos);
        gl.enableVertexAttribArray(aSUv);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteGeo.pos);
        gl.vertexAttribPointer(aSPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteGeo.uv);
        gl.vertexAttribPointer(aSUv, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spriteGeo.idx);

        const fighterLighting = !neutral && (options.fighterLighting ?? true);
        const fl = scene.fighterLight || { ambient: [0.55, 0.58, 0.68], contrast: 1.25, fireScale: 0.55, moonColor: [0.35, 0.48, 0.72] };
        for (const f of fighters) {
          if (!f.tex) continue;
          const prone = f.groundSquash || 0;
          const height = (f.height || 3.45) * (1 - 0.18 * prone);
          const width = (f.height || 3.45) * (f.cellAspect || 1) * (1 + 0.08 * prone);
          const rx = -0.52 * prone;
          // Rotate the prone sprite about its ground contact, not the transparent padding.
          const pad = height * (f.footRatio || 0);
          const model = mat4TRS(f.x, (f.y || 0) - pad * Math.cos(rx), f.z - pad * Math.sin(rx),
            rx, f.yaw || 0, f.tilt || 0, width, height, 1);

          // Calcola direzione e intensità luce calda (sole basso in stage diurno, oppure fuochi dinamici)
          let fireSide = -1.0, firePower = 0.0;
          let fireCol = [1.0, 0.46, 0.14];
          if (fighterLighting && fl.sunSide != null) {
            fireSide = fl.sunSide;
            fireCol = fl.sunColor || [1.0, 0.76, 0.36];
            firePower = (fl.fireScale ?? 0.55) * (0.65 + 0.35 * fireIntensity);
          } else if (fighterLighting && lights.length) {
            let bestW = 0, weightedSide = 0, sumCol = [0, 0, 0];
            for (let i = 0; i < lightCount; i++) {
              const L = lights[i];
              const dx = L.pos[0] - f.x, dz = L.pos[2] - f.z;
              const dist = Math.hypot(dx, dz);
              const w = 1 / (1 + (dist * dist) / Math.max(L.radius * L.radius, 1));
              weightedSide += Math.sign(dx || -1) * w;
              sumCol[0] += L.col[0] * w;
              sumCol[1] += L.col[1] * w;
              sumCol[2] += L.col[2] * w;
              bestW += w;
            }
            if (bestW > 0.001) {
              fireSide = Math.max(-1, Math.min(1, weightedSide / bestW));
              const peak = Math.max(sumCol[0], sumCol[1], sumCol[2], 0.001);
              fireCol = [sumCol[0] / peak, sumCol[1] / peak, sumCol[2] / peak];
              firePower = Math.min(1.25, peak * fl.fireScale * fireIntensity);
            }
          }

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, f.tex);
          gl.uniform1i(loc(spriteProg, 'uTex'), 0);
          gl.uniformMatrix4fv(loc(spriteProg, 'uModel'), false, model);
          gl.uniform4fv(loc(spriteProg, 'uUvRect'), f.uvRect);
          gl.uniform1f(loc(spriteProg, 'uFlipX'), f.flipX ? 1 : 0);
          gl.uniform2f(loc(spriteProg, 'uEdgeStep'),
            (f.flipX ? -1 : 1)*(f.uvRect[2]-f.uvRect[0])*0.0045,
            (f.uvRect[3]-f.uvRect[1])*0.0045);
          gl.uniform1f(loc(spriteProg, 'uUseStageLight'), fighterLighting && !f.effect ? 1 : 0);
          gl.uniform3fv(loc(spriteProg, 'uAmbient'), fl.ambient);
          gl.uniform1f(loc(spriteProg, 'uContrast'), fl.contrast);
          gl.uniform3fv(loc(spriteProg, 'uFireCol'), fireCol);
          gl.uniform1f(loc(spriteProg, 'uFireSide'), fireSide);
          gl.uniform1f(loc(spriteProg, 'uFirePower'), firePower);
          gl.uniform3fv(loc(spriteProg, 'uMoonCol'), fl.moonColor);
          gl.uniform1f(loc(spriteProg, 'uOpacity'), 1.0);
          gl.uniform3f(loc(spriteProg,'uMotion'),(f.motion||0)/3072,(f.motionY||0)/3072,f.punch?1:0);
          gl.drawElements(gl.TRIANGLES, spriteGeo.count, gl.UNSIGNED_SHORT, 0);
        }
        gl.disableVertexAttribArray(aSPos);
        gl.disableVertexAttribArray(aSUv);
      }

      // 6. Elementi di primo piano (erba scura / pali / cotone ai margini)
      if (showForeground && blended.length) {
        gl.useProgram(meshProg);
        gl.enableVertexAttribArray(aMPos);
        gl.enableVertexAttribArray(aMNor);
        gl.enableVertexAttribArray(aMUv);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const m of blended) drawMeshItem(m);
        gl.disableVertexAttribArray(aMPos);
        gl.disableVertexAttribArray(aMNor);
        gl.disableVertexAttribArray(aMUv);
      }

      // 7. Fumo/polvere organica ancorata al bordo inferiore dello schermo (davanti ai combattenti)
      if (!neutral && showForeground && fogScale > 0.01) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(fgSmokeProg);
        const aFgs = gl.getAttribLocation(fgSmokeProg, 'aPos');
        gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
        gl.enableVertexAttribArray(aFgs);
        gl.vertexAttribPointer(aFgs, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(loc(fgSmokeProg, 'uTime'), options.time);
        gl.uniform1f(loc(fgSmokeProg, 'uCamX'), camera.x);
        gl.uniform1f(loc(fgSmokeProg, 'uFogScale'), fogScale*(scene.foregroundFog ?? 1));
        gl.uniform1f(loc(fgSmokeProg, 'uFireIntensity'), fireIntensity);
        gl.uniform1f(loc(fgSmokeProg, 'uDayMode'), scene.skyMode === 'day' ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disableVertexAttribArray(aFgs);
        gl.enable(gl.DEPTH_TEST);
      }

      // 8. Polvere rasoterra / braci tonde / batuffoli di cotone in primo piano (davanti ai combattenti, z >= -0.2)
      if (!neutral && showForeground && scene.particles && scene.particles.length) {
        renderParticles(scene.particles, projView, camRight, camUp, -0.2, 999, false, fireIntensity, fogScale);
        renderParticles(scene.particles, projView, camRight, camUp, -0.2, 999, true, fireIntensity, fogScale);
      }

      if(camera.overlay){
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        fullscreenTexture(camera.overlay,camera.focus);
        gl.enable(gl.DEPTH_TEST);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    function renderFireSprites(list, fireTex, grid, projView, camRight, camUp, time, fireIntensity) {
      const [cols, rows] = grid;
      const total = cols * rows;
      const count = Math.min(list.length, MAX_FIRES);
      if (!count) return;

      for (let i = 0; i < count; i++) {
        const f = list[i];
        // Frame discreto a 14–20 fps per l'estetica arcade pixel-art autentica
        const frameIdx = Math.floor((time * f.fps + f.phase) % total);
        const col = frameIdx % cols;
        const row = Math.floor(frameIdx / cols);
        let u0 = col / cols, u1 = (col + 1) / cols;
        if (f.flip) { const tmp = u0; u0 = u1; u1 = tmp; }
        const v0 = row / rows, v1 = (row + 1) / rows;

        const pulse = 0.92 + 0.14 * Math.sin(time * 11.0 + f.phase * 3.1);
        const c3 = i * 12, c2 = i * 8, c4 = i * 16, c1 = i * 4;
        for (let k = 0; k < 4; k++) {
          fCenterArr[c3 + k * 3 + 0] = f.x;
          fCenterArr[c3 + k * 3 + 1] = f.y;
          fCenterArr[c3 + k * 3 + 2] = f.z;
          fSizeArr[c2 + k * 2 + 0] = f.w * pulse;
          fSizeArr[c2 + k * 2 + 1] = f.h * (0.40 + 0.66 * pulse);
          fUvArr[c4 + k * 4 + 0] = u0;
          fUvArr[c4 + k * 4 + 1] = v0;
          fUvArr[c4 + k * 4 + 2] = u1;
          fUvArr[c4 + k * 4 + 3] = v1;
          fAlphaArr[c1 + k] = f.alpha ?? 0.95;
        }
      }

      gl.useProgram(fireProg);
      gl.uniform1f(loc(fireProg, 'uTime'), time);
      gl.enable(gl.BLEND);
      gl.depthMask(false);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fireTex);
      gl.uniform1i(loc(fireProg, 'uFireTex'), 0);
      gl.uniformMatrix4fv(loc(fireProg, 'uProjView'), false, projView);
      gl.uniform3fv(loc(fireProg, 'uCamRight'), camRight);
      gl.uniform3fv(loc(fireProg, 'uCamUp'), camUp);

      const aC = gl.getAttribLocation(fireProg, 'aCenter');
      const aCo = gl.getAttribLocation(fireProg, 'aCorner');
      const aS = gl.getAttribLocation(fireProg, 'aSize');
      const aU = gl.getAttribLocation(fireProg, 'aUvRect');
      const aA = gl.getAttribLocation(fireProg, 'aAlpha');

      gl.bindBuffer(gl.ARRAY_BUFFER, fCenterBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fCenterArr.subarray(0, count * 12), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aC);
      gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, fCornerBuf);
      gl.enableVertexAttribArray(aCo);
      gl.vertexAttribPointer(aCo, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, fSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fSizeArr.subarray(0, count * 8), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aS);
      gl.vertexAttribPointer(aS, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, fUvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fUvArr.subarray(0, count * 16), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aU);
      gl.vertexAttribPointer(aU, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, fAlphaBuf);
      gl.bufferData(gl.ARRAY_BUFFER, fAlphaArr.subarray(0, count * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aA);
      gl.vertexAttribPointer(aA, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fIdxBuf);

      // Passata 1: alpha normale per dare corpo scuro/rosso-arancio opaco alle lingue di fuoco
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(loc(fireProg, 'uIntensity'), fireIntensity * 0.95);
      gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);

      // Passata 2: leggera passata additiva per incandescenza del nucleo
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(loc(fireProg, 'uIntensity'), fireIntensity * 0.24);
      gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);

      gl.disableVertexAttribArray(aC);
      gl.disableVertexAttribArray(aCo);
      gl.disableVertexAttribArray(aS);
      gl.disableVertexAttribArray(aU);
      gl.disableVertexAttribArray(aA);
    }

    function renderParticles(list, projView, camRight, camUp, zMin, zMax, additive, fireIntensity, fogScale) {
      let count = 0;
      for (let i = 0; i < list.length && count < MAX_PARTICLES; i++) {
        const p = list[i];
        if (p.z < zMin || p.z >= zMax) continue;
        const isAdd = p.kind < 1.5;
        if (isAdd !== additive) continue;
        const alphaScale = isAdd ? fireIntensity : fogScale;
        const a = p.a * alphaScale;
        if (a <= 0.005) continue;
        const c3 = count * 12, c4 = count * 16, c1 = count * 4;
        for (let k = 0; k < 4; k++) {
          pCenterArr[c3 + k * 3 + 0] = p.x;
          pCenterArr[c3 + k * 3 + 1] = p.y;
          pCenterArr[c3 + k * 3 + 2] = p.z;
          pSizeArr[c1 + k] = p.size;
          pColorArr[c4 + k * 4 + 0] = p.r;
          pColorArr[c4 + k * 4 + 1] = p.g;
          pColorArr[c4 + k * 4 + 2] = p.b;
          pColorArr[c4 + k * 4 + 3] = a;
          pKindArr[c1 + k] = p.kind;
        }
        count++;
      }
      if (!count) return;

      gl.useProgram(particleProg);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);

      gl.uniformMatrix4fv(loc(particleProg, 'uProjView'), false, projView);
      gl.uniform3fv(loc(particleProg, 'uCamRight'), camRight);
      gl.uniform3fv(loc(particleProg, 'uCamUp'), camUp);

      const aC = gl.getAttribLocation(particleProg, 'aCenter');
      const aCo = gl.getAttribLocation(particleProg, 'aCorner');
      const aS = gl.getAttribLocation(particleProg, 'aSize');
      const aCl = gl.getAttribLocation(particleProg, 'aColor');
      const aK = gl.getAttribLocation(particleProg, 'aKind');

      gl.bindBuffer(gl.ARRAY_BUFFER, pCenterBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pCenterArr.subarray(0, count * 12), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aC);
      gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, pCornerBuf);
      gl.enableVertexAttribArray(aCo);
      gl.vertexAttribPointer(aCo, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, pSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pSizeArr.subarray(0, count * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aS);
      gl.vertexAttribPointer(aS, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, pColorBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pColorArr.subarray(0, count * 16), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aCl);
      gl.vertexAttribPointer(aCl, 4, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, pKindBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pKindArr.subarray(0, count * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aK);
      gl.vertexAttribPointer(aK, 1, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pIdxBuf);
      gl.drawElements(gl.TRIANGLES, count * 6, gl.UNSIGNED_SHORT, 0);

      gl.disableVertexAttribArray(aC);
      gl.disableVertexAttribArray(aCo);
      gl.disableVertexAttribArray(aS);
      gl.disableVertexAttribArray(aCl);
      gl.disableVertexAttribArray(aK);
    }

    return {
      gl,
      uploadGeometry,
      uploadImageTexture,
      loadTexture,
      get pendingTextures(){return pendingTextures},
      createTextureFromCanvas: (c, opts) => createTextureFromSource(gl, c, opts),
      createSolidTexture: (r, g, b, a) => createSolidTexture(gl, r, g, b, a),
      buildBox,
      buildPlane,
      buildQuad,
      buildWire,
      mat4TRS,
      renderFrame
    };
  }

  root.StageEngine3D = Object.freeze({ create: createEngine, buildBox, buildPlane, buildQuad, buildWire, mat4TRS, mat4Identity });
})(typeof globalThis !== 'undefined' ? globalThis : this);
