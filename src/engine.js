import { LOVE_PHRASES, MACRO_COLORS, FONT_BY_FAMILY } from './phrases.js';

// Deterministic PRNG so word layout never flickers or shifts
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VERT_SRC = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uPhoto;
uniform sampler2D uTextAtlas;
uniform vec2 uResolution;
uniform vec2 uCamCenter;   // world center (0..1, y=0 top, y=1 bottom)
uniform float uZoom;       // 1.0 = full portrait, 40.4 = macro single phrase
uniform vec2 uSpotPos;     // world cursor position (0..1, y=0 top)
uniform float uSpotActive; // 0..1 intensity
uniform float uSpotRadius; // world-space radius
uniform vec3 uSpotColor;   // romantic tint color
uniform float uSpotShine;  // 0..1 specular shine burst
uniform float uTime;
uniform float uReveal;     // 0 = pure colored words, 1 = full B&W portrait

// Soft hash grain for cinematic silver-gelatin texture
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y); // top-down (0..1)
  vec2 centered = (uv - 0.5);

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  if (aspect > 1.0) {
    centered.x *= aspect;
  } else {
    centered.y /= aspect;
  }

  // Camera transform to world space (0..1)
  vec2 worldUv = uCamCenter + centered / uZoom;

  // Subtle interactive lens magnification right inside the cursor spotlight
  vec2 toSpot = worldUv - uSpotPos;
  float spotDist = length(toSpot);
  float effRadius = uSpotRadius / max(sqrt(uZoom * 0.65), 1.0);
  float spotMask = smoothstep(effRadius * 1.18, 0.0, spotDist) * uSpotActive;
  float innerSpot = smoothstep(effRadius * 0.62, 0.0, spotDist) * uSpotActive;

  // Gently bow/magnify words under the spotlight
  vec2 warpedUv = worldUv - toSpot * (0.095 * innerSpot * (1.0 - uSpotActive * 0.15));

  // Bounds mask
  float inBounds = step(0.0, warpedUv.x) * step(warpedUv.x, 1.0)
                 * step(0.0, warpedUv.y) * step(warpedUv.y, 1.0);

  vec2 clampedUv = clamp(warpedUv, 0.0, 1.0);

  // Sample portrait photo
  vec3 photoCol = texture(uPhoto, clampedUv).rgb;
  float rawLum = dot(photoCol, vec3(0.299, 0.587, 0.114));

  // Cinematic S-curve + soft highlight boost so face, eyes, glasses & lip ring pop clearly
  float lum = pow(clamp(rawLum, 0.0, 1.0), 0.88);
  lum = smoothstep(0.02, 0.96, lum);

  // Sample high-res crisp typographic atlas (+ tiny micro-offset glow layer)
  float textMain = texture(uTextAtlas, clampedUv).r;
  float textSoft = (
    texture(uTextAtlas, clampedUv + vec2(0.00055, 0.0)).r +
    texture(uTextAtlas, clampedUv - vec2(0.00055, 0.0)).r +
    texture(uTextAtlas, clampedUv + vec2(0.0, 0.00055)).r +
    texture(uTextAtlas, clampedUv - vec2(0.0, 0.00055)).r
  ) * 0.25;

  // Faint breathing wave shimmer across the portrait
  float wave = 0.96 + 0.04 * sin(warpedUv.y * 28.0 - uTime * 1.1 + warpedUv.x * 11.0);

  // In darker shadows, words stay faintly legible as whisper-quiet charcoal typography
  float bgTextVisibility = 0.075 + 0.98 * lum;
  float textAlpha = (textMain * 0.92 + textSoft * 0.34) * bgTextVisibility * wave;

  // Subtle solid-luminance underglow only in brightest highlights so facial features remain unmistakable
  float highlightBody = smoothstep(0.22, 0.95, lum) * 0.24 * (0.45 + 0.55 * textSoft);

  // Crisp monochrome silver-gelatin portrait value
  float bwIntensity = clamp(textAlpha * 1.14 + highlightBody, 0.0, 1.0);
  vec3 bwColor = vec3(bwIntensity * 0.98, bwIntensity * 0.97, bwIntensity * 0.96);

  // Warm romantic spotlight color blend: rich rose/coral/gold tint fusing with her natural photo hues
  vec3 boostedPhoto = pow(clamp(photoCol, 0.0, 1.0), vec3(0.92)) * 1.18;
  vec3 tintedColor = mix(boostedPhoto, uSpotColor * (0.35 + 1.05 * lum), 0.62);
  vec3 spotWords = tintedColor * (textMain * 1.42 + textSoft * 0.42 + highlightBody * 0.45);

  // Soft radiant ambient bloom under the spotlight without washing out words
  float bloomHalo = pow(spotMask, 2.1) * (0.14 + 0.36 * lum);
  vec3 bloomCol = mix(uSpotColor, vec3(1.0, 0.84, 0.76), 0.22) * bloomHalo * 0.36;

  // Delicate golden-white specular shine burst (keeps individual words legible!)
  float coreDist = spotDist / max(effRadius * 0.48, 0.001);
  float specCore = exp(-coreDist * coreDist * 2.8) * uSpotActive * (0.12 + 0.48 * uSpotShine);
  float specStreak = exp(-abs(toSpot.y) * 72.0) * exp(-abs(toSpot.x) * 18.0) * uSpotActive * uSpotShine * 0.28;
  vec3 shineCol = mix(vec3(1.0, 0.86, 0.70), vec3(1.0, 0.96, 0.92), 0.35)
                * (specCore * (0.35 + 0.65 * textMain + 0.25 * lum) + specStreak);

  // Subtle macro-to-portrait transition when zoomed closely
  vec3 portraitOut = mix(bwColor, spotWords, clamp(spotMask * 1.15, 0.0, 1.0))
                   + bloomCol
                   + shineCol;

  // Faint colored tinting right on glowing macro text behind the vector overlay
  vec3 macroHint = uSpotColor * textMain * 0.28 * (1.0 - uReveal);
  vec3 col = mix(macroHint, portraitOut, uReveal);

  // Delicate monochrome film grain
  float grain = (hash21(gl_FragCoord.xy + fract(uTime) * 113.0) - 0.5) * 0.032;
  col += grain;

  // Soft vignette framing edges of the viewport
  float edgeVig = smoothstep(0.95, 0.38, length(uv - 0.5));
  col *= mix(0.62, 1.0, edgeVig);

  col *= inBounds;
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class LoveLetterEngine {
  constructor(glCanvas, macroCanvas) {
    this.glCanvas = glCanvas;
    this.macroCanvas = macroCanvas;
    this.macroCtx = macroCanvas.getContext('2d');

    this.gl = glCanvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    if (!this.gl) {
      throw new Error('WebGL2 is required for this experience.');
    }

    this.words = [];
    this.gridSize = 64;
    this.grid = Array.from({ length: this.gridSize * this.gridSize }, () => []);
    this.atlasSize = Math.min(4096, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) || 2048);
    this.langCount = LOVE_PHRASES.length;
    this.ready = false;

    this.width = 1;
    this.height = 1;
    this.dpr = 1;

    this.initGL();
    this.resize();
  }

  initGL() {
    const gl = this.gl;
    const vs = this.compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);

    this.program = gl.createProgram();
    gl.attachShader(this.program, vs);
    gl.attachShader(this.program, fs);
    gl.linkProgram(this.program);

    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(this.program));
    }

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(this.program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'uPhoto',
      'uTextAtlas',
      'uResolution',
      'uCamCenter',
      'uZoom',
      'uSpotPos',
      'uSpotActive',
      'uSpotRadius',
      'uSpotColor',
      'uSpotShine',
      'uTime',
      'uReveal',
    ];
    this.u = {};
    for (const n of names) {
      this.u[n] = gl.getUniformLocation(this.program, n);
    }

    this.photoTex = gl.createTexture();
    this.atlasTex = gl.createTexture();
  }

  compileShader(type, source) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  async load(photoUrl) {
    // Wait briefly for web fonts so multilingual scripts render authentically
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 2400)),
      ]);
    }

    const photo = await this.loadImage(photoUrl);
    this.uploadPhotoTexture(photo);
    this.buildWordAtlas();
    this.ready = true;
    return {
      wordCount: this.words.length,
      langCount: this.langCount,
    };
  }

  loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  uploadPhotoTexture(img) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.photoTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  buildWordAtlas() {
    const size = this.atlasSize;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const rng = mulberry32(20261224);
    const scale = size / 4096;
    const rowHeight = Math.max(10, Math.round(21.5 * scale));
    const numRows = Math.floor(size / rowHeight);
    const centerRow = Math.floor(numRows / 2);

    // Pre-cache font measurements for every phrase at base size
    const baseFontPx = Math.max(9.0, 18.8 * scale);
    const fontStrings = LOVE_PHRASES.map((p) => {
      const f = FONT_BY_FAMILY[p.family] || FONT_BY_FAMILY.latin;
      const weight = p.family === 'latin' ? '600' : '500';
      const mult = p.family === 'jp' || p.family === 'kr' || p.family === 'sc' ? 0.88 : 1.0;
      return { font: `${weight} ${(baseFontPx * mult).toFixed(1)}px ${f}`, px: baseFontPx * mult };
    });

    const widths = LOVE_PHRASES.map((p, i) => {
      ctx.font = fontStrings[i].font;
      return Math.ceil(ctx.measureText(p.text).width);
    });

    // Reserve exact centerpiece hero "I love you" at (0.5, 0.5) so zoom-out & zoom-in ALWAYS lock onto it
    const heroY = (centerRow + 0.5) * rowHeight;
    const heroPhraseIdx = 0; // ENGLISH 'I love you'
    const heroW = widths[heroPhraseIdx];
    const heroXStart = (size - heroW) * 0.5;
    const heroGap = 8 * scale;

    let phraseCursor = 0;

    // Helper to stamp a single phrase and register it in the spatial grid
    const placePhrase = (pIdx, x, y, r, stretchX, isHero = false) => {
      const phrase = LOVE_PHRASES[pIdx];
      const rawW = widths[pIdx];
      const drawW = rawW * stretchX;
      const tone = isHero ? 255 : Math.round(196 + rng() * 59);
      const color = isHero
        ? '#fff6dc'
        : MACRO_COLORS[(r * 3 + Math.floor(rng() * MACRO_COLORS.length)) % MACRO_COLORS.length];

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(stretchX, 1.0);
      ctx.font = fontStrings[pIdx].font;
      ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
      ctx.fillText(phrase.text, 0, 0);
      ctx.restore();

      const rec = {
        lang: phrase.lang,
        text: phrase.text,
        family: phrase.family,
        dir: phrase.dir || 'ltr',
        cx: (x + drawW * 0.5) / size,
        cy: y / size,
        w: drawW / size,
        h: rowHeight / size,
        stretchX,
        fontScale: phrase.family === 'jp' || phrase.family === 'kr' || phrase.family === 'sc' ? 0.88 : 1.0,
        color,
        hero: isHero,
        seed: rng(),
      };
      const idx = this.words.length;
      this.words.push(rec);
      this.insertIntoGrid(rec, idx);
      return drawW;
    };

    // Short phrases used to pack any tiny remainder right beside the hero phrase with zero blank gap
    const shortPool = LOVE_PHRASES
      .map((p, i) => ({ i, w: widths[i] }))
      .sort((a, b) => a.w - b.w)
      .slice(0, 8)
      .map((o) => o.i);

    for (let r = 0; r < numRows; r++) {
      const y = (r + 0.5) * rowHeight;

      if (r === centerRow) {
        // 1. Place the centerpiece "I love you" dead-center
        placePhrase(heroPhraseIdx, heroXStart, y, r, 1.0, true);

        // 2. Pack the LEFT side seamlessly right up to heroXStart - heroGap
        let xL = -Math.floor(rng() * 80 * scale);
        const leftLimit = heroXStart - heroGap;
        while (xL < leftLimit - 8 * scale) {
          let pIdx = (phraseCursor + Math.floor(rng() * 13)) % LOVE_PHRASES.length;
          phraseCursor = (phraseCursor + 7) % LOVE_PHRASES.length;
          let stretchX = 0.72 + rng() * 0.14;
          let drawW = widths[pIdx] * stretchX;

          if (xL + drawW > leftLimit) {
            const avail = leftLimit - xL;
            // Pick a shorter phrase that fits naturally right next to "I love you"
            const fit = shortPool.find((idx) => widths[idx] * 0.76 <= avail);
            if (fit !== undefined) {
              pIdx = fit;
              stretchX = Math.min(0.88, Math.max(0.70, avail / widths[pIdx]));
              drawW = placePhrase(pIdx, xL, y, r, stretchX, false);
              xL += drawW + (4.5 + rng() * 4.0) * scale;
              continue;
            }
            // If even the shortest phrase is slightly wider, scale it gently to fill cleanly
            if (avail > 22 * scale) {
              pIdx = shortPool[Math.floor(rng() * 3)];
              stretchX = Math.max(0.55, avail / widths[pIdx]);
              placePhrase(pIdx, xL, y, r, stretchX, false);
            }
            break;
          }

          drawW = placePhrase(pIdx, xL, y, r, stretchX, false);
          xL += drawW + (4.5 + rng() * 5.0) * scale;
        }

        // 3. Pack the RIGHT side seamlessly from heroXStart + heroW + heroGap to canvas edge
        let xR = heroXStart + heroW + heroGap;
        while (xR < size) {
          const pIdx = (phraseCursor + Math.floor(rng() * 13)) % LOVE_PHRASES.length;
          phraseCursor = (phraseCursor + 7) % LOVE_PHRASES.length;
          const stretchX = 0.72 + rng() * 0.14;
          const drawW = placePhrase(pIdx, xR, y, r, stretchX, false);
          xR += drawW + (4.5 + rng() * 5.0) * scale;
        }
        continue;
      }

      let x = -Math.floor(rng() * 140 * scale);
      while (x < size) {
        const pIdx = (phraseCursor + Math.floor(rng() * 13)) % LOVE_PHRASES.length;
        phraseCursor = (phraseCursor + 7) % LOVE_PHRASES.length;
        const stretchX = 0.72 + rng() * 0.14;
        const drawW = placePhrase(pIdx, x, y, r, stretchX, false);
        x += drawW + (4.5 + rng() * 5.0) * scale;
      }
    }

    // Store hero exact coordinates so camera always locks dead-center on "I love you"
    this.heroCoord = { x: 0.5, y: heroY / size };

    // Upload crisp typography atlas to GPU
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  insertIntoGrid(rec, idx) {
    const g = this.gridSize;
    const minX = Math.max(0, Math.floor((rec.cx - rec.w * 0.5) * g));
    const maxX = Math.min(g - 1, Math.floor((rec.cx + rec.w * 0.5) * g));
    const minY = Math.max(0, Math.floor((rec.cy - rec.h * 0.5) * g));
    const maxY = Math.min(g - 1, Math.floor((rec.cy + rec.h * 0.5) * g));
    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        this.grid[gy * g + gx].push(idx);
      }
    }
  }

  findWordAt(wx, wy) {
    if (wx < 0 || wx > 1 || wy < 0 || wy > 1) return null;
    const g = this.gridSize;
    const gx = Math.min(g - 1, Math.max(0, Math.floor(wx * g)));
    const gy = Math.min(g - 1, Math.max(0, Math.floor(wy * g)));
    const bucket = this.grid[gy * g + gx];
    if (!bucket.length) return null;

    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < bucket.length; i++) {
      const rec = this.words[bucket[i]];
      const dx = (wx - rec.cx) / Math.max(rec.w * 0.55, 0.004);
      const dy = (wy - rec.cy) / Math.max(rec.h * 0.65, 0.004);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = rec;
      }
    }
    return best;
  }

  resize() {
    const rect = this.glCanvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.round(rect.width));
    this.height = Math.max(1, Math.round(rect.height));

    const pw = Math.round(this.width * this.dpr);
    const ph = Math.round(this.height * this.dpr);

    if (this.glCanvas.width !== pw || this.glCanvas.height !== ph) {
      this.glCanvas.width = pw;
      this.glCanvas.height = ph;
    }
    if (this.macroCanvas.width !== pw || this.macroCanvas.height !== ph) {
      this.macroCanvas.width = pw;
      this.macroCanvas.height = ph;
    }
    this.gl.viewport(0, 0, pw, ph);
  }

  screenToWorld(sx, sy, camX, camY, zoom) {
    const aspect = this.width / Math.max(this.height, 1);
    let cx = sx / this.width - 0.5;
    let cy = sy / this.height - 0.5;
    if (aspect > 1) cx *= aspect;
    else cy /= aspect;
    return {
      x: camX + cx / zoom,
      y: camY + cy / zoom,
    };
  }

  worldToScreen(wx, wy, camX, camY, zoom) {
    const aspect = this.width / Math.max(this.height, 1);
    let cx = (wx - camX) * zoom;
    let cy = (wy - camY) * zoom;
    if (aspect > 1) cx /= aspect;
    else cy *= aspect;
    return {
      x: (cx + 0.5) * this.width,
      y: (cy + 0.5) * this.height,
    };
  }

  render(state) {
    if (!this.ready) return;

    const gl = this.gl;
    const {
      camX,
      camY,
      zoom,
      spotX,
      spotY,
      spotActive,
      spotRadius,
      spotColor,
      spotShine,
      time,
      reveal,
      hoveredWord,
      showReticle,
    } = state;

    // 1. WebGL2 Portrait + Spotlight Shader Pass
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.photoTex);
    gl.uniform1i(this.u.uPhoto, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
    gl.uniform1i(this.u.uTextAtlas, 1);

    gl.uniform2f(this.u.uResolution, this.glCanvas.width, this.glCanvas.height);
    gl.uniform2f(this.u.uCamCenter, camX, camY);
    gl.uniform1f(this.u.uZoom, zoom);
    gl.uniform2f(this.u.uSpotPos, spotX, spotY);
    gl.uniform1f(this.u.uSpotActive, spotActive);
    gl.uniform1f(this.u.uSpotRadius, spotRadius);
    gl.uniform3f(this.u.uSpotColor, spotColor[0], spotColor[1], spotColor[2]);
    gl.uniform1f(this.u.uSpotShine, spotShine);
    gl.uniform1f(this.u.uTime, time);
    gl.uniform1f(this.u.uReveal, reveal);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. Crisp Dynamic Vector Macro Overlay + Floating Words + Reticle
    const ctx = this.macroCtx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Smooth cross-fade for razor-sharp glowing multilingual vector words at macro zoom (> 2.2×)
    const macroAlpha = Math.max(0, Math.min(1, (zoom - 2.3) / 4.8));
    if (macroAlpha > 0.01) {
      this.renderMacroWords(ctx, camX, camY, zoom, macroAlpha, time);
    }

    // Floating spotlight echo & ethereal drifting "I love you" phrases during cursor phase
    if (spotActive > 0.05 && zoom < 5.5) {
      this.renderSpotlightFloaters(
        ctx,
        camX,
        camY,
        zoom,
        spotX,
        spotY,
        spotActive,
        spotColor,
        spotShine,
        time,
        hoveredWord,
        showReticle
      );
    }
  }

  renderMacroWords(ctx, camX, camY, zoom, alpha, time) {
    const tl = this.screenToWorld(0, 0, camX, camY, zoom);
    const br = this.screenToWorld(this.width, this.height, camX, camY, zoom);
    const padX = 0.08;
    const padY = 0.025;

    const g = this.gridSize;
    const minGX = Math.max(0, Math.floor((tl.x - padX) * g));
    const maxGX = Math.min(g - 1, Math.floor((br.x + padX) * g));
    const minGY = Math.max(0, Math.floor((tl.y - padY) * g));
    const maxGY = Math.min(g - 1, Math.floor((br.y + padY) * g));

    const seen = new Set();
    const minDim = Math.min(this.width, this.height);
    const basePx = (18.8 / 4096) * minDim * zoom;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Darken gently behind macro text when zoomed way in for pure neon-on-black contrast
    const veil = Math.max(0, Math.min(0.86, (zoom - 3.2) / 9.0));
    if (veil > 0.01) {
      ctx.fillStyle = `rgba(3, 2, 4, ${veil.toFixed(3)})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    const doGlow = zoom > 5.0;

    for (let gy = minGY; gy <= maxGY; gy++) {
      for (let gx = minGX; gx <= maxGX; gx++) {
        const bucket = this.grid[gy * g + gx];
        for (let i = 0; i < bucket.length; i++) {
          const idx = bucket[i];
          if (seen.has(idx)) continue;
          seen.add(idx);

          const rec = this.words[idx];
          const p = this.worldToScreen(rec.cx, rec.cy, camX, camY, zoom);
          if (p.x < -220 || p.x > this.width + 220 || p.y < -80 || p.y > this.height + 80) continue;

          const fPx = basePx * rec.fontScale * (rec.hero ? 1.18 : 1.0);
          if (fPx < 5.5) continue;

          const fam = FONT_BY_FAMILY[rec.family] || FONT_BY_FAMILY.latin;
          const weight = rec.hero ? '600' : rec.family === 'latin' ? '600' : '500';
          ctx.font = `${weight} ${fPx.toFixed(1)}px ${fam}`;

          const pulse = 0.88 + 0.12 * Math.sin(time * 1.8 + rec.seed * 6.283);
          const wAlpha = alpha * (rec.hero ? 1.0 : pulse * 0.94);

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(rec.hero ? 1.0 : rec.stretchX * 0.94, 1.0);
          ctx.globalAlpha = Math.min(1, wAlpha);
          ctx.fillStyle = rec.color;
          if (doGlow) {
            ctx.shadowColor = rec.color;
            ctx.shadowBlur = rec.hero ? 18 : 11;
          }
          ctx.fillText(rec.text, 0, 0);
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }

  renderSpotlightFloaters(
    ctx,
    camX,
    camY,
    zoom,
    spotX,
    spotY,
    spotActive,
    spotColor,
    spotShine,
    time,
    hoveredWord,
    showReticle
  ) {
    const sp = this.worldToScreen(spotX, spotY, camX, camY, zoom);
    const rgb = `${Math.round(spotColor[0] * 255)}, ${Math.round(spotColor[1] * 255)}, ${Math.round(spotColor[2] * 255)}`;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Magnified lifted echo of the hovered phrase right inside the spotlight halo
    if (hoveredWord) {
      const fam = FONT_BY_FAMILY[hoveredWord.family] || FONT_BY_FAMILY.latin;
      const liftY = Math.sin(time * 2.2) * 2.5 - 2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, spotActive * 0.85);
      ctx.font = `600 ${Math.min(20, 11.5 + zoom * 2.2).toFixed(1)}px ${fam}`;
      ctx.fillStyle = '#fff9f2';
      ctx.shadowColor = `rgba(${rgb}, 0.95)`;
      ctx.shadowBlur = 14 + spotShine * 12;
      ctx.fillText(hoveredWord.text, sp.x, sp.y + liftY);
      ctx.restore();
    }

    // 4 delicate floating ethereal phrases drifting upward around the cursor spotlight
    const driftBase = Math.floor(time * 0.45);
    for (let i = 0; i < 4; i++) {
      const phase = ((time * 0.45 + i * 0.25) % 1);
      const fade = Math.sin(phase * Math.PI) * spotActive * 0.46;
      const idx = Math.abs((driftBase + i * 17) * 19 + i * 7) % LOVE_PHRASES.length;
      const phrase = LOVE_PHRASES[idx];
      const fam = FONT_BY_FAMILY[phrase.family] || FONT_BY_FAMILY.latin;
      const ang = i * 1.57 + time * 0.35;
      const ox = Math.cos(ang) * (24 + phase * 34);
      const oy = Math.sin(ang) * 12 - phase * 42;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.font = `500 9.5px ${fam}`;
      ctx.fillStyle = i % 2 === 0 ? '#ffe9f0' : '#ffe6bc';
      ctx.shadowColor = `rgba(${rgb}, 0.7)`;
      ctx.shadowBlur = 8;
      ctx.fillText(phrase.text, sp.x + ox, sp.y + oy);
      ctx.restore();
    }

    // Subtle delicate rose-gold cursor reticle + crisp pointer dot (auto-tour feel)
    if (showReticle) {
      const ringR = 14 + spotShine * 8 + Math.sin(time * 3.0) * 1.5;
      ctx.save();
      ctx.globalAlpha = Math.min(0.75, spotActive * 0.72);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${rgb}, 0.65)`;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Tiny crisp center cursor arrowhead dot
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#fff9f5';
      ctx.shadowColor = `rgba(${rgb}, 0.9)`;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
