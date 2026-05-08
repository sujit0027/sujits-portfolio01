/*! SparkFlow Self-Contained Module: character-reveal */
(function(global) {
  'use strict';
  
/* --- Source: src/engine/core/WebGL.js --- */
class WebGL {
  static compileShader(gl, src, type) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const msg = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error(msg ? msg.substring(0, 300) : 'Shader compile failed');
    }
    return s;
  }

  static createProgram(gl, vert, frag) {
    const p = gl.createProgram();
    gl.attachShader(p, this.compileShader(gl, vert, gl.VERTEX_SHADER));
    gl.attachShader(p, this.compileShader(gl, frag, gl.FRAGMENT_SHADER));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || 'Link failed');
    }
    return p;
  }

  static makeQuad(gl) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1, 0, 0, 0,
       1, -1, 0, 1, 0,
      -1,  1, 0, 0, 1,
       1,  1, 0, 1, 1
    ]), gl.STATIC_DRAW);
    return b;
  }

  static bindQuad(gl, buf, prog) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const p = gl.getAttribLocation(prog, 'aVertexPosition');
    const u = gl.getAttribLocation(prog, 'aTextureCoord');
    if (p >= 0) {
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 20, 0);
    }
    if (u >= 0) {
      gl.enableVertexAttribArray(u);
      gl.vertexAttribPointer(u, 2, gl.FLOAT, false, 20, 12);
    }
  }

  static setMats(gl, prog, { mv = null, p = null, tex = null } = {}) {
    const ID4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    this.um4(gl, prog, 'uMVMatrix', mv || ID4);
    this.um4(gl, prog, 'uPMatrix', p || ID4);
    this.um4(gl, prog, 'uTextureMatrix', tex || ID4);
  }

  static u1f(gl, p, n, v) { const l = gl.getUniformLocation(p, n); if (l) gl.uniform1f(l, v); }
  static u1i(gl, p, n, v) { const l = gl.getUniformLocation(p, n); if (l) gl.uniform1i(l, v); }
  static u2f(gl, p, n, x, y) { const l = gl.getUniformLocation(p, n); if (l) gl.uniform2f(l, x, y); }
  static u3f(gl, p, n, x, y, z) { const l = gl.getUniformLocation(p, n); if (l) gl.uniform3f(l, x, y, z); }
  static um4(gl, p, n, m) { const l = gl.getUniformLocation(p, n); if (l) gl.uniformMatrix4fv(l, false, m); }

  static bindTex(gl, prog, unit, tex, name) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    this.u1i(gl, prog, name, unit);
  }

  static draw(gl, quad, prog) {
    this.bindQuad(gl, quad, prog);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  static setFBO(gl, fbo, W, H) {
    if (fbo) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo);
      gl.viewport(0, 0, fbo.w, fbo.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
    }
  }

  static makeBlack(gl) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); // No flip for dummy
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    return t;
  }

  static hexToRgb(hex) {
    if (!hex) return [1, 1, 1];
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const r = parseInt(h.substring(0, 2), 16) / 255;
    const g = parseInt(h.substring(2, 4), 16) / 255;
    const b = parseInt(h.substring(4, 6), 16) / 255;
    return [r, g, b];
  }
}


/* --- Source: src/engine/core/FBO.js --- */
class FBO {
  constructor(gl, w, h, hf = false) {
    this.gl = gl;
    this.w = w;
    this.h = h;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, hf ? gl.RGBA16F : gl.RGBA8, w, h, 0,
      gl.RGBA, hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  resize(w, h, hf = false) {
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, hf ? gl.RGBA16F : gl.RGBA8, w, h, 0,
      gl.RGBA, hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  }
}

class PingPong {
  constructor(gl, w, h, hf = true) {
    this.a = new FBO(gl, w, h, hf);
    this.b = new FBO(gl, w, h, hf);
  }

  swap() {
    [this.a, this.b] = [this.b, this.a];
  }

  get read() { return this.a; }
  get write() { return this.b; }
}


/* --- Source: src/engine/core/Engine.js --- */



class Engine {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) throw new Error('WebGL2 not supported');

    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    this.gl = gl;
    this.quad  = WebGL.makeQuad(gl);
    this.black = WebGL.makeBlack(gl);

    this.fboA = new FBO(gl, canvas.width, canvas.height);
    this.fboB = new FBO(gl, canvas.width, canvas.height);

    this.layers     = [];
    this.time       = 0;
    this.mouse      = [0.5, 0.5];
    this.prevMouse  = [0.5, 0.5];
    this.raf        = null;
    this.lastFrameTs = 0;
    this.options    = options;

    this._fps = { n: 0, last: 0, value: 0 };

    // ── NEW: click/drag state ──────────────────────────────────────────────────
    this._clicked = false;   // true for exactly one frame after a click
    this.isDown   = false;   // true while mouse button is held

    this._initEvents();
  }

  // ── Events ──────────────────────────────────────────────────────────────────

  _initEvents() {
    this.canvas.addEventListener('mousemove', e => {
      const r = this.canvas.getBoundingClientRect();
      this.prevMouse = [...this.mouse];
      this.mouse = [
        (e.clientX - r.left)  / r.width,
        1 - (e.clientY - r.top) / r.height,
      ];
    });

    // ── NEW: forward click to every layer that has an onClick handler ─────────
    this.canvas.addEventListener('mousedown', () => {
      this.isDown = true;
    });
    window.addEventListener('mouseup', () => {
      this.isDown = false;
    });
    this.canvas.addEventListener('click', () => {
      this._clicked = true;
    });

    // ── NEW: Scroll tracking ──────────────────────────────────────────────────
    this.scroll = 0;
    this.progress = 0; // Manual progress (0-1) override
    window.addEventListener('scroll', () => {
      this.scroll = window.scrollY;
    }, { passive: true });
  }

  // ── Public API ───────────────────────────────────────────────────────────────

  setProgress(p) {
    this.progress = p;
  }

  resize(width, height) {
    this.canvas.width  = width;
    this.canvas.height = height;
    this.fboA.resize(width, height);
    this.fboB.resize(width, height);
    this.layers.forEach(l => {
      if (typeof l.resize === 'function') l.resize(width, height);
    });
  }

  setLayers(layers) {
    this.layers = layers;
    this.layers.forEach(l => l.init());
  }

  run(fps = 0) {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.lastFrameTs = 0;
    const targetFPS  = fps || this.options?.fps || 0;

    const tick = ts => {
      this.raf = requestAnimationFrame(tick);
      if (targetFPS > 0) {
        const interval = 1000 / targetFPS;
        if (this.lastFrameTs && ts - this.lastFrameTs < interval) return;
      }
      this._update(ts);
      this.lastFrameTs = ts;
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  // ── Render loop ──────────────────────────────────────────────────────────────

  _update(ts) {
    const gl = this.gl;

    // ── NEW: deltaTime in seconds (clamped so first frame isn't huge) ─────────
    const deltaTime = this.lastFrameTs
      ? Math.min((ts - this.lastFrameTs) / 1000, 0.1)
      : 0.016;

    this.time = ts / 1000;

    // FPS counter
    this._fps.n++;
    if (ts - this._fps.last >= 1000) {
      this._fps.value = Math.round(this._fps.n * 1000 / (ts - this._fps.last));
      this._fps.n     = 0;
      this._fps.last  = ts;
      if (this.onFPSUpdate) this.onFPSUpdate(this._fps.value);
    }

    const { width: W, height: H } = this.canvas;
    let inputTex = null;

    const visibleLayers = this.layers.filter(l => l.visible);

    let totalProgress = 0;
    let hasProgress = false;

    for (let i = 0; i < visibleLayers.length; i++) {
      const layer  = visibleLayers[i];
      const isLast = i === visibleLayers.length - 1;
      const outputFBO = isLast ? null : this.fboA;

      // ── NEW: fire onClick on any layer/module that supports it ───────────────
      if (this._clicked && typeof layer.onClick === 'function') {
        layer.onClick();
      }

      layer.render({
        gl,
        time:       this.time,
        deltaTime,
        isDown:     this.isDown,
        scroll:     this.scroll,
        progress:   this.progress,
        mouse:      this.mouse,
        prevMouse:  this.prevMouse,
        inputTex:   inputTex || this.black,
        outputFBO,
        W, H,
        quad:       this.quad,
      });

      if (layer.module && layer.module.progress !== undefined) {
        totalProgress = layer.module.progress;
        hasProgress = true;
      }

      if (!isLast) {
        inputTex = this.fboA.tex;
        [this.fboA, this.fboB] = [this.fboB, this.fboA];
      }
    }

    // Reset click flag — consumed for this frame
    this._clicked  = false;
    this.prevMouse = [...this.mouse];

    if (hasProgress && this.onProgressUpdate) {
      this.onProgressUpdate(totalProgress);
    }
  }
}

  
/* --- Source: src/engine/layers/Layer.js --- */
class Layer {
  constructor(gl, config, W, H) {
    this.gl = gl;
    this.config = config;
    this.W = W;
    this.H = H;
    this.visible = config.visible !== false;
    this.type = config.layerType;
  }

  init() {
    // Override in subclasses
  }

  render(ctx) {
    // Override in subclasses
  }

  resize(W, H) {
    this.W = W;
    this.H = H;
  }
}


/* --- Source: src/engine/layers/TextLayer.js --- */



/**
 * TextLayer — WebGL ke liye ek canvas-based text texture banata hai.
 *
 * DOMBridge Mode (config.domElementId set ho to):
 *   Ek real HTML element ko off-screen canvas par rasterize karta hai.
 *   Position CSS se aata hai (getBoundingClientRect), JS config me
 *   translateX/translateY manually set karne ki zaroorat nahi.
 *
 * Manual Mode (purana behavior, fallback):
 *   Canvas 2D API se text directly draw karta hai.
 */
class TextLayer extends Layer {
  constructor(gl, config, W, H) {
    super(gl, config, W, H);
    this.tex  = null;
    this.prog = null;

    const fill = Array.isArray(config.fill) ? config.fill[0] : config.fill || '#ffffff';
    this.params = {
      opacity:       config.opacity       ?? 1.0,
      textContent:   config.textContent   ?? '',
      fontSize:      config.fontSize      ?? 64,
      translateX:    config.translateX    ?? 0,
      translateY:    config.translateY    ?? 0,
      fontFamily:    config.fontFamily    ?? 'sans-serif',
      fontStyle:     config.fontStyle     ?? '800',
      letterSpacing: config.letterSpacing ?? 0,
      lineHeight:    config.lineHeight    ?? 1.2,
      textAlign:     config.textAlign     ?? 'center',
      rotation:      config.rotation      ?? 0,
      fill,
      // DOMBridge param — optional
      domElementId:  config.domElementId  ?? null,
      // Mouse tilt toggle — false hone par text flat rahega
      tiltEnabled:   config.tiltEnabled   ?? true,
    };
  }

  init() {
    const gl = this.gl;
    const v  = this.config.compiledVertexShaders?.[0];
    const f  = this.config.compiledFragmentShaders?.[0];
    if (v && f) {
      this.prog = WebGL.createProgram(gl, v, f);
    }
    this._buildTexture();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _buildTexture — DOMBridge ya manual mode decide karta hai
  // ─────────────────────────────────────────────────────────────────────────
  _buildTexture() {
    const domId = this.params.domElementId ?? this.config.domElementId;

    if (domId) {
      this._buildFromDOM(domId);
    } else {
      this._buildManual();
    }
  }

  update(gl, W, H) {
    // RESIZE SYNC: Agar window size badla, toh CSS layout ko re-scan karo
    const domId = this.params.domElementId ?? this.config.domElementId;
    if (domId && (this.W !== W || this.H !== H)) {
      this.W = W;
      this.H = H;
      // Thoda delay taaki browser CSS transition/resize finish kar le
      setTimeout(() => this._buildFromDOM(domId), 50);
    }
    
    if (this.module && this.module.update) {
      this.module.update(gl, this.W, this.H);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DOMBridge Mode — HTML element ko canvas par rasterize karo
  // ─────────────────────────────────────────────────────────────────────────
  _buildFromDOM(elementId) {
    const el = document.getElementById(elementId);
    if (!el) {
      console.warn(`[TextLayer DOMBridge] Element #${elementId} nahi mila. Manual mode use hoga.`);
      this._buildManual();
      return;
    }

    // AUTOMATIC HANDLING: Hide source element from view but keep it for snapshot
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    el.style.userSelect = 'none';
    el.setAttribute('aria-hidden', 'true');
    this.sourceElement = el;

    const W = this.W;
    const H = this.H;

    // Font load hone ka wait karo, phir render karo
    const doRender = () => {
      const oc  = document.createElement('canvas');
      oc.width  = W;
      oc.height = H;
      const ctx = oc.getContext('2d');

      // Element ke andar ke saare visible text nodes ko draw karo
      this._rasterizeElement(ctx, el, W, H);

      this._uploadTexture(oc);
    };

    // Agar koi custom font (Gabarito, etc.) use ho rahi hai, uska wait karo
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(doRender).catch(doRender);
    } else {
      doRender();
    }
  }

  /**
   * Element ke subtree ko Canvas 2D par draw karta hai.
   * getBoundingClientRect se position lete hain aur
   * canvas ke coordinate space mein scale karte hain.
   *
   * Scale factor: element 1080px wide HTML space se
   * WebGL canvas (W x H) mein map hota hai.
   */
  _rasterizeElement(ctx, rootEl, W, H) {
    const rootRect = rootEl.getBoundingClientRect();
    
    // OVERSAMPLING: 2x Extra resolution for extreme sharpness (SSAA)
    const oversample = 2.0;
    const finalW = W * oversample;
    const finalH = H * oversample;
    
    if (ctx.canvas.width !== finalW || ctx.canvas.height !== finalH) {
      ctx.canvas.width = finalW;
      ctx.canvas.height = finalH;
    }

    const scaleX = finalW / (rootRect.width  || W);
    const scaleY = finalH / (rootRect.height || H);

    ctx.clearRect(0, 0, finalW, finalH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 1. Draw Images first
    const images = rootEl.querySelectorAll('img');
    images.forEach(img => {
      if (!img.complete || img.naturalWidth === 0) return;
      const style = window.getComputedStyle(img);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;
      
      const rect = img.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const x = (rect.left - rootRect.left) * scaleX;
        const y = (rect.top  - rootRect.top ) * scaleY;
        const w = rect.width * scaleX;
        const h = rect.height * scaleY;
        
        ctx.save();
        ctx.globalAlpha = parseFloat(style.opacity || '1');
        
        // Handle basic border radius clipping if present
        const br = parseFloat(style.borderRadius);
        if (br > 0) {
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, br * scaleX);
          ctx.clip();
        }
        
        ctx.drawImage(img, x, y, w, h);
        ctx.restore();
      }
    });

    // 2. Draw Text nodes
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent) continue;

      const style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden' || (style.opacity === '0' && parent !== rootEl)) continue;

      const text = node.textContent;
      const fontSize   = parseFloat(style.fontSize)   * scaleX;
      const fontWeight = style.fontWeight || '400';
      const fontFamily = style.fontFamily || 'sans-serif';
      const color      = style.color      || '#ffffff';
      const transform  = style.textTransform || 'none';
      const ls         = parseFloat(style.letterSpacing) * scaleX || 0;

      ctx.save();
      ctx.font = `${style.fontStyle || 'normal'} ${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.fillStyle = color;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${ls}px`;

      for (let i = 0; i < text.length; i++) {
        if (text[i].trim() === '') continue;

        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const rect = range.getBoundingClientRect();

        if (rect.width > 0 && rect.height > 0) {
          const x = (rect.left - rootRect.left) * scaleX;
          const y = (rect.top  - rootRect.top ) * scaleY;
          
          let char = text[i];
          if (transform === 'uppercase') char = char.toUpperCase();
          if (transform === 'lowercase') char = char.toLowerCase();

          ctx.fillText(char, x, y);
        }
      }
      ctx.restore();
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Manual Mode — purana Canvas 2D text drawing (fallback)
  // ─────────────────────────────────────────────────────────────────────────
  _buildManual() {
    const gl  = this.gl;
    const cfg = this.config;
    const W   = this.W;
    const H   = this.H;

    const bp         = cfg.breakpoints?.find(b => b.name === 'Desktop') || { props: {} };
    const fontSize   = this.params.fontSize   ?? bp.props?.fontSize   ?? cfg.fontSize   ?? 64;
    const tx         = this.params.translateX ?? bp.props?.translateX ?? cfg.translateX ?? 0;
    const ty         = this.params.translateY ?? bp.props?.translateY ?? cfg.translateY ?? 0;
    const fontStyle  = this.params.fontStyle  ?? bp.props?.fontStyle  ?? cfg.fontStyle  ?? '800';
    const fontFamily = this.params.fontFamily ?? cfg.fontFamily ?? 'sans-serif';
    const text       = this.params.textContent ?? cfg.textContent ?? '';
    const fill       = this.params.fill ?? (Array.isArray(cfg.fill) ? cfg.fill[0] : (cfg.fill ?? '#fff'));

    const oc   = document.createElement('canvas');
    oc.width   = W;
    oc.height  = H;
    const ctx  = oc.getContext('2d');

    const fontSrc = cfg.fontCSS?.src;
    const ls      = this.params.letterSpacing ?? 0;
    const rot     = (this.params.rotation ?? 0) * Math.PI / 180;
    const align   = this.params.textAlign ?? 'center';

    const doRender = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2 + tx, H / 2 - ty);
      ctx.rotate(rot);

      ctx.font         = `${fontStyle} ${fontSize}px "${fontFamily}", sans-serif`;
      ctx.fillStyle    = fill;
      ctx.textAlign    = align;
      ctx.textBaseline = 'middle';

      if (ls !== 0) ctx.canvas.style.letterSpacing = `${ls}px`;

      ctx.fillText(text, 0, 0);
      ctx.restore();
      this._uploadTexture(oc);
    };

    if (fontSrc) {
      const ff = new FontFace(fontFamily, `url(${fontSrc})`);
      ff.load().then(f => {
        document.fonts.add(f);
        doRender();
      }).catch(doRender);
    } else {
      doRender();
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // WebGL texture upload
  // ─────────────────────────────────────────────────────────────────────────
  _uploadTexture(img) {
    const gl = this.gl;
    if (!this.tex) this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    
    // SHARPNESS FIX: Mipmapping aur Anisotropic Filtering (agar available ho)
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  render({ gl, mouse, inputTex, outputFBO, W, H, quad }) {
    if (!this.prog || !this.tex) return;

    WebGL.setFBO(gl, outputFBO, W, H);
    gl.disable(gl.BLEND);
    gl.useProgram(this.prog);

    WebGL.bindTex(gl, this.prog, 0, inputTex, 'uBgTexture');
    WebGL.bindTex(gl, this.prog, 1, this.tex,  'uTexture');

    // tiltEnabled = false → mouse neutral (0.5, 0.5) pass karo
    // Vertex shader: angleX = 0.5*0.5-0.25 = 0, angleY = 0 → no tilt
    const tilt    = this.params.tiltEnabled ?? true;
    const mouseX  = tilt ? mouse[0] : 0.5;
    const mouseY  = tilt ? mouse[1] : 0.5;

    WebGL.u2f(gl, this.prog, 'uMousePos',   mouseX, mouseY);
    WebGL.u2f(gl, this.prog, 'uResolution', W, H);
    WebGL.u1i(gl, this.prog, 'uSampleBg',   1);
    WebGL.setMats(gl, this.prog);
    WebGL.draw(gl, quad, this.prog);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Resize — texture rebuild karo
  // ─────────────────────────────────────────────────────────────────────────
  resize(W, H) {
    super.resize(W, H);
    this._buildTexture();
  }
}


  if (global.SparkFlow && global.SparkFlow._isCoreLoaded) {
    console.log("[SparkFlow] Core already exists. Adding modules...");
  } else {
    global.SparkFlow = {
      _isCoreLoaded: true,
      modules: {},
      register(name, cls) { this.modules[name] = cls; },
      init(selector, config) {
        const canvas = document.querySelector(selector);
        if (!canvas) return;

        // 1. Set resolution FIRST (Critical for quality)
        const dpi = config.options?.dpi || window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const W = config.options?.width  || rect.width || 300;
        const H = config.options?.height || rect.height || 150;
        
        canvas.width  = W * dpi;
        canvas.height = H * dpi;

        // 2. Create engine with correct size
        const engine = new Engine(canvas, config.options);
        engine.resize(canvas.width, canvas.height);
        if (config.options?.onFPS) engine.onFPSUpdate = config.options.onFPS;
        if (config.options?.onProgress) engine.onProgressUpdate = config.options.onProgress;
        
        engine.scroll = 0;
        engine.progress = 0;
        engine.setProgress = function(p) { this.progress = p; };
        
        window.addEventListener('scroll', () => { engine.scroll = window.scrollY; }, { passive: true });

        const layers = (config.history || []).map(l => {
          if (l.layerType === 'effect') return new global.SparkFlow.EffectLayer(engine.gl, l, canvas.width, canvas.height);
          if (l.layerType === 'text')   return new TextLayer(engine.gl, l, canvas.width, canvas.height);
          return null;
        }).filter(Boolean);
        engine.setLayers(layers);
        engine.run();
        return engine;
      },
      EffectLayer: class {
        constructor(gl, config, W, H) {
          this.gl = gl; this.config = config; this.W = W; this.H = H;
          this.visible = config.visible !== false;
          this.module = this._createModule(gl, config, W, H);
        }
        _createModule(gl, config, W, H) {
          const t = config.type;
          const classMap = {
            'gradient': 'GradientModule', 'waterRipple': 'RippleModule', 'grain': 'GrainModule',
            'fluid': 'FluidModule', 'fluidFlow': 'FluidModule', 'charReveal': 'CharRevealModule',
            'videoMask': 'VideoMaskModule', 'blobReveal': 'BlobRevealModule', 'fluidReveal': 'FluidRevealModule',
            'infiniteParallax': 'InfiniteParallaxModule', 'fluidDistortion': 'FluidDistortionModule', 
            'fluidSimulation': 'FluidSimulation', 'sheryGooey': 'SheryGooeyModule', 'revealAnimation': 'RevealModule',
            'windSlider': 'WindSliderModule'
          };
          const className = classMap[t];
          if (!className) return null;
          
          // Use global registry instead of eval
          let Cls = global.SparkFlow.modules[className];
          return Cls ? new Cls(gl, config, W, H) : null;
        }
        init() { if(this.module) this.module.init(); }
        render(ctx) { if(this.module) this.module.render(ctx); }
        resize(W, H) { 
          if(this.module && this.module.resize) this.module.resize(W, H);
        }
        onClick() {
          if (this.module && typeof this.module.onClick === 'function') this.module.onClick();
        }
      }
    };
  }

  // SparkFlow.pin() — always defined, regardless of which bundle loaded first
  // GSAP ScrollTrigger.pin jaisi behavior, zero CDN dependency
  if (!global.SparkFlow.pin) {
    global.SparkFlow.pin = function({ trigger, canvas, scrollLength = 2000, scrub = true, top = '0', onProgress }) {
      const track = typeof trigger === 'string' ? document.querySelector(trigger) : trigger;
      const el    = typeof canvas  === 'string' ? document.querySelector(canvas)  : canvas;
      if (!track || !el) { console.warn('[SparkFlow.pin] trigger or canvas not found'); return; }

      const spacer = document.createElement('div');
      spacer.style.cssText = 'pointer-events:none;';
      track.style.position = 'relative';
      track.appendChild(spacer);

      let pinState = 'before'; // 'before' | 'pinned' | 'after'
      let targetProgress = 0;
      let smoothProgress = 0;
      const ease = scrub ? 0.1 : 1;

      const getOffset = () => {
        if (top === 'center') return (window.innerHeight - el.offsetHeight) / 2;
        if (typeof top === 'string' && top.includes('vh')) return (parseFloat(top) / 100) * window.innerHeight;
        return parseFloat(top) || 0;
      };

      const update = () => {
        const rect   = track.getBoundingClientRect();
        const offset = getOffset();
        
        // startPoint: how much we've scrolled past the trigger offset
        const startPoint = offset - rect.top; 
        const end        = scrollLength;
        const raw        = Math.max(0, Math.min(1, startPoint / end));

        targetProgress  = raw;
        smoothProgress += (targetProgress - smoothProgress) * ease;
        const progress  = scrub ? smoothProgress : targetProgress;

        if (startPoint < 0) {
          // ── BEFORE pin zone ─────────────────────────────────────────────────
          if (pinState !== 'before') {
            el.style.cssText = '';
            pinState = 'before';
          }
        } else if (startPoint <= end) {
          // ── ACTIVE pin zone ─────────────────────────────────────────────────
          if (pinState !== 'pinned') {
            el.style.position = 'fixed';
            el.style.top      = offset + 'px';
            el.style.zIndex   = '100';
            spacer.style.height = (scrollLength + el.offsetHeight) + 'px';
            pinState = 'pinned';
          }
          // Maintain horizontal sync
          const pr = track.getBoundingClientRect();
          el.style.left  = pr.left + 'px';
          el.style.width = pr.width + 'px';
        } else {
          // ── AFTER pin zone — absolute position at bottom of track ───────────
          if (pinState !== 'after') {
            el.style.position = 'absolute';
            el.style.top      = (end + offset) + 'px'; // Sit exactly where it was
            el.style.left     = '0';
            el.style.width    = '100%';
            el.style.zIndex   = '10';
            pinState = 'after';
          }
        }

        if (typeof onProgress === 'function') onProgress(progress);
        requestAnimationFrame(update);
      };
      requestAnimationFrame(update);

      return { kill() { el.style.cssText = ''; spacer.remove(); pinState = 'before'; } };
    };
  }

  // Helper for scroll context
  const getScrollPos = () => window.scrollY;

  // Register Modules
  
/* --- Source: src/engine/modules/CharReveal.js --- */
// ─────────────────────────────────────────────────────────────────────────────
// src/engine/modules/CharReveal.js
// Character Grid Reveal Effect
// Characters stack vertically; progress reveals the image behind
// ─────────────────────────────────────────────────────────────────────────────


class ScrollHandler {
  constructor(speed = 1.0, damping = 0.9) {
    this.scrollPos = 0;
    this.velocity = 0;
    this.speed = speed;
    this.dampen = damping;
    this.lastTouchY = 0;

    this._onWheel = (e) => {
      this.velocity += (e.deltaY / 100) * this.speed;
    };
    this._onTouchStart = (e) => { this.lastTouchY = e.touches[0].clientY; };
    this._onTouchMove = (e) => {
      const dy = this.lastTouchY - e.touches[0].clientY;
      this.velocity += (dy / 50) * this.speed;
      this.lastTouchY = e.touches[0].clientY;
    };

    window.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('touchstart', this._onTouchStart, { passive: true });
    window.addEventListener('touchmove', this._onTouchMove, { passive: true });
  }
  update() {
    this.velocity *= this.dampen;
    this.scrollPos += this.velocity;
    if (Math.abs(this.velocity) < 0.001) this.velocity = 0;
  }
  destroy() {
    window.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('touchstart', this._onTouchStart);
    window.removeEventListener('touchmove', this._onTouchMove);
  }
}

const VERT = `#version 300 es
precision mediump float;
in  vec3 aVertexPosition;
in  vec2 aTextureCoord;
uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
out vec2 vUv;
void main() {
  gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
  vUv = aTextureCoord;
}`;

const FRAG_DISPLAY = `#version 300 es
precision highp float;
in vec2 vUv;

uniform sampler2D uTexA;        // Previous image (background)
uniform sampler2D uTexB;        // Next image (revealing)
uniform sampler2D uChars;       // Character atlas
uniform vec2      uResolution;  // Canvas W, H
uniform vec2      uTexSizeA;    // Image A size
uniform vec2      uTexSizeB;    // Image B size
uniform float     uProgress;    // 0 to 1.45
uniform float     uPixelSize;   // Grid size
uniform float     uCharCount;   // Number of characters in atlas
uniform vec2      uMouseSmooth; // Smooth mouse pos
uniform vec2      uMousem;      // Mouse delta movement

out vec4 fragColor;

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float randomIndex(vec2 id) {
  return floor(random(id) * uCharCount);
}

vec2 coverUV(vec2 uv, vec2 texSz, vec2 scrnSz) {
  float ta = texSz.x / texSz.y;
  float sa = scrnSz.x / scrnSz.y;
  vec2 scale = (sa > ta) ? vec2(1.0, ta / sa) : vec2(sa / ta, 1.0);
  return (uv - 0.5) * scale + 0.5;
}

void main() {
  vec2 uvImageA = coverUV(vUv, uTexSizeA, uResolution);
  vec2 uvImageB = coverUV(vUv, uTexSizeB, uResolution);
  
  vec4 colA = texture(uTexA, clamp(uvImageA, 0.001, 0.999));
  vec4 colB = texture(uTexB, clamp(uvImageB, 0.001, 0.999));

  vec2 gridSize = uResolution / uPixelSize;
  vec2 pixelId  = floor(vUv * gridSize);
  vec2 gridUv   = pixelId / gridSize;

  float blockRand  = random(pixelId);
  float progressY  = 1.0 - gridUv.y;
  float rowRand    = random(vec2(0.0, pixelId.y));
  
  // Reveal logic
  float blockReveal = uProgress - (progressY + 0.35 * blockRand + 0.05 * rowRand);
  float blockAlpha = step(blockReveal, 0.0);

  if (blockAlpha < 0.5) {
    fragColor = colB;
    return;
  }

  // Underneath, show the previous image
  vec4 baseColor = colA;

  // Character rendering
  float letterAppearThresholdBase = -0.22;
  float letterAppearThreshold = letterAppearThresholdBase + 0.06 * blockRand;
  float letterShow = smoothstep(letterAppearThreshold, 0.0, blockReveal);
  letterShow *= step(0.001, uProgress);

  vec2  gridFrac  = fract(vUv * gridSize);
  
  // Use mouse movement for organic character jitter
  float jitterScale = length(uMousem) * 50.0;
  float charIndex = randomIndex(pixelId + mod(uProgress * 123.1, 192.6) + jitterScale);
  float fontMargin = 0.09 + 0.09 * random(pixelId + uProgress + uMouseSmooth.x);
  
  vec2 charUV = vec2(
    gridFrac.x * (1.0 - 2.0 * fontMargin) + fontMargin,
    (charIndex + gridFrac.y) / uCharCount
  );
  
  vec4  charColor  = texture(uChars, charUV);
  float letterMask = charColor.r;

  float letterAlpha = step(0.29 + 0.08 * random(pixelId + 333.0), letterMask)
                    * pow(letterShow, 0.69 + 0.3 * random(pixelId + 544.0));

  if (letterAlpha < 0.5 && random(pixelId + uProgress * 7.577) > 0.65) {
    float charIndex2 = mod(charIndex + 1.0, uCharCount);
    vec2  charUV2    = vec2(charUV.x, (charIndex2 + gridFrac.y) / uCharCount);
    vec4  charColor2 = texture(uChars, charUV2);
    float letterAlpha2 = step(0.29, charColor2.r) * letterShow;
    letterAlpha = max(letterAlpha, letterAlpha2 * 0.6);
  }

  vec3 grayBase = mix(vec3(0.84, 0.85, 0.91), vec3(0.98, 0.97, 0.94), random(pixelId + 149.0));
  vec3 gray     = mix(grayBase, vec3(1.0), 0.15 + 0.26 * random(pixelId + 999.0));

  fragColor = mix(baseColor, vec4(gray, 1.0), letterAlpha);
}
`;

class CharRevealModule {
  constructor(gl, config, W, H) {
    this.gl = gl;
    this.config = config;
    this.W = W;
    this.H = H;

    this.prog = null;
    this.tex = null;
    this.texSize = [1, 1];
    this.charTex = null;
    
    this.chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&?|/\\+=-_.,:;*^~<>{}[]';
    this.charCount = this.chars.length;

    this.params = {
      images: config.images ?? [config.image ?? ''],
      pixelSize: config.pixelSize ?? 24,
      revealProgress: config.revealProgress ?? 0,
      autoReveal: config.autoReveal ?? true,
      revealSpeed: config.revealSpeed ?? 0.45,
      scrollBased: config.scrollBased ?? false,
      scrollSpeed: config.scrollSpeed ?? 1.0,
      scrollDampen: config.scrollDampen ?? 0.9,
      scrub: config.scrub ?? true,
      scrubSmoothing: config.scrubSmoothing ?? 0.1,
      autoSnap: config.autoSnap ?? true,
      clickToToggle: config.clickToToggle ?? false,
      startFromBlack: config.startFromBlack ?? false,
      transitionMode: config.transitionMode ?? 'overlay', // 'overlay' or 'encode'
    };

    this.textures = [];
    this.texSizes = [];
    this._currentProgress = 0;
    this._targetProgress = 0;
    this._loadedImagesStr = '';
    this._blackTex = null;
    this._scroller = new ScrollHandler(this.params.scrollSpeed, this.params.scrollDampen);

    // Mouse smoothing
    this._smoothMouse = [0.5, 0.5];
    this._mousem = [0, 0];
  }

  init() {
    const { gl } = this;
    this.prog = WebGL.createProgram(gl, VERT, FRAG_DISPLAY);
    this.charTex = this._buildCharTexture();
    this._blackTex = WebGL.makeBlack(gl);
    this._reloadImages();
  }

  _buildCharTexture() {
    const { gl } = this;
    const cell = 64;
    const canvas = document.createElement('canvas');
    canvas.width = cell;
    canvas.height = cell * this.charCount;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.floor(cell * 0.70)}px 'Courier New', Courier, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < this.charCount; i++) {
      ctx.fillText(this.chars[i], cell / 2, cell * i + cell / 2);
    }

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); // Important for vertical atlas
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    
    return tex;
  }

  _reloadImages() {
    const { gl, params } = this;
    
    // Parse images: can be array or comma-separated string
    let images = params.images;
    if (typeof images === 'string') {
      images = images.split(',').map(s => s.trim()).filter(s => s.length > 0);
    }
    if (!Array.isArray(images)) images = [images];

    const imagesStr = JSON.stringify(images);
    
    if (imagesStr === this._loadedImagesStr) return;
    this._loadedImagesStr = imagesStr;

    // Cleanup old textures
    this.textures.forEach(t => gl.deleteTexture(t));
    this.textures = [];
    this.texSizes = [];

    images.forEach((src, i) => {
      if (!src) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const tex = gl.createTexture();
      this.textures[i] = tex;
      this.texSizes[i] = [1, 1];

      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.texSizes[i] = [img.naturalWidth, img.naturalHeight];
      };
      img.src = src;
    });
  }

  destroy() {
    const { gl } = this;
    if (this.prog) gl.deleteProgram(this.prog);
    this.textures.forEach(t => gl.deleteTexture(t));
    if (this.charTex) gl.deleteTexture(this.charTex);
    if (this._blackTex) gl.deleteTexture(this._blackTex);
    if (this._scroller) this._scroller.destroy();
  }

  render({ gl, time, deltaTime, progress, mouse, prevMouse, outputFBO, W, H, quad }) {
    if (!this.prog) return;

    // Only reload if images changed (avoid JSON.stringify every frame)
    let images = this.params.images;
    if (typeof images === 'string') {
      if (images !== this._loadedImagesStr) this._reloadImages();
    } else if (Array.isArray(images)) {
      const s = JSON.stringify(images);
      if (s !== this._loadedImagesStr) this._reloadImages();
    }

    // Mouse smoothing (lerp)
    this._smoothMouse[0] += (mouse[0] - this._smoothMouse[0]) * 0.1;
    this._smoothMouse[1] += (mouse[1] - this._smoothMouse[1]) * 0.1;
    this._mousem[0] += ((mouse[0] - prevMouse[0]) - this._mousem[0]) * 0.1;
    this._mousem[1] += ((mouse[1] - prevMouse[1]) - this._mousem[1]) * 0.1;

    if (this.params.scrollBased) {
      this._scroller.speed = this.params.scrollSpeed;
      this._scroller.dampen = this.params.scrollDampen;
      this._scroller.update();
      
      const totalImages = this.textures.length || 1;
      const isEncode = this.params.transitionMode === 'encode';
      const cycle = isEncode ? (1.45 * 2.2) : 1.45;
      
      // ── FIX: Use external progress if available ───────────────────────────────
      let target;
      if (typeof progress === 'number') {
        // Map 0-1 progress to full image sequence
        target = progress * (totalImages * cycle);
      } else {
        // Fallback to raw scroll
        target = this._scroller.scrollPos * 0.002;
      }
      
      this._targetProgress = target;
      
      if (this.params.scrub) {
        const alpha = Math.min(1.0, (1.0 - this.params.scrubSmoothing) * (deltaTime * 10));
        this._currentProgress += (this._targetProgress - this._currentProgress) * alpha;
      } else {
        this._currentProgress = this._targetProgress;
      }

      // Auto-snap for scroll: if velocity is very low and we are near a cycle boundary, snap it.
      // ── FIX: Disable snap if we are using manual progress (from studio/pin)
      const isManual = (typeof progress === 'number');
      if (!isManual && Math.abs(this._scroller.velocity) < 0.005 && this.params.autoSnap) {
        const cycle = isEncode ? (1.45 * 2.2) : 1.45;
        const pInCycle = (this._currentProgress % cycle) / 1.45;
        if (pInCycle > 0.95 && pInCycle < 1.0) {
           this._currentProgress = Math.floor(this._currentProgress / cycle) * cycle + 1.45;
        } else if (pInCycle < 0.05 && pInCycle > 0) {
           this._currentProgress = Math.floor(this._currentProgress / cycle) * cycle;
        }
      }
    } else if (this.params.autoReveal) {
      this._currentProgress = Math.min(1.45, this._currentProgress + this.params.revealSpeed * deltaTime);
      const p = this._currentProgress / 1.45;
      if (p > 0.95) this._currentProgress = 1.45;
    } else {
      this._currentProgress = this.params.revealProgress * 1.45;
    }

    // Calculate indices and progress
    const total = this.textures.length || 1;
    const isEncode = this.params.transitionMode === 'encode';
    
    // Cycle length: overlay is 1.45, encode is 1.45 * 2 (reveal + hide)
    const cycle = isEncode ? (1.45 * 2.2) : 1.45; // 2.2 adds a small gap/pause
    
    let master = this._currentProgress / cycle;
    
    // ── FIX: Start from Black logic ───────────────────────────────────────────
    // If startFromBlack is true, we shift the sequence so 0.0-1.0 progress is Black -> Img0
    let idxA, idxB, localProgress;
    
    if (this.params.startFromBlack) {
      const totalSteps = total + 1;
      const m = master % totalSteps;
      if (m < 1.0) {
        idxA = -1; // Flag for black
        idxB = 0;
        localProgress = m * 1.45;
      } else {
        idxA = Math.floor(m - 1) % total;
        idxB = (idxA + 1) % total;
        localProgress = (m % 1.0) * 1.45;
      }
    } else {
      idxA = Math.floor(master) % total;
      idxB = (idxA + 1) % total;
      localProgress = this._currentProgress % cycle;
    }

    let drawTexA, drawTexB, drawSizeA, drawSizeB, drawProgress;

    if (isEncode) {
      // ENCODE MODE: Reveal -> Stay -> Hide -> Next
      drawTexA = this._blackTex;
      drawTexB = (idxA === -1) ? this._blackTex : (this.textures[idxA] || this._blackTex);
      drawSizeA = [1, 1];
      drawSizeB = (idxA === -1) ? [1, 1] : (this.texSizes[idxA] || [1, 1]);
      
      const p = (this._currentProgress % cycle);
      if (p < 1.45) {
        drawProgress = p;
      } else {
        drawProgress = Math.max(0, cycle - p);
      }
    } else {
      // OVERLAY MODE: B reveals over A
      drawTexA = (idxA === -1) ? this._blackTex : (this.textures[idxA] || this._blackTex);
      drawTexB = this.textures[idxB] || this._blackTex;
      drawSizeA = (idxA === -1) ? [1, 1] : (this.texSizes[idxA] || [1, 1]);
      drawSizeB = this.texSizes[idxB] || [1, 1];
      drawProgress = localProgress;
    }

    WebGL.setFBO(gl, outputFBO, W, H);
    gl.useProgram(this.prog);
    WebGL.setMats(gl, this.prog);

    WebGL.bindTex(gl, this.prog, 0, drawTexA, 'uTexA');
    WebGL.bindTex(gl, this.prog, 1, drawTexB, 'uTexB');
    WebGL.bindTex(gl, this.prog, 2, this.charTex, 'uChars');

    WebGL.u2f(gl, this.prog, 'uResolution', W, H);
    WebGL.u2f(gl, this.prog, 'uTexSizeA', drawSizeA[0], drawSizeA[1]);
    WebGL.u2f(gl, this.prog, 'uTexSizeB', drawSizeB[0], drawSizeB[1]);
    WebGL.u1f(gl, this.prog, 'uProgress', drawProgress);
    WebGL.u1f(gl, this.prog, 'uPixelSize', this.params.pixelSize);
    WebGL.u1f(gl, this.prog, 'uCharCount', this.charCount);
    
    WebGL.u2f(gl, this.prog, 'uMouseSmooth', this._smoothMouse[0], this._smoothMouse[1]);
    WebGL.u2f(gl, this.prog, 'uMousem', this._mousem[0], this._mousem[1]);

    WebGL.draw(gl, quad, this.prog);
  }

  onClick() {
    if (!this.params.clickToToggle) return;
    
    // Reset if complete, or start if at beginning
    if (this._currentProgress > 1.4) {
      this._currentProgress = 0;
    } else if (this._currentProgress < 0.1) {
      this._currentProgress = 0.1; // Kickstart
    }
  }
}


  // Auto-registration logic
  const registerAll = () => {
    const classes = [
      'GradientModule', 'RippleModule', 'GrainModule', 'FluidModule', 'CharRevealModule',
      'VideoMaskModule', 'BlobRevealModule', 'FluidRevealModule', 'InfiniteParallaxModule',
      'FluidDistortionModule', 'FluidSimulation', 'SheryGooeyModule', 'RevealModule', 'WindSliderModule'
    ];
    classes.forEach(name => {
      // Use this.name check to avoid ReferenceError
      let cls = null;
      try { cls = eval(name); } catch(e) {}
      if (cls) global.SparkFlow.register(name, cls);
    });
  };
  registerAll();

})(window);