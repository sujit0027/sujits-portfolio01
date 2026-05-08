/*! SparkFlow Self-Contained Module: gravity */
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
  
/* --- Source: src/engine/modules/Gradient.js --- */


class GradientModule {
  constructor(gl, config) {
    this.gl = gl;
    this.config = config;
    this.prog = null;
    this.params = {
      speed: config.speed ?? 1.0,
      color: config.color ?? '#f97125',
    };
  }

  init() {
    const v = this.config.compiledVertexShaders?.[0];
    const f = this.config.compiledFragmentShaders?.[0];
    if (v && f) {
      this.prog = WebGL.createProgram(this.gl, v, f);
    }
  }

  render({ gl, time, outputFBO, W, H, quad }) {
    if (!this.prog) return;

    WebGL.setFBO(gl, outputFBO, W, H);
    gl.useProgram(this.prog);
    WebGL.setMats(gl, this.prog);

    WebGL.u1f(gl, this.prog, 'uTime', time);
    WebGL.u1f(gl, this.prog, 'uSpeed', this.params.speed);
    
    const [r, g, b] = WebGL.hexToRgb(this.params.color);
    WebGL.u3f(gl, this.prog, 'uColor', r, g, b);

    WebGL.draw(gl, quad, this.prog);
  }
}


/* --- Source: src/engine/modules/Ripple.js --- */



// Shader slot names — order matches compiledFragmentShaders array in config
const SLOT = { normP: 0, blurHP: 1, blurVP: 2, finalP: 3, simP: 4 };

class RippleModule {
  constructor(gl, config, W, H) {
    this.gl     = gl;
    this.config = config;
    this.W      = W;
    this.H      = H;
    this.progs  = {};   // named map — no fragile positional destructure
    this.pp        = null;
    this.normalFBO = null;
    this.blurFBO   = null;

    this.params = {
      speed:       config.speed || 1.0,
      damping:     config.damping || 0.98,
      intensity:   config.intensity || 1.0,
      rippleColor: config.rippleColor || '#ffffff',
    };
  }

  init() {
    const gl    = this.gl;
    const frags = this.config.compiledFragmentShaders || [];
    const verts = this.config.compiledVertexShaders   || [];

    // Build named program map
    Object.entries(SLOT).forEach(([name, idx]) => {
      const frag = frags[idx];
      if (!frag) return;
      const vert = verts[Math.min(idx, verts.length - 1)] || verts[0];
      try {
        this.progs[name] = WebGL.createProgram(gl, vert, frag);
      } catch (e) {
        console.warn(`[Ripple] ${name} (slot ${idx}) compile fail:`, e.message);
        this.progs[name] = null;
      }
    });

    const sw = Math.ceil(this.W / 2);
    const sh = Math.ceil(this.H / 2);
    this.pp        = new PingPong(gl, sw, sh, true);
    this.normalFBO = new FBO(gl, sw, sh);
    this.blurFBO   = new FBO(gl, sw, sh);
  }

  render({ gl, mouse, prevMouse, inputTex, outputFBO, W, H, quad }) {
    const { normP, blurHP, blurVP, finalP, simP } = this.progs;

    // 1. Wave simulation (ping-pong)
    if (simP && this.pp) {
      WebGL.setFBO(gl, this.pp.write, 0, 0);
      gl.useProgram(simP);
      WebGL.bindTex(gl, simP, 0, this.pp.read.tex, 'uPingPongTexture');
      WebGL.u2f(gl, simP, 'uMousePos',         mouse[0],     mouse[1]     );
      WebGL.u2f(gl, simP, 'uPreviousMousePos', prevMouse[0], prevMouse[1] );
      WebGL.u2f(gl, simP, 'uResolution',       W,            H            );
      WebGL.setMats(gl, simP);
      WebGL.draw(gl, quad, simP);
      this.pp.swap();
    }

    // 2. Normal map from simulation
    if (normP && this.normalFBO) {
      WebGL.setFBO(gl, this.normalFBO, 0, 0);
      gl.useProgram(normP);
      WebGL.bindTex(gl, normP, 0, this.pp.read.tex, 'uPingPongTexture');
      WebGL.setMats(gl, normP);
      WebGL.draw(gl, quad, normP);
    }

    // 3. Gaussian blur — horizontal pass
    if (blurHP && this.blurFBO) {
      WebGL.setFBO(gl, this.blurFBO, 0, 0);
      gl.useProgram(blurHP);
      WebGL.bindTex(gl, blurHP, 0, this.normalFBO.tex, 'uTexture');
      WebGL.setMats(gl, blurHP);
      WebGL.draw(gl, quad, blurHP);
    }

    // 4. Gaussian blur — vertical pass
    if (blurVP && this.normalFBO) {
      WebGL.setFBO(gl, this.normalFBO, 0, 0);
      gl.useProgram(blurVP);
      WebGL.bindTex(gl, blurVP, 0, this.blurFBO.tex, 'uTexture');
      WebGL.setMats(gl, blurVP);
      WebGL.draw(gl, quad, blurVP);
    }

    // 5. Final composite (refraction + caustics)
    if (finalP) {
      WebGL.setFBO(gl, outputFBO, W, H);
      gl.useProgram(finalP);
      WebGL.bindTex(gl, finalP, 0, this.normalFBO.tex, 'uTexture'  );
      WebGL.bindTex(gl, finalP, 1, inputTex,           'uBgTexture');
      WebGL.setMats(gl, finalP);

      const [r, g, b] = WebGL.hexToRgb(this.params.rippleColor);
      WebGL.u3f(gl, finalP, 'uRippleColor', r, g, b);

      WebGL.draw(gl, quad, finalP);
    }
  }

  resize(W, H) {
    const gl = this.gl;
    this.W = W;
    this.H = H;
    const sw = Math.ceil(W / 2);
    const sh = Math.ceil(H / 2);

    if (this.pp) {
      this.pp.read.resize(sw, sh, true);
      this.pp.write.resize(sw, sh, true);
    }
    if (this.normalFBO) this.normalFBO.resize(sw, sh);
    if (this.blurFBO)   this.blurFBO.resize(sw, sh);
  }
}


/* --- Source: src/engine/modules/Grain.js --- */


class GrainModule {
  constructor(gl, config) {
    this.gl = gl;
    this.config = config;
    this.prog = null;
    
    this.params = {
      intensity: 0.08,
      speed: config.speed || 0.5
    };
  }

  init() {
    const v = this.config.compiledVertexShaders?.[0];
    const f = this.config.compiledFragmentShaders?.[0];
    if (v && f) {
      this.prog = WebGL.createProgram(this.gl, v, f);
    }
  }

  render({ gl, time, inputTex, outputFBO, W, H, quad }) {
    if (!this.prog || !inputTex) return;
    WebGL.setFBO(gl, outputFBO, W, H);
    gl.useProgram(this.prog);
    WebGL.bindTex(gl, this.prog, 0, inputTex, 'uTexture');
    WebGL.u1f(gl, this.prog, 'uTime', time);
    WebGL.u2f(gl, this.prog, 'uResolution', W, H);
    WebGL.setMats(gl, this.prog);
    WebGL.draw(gl, quad, this.prog);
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