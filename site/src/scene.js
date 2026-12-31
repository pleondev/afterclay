/* The forest as a picture with depth. The live scene (2.6 million triangles) is photographed once per layer, with its depth;
   this file moves a camera inside those photographs and lets each change travel through the wood.
   One rectangle, two textures at a time: it holds full speed on a phone.                                                       */
const VS = 'attribute vec2 p; varying vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }';
const FS = `precision highp float; varying vec2 u; uniform sampler2D A,B,D; uniform vec2 uCover,uPan,uRes,uCam; uniform float uDolly,uZoom,uT,uK,uWind,uLens,uAir,uGrain,uAsp; uniform int uKind; 
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float zAt(vec2 q){ return 2.*pow(30.,texture2D(D,q).b); }   // b: smoothed depth, so nothing tears when the camera moves
void main(){
  vec2 s=(u-.5)*uCover/uZoom+.5+uPan, q=s; const vec2 vp=vec2(.52,.55);
  for(int i=0;i<5;i++){ float z=zAt(q); q=vp+(s-vp)*(1.-uDolly/z)+uCam*(1./z-.145); }
  float z=zAt(q); vec2 g=texture2D(D,q).gb;
  vec2 w=vec2(sin(uT*1.15+q.x*21.+q.y*9.)+.5*sin(uT*2.7+q.x*57.),.6*sin(uT*1.4+q.x*33.+q.y*17.)); q+=w*g.x*uWind*.0011/(.35+z*.09);
  q=clamp(q,.001,.999); vec2 t=vec2(q.x,1.-q.y); vec3 a=texture2D(A,t).rgb, c=a; float left=1.;
  if(uK>0.){
    vec2 o=(q-vec2(.565,.44))*vec2(uAsp,1.); float d=length(o), f, soft=.30;                 // every change is one wide, soft wave: no edge, no seam
    if(uKind==0) f=1.-length((u-.5)*vec2(1.,uRes.y/uRes.x))*1.75;          // lens: the iris closes from the corners
    else if(uKind==1){ f=1.-texture2D(D,q).b; soft=.42; }                  // air: the mist withdraws from the far trees towards us
    else if(uKind==2) f=d/1.15;                                             // reflection: dries outwards from the fox
    else if(uKind==3) f=1.-u.x*.86-u.y*.14;                                 // light: one long shadow crosses the wood
    else if(uKind==4){ f=1.-u.y; soft=.20; }                                // matter: the colour runs down to the ground
    else { f=1.-d/1.15; soft=.24; }                                         // form: the wood goes first, the fox last
    float m=smoothstep(-soft,soft,mix(-soft,1.+soft,uK)-f); c=mix(a,texture2D(B,t).rgb,m); if(uKind==0) left=1.-m;
  }
  float mist=n2(vec2(q.x*3.2-uT*.045,q.y*2.4+uT*.012))*.6+n2(vec2(q.x*7.-uT*.08,q.y*5.))*.4; c+=vec3(.62,.60,.50)*(mist-.48)*.20*smoothstep(3.,22.,z)*uAir*(uKind==1&&uK>0.?1.-uK:1.);
  vec2 e=u-.5; float L=uLens*left; c*=1.-L*.44*smoothstep(.10,.62,dot(e,e)*1.25); c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*(.012+.024*L); gl_FragColor=vec4(c,1.); }`;
const PV = `attribute vec4 a; uniform float uT; uniform vec2 uRes,uCam; varying float v; void main(){ vec3 p=fract(a.xyz+vec3(uT*.006*(.4+a.w),uT*.004*(a.w-.35),0.)); float z=.6+a.z*2.4; vec2 q=(p.xy*2.-1.)*1.15-uCam*(9./z); float r=(1.2+3.2*a.w*a.w)/z; gl_Position=vec4(q,0.,1.); gl_PointSize=max(1.5,r*uRes.y*.0021); v=(.10+.55*fract(a.w*17.))*(.5+.5*sin(uT*.8+a.x*40.))*smoothstep(1.15,.5,abs(q.x)); }`;
const PF = 'precision mediump float; varying float v; uniform float uA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.96,.84)*v*uA*pow(max(1.-d,0.),1.6),0.); }';
export const STATES = [0, 1, 1, 3, 4, 5, 6, 7], KIND = [0, -1, 1, 2, 3, 4, 5];   // KIND -1: motion, nothing changes but the wind

export class Wood {
  constructor(canvas, base, { still = false } = {}) {
    const gl = (this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance', depth: false })); if (!gl) throw new Error('no WebGL'); this.canvas = canvas; this.base = base; this.still = still; this.tex = new Map(); this.time = 4; this.px = this.py = this.sx = this.sy = 0; this.q = 1; this.jobs = [];
    const link = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; U[k] = gl.getUniformLocation(p, k); } return { p, U }; };
    this.main = link(VS, FS); this.dust = link(PV, PF); const buf = (d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    this.tri = buf(new Float32Array([-1, -1, 3, -1, -1, 3])); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); this.n = 90; this.pts = buf(new Float32Array(this.n * 4).map(r));
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.dead = true; canvas.dispatchEvent(new Event('gone')); });
  }
  get tall() { return this.w / this.h < 1; }
  /** Pictures are decoded away from the page, then sent to the card one per frame. */
  async load(k) {
    if (this.tex.has(k)) return this.tex.get(k); this.tex.set(k, null); const r = await fetch(`${this.base}wood/${k}.webp`); if (!r.ok) throw new Error(k); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    return new Promise((ok) => this.jobs.push(() => { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); for (const [a, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, v); t.w = b.width; t.h = b.height; b.close(); this.tex.set(k, t); ok(t); }));
  }
  key(i, dark = this.dark) { const s = STATES[i]; return `${this.set}-${s > 4 && dark ? 'dark' : 'light'}-${s}`; }
  async open(meta) { this.meta = meta; this.resize(); this.set = this.tall ? 't' : 'w'; let ok = false; const turn = () => { this.pump(); if (!ok) requestAnimationFrame(turn); }; turn(); try { await Promise.all([this.load(this.set + '-depth'), this.load(this.key(0))]); } finally { ok = true; } }
  async rest() { for (const i of [1, 3, 4, 5, 6, 7]) await this.load(this.key(i)).catch(() => {}); }
  theme(dark) { this.dark = dark; if (this.set) for (const i of [5, 6, 7]) this.load(this.key(i)).catch(() => {}); }
  pump() { this.jobs.shift()?.(); }
  resize() { const c = this.canvas; this.w = c.clientWidth || innerWidth; this.h = c.clientHeight || innerHeight; const d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.9e6 / (this.w * this.h))) * this.q, W = Math.round(this.w * d), H = Math.round(this.h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } if (this.set && this.set !== (this.tall ? 't' : 'w')) { this.set = this.tall ? 't' : 'w'; this.load(this.set + '-depth'); this.load(this.key(0)); this.rest(); } }
  /** level 0 (real) to 7 (drawing). view: { x, y pan, zoom, dolly } */
  draw(dt, level, view) {
    this.pump(); const gl = this.gl, D = this.tex.get(this.set + '-depth'); if (!D || this.dead) return false; let i = Math.min(6, Math.floor(level)), k = level - i; let a = this.tex.get(this.key(i)), b = this.tex.get(this.key(i + 1));
    if (!a) { for (let j = i; j >= 0 && !a; j--) a = this.tex.get(this.key(j)); k = 0; } if (!a) return false; if (!b) { b = a; k = 0; }
    const kind = KIND[i], wind = this.still ? 0 : level < 1 ? 1 : level < 2 ? 1 - k : 0; if (!this.still) this.time += dt * (.06 + .94 * wind); const e = 1 - Math.exp(-dt * 4); this.sx += (this.px - this.sx) * e; this.sy += (this.py - this.sy) * e;
    const m = this.meta[this.set], ia = a.w / a.h, sa = this.w / this.h, cover = sa > ia ? [1, ia / sa] : [sa / ia, 1], idle = this.still ? 0 : 1, cam = [(-this.sx * .075 + Math.sin(this.time * .23) * .020 * idle) * (this.tall ? .5 : 1), -this.sy * .035 + Math.sin(this.time * .31) * .008 * idle];
    const room = [(1 - cover[0] / view.zoom) / 2 - .012, (1 - cover[1] / view.zoom) / 2 - .006], pan = [Math.max(-room[0], Math.min(room[0], view.x)), Math.max(-room[1], Math.min(room[1], view.y))];
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.BLEND); const { p, U } = this.main; gl.useProgram(p); [a, b, D].forEach((t, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.D, 2);
    gl.uniform2f(U.uCover, ...cover); gl.uniform2f(U.uPan, ...pan); gl.uniform2f(U.uRes, this.canvas.width, this.canvas.height); gl.uniform2f(U.uCam, ...cam); gl.uniform1f(U.uDolly, view.dolly); gl.uniform1f(U.uZoom, view.zoom); gl.uniform1f(U.uT, this.time % 600); gl.uniform1f(U.uK, kind < 0 ? 0 : k); gl.uniform1i(U.uKind, Math.max(kind, 0)); gl.uniform1f(U.uWind, wind); gl.uniform1f(U.uLens, level < 1 ? 1 : 0); gl.uniform1f(U.uAir, level < 3 ? 1 : 0);
    gl.uniform1f(U.uAsp, m.aspect);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const da = level < 2 ? 1 : level < 3 ? 1 - k : 0; if (da > 0 && !this.still) { const { p, U } = this.dust; gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1f(U.uT, this.time % 600); gl.uniform2f(U.uRes, this.canvas.width, this.canvas.height); gl.uniform2f(U.uCam, ...cam); gl.uniform1f(U.uA, da * .55); gl.bindBuffer(gl.ARRAY_BUFFER, this.pts); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, this.n); } return true;
  }
}
