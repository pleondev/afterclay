// Starter world: one pebble on wet stone. Replace everything between the lines, keep the shape of the file.
import { THREE, coat, skyDome, sculpt, sdf, bakeEnv } from './afterclay.js';

export function createWorld(stage) {
  const sh = stage.shared, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .05, 200), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  // ---------------------------------------------------------------- 1 form
  const stone = (p) => sdf.carve(sdf.join(sdf.egg(p, [0, .16, 0], [.30, .17, .22]), sdf.egg(p, [.12, .19, .05], [.18, .15, .16]), .10), sdf.ball(p, [-.10, .44, .10], .16), .05);
  const pebble = add(sculpt(stone, [-.4, -.05, -.35], [.4, .42, .35], .008), coat(new THREE.MeshPhysicalMaterial({ roughness: .6 }), sh, {
    // -------------------------------------------------------------- 2 matter: colour, roughness and height all vary
    matter: `float a=acFbm(P*7.),b=acNoise(P*90.),v=smoothstep(.035,.0,abs(acFbm(P*3.1+4.)-.5)); diffuseColor.rgb=mix(vec3(.045,.050,.052),vec3(.20,.205,.20),a)*(.8+.4*b); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.53,.49),v*.8); roughnessFactor=.42+.4*a; acH=a*.006+b*.0006;` }));
  pebble.position.y = -.05;
  add(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), coat(new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .6, clearcoatRoughness: .12 }), sh, {
    matter: `float a=acFbm(vec3(P.xz*1.6,1.)),b=acFbm(vec3(P.xz*9.,4.)),wet=smoothstep(.44,.60,acFbm(vec3(P.xz*1.1,9.))); diffuseColor.rgb=vec3(.050,.048,.045)*(.5+b*1.3)*mix(1.,.5,wet); roughnessFactor=mix(.75,.10,wet); acH=(a*.02+b*.006)*(1.-wet*.85);` }));
  // ---------------------------------------------------------------- 3 light: one strong source, slightly behind, and a weak fill
  const sun = new THREE.SpotLight(0xffe2bd, 90, 0, .5, .7, 2); sun.position.set(-2.2, 2.6, -1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0003; sun.shadow.normalBias = .002; const fill = new THREE.HemisphereLight(0xb9ccd6, 0x2a2420, .35); scene.add(sun, sun.target, fill);
  // ---------------------------------------------------------------- 4 reflection: soft boxes only the reflections can see
  scene.environment = bakeEnv(stage.renderer, [[-4, 5, -3, 4, 3, 9, 7.6, 6], [5, 3, 2, 2, 5, 1.4, 1.8, 2.1]], [.02, .02, .02]);
  // ---------------------------------------------------------------- 5 air
  scene.add(skyDome(sh, 'vec3 sky(vec3 d){ return mix(vec3(.030,.034,.036),vec3(.008,.009,.010),smoothstep(-.1,.6,d.y)); }'));
  return {
    scene, camera, fov: 30, look: { bloom: .15, threshold: 1.2, exposure: 1.1, tint: [1, 1, 1] },                              // 7 lens
    apply(u) { u.acSun.value.copy(sun.position).normalize(); u.acDensity.value = .16; u.acAir.value.setRGB(.026, .030, .032); u.acAirSun.value.setRGB(.05, .04, .03); },
    update(t, dt, coats, pointer) { const a = Math.sin(t * .15) * .25 + pointer.sx * .35; camera.position.set(Math.sin(a) * 2.1, .72 + pointer.sy * .12, Math.cos(a) * 2.1); camera.lookAt(0, .14, 0); },   // 6 motion
  };
}
