/* Motore WebGL 3D leggero (zero dipendenze) per stage 2.5D con parallasse reale e sprite 2D. */
(function (root) {
  'use strict';

  // --- Matematica 3D minimale (column-major Float32Array) ---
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
    // R = Ry * Rx * Rz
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

  // --- Generatori di geometria 3D (pos, normal, uv) ---
  function buildBox(w, h, d, uvScale = [1, 1]) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const [us, vs] = uvScale;
    const faces = [
      // +Z
      { n: [0, 0, 1], p: [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd]], u: [w * us, h * vs] },
      // -Z
      { n: [0, 0, -1], p: [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd]], u: [w * us, h * vs] },
      // +X
      { n: [1, 0, 0], p: [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd]], u: [d * us, h * vs] },
      // -X
      { n: [-1, 0, 0], p: [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd]], u: [d * us, h * vs] },
      // +Y
      { n: [0, 1, 0], p: [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd]], u: [w * us, d * vs] },
      // -Y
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

  function buildQuad(w, h, anchorBottom = true) {
    const hw = w / 2;
    const y0 = anchorBottom ? 0 : -h / 2;
    const y1 = anchorBottom ? h : h / 2;
    return {
      pos: new Float32Array([-hw, y0, 0, hw, y0, 0, hw, y1, 0, -hw, y1, 0]),
      nor: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
      uv: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
      idx: new Uint16Array([0, 1, 2, 0, 2, 3])
    };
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

  const SKY_FS = `
    precision highp float;
    varying vec2 vUv;
    uniform float uTime;
    uniform float uCamX;
    uniform float uFireIntensity;
    uniform float uNeutral;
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
        // Linea sottile dell'orizzonte di riferimento
        float horizon = smoothstep(0.004, 0.0, abs(vUv.y - 0.34));
        col += vec3(0.09) * horizon;
        gl_FragColor = vec4(col, 1.0);
        return;
      }

      float y = clamp((vUv.y - 0.25) / 0.75, 0.0, 1.0);
      vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.45, y));
      col = mix(col, uSkyTop, smoothstep(0.4, 1.0, y));

      // Parallasse leggera del cielo
      float pan = uCamX * 0.012;

      // Stelle discrete nella parte alta del cielo
      vec2 starCell = floor(vec2((vUv.x + pan) * 180.0, vUv.y * 100.0));
      float starRand = hash(starCell);
      if (starRand > 0.992 && y > 0.35) {
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + starRand * 80.0);
        col += vec3(0.75, 0.82, 0.95) * twinkle * smoothstep(0.35, 0.85, y) * 0.65;
      }

      // Luna velata dalla foschia (alto a sinistra)
      vec2 moonPos = vec2(0.24 - pan * 0.8, 0.78);
      vec2 aspectUv = vec2((vUv.x - moonPos.x) * 1.77, vUv.y - moonPos.y);
      float md = length(aspectUv);
      float moonDisc = smoothstep(0.046, 0.041, md);
      float moonHalo = exp(-md * 9.0) * 0.32 + exp(-md * 2.8) * 0.11;
      float crater = fbm(aspectUv * 42.0) * 0.18;
      col += vec3(0.55, 0.68, 0.88) * moonHalo;
      col = mix(col, vec3(0.86, 0.90, 0.96) - crater, moonDisc);

      // Nuvole basse illuminate dal basso dai fuochi sul campo
      vec2 cloudUv = vec2((vUv.x + pan * 1.6) * 3.8 + uTime * 0.012, vUv.y * 4.5);
      float clouds = fbm(cloudUv);
      float cloudMask = smoothstep(0.36, 0.78, clouds) * smoothstep(0.18, 0.48, vUv.y) * smoothstep(0.98, 0.58, vUv.y);
      float underLit = smoothstep(0.72, 0.28, vUv.y);
      float flicker = 0.88 + 0.12 * sin(uTime * 6.7) * sin(uTime * 3.1 + 1.2);
      vec3 cloudColor = mix(vec3(0.05, 0.07, 0.12), uFireGlow * 0.48 * uFireIntensity * flicker, underLit * 0.75);
      col = mix(col, cloudColor, cloudMask * 0.72);

      // Bagliore caldo diffuso all'orizzonte dai roghi nel campo
      float glowL = exp(-pow((vUv.x + pan * 2.0 - 0.32) * 3.4, 2.0));
      float glowR = exp(-pow((vUv.x + pan * 2.0 - 0.74) * 3.8, 2.0));
      float hBand = exp(-pow((vUv.y - 0.34) * 6.5, 2.0));
      col += uFireGlow * (glowL * 0.42 + glowR * 0.30) * hBand * uFireIntensity * flicker;

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const MESH_VS = `
    attribute vec3 aPos;
    attribute vec3 aNor;
    attribute vec2 aUv;
    uniform mat4 uProjView;
    uniform mat4 uModel;
    uniform float uWind;
    uniform float uTime;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;
    void main() {
      vec3 localPos = aPos;
      if (uWind > 0.0 && localPos.y > 0.02) {
        float sway = sin(uTime * 2.1 + uModel[3][0] * 0.9 + uModel[3][2] * 0.6) * uWind * localPos.y;
        localPos.x += sway;
      }
      vec4 wp = uModel * vec4(localPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize((uModel * vec4(aNor, 0.0)).xyz);
      vUv = aUv;
      gl_Position = uProjView * wp;
    }
  `;

  const MESH_FS = `
    precision highp float;
    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform vec4 uColor;
    uniform vec3 uEmissive;
    uniform float uAlphaCutoff;
    uniform float uRoughness;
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
    uniform float uTime;

    void main() {
      vec4 tex = texture2D(uTex, vUv);
      if (tex.a < uAlphaCutoff) discard;
      vec3 albedo = tex.rgb * uColor.rgb;
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorldPos);

      // Luce emisferica notturna
      float hemi = N.y * 0.5 + 0.5;
      vec3 lit = albedo * mix(uAmbientGround, uAmbientSky, hemi);

      // Luce direzionale della luna
      float ndl = max(dot(N, normalize(uMoonDir)), 0.0);
      lit += albedo * uMoonColor * ndl;

      // Luci puntiformi dinamiche (croci in fiamme)
      float puddleMask = 0.0;
      if (uGroundPuddles > 0.01) {
        // Pozzanghere sottili sulla terra battuta che riflettono i fuochi
        float p1 = sin(vWorldPos.x * 0.55 + 0.8) * cos(vWorldPos.z * 0.9 - 0.3);
        float p2 = sin(vWorldPos.x * 1.3 - vWorldPos.z * 0.7);
        puddleMask = smoothstep(0.45, 0.82, p1 * 0.65 + p2 * 0.35) * uGroundPuddles * smoothstep(3.5, 0.5, abs(vWorldPos.z));
      }

      for (int i = 0; i < ${MAX_LIGHTS}; i++) {
        if (i >= uLightCount) break;
        vec3 toL = uLightPos[i] - vWorldPos;
        float dist = length(toL);
        float atten = 1.0 / (1.0 + (dist * dist) / max(uLightRad[i] * uLightRad[i], 0.1));
        atten *= smoothstep(uLightRad[i] * 2.8, 0.0, dist);
        vec3 L = toL / max(dist, 0.001);
        float diff = max(dot(N, L), 0.0);
        // Un po' di wrap lighting per non spegnere del tutto i piani verticali
        float wrap = max((dot(N, L) + 0.25) / 1.25, 0.0);
        lit += albedo * uLightCol[i] * mix(diff, wrap, 0.35) * atten;

        // Riflesso caldo nelle pozzanghere del terreno
        if (puddleMask > 0.01) {
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 28.0);
          lit += uLightCol[i] * spec * puddleMask * atten * 1.4;
        }
      }

      lit += uEmissive * tex.rgb;

      // Nebbia in profondità + foschia rasoterra
      float distCam = length(uCamPos - vWorldPos);
      float fogFactor = 1.0 - exp(-pow(distCam * uFogDensity, 1.65));
      float mist = smoothstep(uMistHeight, 0.0, vWorldPos.y) * uMistDensity * smoothstep(4.0, 22.0, distCam);
      float totalFog = clamp(fogFactor + mist * 0.65, 0.0, 0.92);

      // La foschia bassa assorbe una leggera tinta calda dai fuochi lontani
      vec3 fogTint = uFogColor;
      if (uLightCount > 0) {
        fogTint += uLightCol[0] * 0.06 * smoothstep(2.5, 0.0, vWorldPos.y);
      }
      vec3 finalCol = mix(lit, fogTint, totalFog);

      gl_FragColor = vec4(finalCol, tex.a * uColor.a);
    }
  `;

  const SPRITE_VS = `
    attribute vec3 aPos;
    attribute vec2 aUv;
    uniform mat4 uProjView;
    uniform mat4 uModel;
    uniform vec4 uUvRect;
    uniform float uFlipX;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      float u = uFlipX > 0.5 ? (1.0 - aUv.x) : aUv.x;
      vUv = vec2(mix(uUvRect.x, uUvRect.z, u), mix(uUvRect.y, uUvRect.w, aUv.y));
      gl_Position = uProjView * wp;
    }
  `;

  const SPRITE_FS = `
    precision highp float;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    uniform sampler2D uTex;
    uniform vec3 uTint;
    uniform vec3 uRimColor;
    uniform float uRimStrength;
    uniform float uWarmBounce;
    uniform float uOpacity;
    void main() {
      vec4 tex = texture2D(uTex, vUv);
      if (tex.a < 0.04) discard;
      vec3 col = tex.rgb * uTint;
      // Calore morbido dal basso/lato dai fuochi (senza impastare i dettagli del volto)
      float lowMask = smoothstep(2.1, 0.0, vWorldPos.y);
      col += uRimColor * uWarmBounce * (0.35 + 0.65 * lowMask) * 0.22;
      // Rim light sottile sui contorni luminosi
      float luma = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
      col += uRimColor * uRimStrength * smoothstep(0.25, 0.9, luma) * 0.14;
      gl_FragColor = vec4(col, tex.a * uOpacity);
    }
  `;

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
      vec2 p = vCorner;
      float d = length(p);
      float alpha = 0.0;
      if (vKind < 0.5) {
        // Fiamma allungata verso l'alto
        vec2 fp = vec2(p.x * (1.25 + max(p.y, 0.0) * 0.9), p.y * 0.85 + 0.12);
        alpha = smoothstep(0.95, 0.08, length(fp));
        alpha = pow(alpha, 1.45);
      } else if (vKind < 1.5) {
        // Scintilla / brace
        alpha = smoothstep(0.85, 0.1, d);
        alpha = alpha * alpha;
      } else {
        // Fumo / foschia morbida
        alpha = smoothstep(1.0, 0.0, d);
        alpha = alpha * alpha * 0.85;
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

  function createTextureFromCanvas(gl, canvas, { repeat = true, nearest = false } = {}) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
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

  function createEngine(canvas) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: true,
      preserveDrawingBuffer: true
    });
    if (!gl) throw new Error('WebGL non supportato in questo browser.');

    const skyProg = createProgram(gl, SKY_VS, SKY_FS);
    const meshProg = createProgram(gl, MESH_VS, MESH_FS);
    const spriteProg = createProgram(gl, SPRITE_VS, SPRITE_FS);
    const particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);

    // Fullscreen quad per il cielo
    const skyBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    // Quad unitario per sprite combattenti (ancorato in basso)
    const spriteGeo = uploadGeometry(buildQuad(1, 1, true));
    // Quad piatto sul pavimento per le ombre di contatto
    const shadowGeo = uploadGeometry(buildPlane(1, 1, 1, 1, [1, 1]));

    const whiteTex = createSolidTexture(gl, 255, 255, 255, 255);
    const shadowTex = createShadowTexture(gl);

    // Buffer dinamico particelle
    const MAX_PARTICLES = 900;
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

    function createShadowTexture(glCtx) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      g.addColorStop(0, 'rgba(0,0,0,0.72)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.36)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return createTextureFromCanvas(glCtx, c, { repeat: false });
    }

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

    function renderFrame(scene, camera, fighters, options) {
      const w = canvas.width, h = canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.03, 0.04, 0.07, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const aspect = w / Math.max(h, 1);
      const proj = mat4Perspective((camera.fov || 30) * Math.PI / 180, aspect, 0.2, 140);
      const eye = [camera.x, camera.y, camera.z];
      const target = [camera.lookX ?? camera.x, camera.lookY ?? 1.55, camera.lookZ ?? 0];
      const view = mat4LookAt(eye, target, [0, 1, 0]);
      const projView = mat4Mul(proj, view);

      // Camera right & up per billboard particelle
      const camRight = [view[0], view[4], view[8]];
      const camUp = [view[1], view[5], view[9]];

      const neutral = !!options.neutral;
      const fireIntensity = neutral ? 0 : (options.fireIntensity ?? 1);
      const fogScale = neutral ? 0 : (options.fogScale ?? 1);

      // 1. Cielo / Sfondo
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(skyProg);
      const aSky = gl.getAttribLocation(skyProg, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
      gl.enableVertexAttribArray(aSky);
      gl.vertexAttribPointer(aSky, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(loc(skyProg, 'uTime'), options.time);
      gl.uniform1f(loc(skyProg, 'uCamX'), camera.x);
      gl.uniform1f(loc(skyProg, 'uFireIntensity'), fireIntensity);
      gl.uniform1f(loc(skyProg, 'uNeutral'), neutral ? 1 : 0);
      gl.uniform3fv(loc(skyProg, 'uSkyTop'), scene.skyTop);
      gl.uniform3fv(loc(skyProg, 'uSkyMid'), scene.skyMid);
      gl.uniform3fv(loc(skyProg, 'uSkyHorizon'), scene.skyHorizon);
      gl.uniform3fv(loc(skyProg, 'uFireGlow'), scene.fireGlow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(aSky);

      // 2. Mesh 3D (terreno, croci, recinzioni, alberi, fienile, primo piano)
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
        gl.uniformMatrix4fv(loc(meshProg, 'uModel'), false, m.model);
        gl.uniform4fv(loc(meshProg, 'uColor'), m.color || [1, 1, 1, 1]);
        const em = m.emissive ? [m.emissive[0] * fireIntensity, m.emissive[1] * fireIntensity, m.emissive[2] * fireIntensity] : [0, 0, 0];
        gl.uniform3fv(loc(meshProg, 'uEmissive'), em);
        gl.uniform1f(loc(meshProg, 'uAlphaCutoff'), m.alphaCutoff ?? 0.01);
        gl.uniform1f(loc(meshProg, 'uRoughness'), m.roughness ?? 0.85);
        gl.uniform1f(loc(meshProg, 'uWind'), m.wind ?? 0);
        gl.uniform1f(loc(meshProg, 'uGroundPuddles'), m.puddles ? 1.0 : 0.0);
        gl.drawElements(gl.TRIANGLES, m.geo.count, gl.UNSIGNED_SHORT, 0);
      }

      gl.disable(gl.BLEND);
      for (const m of opaque) drawMeshItem(m);

      // 3. Particelle dietro i combattenti (z < -0.2) — fumo e fiamme
      if (!neutral && scene.particles && scene.particles.length) {
        renderParticles(scene.particles, projView, camRight, camUp, -999, -0.2, fireIntensity, fogScale);
      }

      // 4. Ombre di contatto a terra sotto i combattenti
      gl.useProgram(meshProg);
      gl.enableVertexAttribArray(aMPos);
      gl.enableVertexAttribArray(aMNor);
      gl.enableVertexAttribArray(aMUv);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for (const f of fighters) {
        const sm = mat4TRS(f.x, 0.025, f.z, 0, 0, 0, f.shadowScale || 1.9, 1, 0.72);
        drawMeshItem({
          geo: shadowGeo,
          tex: shadowTex,
          model: sm,
          color: [1, 1, 1, neutral ? 0.45 : 0.78],
          alphaCutoff: 0.01
        });
      }

      // 5. Combattenti 2D ancorati sul piano 3D (z ≈ 0)
      gl.useProgram(spriteProg);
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
      for (const f of fighters) {
        if (!f.tex) continue;
        const height = f.height || 2.85;
        const width = height * (f.cellAspect || 1);
        const model = mat4TRS(f.x, f.y || 0, f.z, 0, 0, 0, width, height, 1);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, f.tex);
        gl.uniform1i(loc(spriteProg, 'uTex'), 0);
        gl.uniformMatrix4fv(loc(spriteProg, 'uModel'), false, model);
        gl.uniform4fv(loc(spriteProg, 'uUvRect'), f.uvRect);
        gl.uniform1f(loc(spriteProg, 'uFlipX'), f.flipX ? 1 : 0);
        // Manteniamo leggibilità alta anche di notte: leggera tinta ambientale notturna + rim caldo dai fuochi
        gl.uniform3fv(loc(spriteProg, 'uTint'), fighterLighting ? [0.94, 0.91, 0.90] : [1, 1, 1]);
        gl.uniform3fv(loc(spriteProg, 'uRimColor'), [1.0, 0.52, 0.16]);
        gl.uniform1f(loc(spriteProg, 'uRimStrength'), fighterLighting ? fireIntensity : 0);
        gl.uniform1f(loc(spriteProg, 'uWarmBounce'), fighterLighting ? fireIntensity : 0);
        gl.uniform1f(loc(spriteProg, 'uOpacity'), 1.0);
        gl.drawElements(gl.TRIANGLES, spriteGeo.count, gl.UNSIGNED_SHORT, 0);
      }
      gl.disableVertexAttribArray(aSPos);
      gl.disableVertexAttribArray(aSUv);

      // 6. Elementi semitrasparenti / erba di primo piano (z > 0)
      if (blended.length) {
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

      // 7. Particelle davanti ai combattenti (braci/cenere in primo piano, z >= -0.2)
      if (!neutral && scene.particles && scene.particles.length) {
        renderParticles(scene.particles, projView, camRight, camUp, -0.2, 999, fireIntensity, fogScale);
      }

      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    function renderParticles(list, projView, camRight, camUp, zMin, zMax, fireIntensity, fogScale) {
      // Prima passata alpha (fumo/foschia), seconda passata additiva (fiamme/scintille)
      for (const additive of [false, true]) {
        let count = 0;
        for (let i = 0; i < list.length && count < MAX_PARTICLES; i++) {
          const p = list[i];
          if (p.z < zMin || p.z >= zMax) continue;
          const isAdd = p.kind < 1.5;
          if (isAdd !== additive) continue;
          const alphaScale = p.kind < 1.5 ? fireIntensity : fogScale;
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
        if (!count) continue;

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
    }

    return {
      gl,
      uploadGeometry,
      uploadImageTexture,
      createTextureFromCanvas: (c, opts) => createTextureFromCanvas(gl, c, opts),
      createSolidTexture: (r, g, b, a) => createSolidTexture(gl, r, g, b, a),
      buildBox,
      buildPlane,
      buildQuad,
      mat4TRS,
      renderFrame
    };
  }

  root.StageEngine3D = Object.freeze({ create: createEngine, buildBox, buildPlane, buildQuad, mat4TRS, mat4Identity });
})(typeof globalThis !== 'undefined' ? globalThis : this);
