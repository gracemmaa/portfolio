/* ============================================================
   GRAINIENT BACKGROUND BLOB
   A soft, grainy gradient blob (ported from reactbits.dev's
   Grainient WebGL2 shader) that drifts and bounces gently behind
   the page content. Tuned settings carried over from the sandbox
   test page: size 800, blur 40, opacity 0.4, grain 0.4, vivid palette.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const hexToRgb = hex => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return [1, 1, 1];
    return [parseInt(result[1], 16) / 255, parseInt(result[2], 16) / 255, parseInt(result[3], 16) / 255];
  };

  const VERTEX_SRC = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

  // Ported verbatim from reactbits.dev's Grainient.jsx fragment shader.
  const FRAGMENT_SRC = `#version 300 es
precision highp float;
uniform vec2 iResolution;
uniform float iTime;
uniform float uTimeSpeed;
uniform float uColorBalance;
uniform float uWarpStrength;
uniform float uWarpFrequency;
uniform float uWarpSpeed;
uniform float uWarpAmplitude;
uniform float uBlendAngle;
uniform float uBlendSoftness;
uniform float uRotationAmount;
uniform float uNoiseScale;
uniform float uGrainAmount;
uniform float uGrainScale;
uniform float uGrainAnimated;
uniform float uContrast;
uniform float uGamma;
uniform float uSaturation;
uniform vec2 uCenterOffset;
uniform float uZoom;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform float uLightMode;
out vec4 fragColor;
#define S(a,b,t) smoothstep(a,b,t)
mat2 Rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
vec2 hash(vec2 p){p=vec2(dot(p,vec2(2127.1,81.17)),dot(p,vec2(1269.5,283.37)));return fract(sin(p)*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);float n=mix(mix(dot(-1.0+2.0*hash(i+vec2(0.0,0.0)),f-vec2(0.0,0.0)),dot(-1.0+2.0*hash(i+vec2(1.0,0.0)),f-vec2(1.0,0.0)),u.x),mix(dot(-1.0+2.0*hash(i+vec2(0.0,1.0)),f-vec2(0.0,1.0)),dot(-1.0+2.0*hash(i+vec2(1.0,1.0)),f-vec2(1.0,1.0)),u.x),u.y);return 0.5+0.5*n;}
void mainImage(out vec4 o, vec2 C){
  float t=iTime*uTimeSpeed;
  vec2 uv=C/iResolution.xy;
  float ratio=iResolution.x/iResolution.y;
  vec2 tuv=uv-0.5+uCenterOffset;
  tuv/=max(uZoom,0.001);

  float degree=noise(vec2(t*0.1,tuv.x*tuv.y)*uNoiseScale);
  tuv.y*=1.0/ratio;
  tuv*=Rot(radians((degree-0.5)*uRotationAmount+180.0));
  tuv.y*=ratio;

  float frequency=uWarpFrequency;
  float ws=max(uWarpStrength,0.001);
  float amplitude=uWarpAmplitude/ws;
  float warpTime=t*uWarpSpeed;
  tuv.x+=sin(tuv.y*frequency+warpTime)/amplitude;
  tuv.y+=sin(tuv.x*(frequency*1.5)+warpTime)/(amplitude*0.5);

  vec3 colLav=uColor1;
  vec3 colOrg=uColor2;
  vec3 colDark=uColor3;
  float b=uColorBalance;
  float s=max(uBlendSoftness,0.0);
  mat2 blendRot=Rot(radians(uBlendAngle));
  float blendX=(tuv*blendRot).x;
  float edge0=-0.3-b-s;
  float edge1=0.2-b+s;
  float v0=0.5-b+s;
  float v1=-0.3-b-s;
  vec3 layer1=mix(colDark,colOrg,S(edge0,edge1,blendX));
  vec3 layer2=mix(colOrg,colLav,S(edge0,edge1,blendX));
  vec3 col=mix(layer1,layer2,S(v0,v1,tuv.y));

  vec2 grainUv=uv*max(uGrainScale,0.001);
  if(uGrainAnimated>0.5){grainUv+=vec2(iTime*0.05);}
  float grain=fract(sin(dot(grainUv,vec2(12.9898,78.233)))*43758.5453);
  col+=(grain-0.5)*uGrainAmount;

  col=(col-0.5)*uContrast+0.5;
  float luma=dot(col,vec3(0.2126,0.7152,0.0722));
  col=mix(vec3(luma),col,uSaturation);
  col=pow(max(col,0.0),vec3(1.0/max(uGamma,0.001)));
  col=clamp(col,0.0,1.0);
  if(uLightMode>0.5){
    float energy=max(max(col.r,col.g),col.b);
    vec3 hue=col/max(energy,0.001);
    float chroma=length(col-vec3(dot(col,vec3(0.333333))));
    float coverage=clamp(0.12+chroma*1.15+energy*0.18,0.0,0.88);
    col=mix(vec3(1.0),clamp(hue*0.58+col*0.18,0.0,1.0),coverage);
  }

  o=vec4(col,1.0);
}
void main(){
  vec4 o=vec4(0.0);
  mainImage(o,gl_FragCoord.xy);
  fragColor=o;
}
`;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return null;
    }
    return program;
  }

  const VIVID = { color1: '#5252FF', color2: '#529AFF', color3: '#E15CFF', lightMode: false };

  const uniformDefaults = {
    timeSpeed: 0.25,
    colorBalance: 0.0,
    warpStrength: 1.0,
    warpFrequency: 5.0,
    warpSpeed: 2.0,
    warpAmplitude: 50.0,
    blendAngle: 0.0,
    blendSoftness: 0.05,
    rotationAmount: 500.0,
    noiseScale: 2.0,
    grainAmount: 0.4,
    grainScale: 2.0,
    grainAnimated: false,
    contrast: 1.5,
    gamma: 1.0,
    saturation: 1.0,
    centerX: 0.0,
    centerY: 0.0,
    zoom: 0.9
  };

  const uniformNames = [
    'iResolution', 'iTime', 'uTimeSpeed', 'uColorBalance', 'uWarpStrength',
    'uWarpFrequency', 'uWarpSpeed', 'uWarpAmplitude', 'uBlendAngle',
    'uBlendSoftness', 'uRotationAmount', 'uNoiseScale', 'uGrainAmount',
    'uGrainScale', 'uGrainAnimated', 'uContrast', 'uGamma', 'uSaturation',
    'uCenterOffset', 'uZoom', 'uColor1', 'uColor2', 'uColor3', 'uLightMode'
  ];

  const pageEl = document.querySelector('.page');

  class Blob {
    constructor(x, y, size, vx, vy) {
      this.size = size;
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;

      this.driftEl = document.createElement('div');
      this.driftEl.className = 'grainient-drift';
      this.driftEl.style.width = size + 'px';
      this.driftEl.style.height = size + 'px';

      this.wrapEl = document.createElement('div');
      this.wrapEl.className = 'grainient-wrap';

      this.canvas = document.createElement('canvas');
      this.wrapEl.appendChild(this.canvas);
      this.driftEl.appendChild(this.wrapEl);

      document.body.appendChild(this.driftEl);
      requestAnimationFrame(() => { this.driftEl.style.opacity = '1'; });

      this.gl = this.canvas.getContext('webgl2', { alpha: true, antialias: false });
      if (!this.gl) {
        this.driftEl.remove();
        return;
      }

      this._initGL();
      this._resizeCanvas();
      this._applyStaticUniforms();

      this.resizeObserver = new ResizeObserver(() => this._resizeCanvas());
      this.resizeObserver.observe(this.canvas);
    }

    _initGL() {
      const gl = this.gl;
      const program = createProgram(gl, VERTEX_SRC, FRAGMENT_SRC);
      gl.useProgram(program);

      const positionBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const positionLoc = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(positionLoc);
      gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

      this.loc = {};
      uniformNames.forEach(name => { this.loc[name] = gl.getUniformLocation(program, name); });
    }

    _applyStaticUniforms() {
      const gl = this.gl, loc = this.loc, u = uniformDefaults;
      gl.uniform1f(loc.uTimeSpeed, u.timeSpeed);
      gl.uniform1f(loc.uColorBalance, u.colorBalance);
      gl.uniform1f(loc.uWarpStrength, u.warpStrength);
      gl.uniform1f(loc.uWarpFrequency, u.warpFrequency);
      gl.uniform1f(loc.uWarpSpeed, u.warpSpeed);
      gl.uniform1f(loc.uWarpAmplitude, u.warpAmplitude);
      gl.uniform1f(loc.uBlendAngle, u.blendAngle);
      gl.uniform1f(loc.uBlendSoftness, u.blendSoftness);
      gl.uniform1f(loc.uRotationAmount, u.rotationAmount);
      gl.uniform1f(loc.uNoiseScale, u.noiseScale);
      gl.uniform1f(loc.uGrainAmount, u.grainAmount);
      gl.uniform1f(loc.uGrainScale, u.grainScale);
      gl.uniform1f(loc.uGrainAnimated, u.grainAnimated ? 1.0 : 0.0);
      gl.uniform1f(loc.uContrast, u.contrast);
      gl.uniform1f(loc.uGamma, u.gamma);
      gl.uniform1f(loc.uSaturation, u.saturation);
      gl.uniform2f(loc.uCenterOffset, u.centerX, u.centerY);
      gl.uniform1f(loc.uZoom, u.zoom);
      gl.uniform3fv(loc.uColor1, hexToRgb(VIVID.color1));
      gl.uniform3fv(loc.uColor2, hexToRgb(VIVID.color2));
      gl.uniform3fv(loc.uColor3, hexToRgb(VIVID.color3));
      gl.uniform1f(loc.uLightMode, VIVID.lightMode ? 1.0 : 0.0);
    }

    _resizeCanvas() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
        this.gl.viewport(0, 0, w, h);
        this.gl.uniform2f(this.loc.iResolution, w, h);
      }
    }

    step(dt) {
      // Bounds must come from the real content's actual position, not just
      // its size measured from x=0 — .page is a centered column (capped at
      // --content-max-width) with empty margins on either side on wide
      // screens, so its width alone doesn't say where it starts. Using
      // getBoundingClientRect() (+ scrollY for the vertical axis, since
      // .grainient-drift is position:absolute in document coordinates)
      // gives the column's real left/right/top/bottom edges. This also
      // avoids scrollWidth/scrollHeight, which the blob's own box would
      // inflate as it moves, creating a runaway feedback loop.
      let minX, maxX, minY, maxY;
      if (pageEl) {
        const rect = pageEl.getBoundingClientRect();
        const contentLeft = rect.left;
        const contentRight = rect.left + rect.width;
        const contentTop = rect.top + window.scrollY;
        const contentBottom = contentTop + rect.height;
        const margin = this.size * 0.3;
        minX = contentLeft - margin;
        maxX = contentRight - this.size + margin;
        minY = contentTop - margin;
        // No overshoot margin on the bottom bound specifically — unlike
        // the other edges, overflow-x:hidden can't clip a vertical
        // overshoot here, so letting the blob's bottom edge pass
        // contentBottom would genuinely extend the page's scrollable
        // height instead of just looking like it bounced past the edge.
        maxY = contentBottom - this.size;
      } else {
        const margin = this.size * 0.3;
        minX = -margin;
        maxX = document.documentElement.clientWidth - this.size + margin;
        minY = -margin;
        maxY = window.innerHeight - this.size + margin;
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.x < minX) { this.x = minX; this.vx = Math.abs(this.vx); }
      else if (this.x > maxX) { this.x = maxX; this.vx = -Math.abs(this.vx); }
      if (this.y < minY) { this.y = minY; this.vy = Math.abs(this.vy); }
      else if (this.y > maxY) { this.y = maxY; this.vy = -Math.abs(this.vy); }

      this.driftEl.style.transform = `translate(${this.x}px, ${this.y}px)`;
    }

    render(tSeconds) {
      this.gl.uniform1f(this.loc.iTime, tSeconds);
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    }

    setSize(px) {
      this.size = px;
      this.driftEl.style.width = px + 'px';
      this.driftEl.style.height = px + 'px';
      // canvas resolution follows via the ResizeObserver on this.canvas
    }
  }

  // A fixed pixel size appended to <body> can be wider than the viewport on
  // small screens, which can trigger the mobile "shrink page to fit
  // content" behavior — the whole page renders zoomed out instead of
  // filling the screen. Breakpoints below mirror the ones already used in
  // styles.css (640px), plus a phone-specific step, so the blob's own size
  // tracks the same steps the rest of the layout responds to; the 80vw cap
  // guarantees it's never wider than 80% of the viewport at any width.
  function targetBlobSize() {
    const vw = window.innerWidth;
    let base;
    if (vw <= 480) base = 340;
    else if (vw <= 640) base = 480;
    else base = 760;
    return Math.min(base, Math.round(vw * 0.8));
  }

  const blob = new Blob(
    window.innerWidth * -0.08,
    window.innerHeight * 0.06,
    targetBlobSize(),
    Math.cos(0.15) * 92,
    Math.sin(0.15) * 92
  );

  if (!blob.gl) return;

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => blob.setSize(targetBlobSize()), 150);
  });

  const t0 = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - (loop.lastT || t0)) / 1000);
    loop.lastT = now;
    blob.step(dt);
    blob.render((now - t0) / 1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
});
