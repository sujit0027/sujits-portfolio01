import Lenis from "lenis";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
// Initialize Lenis
const lenis = new Lenis();

// Aggressive Scroll Reset to Top
if (history.scrollRestoration) {
  history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);
// Ensure we are at top even if the script re-runs
window.addEventListener('beforeunload', () => {
    window.scrollTo(0, 0);
});

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// Loader Animation Logic
function startLoader() {
  let counter = 0;
  const progressText = document.querySelector("#loader-progress");
  
  const interval = setInterval(() => {
    // Random increment for a natural loading feel
    counter += Math.floor(Math.random() * 8) + 2;
    
    if (counter >= 100) {
      counter = 100;
      clearInterval(interval);
      
      const tl = gsap.timeline();
      tl.to("#loader-progress", {
        y: -100,
        opacity: 0,
        duration: 0.8,
        delay: 0.2,
        ease: "power4.inOut"
      })
      .to(["#loader", "#loader-white"], {
        y: "-100%",
        duration: 1.2,
        stagger: 0.15,
        ease: "power4.inOut"
      }, "-=0.4")
      .add(() => {
        document.querySelector("#loader").style.display = "none";
        document.querySelector("#loader-white").style.display = "none";
      });
    }
    progressText.innerText = counter + "%";
  }, 60);
}
startLoader();

// SparkFlow: Gravity
// Ensure sparkflow.embed.js is loaded before this script.
SparkFlow.init("#hero-canvas", {
  history: [
    {
      visible: true,
      aspectRatio: 1,
      layerType: "effect",
      type: "gradient",
      speed: 0.25,
      color: "#f97125",
      image: "",
      trackMouse: 0,
      mouseMomentum: 0,
      animating: true,
      isMask: 0,
      compiledFragmentShaders: [
        "#version 300 es\nprecision highp float;in vec2 vTextureCoord;uniform vec2 uMousePos; uniform float uTime; uniform float uSpeed; uniform vec3 uColor; const float PI = 3.14159265;vec2 rotate(vec2 coord, float angle) { float s = sin(angle); float c = cos(angle); return vec2( coord.x * c - coord.y * s, coord.x * s + coord.y * c ); }out vec4 fragColor;vec3 getColor(vec2 uv) {return uColor; }void main() { vec2 uv = vTextureCoord; vec2 pos = vec2(0.5, 0.5) + mix(vec2(0), (uMousePos-0.5), 0.00); uv -= pos; uv /= (0.50*2.); uv = rotate(uv, (uTime * uSpeed * 0.08 - 0.5) * 2. * PI); vec4 color = vec4(getColor(uv), 1); fragColor = color; }",
      ],
      compiledVertexShaders: [
        "#version 300 es\nprecision mediump float;in vec3 aVertexPosition; in vec2 aTextureCoord;uniform mat4 uMVMatrix; uniform mat4 uPMatrix;out vec2 vTextureCoord; out vec3 vVertexPosition;void main() { gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0); vTextureCoord = aTextureCoord; }",
      ],
      data: {
        depth: false,
        uniforms: {},
      },
    },
    {
      visible: true,
      aspectRatio: 1,
      opacity: 1,
      displace: 0,
      trackMouse: 0,
      mouseMomentum: 0,
      bgDisplace: 0,
      maskBackground: {
        type: "Vec3",
        _x: 0,
        _y: 0,
        _z: 0,
      },
      layerType: "text",
      domElementId: "hero-layout",
      tiltEnabled: false,
      gradientAngle: 0,
      gradientType: "linear",
      rotation: 0,
      compiledFragmentShaders: [
        "#version 300 es\nprecision mediump float; in vec2 vTextureCoord; in vec3 vVertexPosition;uniform sampler2D uBgTexture; uniform sampler2D uTexture; uniform vec2 uMousePos; uniform vec2 uResolution; uniform int uSampleBg;vec2 perspectiveUV(vec2 uv) { float aspectRatio = uResolution.x/uResolution.y; vec2 centeredUV = uv - 0.5; centeredUV.x *= aspectRatio; float strength = 1.0 + (vVertexPosition.z * 0.16); vec2 perspectiveUV = centeredUV / strength; perspectiveUV.x /= aspectRatio; perspectiveUV += 0.5; return perspectiveUV; }out vec4 fragColor;void main() { vec2 uv = vTextureCoord; vec2 pos = mix(vec2(0), (uMousePos - 0.5), 0.00);uv = perspectiveUV(uv) - pos;vec4 color = texture(uTexture, uv); vec4 background = vec4(0);if(uSampleBg == 1) { background = texture(uBgTexture, vTextureCoord); }color = mix(background, color / max(color.a, 0.0001), color.a * 1.00);fragColor = color; }",
      ],
      compiledVertexShaders: [
        "#version 300 es\nprecision mediump float;in vec3 aVertexPosition; in vec2 aTextureCoord;uniform mat4 uMVMatrix; uniform mat4 uPMatrix; uniform mat4 uTextureMatrix; uniform vec2 uMousePos;out vec2 vTextureCoord; out vec3 vVertexPosition;void main() { float angleX = uMousePos.y * 0.5 - 0.25; float angleY = (1.-uMousePos.x) * 0.5 - 0.25; mat4 rotateX = mat4(1.0, 0.0, 0.0, 0.0, 0.0, cos(angleX), -sin(angleX), 0.0, 0.0, sin(angleX), cos(angleX), 0.0, 0.0, 0.0, 0.0, 1.0); mat4 rotateY = mat4(cos(angleY), 0.0, sin(angleY), 0.0, 0.0, 1.0, 0.0, 0.0, -sin(angleY), 0.0, cos(angleY), 0.0, 0.0, 0.0, 0.0, 1.0);mat4 rotationMatrix = rotateX * rotateY; gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0); vVertexPosition = (rotationMatrix * vec4(aVertexPosition, 1.0)).xyz; vTextureCoord = (uTextureMatrix * vec4(aTextureCoord, 0.0, 1.0)).xy; }",
      ],
    },
    {
      visible: true,
      aspectRatio: 1,
      layerType: "effect",
      type: "waterRipple",
      speed: 0.88,
      animating: true,
      mouseMomentum: 0,
      isMask: 0,
      compiledFragmentShaders: [
        "#version 300 es\nprecision highp float;in vec2 vTextureCoord; in vec3 vVertexPosition;uniform sampler2D uPingPongTexture;const float PI = 3.1415926; const float ITERATIONS = 24.0;out vec4 fragColor;vec3 calculateNormal(sampler2D tex, vec2 uv) { float stengthScale = mix(3., 7., 1.00); float stepScale = mix(1., 3., 1.00); float strength = mix(1., stengthScale, 0.85); float stepSize = mix(1., stepScale, 0.85); float step = stepSize / 1080.; float left = texture(tex, uv + vec2(-step, 0.0)).r; float right = texture(tex, uv + vec2(step, 0.0)).r; float top = texture(tex, uv + vec2(0.0, -step)).r; float bottom = texture(tex, uv + vec2(0.0, step)).r; vec3 normal; normal.x = (right - left) * strength; normal.y = -(bottom - top) * strength; normal.z = -1.0; return normalize(normal); }vec4 drawRipple(vec2 uv) { vec2 scaled = mix(uv, (uv - 0.5) * 0.5 + 0.5, 1.00); vec3 normal = calculateNormal(uPingPongTexture, scaled); return vec4(normal, 1.); }const vec3 LIGHT_POS = vec3(2.0, 2.0, 3.0); const vec3 VIEW_POS = vec3(0.0, 0.0, 2.0); const float SPECULAR = 2.4; const float SHININESS = 128.0;vec4 getColor(vec2 uv) { return drawRipple(uv); }void main() { vec2 uv = vTextureCoord; vec4 color = getColor(uv); fragColor = color; }",
        "#version 300 es\nprecision highp float;in vec2 vTextureCoord; in vec3 vVertexPosition;uniform sampler2D uTexture;const float PI = 3.1415926; const float ITERATIONS = 24.0;float getGaussianWeight(int index) { switch(index) { case 0: return 0.7978845608028654; case 1: return 0.795118932516684; case 2: return 0.7868794322038799; case 3: return 0.7733362336056986; case 4: return 0.7547664553859864; case 5: return 0.7315447328280048; case 6: return 0.704130653528599; case 7: return 0.6730536454899063; case 8: return 0.6388960110447045; case 9: return 0.6022748643096089; case 10: return 0.5638237508206051; case 11: return 0.5241747061566029; case 12: return 0.48394144903828673; case 13: return 0.443704309411472; case 14: return 0.40399737110811773; case 15: return 0.36529817077804383; case 16: return 0.3280201493519873; case 17: return 0.29250790855907144; case 18: return 0.2590351913317835; case 19: return 0.2278053882403838; case 20: return 0.19895427758549736; case 21: return 0.17255463765302306; case 22: return 0.1486223271179862; case 23: return 0.12712341303392466; default: return 0.0; } }out vec4 fragColor;vec4 blur(vec2 uv, vec2 dir) { vec4 color = vec4(0.0); float total_weight = 0.0; vec4 center = texture(uTexture, uv); float center_weight = getGaussianWeight(0); color += center * center_weight; total_weight += center_weight; for (int i = 1; i <= 11; i++) { float weight = getGaussianWeight(i); float offset = mix(0.005, 0.015, 0.69) * float(i)/11.; vec4 sample1 = texture(uTexture, uv + offset * dir); vec4 sample2 = texture(uTexture, uv - offset * dir); color += (sample1 + sample2) * weight; total_weight += 2.0 * weight; }return color / total_weight; }const vec3 LIGHT_POS = vec3(2.0, 2.0, 3.0); const vec3 VIEW_POS = vec3(0.0, 0.0, 2.0); const float SPECULAR = 2.4; const float SHININESS = 128.0;vec4 getColor(vec2 uv) { return blur(uv, vec2(1, 0)); }void main() { vec2 uv = vTextureCoord; vec4 color = getColor(uv); fragColor = color; }",
        "#version 300 es\nprecision highp float;in vec2 vTextureCoord; in vec3 vVertexPosition;uniform sampler2D uTexture;const float PI = 3.1415926; const float ITERATIONS = 24.0;float getGaussianWeight(int index) { switch(index) { case 0: return 0.7978845608028654; case 1: return 0.795118932516684; case 2: return 0.7868794322038799; case 3: return 0.7733362336056986; case 4: return 0.7547664553859864; case 5: return 0.7315447328280048; case 6: return 0.704130653528599; case 7: return 0.6730536454899063; case 8: return 0.6388960110447045; case 9: return 0.6022748643096089; case 10: return 0.5638237508206051; case 11: return 0.5241747061566029; case 12: return 0.48394144903828673; case 13: return 0.443704309411472; case 14: return 0.40399737110811773; case 15: return 0.36529817077804383; case 16: return 0.3280201493519873; case 17: return 0.29250790855907144; case 18: return 0.2590351913317835; case 19: return 0.2278053882403838; case 20: return 0.19895427758549736; case 21: return 0.17255463765302306; case 22: return 0.1486223271179862; case 23: return 0.12712341303392466; default: return 0.0; } }out vec4 fragColor;vec4 blur(vec2 uv, vec2 dir) { vec4 color = vec4(0.0); float total_weight = 0.0; vec4 center = texture(uTexture, uv); float center_weight = getGaussianWeight(0); color += center * center_weight; total_weight += center_weight; for (int i = 1; i <= 11; i++) { float weight = getGaussianWeight(i); float offset = mix(0.005, 0.015, 0.69) * float(i)/11.; vec4 sample1 = texture(uTexture, uv + offset * dir); vec4 sample2 = texture(uTexture, uv - offset * dir); color += (sample1 + sample2) * weight; total_weight += 2.0 * weight; }return color / total_weight; }const vec3 LIGHT_POS = vec3(2.0, 2.0, 3.0); const vec3 VIEW_POS = vec3(0.0, 0.0, 2.0); const float SPECULAR = 2.4; const float SHININESS = 128.0;vec4 getColor(vec2 uv) { return blur(uv, vec2(0, 1)); }void main() { vec2 uv = vTextureCoord; vec4 color = getColor(uv); fragColor = color; }",
        "#version 300 es\nprecision highp float;in vec2 vTextureCoord; in vec3 vVertexPosition;uniform sampler2D uTexture; uniform sampler2D uBgTexture; uniform vec3 uRippleColor; const float PI = 3.1415926; const float ITERATIONS = 24.0;out vec4 fragColor;vec3 chromatic_aberration(vec3 color, vec2 uv) { vec2 offset = (uv - vTextureCoord) * (0.25 * 0.2); vec4 left = texture(uBgTexture, uv - offset); vec4 right = texture(uBgTexture, uv + offset);color.r = left.r; color.b = right.b;return color; }vec2 calculateRefraction(vec3 normal, float ior) { vec3 I = vec3(0.0, 0.0, 1.0); float ratio = 1.0 / ior; vec3 refracted = refract(I, normal, ratio); float refractionScale = mix(0.2, 0.4, 1.00); float refractionAmount = mix(0.01, refractionScale, 0.85); return refracted.xy * refractionAmount; }const vec3 LIGHT_POS = vec3(2.0, 2.0, 3.0); const vec3 VIEW_POS = vec3(0.0, 0.0, 2.0); const float SPECULAR = 2.4; const float SHININESS = 128.0;vec3 calculateLighting(vec3 normal, vec2 uv) { vec3 N = normal; vec3 worldPos = vec3(uv * 2.0 - 1.0, 0.0); vec3 lightDir = normalize(LIGHT_POS - worldPos); vec3 viewDir = normalize(VIEW_POS - worldPos); vec3 reflectDir = reflect(-lightDir, N); float diff = max(dot(N, lightDir), 0.0); vec3 diffuse = vec3(diff); float spec = pow(max(dot(viewDir, reflectDir), 0.0), SHININESS); vec3 specular = vec3(spec * SPECULAR); return diffuse + specular; }vec4 getRipple(vec2 uv) { vec3 normal = texture(uTexture, uv).rgb; vec2 refractionOffset = calculateRefraction(normal, 1.333); vec2 refractedUv = uv + refractionOffset; vec3 refractedNormal = texture(uTexture, refractedUv).rgb;vec4 refractedColor = texture(uBgTexture, refractedUv); refractedColor.rgb = chromatic_aberration(refractedColor.rgb, refractedUv);vec3 caustics = calculateLighting(refractedNormal, refractedUv); float causticsShadow = dot(normal, normalize(vec3(2.0, -2.0, 3.0) - vec3(uv * 2.0 - 1.0, 0.0))) + 1.; float shadowFactor = causticsShadow; vec3 lightingFactor = caustics;shadowFactor = mix(1., shadowFactor, 0.62); lightingFactor = mix(vec3(0), lightingFactor * uRippleColor, 0.62); vec4 finalColor = vec4(refractedColor.rgb - vec3(1.-shadowFactor) * vec3(1, 1, 1) + lightingFactor, refractedColor.a); return finalColor; }vec4 getColor(vec2 uv) { return getRipple(uv); }void main() { vec2 uv = vTextureCoord; vec4 color = getColor(uv); fragColor = color; }",
        "#version 300 es\nprecision highp float;in vec3 vVertexPosition; in vec2 vTextureCoord;uniform sampler2D uPingPongTexture; uniform vec2 uPreviousMousePos;uniform vec2 uMousePos; uniform vec2 uResolution;const float PI = 3.1415926; const float TWOPI = 6.2831852;out vec4 fragColor;void main() { vec2 aspect = vec2(uResolution.x/uResolution.y, 1); vec2 texelSize = (1.0 / (vec2(1080) * aspect)) * mix(1., 8., 0.88); vec2 vUv = vTextureCoord; vec2 mPos = mix(uMousePos, (uMousePos - 0.5) * 0.5 + 0.5, 1.00); vec2 pmPos = mix(uPreviousMousePos, (uPreviousMousePos - 0.5) * 0.5 + 0.5, 1.00); vec2 scaledUv = mix(vUv, (vUv - 0.5) * 0.5 + 0.5, 1.00);float waveSpeed = 1.; float damping = mix(0.8, 0.999, 0.64); float velocityDamping = damping; float heightDamping = damping; float time = 0.5;vec4 data = texture(uPingPongTexture, vUv); float height = data.r; float velocity = data.g;float laplacian = 0.0; float totalWeight = 0.0; float scaleDiff = 1.00 * 0.25; vec2 clampRegionMin = vec2(1.00 * 0.5 - scaleDiff); vec2 clampRegionMax = vec2(1.0 - 1.00 * 0.5 + scaleDiff); vec2 offset = vec2(texelSize.x, 0.0); vec2 neighborUv = clamp(vUv + offset, clampRegionMin, clampRegionMax); float weight = 1.0 - length(offset) / (length(texelSize) * 2.0); laplacian += texture(uPingPongTexture, neighborUv).r * weight; totalWeight += weight; offset = vec2(-texelSize.x, 0.0); neighborUv = clamp(vUv + offset, clampRegionMin, clampRegionMax); weight = 1.0 - length(offset) / (length(texelSize) * 2.0); laplacian += texture(uPingPongTexture, neighborUv).r * weight; totalWeight += weight; offset = vec2(0.0, texelSize.y); neighborUv = clamp(vUv + offset, clampRegionMin, clampRegionMax); weight = 1.0 - length(offset) / (length(texelSize) * 2.0); laplacian += texture(uPingPongTexture, neighborUv).r * weight; totalWeight += weight; offset = vec2(0.0, -texelSize.y); neighborUv = clamp(vUv + offset, clampRegionMin, clampRegionMax); weight = 1.0 - length(offset) / (length(texelSize) * 2.0); laplacian += texture(uPingPongTexture, neighborUv).r * weight; totalWeight += weight;float avgNeighbors = laplacian / totalWeight; laplacian = avgNeighbors - height;velocity += waveSpeed * waveSpeed * laplacian; velocity *= velocityDamping; height += velocity; height *= heightDamping;float mouseSpeed = distance(mPos, pmPos); float dist = distance(vUv * aspect, mPos * aspect); float radius = 0.025; if (dist < radius && mouseSpeed > 0.0001) { float drop = cos(dist / radius * PI * time); float intensity = mouseSpeed * 20.; height += drop * intensity; }fragColor = vec4(height, velocity, 0.0, 1.0); }",
      ],
      compiledVertexShaders: [
        "#version 300 es\nprecision mediump float;in vec3 aVertexPosition; in vec2 aTextureCoord;uniform mat4 uMVMatrix; uniform mat4 uPMatrix;out vec2 vTextureCoord; out vec3 vVertexPosition;void main() { gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0); vTextureCoord = aTextureCoord; }",
        "#version 300 es\nprecision mediump float;in vec3 aVertexPosition; in vec2 aTextureCoord;uniform mat4 uMVMatrix; uniform mat4 uPMatrix;out vec2 vTextureCoord; out vec3 vVertexPosition;void main() { gl_Position = uPMatrix * uMVMatrix * vec4(aVertexPosition, 1.0); vTextureCoord = aTextureCoord; }",
      ],
      data: {
        depth: false,
        uniforms: {},
        passes: [
          {
            prop: "pass",
            value: 1,
            downSample: true,
          },
          {
            prop: "pass",
            value: 2,
            downSample: true,
          },
          {
            prop: "pass",
            value: 3,
            includeBg: true,
          },
        ],
      },
    },
  ],
  options: {
    name: "Sujit Web Developer",
    fps: 60,
    dpi: Math.min(window.devicePixelRatio, 2),
    scale: 1,
  },
  version: "1.3.2",
});

// SparkFlow: Wind Slider Initialization
const wind = SparkFlow.init("#project-canvas", {
  history: [
    {
      visible: true,
      layerType: "effect",
      type: "windSlider",
      images: [
        "/assets/prj-1.png",
        "/assets/prj-2.png",
        "/assets/prj-3.png",
      ],
      "scrollDistance": window.innerWidth < 767 ? 1800 : 4500, // Important: Keep this for Studio preview!
      "mouseRange": 0.4,
      "warpIntensity": 0.6,
      "stackDelay": 0.15,
      contrast: 1.45,
      imageWidth: 500,
      imageHeight: 600,
      enableClick: true
    },
  ],
  options: {
    name: "Wind Slider",
    fps: 60,
    dpi: 1.5,
  }
});

// Pin logic remains the same (Correct logic)
SparkFlow.pin({
  trigger: "#projects",
  canvas: ".prj-container",
  scrollLength: window.innerWidth < 767 ? 1800 : 3000, // Length yahan se control kar
  scrub: true,
  onProgress: (p) => wind && wind.setProgress(p)
});


const aboutDistance = window.innerWidth < 767 ? 1000 : 3000;
// SparkFlow: Character Reveal
// Ensure src/engine/modules/CharReveal.js is loaded before this script.
const about = SparkFlow.init("#about-canvas", {
  history: [
    {
      visible: true,
      aspectRatio: 1,
      layerType: "effect",
      type: "charReveal",
      images: ["/assets/sujit.png"],
      pixelSize: window.innerWidth < 767 ? 24 : 18,
      revealProgress: 0,
      autoReveal: true,
      revealSpeed: 0.45,
      scrollBased: true,
      scrollSpeed: 0,
      scrollDampen: 0,
      scrub: true,
      scrubSmoothing: 0.1,
      autoSnap: true,
      clickToToggle: false,
      transitionMode: "overlay",
      data: {
        depth: false,
        uniforms: {},
      },
      startFromBlack: true,
    },
  ],
  options: {
    name: "Character Reveal",
    fps: 60,
    dpi: 1.5,
    scale: 1,
  },
  version: "1.0.0",
});

const splitTitle = new SplitText('.about-title', {
    types: 'words, chars',
})

const aboutTl = gsap.timeline({ paused: true });
aboutTl
  .fromTo(
    splitTitle.chars,
    { 
      opacity: 0, 
      y: 40, 
      skewY: 7,
      rotateX: -40,
      transformOrigin: "left top" 
    },
    {
      opacity: 1,
      y: 0,
      skewY: 0,
      rotateX: 0,
      stagger: 0.012,
      duration: 0.9,
      ease: "power4.out",
    }
  )
  .fromTo(
    ".tag",
    { opacity: 0, y: 20 },
    {
      opacity: 1,
      y: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: "back.out(1.5)",
    },
    "-=0.4"
  );

SparkFlow.pin({
  trigger: "#about",
  canvas: ".abt-container",
  scrollLength: aboutDistance,
  scrub: true,
  onProgress: (progress) => {
    if (about) {
      about.setProgress(progress);
    }
    if( typeof gsap !== undefined){
      aboutTl.progress(Math.min(1, progress * 1.5))
    }
  },
});

// Page Transition Logic for Navbar Links
const navLinks = document.querySelectorAll("#navbar a");
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    const target = link.getAttribute("href");
    
    // Only trigger for internal anchor links
    if (target && target.startsWith("#")) {
      e.preventDefault();

      const tl = gsap.timeline();
      
      // 1. Swipe Curtains Up (Staggered)
      tl.to(["#transition-overlay", "#transition-overlay-white"], {
        y: "0%",
        duration: 0.6,
        stagger: 0.15,
        ease: "power3.inOut",
      })
      // 2. Jump to target section
      .add(() => {
        lenis.scrollTo(target, { immediate: true });
      })
      // 3. Swipe Curtains out (Upwards)
      .to(["#transition-overlay", "#transition-overlay-white"], {
        y: "-100%",
        duration: 0.6,
        stagger: 0.15,
        ease: "power3.inOut",
      })
      // 4. Reset both
      .set(["#transition-overlay", "#transition-overlay-white"], { y: "100%" });
    }
  });
});

window.addEventListener('load', () => {
    // Sabse zaroori: thoda delay taaki browser settle ho jaye
    setTimeout(() => {
        window.scrollTo(0, 0);
        lenis.scrollTo(0, { immediate: true });
        
        if(typeof ScrollTrigger !== 'undefined') {
            ScrollTrigger.refresh();
        }
    }, 50); // 50ms ka delay browser ke native scroll ko harane ke liye kafi hai
});

// Reload ONLY when width changes (avoids mobile scroll reload due to address bar)
let lastWidth = window.innerWidth;
let resizeTimer;
window.addEventListener("resize", () => {
  if (window.innerWidth !== lastWidth) {
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      window.location.reload();
    }, 250);
  }
});

// Infinite Marquee for Project Title
gsap.to(".prj-title div", {
  xPercent: -50, // xPercent is more reliable for responsive layouts
  duration: 25,  // Slightly slower for better readability
  ease: "none",
  repeat: -1
});

// Interactive Curved Text Effect for Project Section
const projectSection = document.querySelector("#projects");
const projectTitleDivs = document.querySelectorAll(".prj-title div");

if (projectSection && projectTitleDivs.length > 0) {
  // Split the text into characters
  const splitTitles = Array.from(projectTitleDivs).map(div => 
    new SplitText(div, { types: "chars" })
  );

  const charData = [];
  // High-performance optimization: Pre-calculate local positions 
  splitTitles.forEach((st) => {
    st.chars.forEach((char) => {
      charData.push({
        element: char,
        // Static position relative to its parent (.prj-title div)
        baseX: char.offsetLeft + char.offsetWidth / 2,
        parent: char.parentElement, // To track which title div it belongs to
        setY: gsap.quickSetter(char, "y", "px"),
        setRot: gsap.quickSetter(char, "rotation", "deg"),
      });
    });
  });

  let mouseX = 0;
  let targetY = 0;
  let currentY = 0;
  let intensityTarget = 0;
  let intensityCurrent = 0;

  projectSection.addEventListener("mousemove", (e) => {
    const rect = projectSection.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    targetY = e.clientY - rect.top;
    intensityTarget = 1;
  });

  projectSection.addEventListener("mouseleave", () => {
    intensityTarget = 0;
  });

  const marqueeContainer = document.querySelector(".prj-title");

  function renderCurve() {
    currentY += (targetY - currentY) * 0.1;
    intensityCurrent += (intensityTarget - intensityCurrent) * 0.1;

    // Multiplier kam kiya aur Clamp lagaya taaki text limit se bahar na jaye
    let rawPush = (currentY - window.innerHeight / 2) * -0.15;
    const yPushBase = Math.max(-100, Math.min(100, rawPush)); // Max 100px up/down
    
    const spread = 300; 

    const marqueeContainer = document.querySelector(".prj-title");
    const sectionRect = projectSection.getBoundingClientRect();

    charData.forEach((item) => {
      const parentRect = item.parent.getBoundingClientRect();
      const charX = (parentRect.left - sectionRect.left) + item.baseX;
      
      const distanceX = charX - mouseX;
      const influence = Math.exp(-Math.pow(distanceX / spread, 2));

      item.setY(influence * yPushBase * intensityCurrent);
      item.setRot(influence * (distanceX * 0.01) * intensityCurrent);
    });

    requestAnimationFrame(renderCurve);
  }

  renderCurve();
}



