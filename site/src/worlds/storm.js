// Storm: a trawler in a heavy swell, lit from behind. Every wave, bolt and cloud is code.
import { THREE, coat, shader, skyDome, loft, rod, rng, lerp, bakeEnv, makeRain } from '../../../skills/afterclay/assets/kit/afterclay.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const R = rng(11), WAVES = [];
for (let i = 0; i < 15; i++) { const L = 74 * Math.pow(.79, i), a = 1.15 + (R() - .5) * (.9 + i * .11), A = L * .0112 * (.7 + R() * .6); WAVES.push({ dx: Math.cos(a), dz: Math.sin(a), k: 2 * Math.PI / L, A, w: Math.sqrt(9.81 * 2 * Math.PI / L) * .82, p: R() * 6.28 }); }
const Q = .80, f = (x) => x.toFixed(5);
const GEO = WAVES.map((w) => `{float ph=dot(vec2(${f(w.dx)},${f(w.dz)}),p)*${f(w.k)}-t*${f(w.w)}+${f(w.p)};float s=sin(ph),c=cos(ph);d.xz+=vec2(${f(w.dx)},${f(w.dz)})*${f(Q * w.A)}*c;d.y+=${f(w.A)}*s;n.xz-=vec2(${f(w.dx)},${f(w.dz)})*${f(w.k * w.A)}*c;n.y-=${f(Q * w.k * w.A)}*s;}`).join('\n');
const S = []; for (let i = 0; i < 12; i++) { const L = 3.1 * Math.pow(.76, i), a = 1.15 + (R() - .5) * 2.4; S.push({ dx: Math.cos(a), dz: Math.sin(a), k: 2 * Math.PI / L, s: .075 + R() * .035, w: Math.sqrt(9.81 * 2 * Math.PI / L), p: R() * 6.28 }); }
const SMALL = S.map((w) => `{float k=${f(w.k)};float ph=dot(vec2(${f(w.dx)},${f(w.dz)}),q)*k-t*${f(w.w)}+${f(w.p)};n.xz-=vec2(${f(w.dx)},${f(w.dz)})*${f(w.s)}*cos(ph)*(1.-smoothstep(.15,.9,k*px));}`).join('\n');
/** Sea height at a world point (two steps undo the sideways push of the waves). */
export function seaHeight(x, z, t, amp = 1) { let px = x, pz = z, y = 0; for (let it = 0; it < 3; it++) { let ox = 0, oz = 0; y = 0; for (const w of WAVES) { const ph = (w.dx * px + w.dz * pz) * w.k - t * w.w + w.p, c = Math.cos(ph) * Q * w.A * amp; ox += w.dx * c; oz += w.dz * c; y += w.A * Math.sin(ph) * amp; } px = x - ox; pz = z - oz; } return y; }

const SKY = /* glsl */`vec3 sky(vec3 d){ float h=max(d.y,0.)+.13; vec2 q=d.xz/h; vec3 w=vec3(q*.55+vec2(acTime*.012,0.),acTime*.01); float n=acFbm(w+1.6*acFbm(w*.6+4.)); float c=smoothstep(.38,.72,n);
  float s=max(dot(d,acSun),0.); vec3 b=mix(vec3(.155,.20,.225),vec3(.014,.020,.026),c); b*=.55+.6*exp(-max(d.y,0.)*3.);
  b+=vec3(1.,.90,.74)*(pow(s,7.)*.11+pow(s,60.)*.75*(1.1-c))*(1.1-.75*c); return b; }`;

const SEA_V = /* glsl */`uniform float acTime,c_form,c_motion; uniform float uAmp; varying vec3 vW,vN; varying vec2 vQ; varying float vC;
void main(){ vec2 p=position.xz+cameraPosition.xz; float t=acTime; vec3 d=vec3(0.),n=vec3(0.,1.,0.); ${GEO}
  float r=length(position.xz), fa=(1.-smoothstep(500.,1500.,r))*uAmp; d*=fa; n.xz*=fa; vC=1.-n.y; n.y=mix(1.,n.y,fa); vQ=p; vN=n; vW=vec3(p.x,0.,p.y)+d; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const SEA_F = /* glsl */`varying vec3 vW,vN; varying vec2 vQ; varying float vC; uniform vec4 uBoat; uniform vec2 uHead; ${SKY}
void main(){ vec3 v=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); float px=dist*.0016/max(.12,v.y+.12); vec2 q=vQ; float t=acTime; vec3 n=normalize(vN),geo=n; float ad=c_matter;
  { vec3 k=n; n=vec3(n.x,n.y,n.z); vec3 nn=n; ${SMALL.replaceAll('n.xz', 'nn.xz')} float e=.08,g=1.-smoothstep(10.,80.,dist); vec3 z=vec3(q*3.1,t*.7); float a=acNoise(z),b=acNoise(z+vec3(e*3.,0.,0.)),c=acNoise(z+vec3(0.,e*3.,0.)); nn.xz-=vec2(b-a,c-a)*1.1*g; n=normalize(mix(k,nn,ad)); }
  if(dot(n,v)<.02) n=normalize(n+v*(.02-dot(n,v)));
  float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); r.y=abs(r.y)+.015; r=normalize(r); vec3 refl=sky(r);
  float rough=mix(.0009,.02,smoothstep(20.,400.,dist)); vec3 h=normalize(v+acSun); float nh=max(dot(n,h),0.); float al=.010+rough*.6; float gg=al/(3.1416*pow(nh*nh*(al-1.)+1.,2.)); vec3 spec=vec3(1.,.90,.74)*min(gg*.035,7.)*c_light;
  float crest=smoothstep(.2,2.4,vW.y); float back=pow(max(dot(-v,normalize(vec3(acSun.x,.0,acSun.z))),0.),3.);
  vec3 deep=vec3(.0035,.012,.0155), body=deep+vec3(.006,.050,.046)*crest*(.10+back*.9)*max(0.,1.-geo.y*.6);
  vec2 rel=vW.xz-uBoat.xy; float bx=dot(rel,uHead),bz=dot(rel,vec2(-uHead.y,uHead.x)); float hull=1.-smoothstep(.78,1.42,length(vec2(bx/7.9,bz/2.9))); float wake=smoothstep(3.,9.,-bx)*(1.-smoothstep(14.,46.,-bx))*(1.-smoothstep(1.2,3.8+max(0.,-bx)*.05,abs(bz)));
  float lace=acFbm(vec3(q*.62,t*.10)), fine=acFbm(vec3(q*2.7+lace*3.,t*.22)); float foam=smoothstep(.20,.52,vC+.34*(lace-.5)*2.)*.95+max(hull*.95,wake*.62); foam=smoothstep(.40,1.0,foam+(fine-.5)*2.1)*(.55+.45*smoothstep(.3,.6,acFbm(vec3(q*9.,t*.3)))); foam=clamp(foam+smoothstep(.55,.62,fine)*smoothstep(.12,.32,vC)*.25,0.,1.)*c_matter;
  vec3 real=mix(mix(vec3(.05,.06,.065),body,c_light),refl,fr*mix(.25,1.,c_reflection))+spec*c_reflection; float nl=max(dot(n,normalize(vec3(acSun.x,.35,acSun.z))),0.);
  real=mix(real,vec3(.34,.39,.40)*(.32+.9*nl)*mix(.6,1.,c_light),foam);
  vec3 lamp=vec3(1.,.55,.22)*uBoat.w*exp(-pow(length(rel-uHead*1.)/6.5,2.))*.10*(.4+fr*2.); real+=lamp*c_light;
  real=mix(vec3(.10,.105,.108)*(.5+.6*nl),real,.15+.85*c_matter); gl_FragColor=vec4(acFinish(real,geo,vW),1.); }`;

export function trawler(shared) {
  const g = new THREE.Group(), beam = (s) => 2.35 * (1 - Math.max(0, (s - .5) / .5) ** 2.4) * (1 - .22 * Math.max(0, (.2 - s) / .2) ** 2) + .03, sheer = (s) => 1.35 + 1.75 * Math.max(0, (s - .4) / .6) ** 1.9 + .25 * Math.max(0, (.3 - s) / .3) ** 2;
  const pt = (s, v, z) => V(-7 + 13 * s + 1.7 * v * s ** 7, -1.3 + (sheer(s) + 1.3) * v, z * beam(s) * v ** (.42 + .75 * s ** 3)), rings = [];
  for (let i = 0; i <= 60; i++) { const r = []; for (let j = 0; j <= 16; j++) r.push(pt(i / 60, 1 - j / 16, 1)); for (let j = 1; j <= 16; j++) r.push(pt(i / 60, j / 16, -1)); rings.push(r); }
  const rust = `float st=acFbm(vec3(P.x*2.6,P.y*.5,P.z*2.6)), fi=acFbm(P*9.);`;
  const hull = coat(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: .5, clearcoatRoughness: .2, side: THREE.DoubleSide }), shared, { matter: `${rust} vec3 c=P.y>.22?vec3(.40,.040,.022):vec3(.012); if(P.y>.12&&P.y<.24)c=vec3(.6,.57,.5); c=mix(c,vec3(.03,.012,.008),fi*.55); float k=smoothstep(.50,.63,st); diffuseColor.rgb=mix(c,vec3(.12,.035,.012),k*.85); roughnessFactor=.22+k*.5; acH=st*.05+fi*.012;` });
  const mk = (c, o = {}) => coat(new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide, ...o }), shared, { matter: `${rust} float k=smoothstep(.52,.66,st)*${(o.userData?.rust ?? .7).toFixed(2)}; diffuseColor.rgb=mix(vec3(${c})*(1.-fi*.45),vec3(.11,.035,.012),k); roughnessFactor=.35+.4*k+fi*.2; acH=fi*.012;` });
  const mats = { hull, white: mk('.55,.52,.45'), dark: mk('.03,.032,.035', { metalness: .4 }), wood: mk('.12,.075,.04', { userData: { rust: .1 } }), org: mk('.62,.11,.02', { userData: { rust: .2 } }), rub: mk('.014,.014,.015', { roughness: .8, userData: { rust: 0 } }) };
  mats.win = coat(new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xff7a22, emissiveIntensity: 1, roughness: .1 }), shared, { matter: `totalAc=.0;`, pars: 'float totalAc;' }); mats.win.emissiveIntensity = 1.5;
  const lampM = (c, i) => coat(new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: i }), shared), L = { w: lampM(0xffb070, 14), r: lampM(0xff1008, 9), g: lampM(0x08ff50, 7) };
  const bag = {}, add = (m, geo) => { geo = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k); (bag[m] ??= []).push(geo); }, bx = (m, w, h, d, x, y, z, ry = 0) => add(m, new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z)), r = (m, a, b, q = .02, q2 = q, s = 8) => add(m, rod(a, b, q, q2, s));
  add('hull', loft(rings, { closed: false }));
  const deck = [[], []]; for (let i = 0; i <= 40; i++) { const s = i / 40, p = pt(s, .8, 1); deck[0].push(V(p.x, sheer(s) - .62, p.z)); deck[1].push(V(p.x, sheer(s) - .62, -p.z)); } add('wood', loft(deck, { closed: false }));
  const tr = []; for (let j = 0; j <= 8; j++) tr.push([pt(0, j / 8, 1), pt(0, j / 8, -1)]); add('hull', loft(tr, { closed: false }));
  for (const z of [-1, 1]) {
    for (let i = 0; i < 60; i += 2) { const a = pt(i / 60, 1, z).toArray(), b = pt((i + 2) / 60, 1, z).toArray(); r('wood', a, b, .07, .07, 6); r('dark', pt(i / 60, .74, z).toArray(), pt((i + 2) / 60, .74, z).toArray(), .06, .06, 6); }
    for (const s of [.16, .3, .44, .58, .7]) { const p = pt(s, .7, z); add('rub', new THREE.TorusGeometry(.33, .13, 8, 20).translate(p.x, p.y, p.z + z * .12)); }
    let pr = null; for (let i = 0; i < 9; i++) { const p = pt(.66 + .34 * i / 8, 1, z), t = p.clone().add(V(0, .75, 0)); r('dark', p.toArray(), t.toArray(), .022, .022, 6); if (pr) { r('dark', pr.toArray(), t.toArray(), .02, .02, 6); r('dark', [pr.x, pr.y - .36, pr.z], [t.x, t.y - .36, t.z], .014, .014, 5); } pr = t; }
  }
  const cx = -2.6; bx('white', 4.6, 1.5, 3, cx - .3, 1.45, 0); bx('white', 2.7, 1.75, 2.6, cx + .4, 3, 0); bx('dark', 3.3, .13, 3.05, cx + .45, 3.94, 0);
  for (const z of [-.84, 0, .84]) { bx('dark', .06, .84, .76, cx + 1.76, 3.2, z); bx('win', .06, .68, .62, cx + 1.785, 3.2, z); }
  for (const s of [-1, 1]) { for (const x of [-.35, .55, 1.3]) { bx('dark', .68, .8, .06, cx + x, 3.2, s * 1.31); bx('win', .55, .64, .06, cx + x, 3.2, s * 1.335); } for (const x of [-1.7, -.7, .4]) { add('dark', new THREE.TorusGeometry(.2, .04, 8, 20).translate(cx + x, 1.6, s * 1.52)); add('win', new THREE.CylinderGeometry(.18, .18, .04, 20).rotateX(Math.PI / 2).translate(cx + x, 1.6, s * 1.51)); } add('org', new THREE.TorusGeometry(.3, .08, 8, 24).translate(cx - .85, 3.05, s * 1.37)); r('dark', [cx - 1, 4.3, s * 1.45], [cx + 1.9, 4.3, s * 1.45]); for (const x of [-1, 0, 1, 1.9]) r('dark', [cx + x, 3.95, s * 1.45], [cx + x, 4.3, s * 1.45], .018); }
  r('dark', [cx - 1.6, 2.1, .5], [cx - 1.7, 4.4, .5], .24, .24, 18); const M = [cx + .1, 7.9, 0], F = [2, 5.9, 0], B = pt(1, 1, 1).toArray();
  r('white', [cx + .1, 3.9, 0], M, .09, .05); r('dark', [cx + .1, 6.6, -1.1], [cx + .1, 6.6, 1.1], .035); bx('white', .18, .13, 1.5, cx + .35, 5.7, 0, .7); r('org', [2, .7, 0], F, .1, .07); r('org', [2, 2.3, 0], [-.4, 4.7, .5], .06); r('org', [2, 2.5, 0], [4.6, 4.8, -.4], .06);
  for (const [a, b] of [[M, B], [F, B], [M, F], [M, [-6.8, 1.6, 1.4]], [M, [-6.8, 1.6, -1.4]], [F, pt(.62, 1, 1).toArray()], [F, pt(.62, 1, -1).toArray()], [F, [-.4, 4.7, .5]], [F, [4.6, 4.8, -.4]]]) r('dark', a, b, .016, .016, 5);
  for (const [z, l] of [[-.8, 2], [.6, 1.5], [.2, 2.5]]) r('white', [cx - .6, 3.95, z], [cx - .75, 3.95 + l, z], .015, .006, 5); r('dark', [.6, 1.2, -.8], [.6, 1.2, .8], .32, .32, 18); for (const z of [-.85, 0, .85]) r('dark', [.6, 1.2, z - .03], [.6, 1.2, z + .03], .46, .46, 22);
  bx('org', .7, .32, .5, 2.4, .98, -1.1, .06); bx('white', .7, .32, .5, 3.1, .98, -1.1, -.05); bx('org', .7, .32, .5, 2.7, 1.31, -1.1, .1);
  for (const [k, a] of Object.entries(bag)) { const m = new THREE.Mesh(mergeGeometries(a), mats[k]); g.add(m); }
  for (const [m, x, y, z, q] of [[L.w, M[0], 8, 0, .09], [L.r, cx + 1.7, 4.35, -1.45, .07], [L.g, cx + 1.7, 4.35, 1.45, .07], [L.w, cx + 1.95, 4.12, 0, .08]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(q, 12, 8), m); s.position.set(x, y, z); g.add(s); }
  return g;
}

export function createStorm(stage) {
  const sh = stage.shared, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .2, 4000), SUN = V(-.10, .20, -1).normalize();
  scene.add(skyDome(sh, SKY)); const uBoat = { value: new THREE.Vector4(0, 0, 0, 1) }, uHead = { value: new THREE.Vector2(1, 0) }, uAmp = { value: 1 };
  const nr = 300, ns = 300, pos = new Float32Array(nr * (ns + 1) * 3), idx = []; for (let i = 0; i < nr; i++) for (let j = 0; j <= ns; j++) { const r = .4 * Math.pow(6500, i / (nr - 1)), a = j / ns * Math.PI * 2, o = (i * (ns + 1) + j) * 3; pos[o] = Math.cos(a) * r; pos[o + 2] = Math.sin(a) * r; if (i < nr - 1 && j < ns) { const k = i * (ns + 1) + j; idx.push(k, k + 1, k + ns + 1, k + 1, k + ns + 2, k + ns + 1); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setIndex(idx); const sea = new THREE.Mesh(sg, shader(sh, { vertex: SEA_V, fragment: SEA_F, uniforms: { uBoat, uHead, uAmp }, side: THREE.DoubleSide })); sea.frustumCulled = false; scene.add(sea);
  const boat = trawler(sh); scene.add(boat); scene.environment = bakeEnv(stage.renderer, [[0, 6, -20, 26, 9, 2.4, 2.2, 1.9], [0, 20, 0, 40, 40, .16, .21, .24], [-18, 5, 8, 14, 10, .20, .27, .33]], [.02, .028, .034]);
  const hemi = new THREE.HemisphereLight(0x9db4c4, 0x0a1012, .5), key = new THREE.DirectionalLight(0xffe9cc, 3), fill = new THREE.DirectionalLight(0x9fc4ff, .55); key.position.copy(SUN); fill.position.set(-.5, .6, .8); scene.add(hemi, key, fill);
  // lighthouse and rocks
  const rock = coat(new THREE.MeshStandardMaterial({ roughness: .7 }), sh, { matter: `float a=acFbm(W*vec3(.35,.8,.35)),b=acFbm(W*1.7); diffuseColor.rgb=mix(vec3(.008,.009,.010),vec3(.07,.068,.062),a*b*2.4); roughnessFactor=.25+.5*smoothstep(1.,9.,W.y); acH=a*1.4+b*.3;` });
  const R2 = rng(5), nz = (p, s) => Math.sin(p.x * s + 1.3) * Math.cos(p.y * s * 1.2 + 4) * Math.sin(p.z * s * .9 + 2.2), hill = (x, y, z, a, b, c, seed) => { const g = new THREE.IcosahedronGeometry(1, 40), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const o = v.clone().addScalar(seed); let k = 1 + .34 * nz(o, 2.3) + .20 * Math.abs(nz(o, 5.1)) * 2 + .11 * nz(o, 11) + .07 * Math.abs(nz(o, 23)); p.setXYZ(i, v.x * a * k, v.y * b * k, v.z * c * k); } g.computeVertexNormals(); const m = new THREE.Mesh(g, rock); m.position.set(x, y, z); scene.add(m); };
  hill(25, -2, -98, 15, 9, 12, 3.1); hill(48, -3, -108, 13, 6.5, 10, 8.7); hill(7, -2.5, -92, 4.5, 4.4, 4, 5.2); hill(-50, -3, -150, 16, 22, 14, 11.3);
  const tower = new THREE.Group(), white = coat(new THREE.MeshStandardMaterial({ roughness: .7 }), sh, { matter: `float s=acFbm(vec3(P.x*2.,P.y*.3,P.z*2.)); bool red=(P.y>4.5&&P.y<7.5)||(P.y>11.&&P.y<14.); diffuseColor.rgb=mix(red?vec3(.42,.05,.03):vec3(.6,.58,.52),vec3(.12,.08,.05),smoothstep(.5,.75,s)*.6);` }), dk = coat(new THREE.MeshStandardMaterial({ color: 0x0a0b0c, roughness: .5 }), sh);
  const lt = (g, m, y) => { const o = new THREE.Mesh(g, m); o.position.y = y; tower.add(o); return o; }; lt(new THREE.CylinderGeometry(1.7, 2.5, 17, 40).translate(0, 8.5, 0), white, 0); lt(new THREE.CylinderGeometry(2.5, 2.5, .35, 40), dk, 17.2); lt(new THREE.ConeGeometry(1.75, 1.6, 32), dk, 20.3); lt(new THREE.CylinderGeometry(.6, .6, 1.9, 20), coat(new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffc27a, emissiveIntensity: 16 }), sh), 18.4); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; tower.add(new THREE.Mesh(rod([Math.cos(a) * 1.35, 17.3, Math.sin(a) * 1.35], [Math.cos(a) * 1.35, 19.6, Math.sin(a) * 1.35], .06), dk), new THREE.Mesh(rod([Math.cos(a) * 2.4, 17.3, Math.sin(a) * 2.4], [Math.cos(a) * 2.4, 18.3, Math.sin(a) * 2.4], .04), dk)); } tower.position.set(24, 6.5, -98); scene.add(tower);
  const beamG = new THREE.CylinderGeometry(5.5, .5, 130, 40, 1, true).translate(0, 65, 0).rotateZ(-Math.PI / 2), beam = new THREE.Mesh(beamG, shader(sh, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertex: 'varying vec3 vP,vW,vNn; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vNn=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }', fragment: 'varying vec3 vP,vW,vNn; void main(){ float e=pow(abs(dot(normalize(vNn),normalize(cameraPosition-vW))),2.2); float a=e*exp(-vP.x*.028)*.42*c_air*c_light*acReal(); gl_FragColor=vec4(vec3(1.,.80,.55)*a,a); }' })); beam.position.set(24, 24.9, -98); beam.frustumCulled = false; scene.add(beam);
  // rain, then spray thrown by the bow: both live on the GPU
  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); 
  scene.add(makeRain(sh, { count: 9000, alpha: .34, width: .0016, length: .6 }));
  const NS = 3600, sp = quad.clone(), aS = new Float32Array(NS * 4); for (let i = 0; i < NS * 4; i++) aS[i] = R2(); sp.setAttribute('aR', new THREE.InstancedBufferAttribute(aS, 4)); sp.instanceCount = NS; const uBow = { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, -99, 0, 0)) };
  const spray = new THREE.Mesh(sp, shader(sh, { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uBow, uHead }, vertex: `attribute vec4 aR; uniform float acTime; uniform vec4 uBow[24]; uniform vec2 uHead; varying float vA; varying vec3 vW; varying vec2 vU; void main(){ float P=2.4, ph=acTime/P+aR.x, born=(floor(ph)-aR.x)*P, age=acTime-born; int i=int(clamp(age/.1,0.,23.)); vec4 b=uBow[i]; float pw=b.w; vec2 hd=uHead, sd=vec2(-hd.y,hd.x)*(aR.y>.5?1.:-1.); float q=fract(aR.y*2.), z=pow(aR.z,1.6);
    vec3 v0=vec3(sd.x,0.,sd.y)*(1.+5.*z)+vec3(hd.x,0.,hd.y)*(q*3.)+vec3(0.,1.4+(1.5+3.4*pw)*aR.w,0.); vec3 p=b.xyz-vec3(hd.x,0.,hd.y)*q*2.2+vec3(sd.x,0.,sd.y)*(.25+q*.8)+v0*age+vec3(1.4,-4.4*.8,.6)*age*age; vec3 vel=v0+vec3(2.8,-7.,1.2)*age; float sz=(.012+.045*z*z)*(1.+age*.8); vec3 d=normalize(vel),s=normalize(cross(d,p-cameraPosition)); p+=d*(position.y-.5)*(sz*2.+length(vel)*.014)+s*position.x*sz; vU=vec2(position.x,position.y*2.-1.); vA=step(aR.w,pw*1.4)*(1.-smoothstep(.5,1.7,age))*smoothstep(0.,.08,age); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragment: `varying float vA; varying vec3 vW; varying vec2 vU; void main(){ float r=1.-smoothstep(.2,1.,length(vU)); float b=.35+1.3*pow(max(dot(normalize(vW-cameraPosition),acSun),0.),3.); gl_FragColor=vec4(vec3(.72,.82,.86)*b,r*vA*.62*c_air*acReal()); }` })); spray.frustumCulled = false; scene.add(spray);

  const HEAD = Math.PI * .5 - .60; let hy = 0, lastY = 0;
  const pose = (t, amp) => { const hx = Math.sin(HEAD), hz = Math.cos(HEAD), at = (u, v) => seaHeight(hx * u - hz * v, hz * u + hx * v, t, amp), a = at(5.5, 0), b = at(2.5, 0), c = at(-2.5, 0), d = at(-5.5, 0), l = at(0, 2), r = at(0, -2); return { y: (a + b + c + d) / 4 * .85 + (l + r) / 2 * .15 - .42, pitch: Math.atan2(a + b - c - d, 16) * .95, roll: Math.atan2(l - r, 4) * .5 + .03 * Math.sin(t * 2.1), bow: a, hx, hz }; };
  return {
    name: 'storm', scene, camera, fov: 36, look: { bloom: .42, threshold: .95, exposure: 1.55, tint: [.965, 1.0, 1.03] },
    apply(u) { u.acSun.value.copy(SUN); u.acDensity.value = .0066; u.acAir.value.setRGB(.066, .086, .097); u.acAirSun.value.setRGB(.12, .105, .085); },
    update(t, dt, c, p) {
      const amp = .35 + .65 * c.form; uAmp.value = amp; const o = pose(t - .12, amp); boat.position.set(0, o.y, 0); boat.rotation.set(0, 0, 0); boat.rotateY(HEAD - Math.PI / 2); boat.rotateZ(o.pitch); boat.rotateX(-o.roll); uHead.value.set(o.hx, o.hz); uBoat.value.set(0, 0, o.y, c.light);
      for (let i = 0; i < 24; i++) { const e = t - i * .1, q = pose(e, amp), q2 = pose(e - .06, amp), by = q.y + Math.sin(q.pitch) * 6.6, vy = (by - q2.y - Math.sin(q2.pitch) * 6.6) / .06; uBow.value[i].set(o.hx * 6.9, Math.max(q.bow, by) - .1, o.hz * 6.9, Math.max(0, Math.min(1.2, (-vy + .4) * .42))); }
      beam.rotation.y = 2.6 + t * .42; beam.rotation.z = -.03;
      const L = c.light; hemi.intensity = lerp(1.9, .42, L); key.intensity = 2.6 * L; fill.intensity = lerp(1.6, .55, L); scene.environmentIntensity = .15 + .75 * c.reflection;
      camera.position.set(-2.5 + p.sx * 1.6 + Math.sin(t * .11) * 1.2, 4.9 + p.sy * .6 + Math.sin(t * .7) * .22, 27); hy = lerp(hy, o.y, 1 - Math.exp(-dt * 2)); camera.up.set(Math.sin(t * .5) * .012, 1, 0); camera.lookAt(.6, 4.4 + hy * .3, 0);
    },
  };
}
