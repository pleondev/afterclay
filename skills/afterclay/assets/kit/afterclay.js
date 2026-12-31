/* Afterclay kit: a small three.js (WebGL2) stage where every world starts as grey clay
   and becomes real one coat at a time.  Apache-2.0
   import { Stage, coat, N } from './afterclay.js'                                          */
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** The seven coats, in order. Each one is worthless if the one before it is wrong. */
export const COATS = ['form', 'matter', 'light', 'reflection', 'air', 'motion', 'lens'];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
/** Seeded random: same seed, same world. Never use Math.random() to build a scene. */
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** GLSL noise shared by every material. */
export const N = /* glsl */`
float acHash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float acNoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(acHash(i),acHash(i+vec3(1,0,0)),f.x),mix(acHash(i+vec3(0,1,0)),acHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(acHash(i+vec3(0,0,1)),acHash(i+vec3(1,0,1)),f.x),mix(acHash(i+vec3(0,1,1)),acHash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float acFbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*acNoise(p); p=p*2.03+17.1; a*=.5; } return s; }
`;

/** Uniforms shared by every material of a stage. */
export function makeShared() {
  const u = { acTime: 0, acReveal: 1, acLens: new THREE.Vector3(-1e4, -1e4, 0), acClay: new THREE.Color(0xb9bcbd), acBack: new THREE.Color(0xd4d7d8),
    acAir: new THREE.Color(.3, .34, .36), acAirSun: new THREE.Color(0, 0, 0), acSun: new THREE.Vector3(0, .3, -1).normalize(), acDensity: 0, acExp: 1, acRes: new THREE.Vector2(1, 1), acCut: new Float32Array(7).fill(9), acTilt: 0, acInk: new THREE.Color(0x23282b) };
  for (const c of COATS) u['c_' + c] = 1;
  return Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }]));
}

/** GLSL every surface ends with: air, then clay or real. */
export const FINISH = /* glsl */`
uniform float acTime,acReveal,acDensity,acExp,c_form,c_matter,c_light,c_reflection,c_air,c_motion,c_lens;
uniform vec3 acLens,acClay,acBack,acInk,acAir,acAirSun,acSun; uniform vec2 acRes; uniform float acCut[7],acTilt;
// Every coat has a front on screen. Left of it the coat is on, right of it the coat has been peeled off.
float acKeep(int i){ float x=gl_FragCoord.x/acRes.x+(gl_FragCoord.y/acRes.y-.5)*acTilt; return smoothstep(-.0012,.0012,acCut[i]-x); }
#define c_matter (c_matter*acKeep(1))
#define c_light (c_light*acKeep(2))
#define c_reflection (c_reflection*acKeep(3))
#define c_air (c_air*acKeep(4))
#define c_lens (c_lens*acKeep(6))
float acExpo(){ return mix(1.,acExp,acKeep(2)); }
float acReal(){                                            // 0 clay, 1 real: a clean soft wipe from the left, or a soft round lens
  float x=gl_FragCoord.x/acRes.x; float a=smoothstep(0.,1.,(acReveal*1.30-x)/.30); a=mix(a,1.,step(.9999,acReveal))*step(.0001,acReveal);
  float d=length(gl_FragCoord.xy-acLens.xy)/max(acLens.z,1.); return max(a,(1.-smoothstep(.72,1.,d))*step(1.,acLens.z))*acKeep(1); }
vec3 acAirAt(vec3 dir){ return acAir+acAirSun*pow(max(dot(dir,acSun),0.),7.); }
vec3 acFog(vec3 c,vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); return mix(acAirAt(v/d),c,exp(-pow(d*acDensity*c_air,1.35))); }
vec3 acClayShade(vec3 n,vec3 wp){ float d=length(wp-cameraPosition); float k=.20+.30*(n.y*.5+.5)+.66*max(dot(n,normalize(vec3(-.55,.62,.55))),0.);
  k*=.955+.09*acNoise(wp*2.7)+.03*acNoise(wp*19.); vec3 c=mix(acClay*k,acBack,1.-exp(-d*.0065));
  float f=acKeep(0); if(f<1.){                               // under the clay: the drawing. Slices of the volume, thin and even at any distance
    vec3 e=normalize(wp-cameraPosition); float s=exp2(floor(log2(max(d,1.)/7.)))*.25; vec3 q=wp/s, w=max(fwidth(q),1e-4); vec3 g=abs(fract(q-.5)-.5)/w; float far=1.-smoothstep(.25,.6,w.y); float l=(1.-smoothstep(.4,1.3,g.y))*far*step(.12,1.-abs(n.y)); float rim=smoothstep(.34,.10,abs(dot(n,e))); float r=max(l*.72,rim*.9)*exp(-d*.006); c=mix(mix(acBack,acInk,r),c,f); }
  return c/acExpo(); }
// One bad pixel (0/0, a negative power) becomes a black dot, and glow turns it into a black square. The clamp stops it here.
vec3 acFinish(vec3 real,vec3 n,vec3 wp){ vec3 c=mix(acClayShade(n,wp),acFog(real,wp),acReal()); return min(max(c,vec3(0.)),vec3(90.)); }
`;

/** Give a MeshStandard/Physical material the coat system.
    matter: GLSL that may edit diffuseColor.rgb, roughnessFactor, metalnessFactor and acH (height, in metres) from P (object space) and W (world). */
export function coat(mat, shared, { matter = '', pars = '', uniforms = {}, vertex = '', vertexPars = '' } = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAcP; uniform float acTime,c_motion;\n${vertexPars}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvAcP=position;\n${vertex}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAcP;\n${N}\n${FINISH}\n${pars}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 P=vAcP, W=cameraPosition-vViewPosition*mat3(viewMatrix); float acH=0.; { ${matter} }
        { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float det=dot(dx,r1); vec2 dh=vec2(dFdx(acH),dFdy(acH))*c_matter;
          float far=1./(1.+length(vViewPosition)*.02); normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2)*far); }
        diffuseColor.rgb=mix(acClay*.8,diffuseColor.rgb,c_matter); roughnessFactor=mix(.95,roughnessFactor,c_matter*(.35+.65*c_reflection)); metalnessFactor*=c_matter*c_reflection;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=c_light;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb=acFinish(gl_FragColor.rgb,inverseTransformDirection(normal,viewMatrix),W);`);
  };
  mat.customProgramCacheKey = () => matter + pars + vertex + vertexPars;
  return mat;
}

/** Raw shader with the shared uniforms, for skies, water, grass, rain. */
export function shader(shared, { uniforms = {}, vertex, fragment, ...rest }) {
  const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: `${N}\n${FINISH}\n${fragment}`, ...rest }); m.uniforms = { ...shared, ...uniforms }; return m;
}

/** Sky dome. `sky` is GLSL: vec3 sky(vec3 dir). In clay it is a plain studio backdrop. */
export function skyDome(shared, sky, uniforms = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), shader(shared, { uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertex: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
    fragment: `varying vec3 vD; ${sky} void main(){ vec3 d=normalize(vD); vec3 b=acBack*(1.+.10*d.y)/acExpo(); vec3 r=mix(b*.8,sky(d),c_light); gl_FragColor=vec4(mix(b,r,acReal()),1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

const FINAL = {
  uniforms: { tDiffuse: { value: null }, tGlow: { value: null }, uGlow: { value: 0 }, uGrain: { value: 0 }, uFringe: { value: 0 }, uLens: { value: 1 }, uExp: { value: 1 }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uCool: { value: new THREE.Vector3(1, 1, 1) }, uCut: { value: new THREE.Vector2(9, 9) }, uTilt: { value: 0 }, uBlank: { value: 0 }, uBack: { value: new THREE.Color() }, uSeam: { value: new Float32Array(7) }, uSeamC: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse,tGlow; uniform float uLens,uExp,uT,uGlow,uGrain,uFringe; uniform vec2 uRes; uniform vec3 uCool,uBack,uSeamC; uniform vec2 uCut; uniform float uTilt,uBlank,uSeam[7]; varying vec2 vUv;
  float uL;
  vec3 agx(vec3 c){ const mat3 a=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
    const mat3 b=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
    c=a*max(c,1e-10); c=clamp((log2(c)+12.47393)/16.5,0.,1.); vec3 x2=c*c,x4=x2*x2; c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; 
    float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(mix(1.,1.22,uL))); c=mix(vec3(l),c,mix(1.,1.18,uL)); return clamp(b*c,0.,1.); }
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ float sx=vUv.x+(vUv.y-.5)*uTilt; uL=uLens*smoothstep(-.0012,.0012,uCut.x-sx); vec2 q=vUv-.5; float r=dot(q,q); vec2 o=q*r*uFringe*uL; vec3 c=texture2D(tDiffuse,vUv).rgb; if(uFringe>0.) c.rb=vec2(texture2D(tDiffuse,vUv-o).r,texture2D(tDiffuse,vUv+o).b); if(uGlow>0.) c+=texture2D(tGlow,vUv).rgb;
    c*=mix(1.,uExp,smoothstep(-.0012,.0012,uCut.y-sx)); c=agx(c); c*=mix(vec3(1.),uCool,uL); c*=1.-uL*.62*smoothstep(.08,.75,r*1.5); if(uGrain>0.) c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*uGrain*uL; c=mix(c,uBack,uBlank); for(int i=0;i<7;i++){ float e=uSeam[i]-sx; c=mix(c,uSeamC,exp(-abs(e)*uRes.x*.9)*step(-.02,uSeam[i])*step(uSeam[i],1.02)*(1.-uBlank)); } gl_FragColor=vec4(c,1.); }`,
};

// Last step, at the real resolution of the screen: smooth the stair-steps, then give the edges back their bite.
// The scene may be drawn smaller than the screen; this is what keeps it crisp. No moving noise anywhere.
const SHARP = {
  uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2(1, 1) }, uSharp: { value: .5 } }, vertexShader: FINAL.vertexShader,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uSharp; varying vec2 vUv;
  vec3 s(vec2 p){ return texture2D(tDiffuse,p).rgb; } float l(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
  void main(){ vec2 p=uPx; vec3 m=s(vUv); float nw=l(s(vUv+vec2(-.5,.5)*p)),ne=l(s(vUv+vec2(.5,.5)*p)),sw=l(s(vUv+vec2(-.5,-.5)*p)),se=l(s(vUv+vec2(.5,-.5)*p)),lm=l(m), a=min(lm,min(min(nw,ne),min(sw,se))), b=max(lm,max(max(nw,ne),max(sw,se))); vec3 c=m;
    if(b-a>max(.035,b*.11)){ vec2 d=vec2((sw+se)-(nw+ne),(nw+sw)-(ne+se)); float k=1./(min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*.03125,.0078)); d=clamp(d*k,-6.,6.)*p; vec3 x=.5*(s(vUv+d*(1./3.-.5))+s(vUv+d*(2./3.-.5))), y=x*.5+.25*(s(vUv-d*.5)+s(vUv+d*.5)); float q=l(y); c=(q<a||q>b)?x:y; }
    vec3 n=s(vUv+vec2(0.,p.y)),o=s(vUv-vec2(0.,p.y)),e=s(vUv+vec2(p.x,0.)),w=s(vUv-vec2(p.x,0.)), lo=min(c,min(min(n,o),min(e,w))), hi=max(c,max(max(n,o),max(e,w))), am=sqrt(clamp(min(lo,1.-hi)/max(hi,vec3(1e-3)),0.,1.)), g=-am*mix(.125,.2,uSharp)*step(.001,uSharp); c=clamp((c+(n+o+e+w)*g)/(1.+4.*g),lo,hi);
    float i=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); gl_FragColor=vec4(c+(i-.5)/255.,1.); }`,   // the last term only hides banding: it never moves, and it is under one step of colour
};
// What to give up when a machine struggles, in this order: edge samples first, resolution last.
const LADDER = [[4, 1], [2, 1], [2, .87], [2, .76], [2, .66], [0, .58], [0, .5]];

/** Renderer, post chain, adaptive resolution and clock. One canvas, any number of worlds.
    A world is { scene, camera, update(t, dt, coats, pointer), warm?(), look?: {bloom, threshold, exposure, tint, sharp, grain, fringe} }. */
export class Stage {
  constructor(canvas, { maxDpr = 1.75, floor = .5, low = matchMedia('(pointer: coarse)').matches && innerWidth < 1100, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
    this.canvas = canvas; this.reduced = reduced; this.shared = makeShared(); this.coats = Object.fromEntries(COATS.map((c) => [c, 1])); this.maxDpr = Math.min(devicePixelRatio || 1, maxDpr); this.low = low; this.scale = 1; this.samples = 4; this.rung = 0; this.floor = floor;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.toneMapping = THREE.NoToneMapping; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.info.autoReset = false;
    this.frame = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.flat = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .7, 1); this.final = new ShaderPass(FINAL); this.sharp = new ShaderPass(SHARP); this.sharp.renderToScreen = true;
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0, down: false, px: -1e4, py: -1e4 }; this.time = 0; this.ms = 16; this.frames = 0; this.lost = false; this.onframe = null;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.resize(); });
    addEventListener('pointermove', (e) => { const p = this.pointer; p.px = e.clientX; p.py = e.clientY; p.x = e.clientX / innerWidth * 2 - 1; p.y = 1 - e.clientY / innerHeight * 2; }, { passive: true });
    addEventListener('resize', () => this.resize()); this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, d = this.maxDpr * this.scale, W = Math.max(2, Math.floor(w * d)), H = Math.max(2, Math.floor(h * d)); this.w = w; this.h = h; this.dpr = d;
    this.renderer.setPixelRatio(this.maxDpr); this.renderer.setSize(w, h, false); if (this.frame.samples !== this.samples) { this.frame.samples = this.samples; this.frame.dispose(); } this.frame.setSize(W, H); this.flat.setSize(W, H); this.bloom.setSize(W, H);
    this.shared.acRes.value.set(W, H); this.final.uniforms.uRes.value.set(W, H); this.sharp.uniforms.uPx.value.set(1 / W, 1 / H);
  }
  /** level: 0 (clay) to 7 (every coat on). */
  setCoats(level) { COATS.forEach((c, i) => { const v = smooth(0, 1, level - i); this.coats[c] = v; this.shared['c_' + c].value = v; }); }
  /** Peel the coats. p: 0 (all on) to 7 (only the drawing is left), last coat first. spread: how many coats are leaving at once. */
  peel(p, spread = 1.6) { const cut = this.shared.acCut.value; this.fronts = COATS.map((_, i) => { const start = (6 - i) * (7 - spread) / 6, k = clamp((p - start) / spread); return (cut[i] = p >= 7 ? -9 : k <= 0 ? 9 : k >= 1 ? -9 : 1.12 - k * 1.24); }); return this.fronts; }
  /** Every state side by side, in even slices: the poster view. */
  slices() { const cut = this.shared.acCut.value; this.fronts = COATS.map((_, i) => (cut[i] = (7 - i) / 8)); return this.fronts; }
  setLens(x, y, radius) { this.shared.acLens.value.set(x * this.dpr, (this.h - y) * this.dpr, radius * this.dpr); }
  use(world) { this.world = world; return this; }
  /** Compile a world in the background before showing it. Same target as the real render, or everything would be compiled twice. */
  async prepare(world) { const r = this.renderer, c = world.camera; await world.warm?.(); world.apply?.(this.shared); c.updateProjectionMatrix(); r.setRenderTarget(this.frame); const job = r.compileAsync(world.scene, c); r.setRenderTarget(null); await job; const was = this.world, t = this.time; this.world = world; try { this.pass(0); } finally { this.world = was; this.time = t; } return world; }
  /** Freeze the clock at any second, so scripts/check.mjs can photograph the same frame twice. */
  testable() { window.__afterclay = { stage: this, world: this.world, seek: (t) => { this.stop(); this.locked = true; this.scale = 1; this.resize(); for (let i = 0; i < 6; i++) { this.time = t; this.render(.0001); } return this.renderer.info.render; } }; const q = new URLSearchParams(location.search); if (q.has('layers')) this.peel(7 - +q.get('layers'), 1); if (q.has('slices')) this.slices(); document.documentElement.dataset.ready = '1'; return this; }
  render(dt) { this.pass(dt, true); }
  /** show false: draws everything except the last step, so the first visible frame has nothing left to upload. */
  pass(dt, show) {
    const W = this.world; if (!W || this.lost) return; const p = this.pointer, k = 1 - Math.exp(-dt * 5); p.sx += (p.x - p.sx) * k; p.sy += (p.y - p.sy) * k;
    this.time += dt * (this.reduced ? 0 : this.coats.motion); this.shared.acTime.value = this.time;
    const c = W.camera, wide = this.w / this.h > 1.05, sx = wide ? (this.shift?.x ?? 0) : 0, sy = wide ? 0 : (this.shift?.y ?? 0);   // shift: leave room for text without touching the scene
    c.aspect = this.w / this.h; if (W.fov) c.fov = wide ? W.fov : Math.min(75, W.fov * 1.45); if (sx || sy) c.setViewOffset(this.w, this.h, -sx * this.w, -sy * this.h, this.w, this.h); else c.clearViewOffset(); c.updateProjectionMatrix();
    W.apply?.(this.shared); W.update(this.time, dt, this.coats, p, this);
    const L = W.look || {}, real = Math.max(this.shared.acReveal.value, this.shared.acLens.value.z > 1 ? .5 : 0), f = this.final.uniforms;
    this.bloom.strength = (L.bloom ?? .4) * this.coats.lens * real; this.bloom.threshold = L.threshold ?? 1; this.bloom.enabled = this.bloom.strength > .01;
    f.uLens.value = this.coats.lens * this.shared.acReveal.value; this.shared.acExp.value = f.uExp.value = lerp(1, L.exposure ?? 1, this.coats.light); f.uT.value = this.reduced ? 0 : performance.now() / 1000 % 10; if (L.tint) f.uCool.value.set(...L.tint); else f.uCool.value.set(1, 1, 1);
    { const u = this.shared, q = u.acCut.value; f.uCut.value.set(q[6], q[2]); f.uTilt.value = u.acTilt.value; for (let i = 0; i < 7; i++) f.uSeam.value[i] = q[i] > 1.5 || i === 5 ? -9 : q[i]; this.bloom.strength *= clamp(q[6]); if (q[6] <= 0) this.bloom.enabled = false; }
    f.uGrain.value = L.grain ?? 0; f.uFringe.value = L.fringe ?? 0; this.sharp.uniforms.uSharp.value = L.sharp ?? .5;
    const r = this.renderer; r.info.reset(); r.setRenderTarget(this.frame); r.clear(); r.render(W.scene, c); f.uGlow.value = this.bloom.enabled ? 1 : 0; if (this.bloom.enabled) f.tGlow.value = this.glow(this.frame.texture);
    this.final.render(r, this.flat, this.frame); if (show) this.sharp.render(r, null, this.flat);
  }
  /** Bloom, kept apart from the scene: adding it back into the smoothed picture would smooth the whole picture a second time. */
  glow(src) {
    const b = this.bloom, r = this.renderer, q = b._fsQuad, auto = r.autoClear, draw = (m, to) => { q.material = m; r.setRenderTarget(to); r.clear(); q.render(r); }; r.autoClear = false;
    b.highPassUniforms.tDiffuse.value = src; b.highPassUniforms.luminosityThreshold.value = b.threshold; draw(b.materialHighPassFilter, b.renderTargetBright); let from = b.renderTargetBright;
    for (let i = 0; i < b.nMips; i++) { const m = b.separableBlurMaterials[i], u = m.uniforms, X = b.renderTargetsHorizontal[i], Y = b.renderTargetsVertical[i]; u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, X); u.colorTexture.value = X.texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, Y); from = Y; }
    const u = b.compositeMaterial.uniforms; u.bloomStrength.value = b.strength; u.bloomRadius.value = b.radius; u.bloomTintColors.value = b.bloomTintColors; draw(b.compositeMaterial, b.renderTargetsHorizontal[0]); r.autoClear = auto; return b.renderTargetsHorizontal[0].texture;
  }
  start() {
    let last = performance.now(), acc = 0, n = 0; const loop = (now) => { this.raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
      const raw = now - last; last = now; const dt = Math.min(.05, raw / 1000); this.onframe?.(dt); this.render(dt); this.frames++;
      if (raw < 200) { acc += raw; n++; } if (n === 45) { this.ms = acc / n; acc = n = 0; this.govern(); } };
    this.raf = requestAnimationFrame(loop);
  }
  /** Gives up edge samples, then resolution, when the machine struggles. Climbs back when there is room, but never retries a step that failed twice. */
  govern() {
    if (this.locked) return; const i = this.rung, fails = (this.fails ??= {}); let to = i;
    if (this.ms > 24 && i < LADDER.length - 1 && LADDER[i + 1][1] >= this.floor) { fails[i] = (fails[i] || 0) + 1; to = i + (this.ms > 40 ? 2 : 1); this.easy = 0; while (to > i + 1 && (!LADDER[to] || LADDER[to][1] < this.floor)) to--; }
    else if (this.ms < 17.5) { if (i && ++this.easy > 4 && (fails[i - 1] || 0) < 2) { to = i - 1; this.easy = 0; } } else this.easy = 0;
    if (to !== i) this.climb(to);
  }
  climb(rung) { this.rung = rung; [this.samples, this.scale] = LADDER[rung]; this.resize(); }
  easy = 0;
  stop() { cancelAnimationFrame(this.raf); }
}

/** Falling rain around the camera, entirely on the GPU. vel in m/s. light: GLSL `vec3 rainLight(vec3 p)`, so drops only show where a lamp reaches them. */
export function makeRain(shared, { count = 5000, box = [46, 26, 46], vel = [6, -19, 3], width = .0035, length = .45, alpha = .42, tint = [.72, .80, .85], seed = 3, light = '', uniforms = {} } = {}) {
  const g = new THREE.InstancedBufferGeometry(), r = rng(seed), a = new Float32Array(count * 4); for (let i = 0; i < a.length; i++) a[i] = r();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = count; const v3 = (v) => `vec3(${v.map((x) => (+x).toFixed(4)).join(',')})`;
  const u = { uVel: { value: new THREE.Vector3(...vel) }, uShift: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(g, shader(shared, { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...u, ...uniforms }, vertex: `attribute vec4 aR; uniform float acTime; uniform vec3 uVel,uShift; varying float vA; varying vec2 vU; varying vec3 vW; void main(){ vec3 box=${v3(box)}, vel=uVel*(.8+.4*aR.w); vec3 p=mod(aR.xyz*box+vel*acTime+uShift-cameraPosition,box)-box*.5+cameraPosition; vec3 d=normalize(vel); vec3 s=normalize(cross(d,p-cameraPosition)); float q=length(p-cameraPosition); p+=d*position.y*${length.toFixed(3)}*(.6+.8*aR.w)+s*position.x*max(${width.toFixed(4)},q*.00062); vU=position.xy; vA=smoothstep(1.,5.,q)*(.35+.65*fract(aR.w*7.3)); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragment: `varying float vA; varying vec2 vU; varying vec3 vW; ${light || 'vec3 rainLight(vec3 p){ return vec3(1.); }'} void main(){ float b=.30+1.1*pow(max(dot(normalize(vW-cameraPosition),acSun),0.),4.); gl_FragColor=vec4(${v3(tint)}*b*rainLight(vW),${alpha.toFixed(3)}*vA*(1.-vU.x*vU.x)*sin(clamp(vU.y,0.,1.)*3.1416)*c_air*acReal()); }` }));
  m.frustumCulled = false; m.userData.uniforms = u; return m;
}

/** Studio or street reflections without any HDR file: draw a few glowing cards, bake them. */
export function bakeEnv(renderer, cards, ground = [0, 0, 0]) {
  const s = new THREE.Scene(); s.background = new THREE.Color(...ground);
  for (const [x, y, z, w, h, r, g, b] of cards) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}
/** Skin a list of rings (arrays of Vector3 with equal length) into a smooth mesh. */
export function loft(rings, { closed = true, caps = false } = {}) {
  const m = rings[0].length, pos = [], idx = [], uv = []; rings.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(i / (rings.length - 1), j / m); }));
  const c = closed ? m : m - 1; for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < c; j++) { const a = i * m + j, b = i * m + (j + 1) % m, d = a + m, e = b + m; idx.push(a, b, d, b, e, d); }
  if (caps) for (const [i, f] of [[0, 1], [rings.length - 1, 0]]) { const k = pos.length / 3, q = rings[i].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / m); const base = k; rings[i].forEach((p) => { pos.push(p.x, p.y, p.z); uv.push(0, 0); }); pos.push(q.x, q.y, q.z); uv.push(0, 0); for (let j = 0; j < m; j++) { const a = base + j, b = base + (j + 1) % m; f ? idx.push(b, a, base + m) : idx.push(a, b, base + m); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Signed-distance helpers for sculpt(): p is [x, y, z]. Negative is inside. */
export const sdf = {
  ball: (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r,
  egg: (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z), g = Math.hypot(x / r[0], y / r[1], z / r[2]); return g < 1e-6 ? -Math.min(...r) : k * (k - 1) / g; },
  limb: (p, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); },
  /** A smooth pipe through points [x, y, z, radius]: handles, spouts, tails, roots. Prepare it once with curve(). */
  curve: (pts, n = 8) => { const o = [], at = (i) => pts[clamp(i, 0, pts.length - 1)]; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; o.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } o.push(at(pts.length - 1)); return o; },
  path: (p, c) => { let d = 1e9; for (let i = 0; i < c.length - 1; i++) d = Math.min(d, sdf.limb(p, c[i], c[i + 1], c[i][3], c[i + 1][3])); return d; },
  join: (a, b, k = .05) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
  carve: (a, b, k = .02) => { const h = Math.max(k - Math.abs(a + b), 0) / k; return Math.max(a, -b) + h * h * k * .25; },
};
/** Model like a sculptor: give a distance function, get one smooth skin (surface nets). min, max: bounds. cell: detail in metres. */
export function sculpt(f, min, max, cell = .012) {
  const n = min.map((m, i) => Math.ceil((max[i] - m) / cell) + 1), [X, Y, Z] = n, V = new Float32Array(X * Y * Z).fill(1), id = (x, y, z) => x + X * (y + Y * z), B = 6, diag = B * cell * .87 * 1.25, p = [0, 0, 0];
  for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) { p[0] = min[0] + (i + B / 2) * cell; p[1] = min[1] + (j + B / 2) * cell; p[2] = min[2] + (k + B / 2) * cell; const d = f(p), far = Math.abs(d) > diag; for (let z = k; z < Math.min(k + B, Z); z++) for (let y = j; y < Math.min(j + B, Y); y++) for (let x = i; x < Math.min(i + B, X); x++) { if (far) V[id(x, y, z)] = d; else { p[0] = min[0] + x * cell; p[1] = min[1] + y * cell; p[2] = min[2] + z * cell; V[id(x, y, z)] = f(p); } } }
  const at = new Int32Array(X * Y * Z).fill(-1), P = [], T = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Float32Array(8);
  for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) { let m = 0; for (let q = 0; q < 8; q++) { c[q] = V[id(x + (q & 1), y + (q >> 1 & 1), z + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (!m || m === 255) continue; let a = 0, b = 0, d = 0, w = 0; for (const [s, e] of E) { if ((m >> s & 1) === (m >> e & 1)) continue; const t = c[s] / (c[s] - c[e]); a += lerp(s & 1, e & 1, t); b += lerp(s >> 1 & 1, e >> 1 & 1, t); d += lerp(s >> 2, e >> 2, t); w++; } at[id(x, y, z)] = P.length / 3; P.push(min[0] + (x + a / w) * cell, min[1] + (y + b / w) * cell, min[2] + (z + d / w) * cell); }
  const st = [1, X, X * Y]; for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const o = id(x, y, z), s = V[o] < 0; for (let a = 0; a < 3; a++) { if ((V[o + st[a]] < 0) === s) continue; const u = st[(a + 1) % 3], v = st[(a + 2) % 3], q = [at[o], at[o - u], at[o - u - v], at[o - v]]; if (q.some((i) => i < 0)) continue; s ? T.push(q[0], q[1], q[2], q[0], q[2], q[3]) : T.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(T); g.computeVertexNormals(); return g;
}
/** Tube between two points, for rails, ropes, masts. */
export function rod(a, b, r = .02, r2 = r, seg = 8) { a = new THREE.Vector3(...a); b = new THREE.Vector3(...b); const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); const m = a.add(b).multiplyScalar(.5); g.translate(m.x, m.y, m.z); return g; }
export { THREE };
