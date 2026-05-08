/*! SparkFlow Self-Contained Module: wind-slider */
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
      -1,-1,0,0,0,  1,-1,0,1,0,  -1,1,0,0,1,  1,1,0,1,1
    ]), gl.STATIC_DRAW);
    return b;
  }

  static bindQuad(gl, buf, prog) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const p = gl.getAttribLocation(prog, 'aVertexPosition');
    const u = gl.getAttribLocation(prog, 'aTextureCoord');
    if (p >= 0) { gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 20, 0); }
    if (u >= 0) { gl.enableVertexAttribArray(u); gl.vertexAttribPointer(u, 2, gl.FLOAT, false, 20, 12); }
  }

  static setMats(gl, prog, { mv=null, p=null, tex=null }={}) {
    const ID4 = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
    this.um4(gl, prog, 'uMVMatrix',    mv  || ID4);
    this.um4(gl, prog, 'uPMatrix',     p   || ID4);
    this.um4(gl, prog, 'uTextureMatrix', tex || ID4);
  }

  static u1f(gl,p,n,v)     { const l=gl.getUniformLocation(p,n); if(l!==null) gl.uniform1f(l,v); }
  static u1i(gl,p,n,v)     { const l=gl.getUniformLocation(p,n); if(l!==null) gl.uniform1i(l,v); }
  static u2f(gl,p,n,x,y)   { const l=gl.getUniformLocation(p,n); if(l!==null) gl.uniform2f(l,x,y); }
  static u3f(gl,p,n,x,y,z) { const l=gl.getUniformLocation(p,n); if(l!==null) gl.uniform3f(l,x,y,z); }
  static um4(gl,p,n,m)     { const l=gl.getUniformLocation(p,n); if(l!==null) gl.uniformMatrix4fv(l,false,m); }

  static bindTex(gl, prog, unit, tex, name) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    this.u1i(gl, prog, name, unit);
  }

  static draw(gl, quad, prog) { this.bindQuad(gl, quad, prog); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  static setFBO(gl, fbo, W, H) {
    if (fbo) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo); gl.viewport(0,0,fbo.w,fbo.h); }
    else     { gl.bindFramebuffer(gl.FRAMEBUFFER, null);    gl.viewport(0,0,W,H); }
  }

  static makeBlack(gl) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255]));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    return t;
  }

  static hexToRgb(hex) {
    if (!hex) return [1,1,1];
    let h = hex.replace('#','');
    if (h.length===3) h = h.split('').map(c=>c+c).join('');
    return [
      parseInt(h.substring(0,2),16)/255,
      parseInt(h.substring(2,4),16)/255,
      parseInt(h.substring(4,6),16)/255,
    ];
  }
}


/* --- Source: src/engine/core/FBO.js --- */
class FBO {
  constructor(gl, w, h, hf=false) {
    this.gl=gl; this.w=w; this.h=h; this.hf=hf;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, hf?gl.RGBA16F:gl.RGBA8, w, h, 0, gl.RGBA, hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  resize(w, h, hf=null) {
    if (this.w===w && this.h===h) return;
    this.w=w; this.h=h;
    if (hf!==null) this.hf=hf;
    const gl=this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, this.hf?gl.RGBA16F:gl.RGBA8, w, h, 0, gl.RGBA, this.hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE, null);
  }
}

class PingPong {
  constructor(gl,w,h,hf=true) { this.a=new FBO(gl,w,h,hf); this.b=new FBO(gl,w,h,hf); }
  swap() { [this.a,this.b]=[this.b,this.a]; }
  get read()  { return this.a; }
  get write() { return this.b; }
}


/* --- Source: src/engine/core/Engine.js --- */
class Engine {
  constructor(canvas, options={}) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) throw new Error('WebGL2 not supported');
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    this.gl          = gl;
    this.quad        = WebGL.makeQuad(gl);
    this.black       = WebGL.makeBlack(gl);
    this.fboA        = new FBO(gl, canvas.width, canvas.height);
    this.fboB        = new FBO(gl, canvas.width, canvas.height);
    this.layers      = [];
    this.time        = 0;
    this.mouse       = [0.5, 0.5];
    this.prevMouse   = [0.5, 0.5];
    this.raf         = null;
    this.lastFrameTs = 0;
    this.options     = options;
    this._fps        = { n:0, last:0, value:0 };
    this._clicked    = false;
    this.isDown      = false;
    // -1 = no pin active; WindSlider will use own scroll handler
    this.progress    = -1;
    this.scroll      = window.scrollY;

    this._initEvents();
  }

  _initEvents() {
    this.canvas.addEventListener('mousemove', e => {
      const r = this.canvas.getBoundingClientRect();
      this.prevMouse = [...this.mouse];
      this.mouse = [
        (e.clientX - r.left) / r.width,
        1 - (e.clientY - r.top) / r.height,
      ];
    });
    this.canvas.addEventListener('mousedown', () => { this.isDown = true; });
    window.addEventListener('mouseup', () => { this.isDown = false; });
    this.canvas.addEventListener('click', () => { this._clicked = true; });
    window.addEventListener('scroll', () => { this.scroll = window.scrollY; }, { passive: true });
  }

  setProgress(p) { this.progress = p; }

  resize(w, h) {
    this.canvas.width  = w;
    this.canvas.height = h;
    this.fboA.resize(w, h);
    this.fboB.resize(w, h);
    this.layers.forEach(l => { if (typeof l.resize==='function') l.resize(w,h); });
  }

  setLayers(layers) {
    this.layers = layers;
    this.layers.forEach(l => l.init());
  }

  run(fps=0) {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.lastFrameTs = 0;
    const targetFPS = fps || this.options?.fps || 0;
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

  stop() { if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; } }

  _update(ts) {
    const gl = this.gl;
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const deltaTime  = this.lastFrameTs ? Math.min((ts - this.lastFrameTs)/1000, 0.1) : 0.016;
    this.time        = ts / 1000;

    this._fps.n++;
    if (ts - this._fps.last >= 1000) {
      this._fps.value = Math.round(this._fps.n * 1000 / (ts - this._fps.last));
      this._fps.n     = 0;
      this._fps.last  = ts;
      if (this.onFPSUpdate) this.onFPSUpdate(this._fps.value);
    }

    const { width: W, height: H } = this.canvas;
    let inputTex    = null;
    let totalProgress = 0;
    let hasProgress   = false;
    const visible   = this.layers.filter(l => l.visible);

    for (let i = 0; i < visible.length; i++) {
      const layer     = visible[i];
      const isLast    = i === visible.length - 1;
      const outputFBO = isLast ? null : this.fboA;

      if (this._clicked && typeof layer.onClick === 'function') layer.onClick();

      layer.render({
        gl, time: this.time, deltaTime,
        isDown:   this.isDown,
        scroll:   this.scroll,
        // pass undefined (not 0) when no pin is active
        // so WindSlider knows to use its own scroll handler
        progress: this.progress >= 0 ? this.progress : undefined,
        mouse:    this.mouse,
        prevMouse: this.prevMouse,
        inputTex: inputTex || this.black,
        outputFBO, W, H,
        quad:     this.quad,
      });

      if (layer.module && layer.module.progress !== undefined) {
        totalProgress = layer.module.progress;
        hasProgress   = true;
      }

      if (!isLast) {
        inputTex = this.fboA.tex;
        [this.fboA, this.fboB] = [this.fboB, this.fboA];
      }
    }

    this._clicked  = false;
    this.prevMouse = [...this.mouse];
    if (hasProgress && this.onProgressUpdate) this.onProgressUpdate(totalProgress);
  }
}


/* --- Source: src/engine/layers/Layer.js --- */
class Layer {
  constructor(gl, config, W, H) {
    this.gl      = gl;
    this.config  = config;
    this.W       = W; this.H = H;
    this.visible = config.visible !== false;
    this.type    = config.layerType;
  }
  init()        {}
  render(ctx)   {}
  resize(W, H)  { this.W=W; this.H=H; }
}


/* --- Source: src/engine/layers/TextLayer.js --- */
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
      domElementId:  config.domElementId  ?? null,
      tiltEnabled:   config.tiltEnabled   ?? true,
    };
  }

  init() {
    const gl = this.gl;
    const v  = this.config.compiledVertexShaders?.[0];
    const f  = this.config.compiledFragmentShaders?.[0];
    if (v && f) this.prog = WebGL.createProgram(gl, v, f);
    this._buildTexture();
  }

  _buildTexture() {
    const domId = this.params.domElementId ?? this.config.domElementId;
    if (domId) this._buildFromDOM(domId);
    else       this._buildManual();
  }

  update(gl, W, H) {
    const domId = this.params.domElementId ?? this.config.domElementId;
    if (domId && (this.W !== W || this.H !== H)) {
      this.W=W; this.H=H;
      setTimeout(() => this._buildFromDOM(domId), 50);
    }
    if (this.module && this.module.update) this.module.update(gl, this.W, this.H);
  }

  _buildFromDOM(elementId) {
    const el = document.getElementById(elementId);
    if (!el) { console.warn(`[TextLayer DOMBridge] #${elementId} not found`); this._buildManual(); return; }
    el.style.opacity       = '0';
    el.style.pointerEvents = 'none';
    el.style.userSelect    = 'none';
    el.setAttribute('aria-hidden', 'true');
    this.sourceElement = el;
    const W=this.W, H=this.H;
    const doRender = () => {
      const oc = document.createElement('canvas');
      oc.width=W; oc.height=H;
      this._rasterizeElement(oc.getContext('2d'), el, W, H);
      this._uploadTexture(oc);
    };
    if (document.fonts?.ready) document.fonts.ready.then(doRender).catch(doRender);
    else doRender();
  }

  _rasterizeElement(ctx, rootEl, W, H) {
    const rootRect   = rootEl.getBoundingClientRect();
    const oversample = 2.0;
    const fW = W*oversample, fH = H*oversample;
    if (ctx.canvas.width!==fW || ctx.canvas.height!==fH) { ctx.canvas.width=fW; ctx.canvas.height=fH; }
    const sX = fW/(rootRect.width||W), sY = fH/(rootRect.height||H);
    ctx.clearRect(0,0,fW,fH);
    ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';

    rootEl.querySelectorAll('img').forEach(img => {
      if (!img.complete || img.naturalWidth===0) return;
      const st = window.getComputedStyle(img);
      if (st.display==='none'||st.visibility==='hidden'||st.opacity==='0') return;
      const r = img.getBoundingClientRect();
      if (r.width>0 && r.height>0) {
        const x=(r.left-rootRect.left)*sX, y=(r.top-rootRect.top)*sY;
        const w=r.width*sX, h=r.height*sY;
        ctx.save(); ctx.globalAlpha=parseFloat(st.opacity||'1');
        const br=parseFloat(st.borderRadius);
        if (br>0) { ctx.beginPath(); ctx.roundRect(x,y,w,h,br*sX); ctx.clip(); }
        ctx.drawImage(img,x,y,w,h); ctx.restore();
      }
    });

    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent) continue;
      const st = window.getComputedStyle(parent);
      if (st.display==='none'||st.visibility==='hidden'||(st.opacity==='0'&&parent!==rootEl)) continue;
      const text=node.textContent;
      const fs=parseFloat(st.fontSize)*sX;
      const ls=parseFloat(st.letterSpacing)*sX||0;
      ctx.save();
      ctx.font=`${st.fontStyle||'normal'} ${st.fontWeight||'400'} ${fs}px ${st.fontFamily||'sans-serif'}`;
      ctx.fillStyle=st.color||'#fff'; ctx.textBaseline='top'; ctx.textAlign='left';
      if ('letterSpacing' in ctx) ctx.letterSpacing=`${ls}px`;
      for (let i=0; i<text.length; i++) {
        if (text[i].trim()==='') continue;
        const range=document.createRange(); range.setStart(node,i); range.setEnd(node,i+1);
        const r=range.getBoundingClientRect();
        if (r.width>0 && r.height>0) {
          let ch=text[i];
          const tr=st.textTransform;
          if (tr==='uppercase') ch=ch.toUpperCase();
          if (tr==='lowercase') ch=ch.toLowerCase();
          ctx.fillText(ch,(r.left-rootRect.left)*sX,(r.top-rootRect.top)*sY);
        }
      }
      ctx.restore();
    }
  }

  _buildManual() {
    const gl=this.gl, cfg=this.config, W=this.W, H=this.H;
    const bp         = cfg.breakpoints?.find(b=>b.name==='Desktop')||{props:{}};
    const fontSize   = this.params.fontSize   ?? bp.props?.fontSize   ?? cfg.fontSize   ?? 64;
    const tx         = this.params.translateX ?? bp.props?.translateX ?? cfg.translateX ?? 0;
    const ty         = this.params.translateY ?? bp.props?.translateY ?? cfg.translateY ?? 0;
    const fontStyle  = this.params.fontStyle  ?? bp.props?.fontStyle  ?? cfg.fontStyle  ?? '800';
    const fontFamily = this.params.fontFamily ?? cfg.fontFamily ?? 'sans-serif';
    const text       = this.params.textContent ?? cfg.textContent ?? '';
    const fill       = this.params.fill ?? (Array.isArray(cfg.fill)?cfg.fill[0]:(cfg.fill??'#fff'));
    const oc = document.createElement('canvas'); oc.width=W; oc.height=H;
    const ctx = oc.getContext('2d');
    const ls  = this.params.letterSpacing ?? 0;
    const rot = (this.params.rotation??0)*Math.PI/180;
    const align = this.params.textAlign ?? 'center';
    const doRender = () => {
      ctx.clearRect(0,0,W,H); ctx.save();
      ctx.translate(W/2+tx, H/2-ty); ctx.rotate(rot);
      ctx.font=`${fontStyle} ${fontSize}px "${fontFamily}", sans-serif`;
      ctx.fillStyle=fill; ctx.textAlign=align; ctx.textBaseline='middle';
      if (ls!==0) ctx.canvas.style.letterSpacing=`${ls}px`;
      ctx.fillText(text,0,0); ctx.restore();
      this._uploadTexture(oc);
    };
    const fontSrc = cfg.fontCSS?.src;
    if (fontSrc) { const ff=new FontFace(fontFamily,`url(${fontSrc})`); ff.load().then(f=>{document.fonts.add(f);doRender();}).catch(doRender); }
    else doRender();
  }

  _uploadTexture(img) {
    const gl=this.gl;
    if (!this.tex) this.tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  render({ gl, mouse, inputTex, outputFBO, W, H, quad }) {
    if (!this.prog||!this.tex) return;
    WebGL.setFBO(gl, outputFBO, W, H);
    gl.disable(gl.BLEND);
    gl.useProgram(this.prog);
    WebGL.bindTex(gl, this.prog, 0, inputTex, 'uBgTexture');
    WebGL.bindTex(gl, this.prog, 1, this.tex,  'uTexture');
    const tilt  = this.params.tiltEnabled ?? true;
    WebGL.u2f(gl, this.prog, 'uMousePos',   tilt?mouse[0]:0.5, tilt?mouse[1]:0.5);
    WebGL.u2f(gl, this.prog, 'uResolution', W, H);
    WebGL.u1i(gl, this.prog, 'uSampleBg', 1);
    WebGL.setMats(gl, this.prog);
    WebGL.draw(gl, quad, this.prog);
  }

  resize(W, H) { super.resize(W, H); this._buildTexture(); }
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

        const dpi  = config.options?.dpi || window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const W    = config.options?.width  || rect.width  || 300;
        const H    = config.options?.height || rect.height || 150;
        canvas.width  = W * dpi;
        canvas.height = H * dpi;

        const engine = new Engine(canvas, config.options);
        engine.resize(canvas.width, canvas.height);
        if (config.options?.onFPS)      engine.onFPSUpdate      = config.options.onFPS;
        if (config.options?.onProgress) engine.onProgressUpdate = config.options.onProgress;

        // progress = -1 means "no pin active"
        engine.progress = -1;
        window.addEventListener('scroll', () => { engine.scroll = window.scrollY; }, { passive: true });

        const layers = (config.history || []).map(l => {
          if (l.layerType==='effect') return new global.SparkFlow.EffectLayer(engine.gl, l, canvas.width, canvas.height);
          if (l.layerType==='text')   return new TextLayer(engine.gl, l, canvas.width, canvas.height);
          return null;
        }).filter(Boolean);
        engine.setLayers(layers);
        engine.run();
        return engine;
      },
      EffectLayer: class {
        constructor(gl, config, W, H) {
          this.gl=gl; this.config=config; this.W=W; this.H=H;
          this.visible = config.visible !== false;
          this.module  = this._createModule(gl, config, W, H);
        }
        _createModule(gl, config, W, H) {
          const map = {
            gradient:'GradientModule', waterRipple:'RippleModule', grain:'GrainModule',
            fluid:'FluidModule', fluidFlow:'FluidModule', charReveal:'CharRevealModule',
            videoMask:'VideoMaskModule', blobReveal:'BlobRevealModule', fluidReveal:'FluidRevealModule',
            infiniteParallax:'InfiniteParallaxModule', fluidDistortion:'FluidDistortionModule',
            fluidSimulation:'FluidSimulation', sheryGooey:'SheryGooeyModule',
            revealAnimation:'RevealModule', windSlider:'WindSliderModule',
          };
          const Cls = global.SparkFlow.modules[map[config.type]];
          return Cls ? new Cls(gl, config, W, H) : null;
        }
        init()      { if (this.module) this.module.init(); }
        render(ctx) { if (this.module) this.module.render(ctx); }
        resize(W,H) { if (this.module?.resize) this.module.resize(W,H); }
        onClick()   { if (typeof this.module?.onClick==='function') this.module.onClick(); }
      }
    };
  }


  // SparkFlow.pin() — scroll-based pinning, zero CDN dependency
  if (!global.SparkFlow.pin) {
    global.SparkFlow.pin = function({ trigger, canvas, scrollLength=2000, scrub=true, top='0', onProgress }) {
      const track = typeof trigger==='string' ? document.querySelector(trigger) : trigger;
      const el    = typeof canvas ==='string' ? document.querySelector(canvas)  : canvas;
      if (!track||!el) { console.warn('[SparkFlow.pin] trigger or canvas not found'); return; }

      const spacer = document.createElement('div');
      spacer.style.cssText = 'pointer-events:none;';
      track.style.position = 'relative';
      track.appendChild(spacer);

      let pinState       = 'before';
      let targetProgress = 0;
      let smoothProgress = 0;
      const ease         = scrub ? 0.1 : 1;
      let rafId          = null;

      const getOffset = () => {
        if (top==='center') return (window.innerHeight - el.offsetHeight) / 2;
        if (typeof top==='string' && top.includes('vh')) return (parseFloat(top)/100)*window.innerHeight;
        return parseFloat(top) || 0;
      };

      const computeRaw = () => {
        const rect       = track.getBoundingClientRect();
        const offset     = getOffset();
        const startPoint = offset - rect.top;
        const raw        = Math.max(0, Math.min(1, startPoint/scrollLength));
        return { startPoint, raw, offset };
      };

      const applyPin = (startPoint, offset) => {
        if (startPoint < 0) {
          if (pinState !== 'before') { el.style.cssText=''; pinState='before'; }
        } else if (startPoint <= scrollLength) {
          if (pinState !== 'pinned') {
            el.style.position = 'fixed';
            el.style.top      = offset + 'px';
            el.style.zIndex   = '100';
            spacer.style.height = (scrollLength + el.offsetHeight) + 'px';
            pinState = 'pinned';
          }
          const pr = track.getBoundingClientRect();
          el.style.left  = pr.left + 'px';
          el.style.width = pr.width + 'px';
        } else {
          if (pinState !== 'after') {
            el.style.position = 'absolute';
            el.style.top      = (scrollLength + offset) + 'px';
            el.style.left     = '0';
            el.style.width    = '100%';
            el.style.zIndex   = '10';
            pinState = 'after';
          }
        }
      };

      // ── SYNCHRONOUS INIT ──────────────────────────────────────────────────────
      // Page reload pe scrollY already non-zero ho sakta hai.
      // engine.progress aur smoothProgress dono ko SEEDHA correct value pe set
      // karo RAF se PEHLE — frame 1 se hi sahi image dikhe, koi lerp nahi.
      const initFrame = computeRaw();
      smoothProgress  = initFrame.raw;
      targetProgress  = initFrame.raw;
      applyPin(initFrame.startPoint, initFrame.offset);
      if (typeof onProgress === 'function') onProgress(initFrame.raw);

      const update = () => {
        const { startPoint, raw, offset } = computeRaw();
        targetProgress  = raw;
        smoothProgress += (targetProgress - smoothProgress) * ease;
        applyPin(startPoint, offset);
        if (typeof onProgress === 'function') onProgress(scrub ? smoothProgress : targetProgress);
        rafId = requestAnimationFrame(update);
      };
      rafId = requestAnimationFrame(update);

      return {
        kill() {
          if (rafId) cancelAnimationFrame(rafId);
          el.style.cssText = '';
          spacer.remove();
          pinState = 'before';
        }
      };
    };
  }


/* --- Source: src/engine/modules/WindSlider.js --- */

const VERT = `#version 300 es
precision highp float;
in  vec3 aVertexPosition;
in  vec2 aTextureCoord;
uniform mat4 uMVMatrix;
uniform mat4 uPMatrix;
out vec2 vUv;
void main() {
  gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0);
  vUv = aTextureCoord;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform float uBlend;
uniform float uTime;
uniform vec2  uMouse;
uniform vec2  uRes;
uniform vec2  uImgRes;
uniform float uWarpIntensity;
uniform float uContrast;
out vec4 fragColor;

vec4 getAnimatedTex(sampler2D tex, vec2 uv, vec2 mOff, vec2 sOff, float warp) {
  vec2 aspect = uRes / uImgRes;
  vec2 auv    = (uv - 0.5) * aspect + 0.5 - mOff - sOff;
  auv.x += sin(auv.y*3.0 + auv.x*2.0 + uTime*1.5) * 0.02 * warp * uWarpIntensity;
  auv.y += cos(auv.x*2.5 - uTime*2.0)              * 0.01 * warp * uWarpIntensity;
  if (auv.x>=0.0 && auv.x<=1.0 && auv.y>=0.0 && auv.y<=1.0) {
    vec4 col  = texture(tex, auv);
    col.rgb   = (col.rgb - 0.5) * uContrast + 0.5;
    float e   = smoothstep(0.0,0.15,auv.x)*smoothstep(1.0,0.85,auv.x)*
                smoothstep(0.0,0.15,auv.y)*smoothstep(1.0,0.85,auv.y);
    col.rgb  *= (0.85 + 0.15*e);
    return col;
  }
  return vec4(0.0);
}

void main() {
  vec4 cA = getAnimatedTex(uTexA, vUv, uMouse, vec2(-4.0, 4.0)*uBlend,       1.0+uBlend*2.0);
  vec4 cB = getAnimatedTex(uTexB, vUv, uMouse, vec2( 4.0,-4.0)*(1.0-uBlend), 1.0+(1.0-uBlend)*2.0);
  vec4 c  = mix(cA, cB, cB.a);
  if (c.a < 0.1 && length(c.rgb) < 0.01) discard;
  fragColor = c;
}`;


// ── preloadImages ─────────────────────────────────────────────────────────────
// Saari images ko HTMLImageElement ke zariye load karo PEHLE.
// Sab load hone par resolve hoga — tab WebGL texture upload karo.
function preloadImages(srcs) {
  return Promise.all(srcs.map(src => new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload  = () => resolve(img);
    img.onerror = () => resolve(img); // error pe bhi aage badho, blank texture rahega
    img.src = src;
  })));
}

// ── uploadTexture ─────────────────────────────────────────────────────────────
// Ek preloaded HTMLImageElement se WebGL texture banao.
function uploadTexture(gl, img) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

// ── makePlaceholderTexture ────────────────────────────────────────────────────
// Jab tak images load nahi hoti tab black transparent texture use karo.
function makePlaceholderTexture(gl) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,0]));
  return tex;
}


class ScrollHandler {
  constructor(canvas, speed=1.0, damping=2.0, scrollDistance=200) {
    this.velocity       = 0;
    this.scrollPos      = 0;
    this.speed          = speed * 2.0;
    this.dampen         = 0.8 + (Math.min(damping, 5.0)/5.0)*0.18;
    this.scrollDistance = scrollDistance;
    this.lastTouchY     = 0;
    this._enabled       = true;

    this._onWheel = e => {
      if (!this._enabled) return;
      this.velocity += (e.deltaY/100) * this.speed;
    };
    this._onTouchStart = e => { this.lastTouchY = e.touches[0].clientY; };
    this._onTouchMove  = e => {
      if (!this._enabled) return;
      const dy = this.lastTouchY - e.touches[0].clientY;
      this.velocity += (dy/50) * this.speed;
      this.lastTouchY = e.touches[0].clientY;
    };

    canvas.addEventListener('wheel',      this._onWheel,      { passive: true });
    canvas.addEventListener('touchstart', this._onTouchStart, { passive: true });
    canvas.addEventListener('touchmove',  this._onTouchMove,  { passive: true });
    this._canvas = canvas;
  }

  // Reset to image 0 — called on init/reload
  reset() {
    this.scrollPos = 0;
    this.velocity  = 0;
  }

  update(imageCount) {
    if (this._enabled) {
      this.velocity  *= this.dampen;
      this.scrollPos += this.velocity;
      if (Math.abs(this.velocity) < 0.005) this.velocity = 0;
    }
    // N images → N equal scroll zones, last image has its own full zone
    const maxPos   = imageCount * this.scrollDistance;
    this.scrollPos = Math.max(0, Math.min(this.scrollPos, maxPos));
    return Math.min(this.scrollPos / this.scrollDistance, imageCount - 1);
  }

  destroy() {
    this._canvas.removeEventListener('wheel',      this._onWheel);
    this._canvas.removeEventListener('touchstart', this._onTouchStart);
    this._canvas.removeEventListener('touchmove',  this._onTouchMove);
  }
}


class WindSliderModule {
  constructor(gl, config, W, H) {
    this.gl     = gl;
    this.config = config;
    this.params = config;
    this.W      = W;
    this.H      = H;

    this.textures        = [];   // WebGL textures — populated after preload
    this._imagesReady    = false; // true jab saari images load ho jayen
    this.progress        = 0;
    this._isManual       = false;
    this._manualProgress = 0;

    this.prog = WebGL.createProgram(gl, VERT, FRAG);

    this._mouse       = { x:0, y:0 };
    this._targetMouse = { x:0, y:0 };
    this._onMouseMove = e => {
      this._targetMouse.x = (e.clientX/window.innerWidth)  *  2 - 1;
      this._targetMouse.y = (1 - e.clientY/window.innerHeight) * 2 - 1;
    };
    window.addEventListener('mousemove', this._onMouseMove);

    this.scroll = new ScrollHandler(
      gl.canvas,
      this.params.scrollSpeed    || 1.0,
      this.params.damping        || 2.0,
      this.params.scrollDistance || 200
    );

    this._parsedImages  = [];
    this._prevImagesStr = '';
  }

  _parseImages(input) {
    if (Array.isArray(input)) return input;
    if (typeof input === 'string') {
      try { const p=JSON.parse(input); if (Array.isArray(p)) return p; } catch(e) {}
      return input.split(',').map(s=>s.trim()).filter(Boolean);
    }
    return [];
  }

  init() {
    this._parsedImages = this._parseImages(this.params.images);
    this._loadAllImages(this._parsedImages);
  }

  // ── Core fix: preload all images first, then upload all textures at once ────
  _loadAllImages(srcs) {
    if (!srcs.length) return;

    this._imagesReady = false;

    // Purani textures saaf karo
    this.textures.forEach(t => this.gl.deleteTexture(t));
    this.textures = srcs.map(() => makePlaceholderTexture(this.gl));

    // Saari images simultaneously preload karo
    preloadImages(srcs).then(loadedImgs => {
      // Scroll aur progress dono reset karo PEHLE
      this.scroll.reset();
      this.progress        = 0;
      this._isManual       = false;
      this._manualProgress = 0;

      // Ab sab textures ek saath upload karo
      loadedImgs.forEach((img, i) => {
        // Purana placeholder delete karo
        this.gl.deleteTexture(this.textures[i]);
        // Naya texture upload karo
        this.textures[i] = uploadTexture(this.gl, img);
      });

      this._imagesReady = true;
    });
  }

  setProgress(p) {
    this._isManual       = true;
    // 0..1 → 0..N-1, N equal zones, last image has full zone
    this._manualProgress = Math.min(
      Math.max(0, p) * this.textures.length,
      this.textures.length - 1
    );
  }

  resize(W, H) { this.W=W; this.H=H; }

  render(ctx) {
    const gl = this.gl;
    const { time, outputFBO, quad } = ctx;

    // Hot-reload: agar images array badla to dobara load karo
    const imagesStr = JSON.stringify(this.params.images);
    if (imagesStr !== this._prevImagesStr) {
      this._prevImagesStr = imagesStr;
      this._parsedImages  = this._parseImages(this.params.images);
      this._loadAllImages(this._parsedImages);
    }

    // Sync live tweaker params
    if (this.scroll) {
      this.scroll.speed           = (this.params.scrollSpeed  ?? 1.0) * 2.0;
      const dmp                   =  this.params.damping      ?? 2.0;
      this.scroll.dampen          = 0.8 + (Math.min(dmp,5.0)/5.0)*0.18;
      this.scroll.scrollDistance  =  this.params.scrollDistance ?? 200;
    }

    // Agar images abhi ready nahi hain — kuch render mat karo (blank canvas)
    if (!this._imagesReady || this.textures.length === 0) {
      WebGL.setFBO(gl, outputFBO, this.W, this.H);
      gl.clearColor(0,0,0,0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }

    // ── Progress resolution ───────────────────────────────────────────────────
    // Priority: _isManual > ctx.progress (pin) > own scroll handler
    // ctx.progress is undefined when engine.progress = -1 (no active pin)
    if (this._isManual) {
      this.progress = this._manualProgress;
      if (this.scroll) this.scroll._enabled = false;

    } else if (ctx.progress !== undefined) {
      // Pin is controlling — map 0..1 to 0..N-1
      this.progress = Math.min(
        ctx.progress * this.textures.length,
        this.textures.length - 1
      );
      if (this.scroll) this.scroll._enabled = false;

    } else {
      // No pin — own scroll handler
      if (this.scroll) this.scroll._enabled = true;
      this.progress = this.scroll.update(this.textures.length);
    }

    // Smooth mouse
    this._mouse.x += (this._targetMouse.x - this._mouse.x) * 0.07;
    this._mouse.y += (this._targetMouse.y - this._mouse.y) * 0.07;

    // Map progress → idxA, idxB, blend
    const currentIdx = Math.floor(this.progress);
    const frac       = this.progress - currentIdx;
    const delay      = this.params.stackDelay ?? 0.20;
    let stickyFrac;
    if      (frac < delay)        stickyFrac = 0;
    else if (frac > 1.0 - delay)  stickyFrac = 1;
    else {
      const t = (frac - delay) / (1.0 - delay*2);
      stickyFrac = 0.5 - 0.5 * Math.cos(Math.PI * t);
    }

    const idxA = currentIdx;
    const idxB = Math.min(idxA + 1, this.textures.length - 1);

    WebGL.setFBO(gl, outputFBO, this.W, this.H);
    gl.useProgram(this.prog);
    WebGL.setMats(gl, this.prog);

    WebGL.bindTex(gl, this.prog, 0, this.textures[idxA], 'uTexA');
    WebGL.bindTex(gl, this.prog, 1, this.textures[idxB], 'uTexB');

    WebGL.u1f(gl, this.prog, 'uTime',          time);
    WebGL.u1f(gl, this.prog, 'uBlend',         stickyFrac);
    WebGL.u2f(gl, this.prog, 'uMouse',         this._mouse.x * (this.params.mouseRange    ?? 0.22),
                                               this._mouse.y * (this.params.mouseRange    ?? 0.22));
    WebGL.u2f(gl, this.prog, 'uRes',           this.W, this.H);
    WebGL.u2f(gl, this.prog, 'uImgRes',        this.params.imageWidth  ?? 450,
                                               this.params.imageHeight ?? 500);
    WebGL.u1f(gl, this.prog, 'uWarpIntensity', this.params.warpIntensity ?? 1.0);
    WebGL.u1f(gl, this.prog, 'uContrast',      this.params.contrast      ?? 1.15);

    WebGL.draw(gl, quad, this.prog);
  }

  onClick() {
    if (this.params.enableClick ?? true) {
      const idx = Math.round(this.progress);
      console.log('[WindSlider] Clicked:', idx);
      window.dispatchEvent(new CustomEvent('sparkflow-project-click', {
        detail: { index: idx, module: 'windSlider' }
      }));
    }
  }

  destroy() {
    window.removeEventListener('mousemove', this._onMouseMove);
    if (this.scroll) this.scroll.destroy();
    this.textures.forEach(t => this.gl.deleteTexture(t));
  }
}


  // Auto-registration
  const registerAll = () => {
    [
      'GradientModule','RippleModule','GrainModule','FluidModule','CharRevealModule',
      'VideoMaskModule','BlobRevealModule','FluidRevealModule','InfiniteParallaxModule',
      'FluidDistortionModule','FluidSimulation','SheryGooeyModule','RevealModule','WindSliderModule'
    ].forEach(name => {
      try { const cls=eval(name); if (cls) global.SparkFlow.register(name, cls); } catch(e) {}
    });
  };
  registerAll();

})(window);