/* MazadPay — the WebGL scene behind the homepage.
   One fixed canvas for the whole page: phone, gavel, category sculptures made of
   points, and the living sky. Everything is procedural: no 3D files to download.
   Build: see tooling/README.md. Output: js/scene.js */
import {
  AdditiveBlending, ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry,
  Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, EdgesGeometry, Euler, ExtrudeGeometry, Group,
  InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, LinearMipmapLinearFilter, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  PointLight, Points, Quaternion, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, TextureLoader,
  TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3, WebGLRenderer
} from "three";

const BLUE = 0x0c58d4, LIGHT = 0x6fa3ff;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = MathUtils.clamp, lerp = MathUtils.lerp;
/* give the page back to the browser between heavy steps, so it stays responsive */
const pause = () => new Promise(r => setTimeout(r));
const smooth = t => t * t * (3 - 2 * t);

/* ---------------------------------------------------------------- stops --
   Where things are while a section is centred. x: share of half the content
   column (the same 1220px grid as the page), positive = inline end (mirrored in Arabic). y: share of half height.
   d = wide viewport, m = portrait. p: phone [x,y,scale,rx,ry,rz]; g: gavel
   [x,y,scale]; c: sculpture [x,y,scale,opacity]; light: glow strength. */
const STOPS = {
  hero:     { d: { p: [.5, .07, 1.24, .06, -.5, .07], g: [.1, -.44, .78], c: [.5, 0, 1, 0] },
              m: { p: [.22, -.66, .96, .04, -.42, .09], g: [-.5, -.7, .5], c: [0, .4, .6, 0] }, light: 1, s: 0 },
  intro:    { d: { p: [.56, -.02, 1.26, .04, -3.65, -.1], g: [.2, -1.7, .9], c: [.5, 0, 1, 0] },
              m: { p: [0, .34, .9, .05, -3.65, -.08], g: [-.6, -1.6, .5], c: [0, .4, .6, 0] }, light: .55, s: 0 },
  bid:      { d: { p: [.5, -.04, 1.4, .02, -6.7, .04], g: [.2, -1.9, .9], c: [.5, 0, 1, 0] },
              m: { p: [0, .32, .96, .02, -6.55, .03], g: [-.6, -1.7, .5], c: [0, .4, .6, 0] }, light: .9, s: 1 },
  wallet:   { d: { p: [-.5, -.04, 1.4, -.04, -5.82, -.05], g: [.2, -1.9, .9], c: [.5, 0, 1, 0] },
              m: { p: [0, .32, .96, 0, -6.02, -.03], g: [-.6, -1.7, .5], c: [0, .4, .6, 0] }, light: .7, s: 4 },
  sell:     { d: { p: [.5, -.04, 1.4, .06, -6.78, .06], g: [.2, -1.9, .9], c: [.5, 0, 1, 0] },
              m: { p: [0, .32, .96, .04, -6.55, .03], g: [-.6, -1.7, .5], c: [0, .4, .6, 0] }, light: .7, s: 3 },
  deliver:  { d: { p: [-.5, -.04, 1.4, 0, -5.8, -.06], g: [.2, -1.9, .9], c: [.5, 0, 1, 0] },
              m: { p: [0, .32, .96, 0, -6.02, -.03], g: [-.6, -1.7, .5], c: [0, .4, .6, 0] }, light: .9, s: 2 },
  cats:     { d: { p: [-.5, 2.1, 1.3, .3, -6.28, .1], g: [.5, -1.9, 1.05], c: [.5, -.06, 1.02, 1] },
              m: { p: [0, 2.1, 1, .2, -6.28, .1], g: [.3, -1.9, .72], c: [0, .455, .58, 1] }, light: .45, s: 2 },
  how:      { d: { p: [.6, 2.2, 1.3, 0, -6.28, 0], g: [.5, -.02, 1.02], c: [.5, 0, 1.3, 0] },
              m: { p: [0, 2.2, 1, 0, -6.28, 0], g: [.02, .4, .68], c: [0, .5, .7, 0] }, light: .75, s: 0 },
  app:      { d: { p: [0, -.08, 1.58, 0, -6.28, 0], g: [.5, -1.9, 1.05], c: [.5, 0, 1, 0] },
              m: { p: [0, .2, 1.06, 0, -6.28, 0], g: [.1, 1.9, .68], c: [0, .5, .6, 0] }, light: 1.1, s: 0 },
  trust:    { d: { p: [.64, -.04, 1.36, .1, -5.15, .16], g: [.5, -1.9, 1.05], c: [.5, 0, 1, 0] },
              m: { p: [1.5, .3, 1, .1, -5.15, .16], g: [.1, 1.9, .68], c: [0, .5, .6, 0] }, light: .4, s: 4 },
  download: { d: { p: [.5, .07, 1.24, .1, -6.75, .12], g: [.1, -.44, .78], c: [.5, 0, 1, 0] },
              m: { p: [.2, .42, .8, .06, -6.7, .1], g: [-.55, .24, .42], c: [0, .5, .6, 0] }, light: 1, s: 0 },
  rest:     { d: { p: [.6, 2.3, 1.2, .2, -6.6, .1], g: [.3, 2, .78], c: [.5, 0, 1, 0] },
              m: { p: [.2, 2.3, .8, .1, -6.6, .1], g: [-.3, 2, .5], c: [0, .5, .6, 0] }, light: .25, s: 0 }
};

export async function createScene(opts) {
  const { canvas, screens, sections, mark, onFail } = opts;
  let dir = opts.rtl ? -1 : 1;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const weak = small || (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !weak;
  renderer.shadowMap.type = PCFShadowMap;
  const maxDpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75);
  let dpr = maxDpr;

  await pause();
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, .1, 60);
  const CAM = 12;
  camera.position.z = CAM;
  const view = { hw: 1, cw: 1, hh: CAM * Math.tan(MathUtils.degToRad(16)), portrait: false };

  /* studio: dark room, long soft boxes; this is what the metal reflects */
  const pmrem = new PMREMGenerator(renderer);
  const studio = new Scene();
  const box = (w, h, x, y, z, c, k) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  studio.background = new Color(0x020306);
  box(2, 9, -6, 2, 2.5, 0xffffff, 7); box(.7, 9, 5.5, 0, 4, 0xdfe9ff, 9); box(8, 1.6, 0, 7, 1, 0xffffff, 5);
  box(5, 6, 6, -1, -6, BLUE, 7); box(4, 2, -3, -6, 3, LIGHT, 1.4); box(9, 5, 1, 2.5, 11, 0xcfdcff, .55);
  const envTarget = pmrem.fromScene(studio, .035);
  scene.environment = envTarget.texture;
  pmrem.dispose(); await pause();
  studio.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });

  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 5, 7);
  key.castShadow = !weak;
  if (key.castShadow) {
    key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 18 });
  }
  const rim = new DirectionalLight(LIGHT, 2.6); rim.position.set(4, 2, -5);
  const spark = new PointLight(LIGHT, 0, 9, 1.6);
  scene.add(key, rim, spark);

  /* ---- sky ---- */
  const uTime = { value: 0 }, uMouse = { value: new Vector2() }, uPx = { value: 1 }, uScroll = { value: 0 };
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uTime, uGlow: { value: new Vector2(.5, .5) }, uK: { value: 1 }, uAspect: { value: 1 }, uPulse: { value: new Vector3(0, 0, 9) } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `precision highp float;varying vec2 v;uniform vec2 uGlow;uniform float uTime,uK,uAspect;uniform vec3 uPulse;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 a=vec2(uAspect,1.);vec3 c=mix(vec3(.0196,.0275,.0392),vec3(.051,.067,.09),smoothstep(0.,1.,v.y)*.45);
      float m=n(v*a*1.6+vec2(uTime*.02,-uTime*.012))*.6+n(v*a*3.7-vec2(uTime*.03,0.))*.4;
      float d=length((v-uGlow)*a);c+=vec3(.047,.345,.83)*exp(-d*d*5.5)*(.1+.16*m)*uK;
      float r=length((v-uPulse.xy)*a)-uPulse.z*.75;c+=vec3(.16,.42,.95)*exp(-r*r*900.)*.11*exp(-uPulse.z*2.4);
      c+=(h(gl_FragCoord.xy+fract(uTime))-.5)/190.;gl_FragColor=vec4(c,1.);}`
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* stars that come and go, and nearer dust; both drift by depth */
  const starN = weak ? 260 : 620, dustN = weak ? 26 : 70;
  const sp = new Float32Array((starN + dustN) * 3), sd = new Float32Array((starN + dustN) * 4);
  for (let i = 0; i < starN + dustN; i++) {
    const dust = i >= starN;
    sp.set([rand(-1, 1), rand(-1, 1), dust ? rand(-3, 3.5) : rand(-22, -6)], i * 3);
    sd.set([dust ? rand(5, 12) : rand(1.3, 3.1), Math.random() * 6.283, dust ? rand(.1, .25) : rand(.12, .6), dust ? 1 : 0], i * 4);
  }
  const starGeo = new BufferGeometry().setAttribute("position", new BufferAttribute(sp, 3)).setAttribute("aD", new BufferAttribute(sd, 4));
  const stars = new Points(starGeo, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime, uMouse, uPx, uScroll, uHalf: { value: new Vector2(1, 1) } },
    vertexShader: `attribute vec4 aD;uniform float uTime,uPx,uScroll;uniform vec2 uMouse,uHalf;varying float vA;varying float vD;
      void main(){vec3 p=position;float k=(12.-p.z)/12.;vec2 s=uHalf*k*1.15;
      p.x=p.x+sin(uTime*.05*(1.+aD.w)+aD.y)*.03*(1.+aD.w);
      p.y=mod(p.y+1.+uTime*(.002+.012*aD.w)+uScroll*(.05+.5/k/k),2.)-1.;
      p.xy=p.xy*s-uMouse*(.1+.5/k);
      float t=sin(uTime*aD.z*2.+aD.y);vA=aD.w>.5?.1+.1*t:smoothstep(.05,1.,t)*.85;vD=aD.w;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=aD.x*uPx;}`,
    fragmentShader: "precision mediump float;varying float vA;varying float vD;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(mix(vec3(.86,.91,1.),vec3(.35,.58,1.),vD),a*a*vA);}"
  }));
  stars.frustumCulled = false; stars.renderOrder = -9; scene.add(stars);

  /* shooting star */
  const meteor = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uA: { value: 0 } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "precision mediump float;varying vec2 v;uniform float uA;void main(){float y=1.-abs(v.y-.5)*2.;float a=pow(v.x,3.)*pow(y,2.)*uA;gl_FragColor=vec4(mix(vec3(.3,.55,1.),vec3(1.),v.x*v.x),a);}"
  }));
  meteor.renderOrder = -8; meteor.visible = false; scene.add(meteor);
  const met = { t: -rand(5, 10), v: new Vector3(), o: new Vector3() };

  /* ---- flock (boids) ---- */
  const BN = weak ? 26 : 64;
  const birdGeo = new InstancedBufferGeometry();
  // body along +x; wings along z, tip weight in aW
  birdGeo.setAttribute("position", new BufferAttribute(new Float32Array([.62, 0, 0, -.5, 0, 0, -.28, 0, 1, .62, 0, 0, -.28, 0, -1, -.5, 0, 0]), 3));
  birdGeo.setAttribute("aW", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 0]), 1));
  const bm = new InstancedBufferAttribute(new Float32Array(BN * 16), 16).setUsage(DynamicDrawUsage);
  birdGeo.setAttribute("aM", bm);
  birdGeo.setAttribute("aP", new InstancedBufferAttribute(Float32Array.from({ length: BN }, () => Math.random() * 6.28), 1));
  birdGeo.instanceCount = BN;
  const flock = new Mesh(birdGeo, new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime, uA: { value: 0 } },
    vertexShader: "attribute mat4 aM;attribute float aW,aP;uniform float uTime;varying float vS;void main(){vec3 p=position;float f=sin(uTime*9.+aP);p.y+=aW*f*.62;p.z*=1.-.22*abs(f);vS=.65+.35*f*aW;gl_Position=projectionMatrix*viewMatrix*aM*vec4(p,1.);}",
    fragmentShader: "precision mediump float;varying float vS;uniform float uA;void main(){gl_FragColor=vec4(vec3(.62,.75,1.)*vS,uA);}"
  }));
  flock.frustumCulled = false; flock.renderOrder = -7; flock.visible = false; scene.add(flock);
  const bp = new Float32Array(BN * 3), bv = new Float32Array(BN * 3);
  const fl = { t: -rand(5, 9), life: 0, side: 1, seed: 0 };
  function launchFlock() {
    fl.side = Math.random() < .5 ? -1 : 1; fl.seed = rand(0, 100); fl.life = rand(15, 21); fl.t = 0;
    const y = rand(-.1, .6) * view.hh;
    for (let i = 0; i < BN; i++) {
      bp.set([-fl.side * (view.hw * 1.6 + rand(.5, 4)), y + rand(-1.2, 1.2), rand(-7, -4)], i * 3);
      bv.set([fl.side * rand(1, 1.6), rand(-.3, .3), rand(-.2, .2)], i * 3);
    }
    flock.visible = true;
  }
  const bo = { m: new Matrix4(), q: new Quaternion(), f: new Vector3(), x: new Vector3(1, 0, 0), s: new Vector3(), p: new Vector3() };
  function stepFlock(dt, t) {
    fl.t += dt;
    if (fl.t < 0) return;
    if (!flock.visible) launchFlock();
    const k = fl.t / fl.life;
    if (k >= 1) { flock.visible = false; fl.t = -rand(16, 42); return; }
    flock.material.uniforms.uA.value = Math.min(1, k * 8, (1 - k) * 4) * (view.portrait ? .36 : .55);
    // a wandering goal leads the flock across; the rest is separation, alignment, cohesion
    const gx = fl.side * lerp(-1.5, 2.1, k) * view.hw * 1.5, gy = (Math.sin(t * .42 + fl.seed) * .45 + Math.sin(t * .93 + fl.seed * 2) * .2 + .15) * view.hh * 1.4, gz = -5.5 + Math.sin(t * .5 + fl.seed) * 1.6;
    for (let i = 0; i < BN; i++) {
      const a = i * 3; let cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, sx = 0, sy = 0, sz = 0, n = 0;
      for (let j = 0; j < BN; j++) {
        if (j === i) continue; const b = j * 3, dx = bp[b] - bp[a], dy = bp[b + 1] - bp[a + 1], dz = bp[b + 2] - bp[a + 2], q = dx * dx + dy * dy + dz * dz;
        if (q < 3.2) { n++; cx += dx; cy += dy; cz += dz; ax += bv[b]; ay += bv[b + 1]; az += bv[b + 2]; if (q < .22) { const w = (.22 - q) / .22; sx -= dx * w; sy -= dy * w; sz -= dz * w; } }
      }
      let fx = (gx - bp[a]) * .2, fy = (gy - bp[a + 1]) * .32, fz = (gz - bp[a + 2]) * .3;
      if (n) { fx += cx / n * .5 + (ax / n - bv[a]) * .9 + sx * 9; fy += cy / n * .5 + (ay / n - bv[a + 1]) * .9 + sy * 9; fz += cz / n * .5 + (az / n - bv[a + 2]) * .9 + sz * 9; }
      fx += Math.sin(t * 1.3 + i) * .25; fy += Math.cos(t * 1.1 + i * 1.7) * .3;
      let vx = bv[a] + fx * dt, vy = bv[a + 1] + fy * dt, vz = bv[a + 2] + fz * dt; const l = Math.hypot(vx, vy, vz) || 1, s = clamp(l, .9, 2.4) / l;
      bv[a] = vx * s; bv[a + 1] = vy * s; bv[a + 2] = vz * s; bp[a] += bv[a] * dt; bp[a + 1] += bv[a + 1] * dt; bp[a + 2] += bv[a + 2] * dt;
      bo.f.set(bv[a], bv[a + 1], bv[a + 2]).normalize(); bo.q.setFromUnitVectors(bo.x, bo.f); bo.p.set(bp[a], bp[a + 1], bp[a + 2]); bo.s.setScalar(.085);
      bo.m.compose(bo.p, bo.q, bo.s).toArray(bm.array, i * 16);
    }
    bm.needsUpdate = true;
  }

  await pause();
  /* ---- phone ---- */
  // the glass is exactly 674 x 1536, the proportions of the real screenshots
  const PH = 3.18, PW = (PH - .1) * 674 / 1536 + .1, R = .23;
  const rrect = (w, h, r) => { const s = new Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const plate = (w, h, r) => { const g = new ShapeGeometry(rrect(w, h, r), 14), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
  const phone = new Group(), phoneIn = new Group(); phone.add(phoneIn); scene.add(phone);
  const metal = new MeshPhysicalMaterial({ color: 0x2a303a, metalness: 1, roughness: .24, clearcoat: .6, clearcoatRoughness: .2 });
  const backMat = new MeshPhysicalMaterial({ color: 0x1b2638, metalness: .3, roughness: .46, clearcoat: 1, clearcoatRoughness: .12 });
  const add = (geo, mat, x, y, z, parent) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || phoneIn).add(m); return m; };
  const bodyGeo = new ExtrudeGeometry(rrect(PW - .05, PH - .05, R - .02), { depth: .09, bevelEnabled: true, bevelSize: .028, bevelThickness: .028, bevelSegments: 5, curveSegments: 18 });
  bodyGeo.center(); add(bodyGeo, metal, 0, 0, 0);
  const back = add(plate(PW - .06, PH - .06, R - .02), backMat, 0, 0, -.0745); back.rotation.y = Math.PI;
  const black = new MeshPhysicalMaterial({ color: 0x010102, roughness: .18, clearcoat: 1 });
  add(plate(PW - .035, PH - .035, R - .012), black, 0, 0, .0742);
  const SW = PW - .1, SH = PH - .1;
  const blank = () => { const c = document.createElement("canvas"); c.width = c.height = 2; return c; };
  const tex = screens.map(c => { const x = new CanvasTexture(c || blank()); x.colorSpace = SRGBColorSpace; x.minFilter = LinearMipmapLinearFilter; x.anisotropy = weak ? 4 : 8; return x; });
  const scr = { uA: { value: tex[0] }, uB: { value: tex[0] }, uM: { value: 1 }, uD: { value: dir } };
  const screenMat = new MeshPhysicalMaterial({ color: 0x000000, roughness: .5, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .2, specularIntensity: .25, emissive: 0xffffff, emissiveMap: tex[0], emissiveIntensity: 1, toneMapped: false });
  screenMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, scr);
    s.fragmentShader = "uniform sampler2D uA,uB;uniform float uM,uD;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>",
      `vec2 su=vEmissiveMapUv;float sx=uD>0.?su.x:1.-su.x;float e=uM;float edge=1.-e;vec2 ua=vec2(su.x+uD*e*.35,su.y);vec2 ub=vec2(su.x-uD*edge,su.y);
       vec3 sa=texture2D(uA,clamp(ua,0.,1.)).rgb*(1.-.45*e);vec3 sb=texture2D(uB,clamp(ub,0.,1.)).rgb;
       totalEmissiveRadiance*=sx<edge?sa:sb;`);
  };
  const face = add(plate(SW, SH, R - .05), screenMat, 0, 0, .0765); face.castShadow = false;
  add(new CapsuleGeometry(.042, .2, 4, 14).rotateZ(Math.PI / 2).scale(1, 1, .12), black, 0, SH / 2 - .1, .079);
  // camera plate echoes the slanted bars of the logo
  const slant = new Shape(); slant.moveTo(-.26, -.3); slant.lineTo(.1, -.3); slant.lineTo(.3, .3); slant.lineTo(-.06, .3); slant.closePath();
  const bump = add(new ExtrudeGeometry(slant, { depth: .035, bevelEnabled: true, bevelSize: .05, bevelThickness: .015, bevelSegments: 4 }), metal, .365, PH / 2 - .52, -.085);
  bump.rotation.y = Math.PI;
  const lensG = new CylinderGeometry(.115, .125, .05, 36).rotateX(Math.PI / 2), glassG = new CylinderGeometry(.08, .08, .052, 30).rotateX(Math.PI / 2);
  const lensRing = new MeshPhysicalMaterial({ color: 0x9fb0c8, metalness: .7, roughness: .35 });
  const lensGlass = new MeshPhysicalMaterial({ color: 0x030918, roughness: .05, clearcoat: 1, metalness: .4 });
  [[.275, .68], [.415, .36]].forEach(([x, y]) => { add(lensG, lensRing, x, PH / 2 - 1.04 + y, -.135); add(glassG, lensGlass, x, PH / 2 - 1.04 + y, -.1365); });
  [[PW / 2 + .004, .55, .42], [-PW / 2 - .004, .75, .24], [-PW / 2 - .004, .4, .24]].forEach(([x, y, h]) => add(new BoxGeometry(.022, h, .06), metal, x, y, 0));
  const markTex = new TextureLoader().load(mark, requestFrame); markTex.colorSpace = SRGBColorSpace;
  const logo = add(new PlaneGeometry(.62, .36), new MeshStandardMaterial({ map: markTex, transparent: true, roughness: .3, metalness: .5 }), 0, 0, -.0765); logo.rotation.y = Math.PI; logo.castShadow = false;

  let screen = 0, scrT = 1;
  function setScreen(i) { if (i === screen) return; scr.uA.value = tex[screen]; scr.uB.value = tex[i]; screen = i; scrT = 0; }

  await pause();
  /* ---- gavel ---- */
  const gavel = new Group(), swing = new Group(); gavel.add(swing); scene.add(gavel);
  const lacquer = new MeshPhysicalMaterial({ color: 0x0c1017, roughness: .3, metalness: .1, clearcoat: 1, clearcoatRoughness: .06 });
  const blueMetal = new MeshPhysicalMaterial({ color: BLUE, roughness: .22, metalness: 1, clearcoat: .8, emissive: BLUE, emissiveIntensity: .12 });
  const steel = new MeshPhysicalMaterial({ color: 0xc9d3e2, roughness: .18, metalness: 1 });
  const lathe = (pts, mat, p) => add(new LatheGeometry(pts.map(a => new Vector2(a[0], a[1])), 56), mat, 0, 0, 0, p);
  const LEN = 2.15;
  const head = new Group(); head.position.x = LEN; swing.add(head);
  lathe([[0, -.62], [.34, -.62], [.39, -.58], [.39, -.46], [.35, -.42]], lacquer, head);
  lathe([[.35, -.42], [.365, -.41], [.365, -.33], [.35, -.32]], blueMetal, head);
  lathe([[.35, -.32], [.28, -.26], [.265, 0], [.28, .26], [.35, .32]], lacquer, head);
  lathe([[.35, .32], [.365, .33], [.365, .41], [.35, .42]], blueMetal, head);
  lathe([[.35, .42], [.39, .46], [.39, .58], [.34, .62], [0, .62]], lacquer, head);
  const handle = new Group(); handle.rotation.z = -Math.PI / 2; swing.add(handle);
  lathe([[0, -.1], [.07, -.09], [.115, 0], [.105, .12], [.082, .22]], lacquer, handle);
  lathe([[.082, .22], [.092, .24], [.092, .29], [.08, .31]], steel, handle);
  lathe([[.08, .31], [.1, .62], [.088, 1.05], [.062, 1.5], [.066, 1.72]], lacquer, handle);
  lathe([[.066, 1.72], [.1, 1.74], [.1, 1.86], [.075, 1.92]], steel, handle);
  const block = new Group(); block.position.set(LEN, -.64, 0); gavel.add(block);
  lathe([[0, 0], [.62, 0], [.66, -.03], [.66, -.07], [.63, -.1]], steel, block);
  lathe([[.63, -.1], [.74, -.16], [.78, -.24], [.78, -.32], [0, -.32]], lacquer, block);

  const ring = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uT: { value: 2 } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "precision mediump float;varying vec2 v;uniform float uT;void main(){float d=length(v-.5)*2.;float r=1.-pow(1.-min(uT,1.),3.);float a=exp(-pow((d-r*.92)*26.,2.))+.35*exp(-pow((d-r*.66)*34.,2.))+.12*smoothstep(r,0.,d);gl_FragColor=vec4(vec3(.2,.5,1.),a*pow(max(0.,1.-uT),1.6)*.9);}"
  }));
  ring.scale.setScalar(5.2); ring.position.set(LEN, -.6, 0); gavel.add(ring);

  const EN = weak ? 40 : 90, ep = new Float32Array(EN * 3), ev = new Float32Array(EN * 4);
  for (let i = 0; i < EN; i++) { const a = Math.random() * 6.283, s = rand(.5, 2.6); ev.set([Math.cos(a) * s, rand(.5, 2.4), Math.sin(a) * s, rand(.45, 1)], i * 4); }
  const ember = new Points(new BufferGeometry().setAttribute("position", new BufferAttribute(ep, 3)).setAttribute("aV", new BufferAttribute(ev, 4)), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uT: { value: 9 }, uPx },
    vertexShader: "attribute vec4 aV;uniform float uT,uPx;varying float vA;void main(){float t=uT*1.5;vec3 p=aV.xyz*(1.-exp(-t*1.9))/1.1;p.y-=t*t*.33;vA=max(0.,1.-t/(aV.w*2.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=(2.+3.*aV.w)*uPx*vA;}",
    fragmentShader: "precision mediump float;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.25,.55,1.),vec3(1.),vA*.7),smoothstep(1.,.1,d)*vA);}"
  }));
  ember.position.copy(ring.position); ember.frustumCulled = false; gavel.add(ember);

  const REST = .62, st = { t: 9, hit: true, next: 1.1 };
  function strike() { if (st.t > 1) { st.t = 0; st.hit = false; } }
  const tmp = new Vector3();
  function stepGavel(dt, on) {
    st.t += dt; st.next -= dt;
    if (on && st.next < 0) { strike(); st.next = rand(6.5, 11); }
    const t = st.t; let a;
    if (t < .28) a = REST + .26 * smooth(t / .28);                          // wind up
    else if (t < .46) { const k = (t - .28) / .18; a = (REST + .26) * (1 - k * k * k); } // fall
    else if (t < .68) a = .13 * Math.sin((t - .46) / .22 * Math.PI);        // bounce
    else if (t < .8) a = .035 * Math.sin((t - .68) / .12 * Math.PI);
    else a = REST * smooth(clamp((t - .95) / 1.1, 0, 1));
    swing.rotation.z = a;
    if (!st.hit && t >= .46) {
      st.hit = true; ring.material.uniforms.uT.value = 0; ember.material.uniforms.uT.value = 0;
      block.getWorldPosition(tmp).project(camera);
      sky.material.uniforms.uPulse.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5, 0);
      spark.intensity = 26; kick = 1;
    }
    ring.material.uniforms.uT.value += dt * .85; ember.material.uniforms.uT.value += dt; sky.material.uniforms.uPulse.value.z += dt;
    ring.visible = ring.material.uniforms.uT.value < 1; ember.visible = ember.material.uniforms.uT.value < 1.6;
    spark.intensity *= Math.exp(-dt * 5); block.getWorldPosition(spark.position); spark.position.y += .5; spark.position.z += .6;
  }
  let kick = 0;

  await pause();
  /* ---- category sculptures: one cloud of points that rearranges itself ---- */
  const CN = weak ? 3400 : 9000;
  const shapes = {};
  function cloudOf(parts) { // parts: [geometry, edgeWeight]
    const tri = [], seg = []; let at = 0, sl = 0;
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    parts.forEach(([geo, ew = 1]) => {
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
      for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const s = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; at += s; tri.push([at, a.clone(), b.clone(), c.clone()]); }
      if (ew) { const e = new EdgesGeometry(geo, 28), q = e.attributes.position; for (let i = 0; i < q.count; i += 2) { a.fromBufferAttribute(q, i); b.fromBufferAttribute(q, i + 1); sl += a.distanceTo(b) * ew; seg.push([sl, a.clone(), b.clone()]); } e.dispose(); }
      if (g !== geo) g.dispose(); geo.dispose();
    });
    const pick = (arr, v) => { let l = 0, h = arr.length - 1; while (l < h) { const m = (l + h) >> 1; arr[m][0] < v ? l = m + 1 : h = m; } return arr[l]; };
    const out = new Float32Array(CN * 3), E = seg.length ? CN * .56 : 0;
    for (let i = 0; i < CN; i++) {
      if (i < E) { const s = pick(seg, Math.random() * sl); a.lerpVectors(s[1], s[2], Math.random()); a.x += rand(-.008, .008); a.y += rand(-.008, .008); }
      else { const t = pick(tri, Math.random() * at); let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } a.copy(t[1]).addScaledVector(b.copy(t[2]).sub(t[1]), u).addScaledVector(c.copy(t[3]).sub(t[1]), v); }
      out.set([a.x, a.y, a.z], i * 3);
    }
    return out;
  }
  const ext = (pts, depth, bevel = .06) => { const s = new Shape(); pts.forEach((p, i) => p.length > 2 ? s.quadraticCurveTo(p[0], p[1], p[2], p[3]) : i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return new ExtrudeGeometry(s, { depth, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -depth / 2); };
  const bx = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y, z);
  const tube = (pts, r) => new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p)), false, "catmullrom", .2), 18, r, 7);
  const BUILD = {
    cars: () => { const p = [[ext([[-2, -.42], [-2.04, 0], [-1.95, .2, -1.6, .24], [-1.05, .3], [.78, .3], [1.5, .2], [2, .12, 2.05, -.1], [2.02, -.42], [1.62, -.42], [1.62, -.02, 1.22, -.02], [.82, -.02, .82, -.42], [-.82, -.42], [-.82, -.02, -1.22, -.02], [-1.62, -.02, -1.62, -.42]], 1.5), .8], [ext([[-1.25, .32], [-.75, .84, -.5, .88], [.1, .9], [.35, .88, .95, .32]], 1.18), 1]];
      [-1.22, 1.22].forEach(x => [-.74, .74].forEach(z => { p.push([new TorusGeometry(.31, .075, 7, 30).translate(x, -.44, z), 0], [new CylinderGeometry(.17, .17, .05, 14).rotateX(Math.PI / 2).translate(x, -.44, z), .5]); })); return p; },
    phones: () => [[new ExtrudeGeometry(rrect(1.35, 2.8, .2), { depth: .14, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -.07), 3], [plate(1.2, 2.62, .14).translate(0, 0, .09), 2], [new CapsuleGeometry(.05, .2, 3, 10).rotateZ(Math.PI / 2).translate(0, 1.14, .1), 0]],
    homes: () => { const p = [[bx(1.25, 2.9, 1.15, -.55, .05, 0), 1.6], [bx(1.15, 1.75, 1.15, .72, -.525, .1), 1.6], [bx(3.3, .05, 2.1, 0, -1.43, 0), 1]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 3; k++) p.push([bx(.22, .26, .02, -.95 + k * .4, 1.2 - f * .43, .6), 1]); for (let f = 0; f < 3; f++) for (let k = 0; k < 2; k++) p.push([bx(.3, .28, .02, .46 + k * .5, .02 - f * .46, .7), 1]); return p; },
    land: () => { const g = new PlaneGeometry(3.7, 2.7, 26, 18).rotateX(-Math.PI / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.sin(q.getX(i) * 1.4) * .16 + Math.cos(q.getZ(i) * 1.8 + q.getX(i)) * .12 - .6); const p = [[g, 0]]; const s = [[-1.2, -.85], [1.2, -.85], [1.2, .85], [-1.2, .85]]; s.forEach((a, i) => { const b = s[(i + 1) % 4]; p.push([new CylinderGeometry(.04, .04, .95, 6).translate(a[0], -.18, a[1]), 1]); p.push([tube([[a[0], .18, a[1]], [(a[0] + b[0]) / 2, .1, (a[1] + b[1]) / 2], [b[0], .18, b[1]]], .016), 4]); }); p.push([new SphereGeometry(.42, 20, 14).translate(0, .98, 0), 0], [new CylinderGeometry(.36, .01, .85, 20, 1, true).translate(0, .42, 0), .4]); return p; },
    electronics: () => { const lid = bx(3.2, 2.05, .07, 0, 1.02, 0).rotateX(-.24).translate(0, -.72, -.78), inner = new PlaneGeometry(2.95, 1.8).translate(0, 1.04, .05).rotateX(-.24).translate(0, -.72, -.78), p = [[lid, 2], [inner, 3], [bx(3.2, .09, 2.15, 0, -.78, .32), 2], [bx(1, .012, .62, 0, -.725, .98), 1.2]]; for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) p.push([bx(.2, .02, .17, -1.25 + k * .25, -.72, -.45 + r * .25), .5]); return p; },
    moto: () => { const p = []; [-1.25, 1.28].forEach(x => { p.push([new TorusGeometry(.6, .1, 9, 44).translate(x, -.5, 0), 0], [new TorusGeometry(.42, .02, 5, 32).translate(x, -.5, 0), 0], [new CylinderGeometry(.12, .12, .18, 12).rotateX(Math.PI / 2).translate(x, -.5, 0), 1]); });
      p.push([new SphereGeometry(.48, 18, 12).scale(1.15, .6, .55).translate(.22, .42, 0), 0], [ext([[-1.3, .5], [-.35, .28], [-.2, .42], [-.6, .52], [-1.35, .66]], .3, .05), 1], [bx(.66, .55, .42, -.02, -.28, 0), 1.2], [new SphereGeometry(.17, 12, 10).translate(1.02, .52, 0), 0]);
      [-.14, .14].forEach(z => p.push([tube([[1.28, -.5, z], [1.02, .1, z], [.82, .68, z * 1.6]], .035), 0], [tube([[-1.25, -.5, z], [-.5, -.38, z], [-.15, -.1, z]], .035), 0], [tube([[-.15, -.1, z], [-.45, .25, z], [-1, .42, z]], .03), 0]));
      p.push([tube([[.82, .68, 0], [.78, .86, -.28], [.6, .88, -.62]], .032), 0], [tube([[.82, .68, 0], [.78, .86, .28], [.6, .88, .62]], .032), 0], [tube([[.1, -.5, .28], [-.6, -.62, .3], [-1.5, -.48, .32]], .065), 0]); return p; }
  };
  // every sculpture is centred on its own turning axis, over the whole swing in both reading directions, and fills the same area
  function fit(a) {
    const C = Math.cos(.2), S = Math.sin(.2), YAWS = [-1.02, -.81, -.6, -.39, -.18, .18, .39, .6, .81, 1.02];
    const look = yaw => { let x0 = 99, x1 = -99, y0 = 99, y1 = -99; const c = Math.cos(yaw), s = Math.sin(yaw); // same order as cloud.rotation (YXZ): tilt, then turn
      for (let i = 0; i < a.length; i += 3) { const t = a[i + 1] * S + a[i + 2] * C, k = CAM / (CAM - t * c + a[i] * s), X = (a[i] * c + t * s) * k, Y = (a[i + 1] * C - a[i + 2] * S) * k; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      return [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, c, s]; };
    for (let n = 0; n < 4; n++) {
      const v = YAWS.map(look), sum = f => v.reduce((t, q) => t + f(q), 0) / v.length;
      const dx = sum(q => q[0] * q[4]) / sum(q => q[4] * q[4]), t = sum(q => q[0] * q[5]) / sum(q => q[5] * q[5]), y = sum(q => q[1]);
      const dy = y * C + t * S, dz = t * C - y * S, k = Math.min(3.9 / sum(q => q[2]), 3 / sum(q => q[3]));
      for (let i = 0; i < a.length; i += 3) { a[i] = (a[i] - dx) * k; a[i + 1] = (a[i + 1] - dy) * k; a[i + 2] = (a[i + 2] - dz) * k; }
    }
    return a;
  }
  const getShape = k => shapes[k] || (shapes[k] = fit(cloudOf(BUILD[k]())));
  const ca = new BufferAttribute(new Float32Array(CN * 3), 3), cb = new BufferAttribute(new Float32Array(CN * 3), 3);
  const cloudGeo = new BufferGeometry().setAttribute("position", ca).setAttribute("aB", cb)
    .setAttribute("aR", new BufferAttribute(Float32Array.from({ length: CN }, Math.random), 1));
  const cloud = new Points(cloudGeo, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uTime, uPx, uM: { value: 1 }, uO: { value: 0 } },
    vertexShader: `attribute vec3 aB;attribute float aR;uniform float uTime,uPx,uM;varying float vK;varying float vZ;
      void main(){float m=smoothstep(0.,1.,clamp(uM*1.7-aR*.7,0.,1.));vec3 p=mix(position,aB,m);float w=sin(m*3.1416);
      vec3 q=p*1.7+uTime*.35+aR*6.;p+=vec3(sin(q.y+q.z),sin(q.z*1.3+q.x),sin(q.x*1.1-q.y))*(w*.75+.012);
      vec4 v=modelViewMatrix*vec4(p,1.);vK=aR;vZ=clamp((-v.z-9.5)/5.,0.,1.);gl_Position=projectionMatrix*v;
      gl_PointSize=(1.9+1.7*step(.93,aR)+w*.6)*uPx*(12./-v.z);}`,
    fragmentShader: "precision mediump float;varying float vK;varying float vZ;uniform float uO;void main(){float d=length(gl_PointCoord-.5)*2.;vec3 c=mix(vec3(.93,.96,1.),vec3(.1,.4,1.),step(.45,fract(vK*7.3)));gl_FragColor=vec4(c,smoothstep(1.,.35,d)*uO*mix(.95,.28,vZ));}"
  }));
  cloud.frustumCulled = false; cloud.rotation.order = "YXZ"; scene.add(cloud);
  let cat = "", catM = 1;
  function setCategory(k) {
    if (k === cat || !BUILD[k]) return;
    const A = ca.array, B = cb.array, next = getShape(k);
    if (!cat) { for (let i = 0; i < A.length; i++) A[i] = rand(-3, 3); }
    else if (catM >= 1) A.set(B);
    else for (let i = 0; i < CN; i++) { const r = cloudGeo.attributes.aR.getX(i), m = smooth(clamp(catM * 1.7 - r * .7, 0, 1)); for (let j = i * 3; j < i * 3 + 3; j++) A[j] = lerp(A[j], B[j], m); }
    B.set(next); ca.needsUpdate = cb.needsUpdate = true; cat = k; catM = 0;
  }

  /* ---- layout, scroll, pointer ---- */
  let stops = [];
  function measure() {
    stops = sections().map(s => { const r = s.el.getBoundingClientRect(); return { n: s.name, a: r.top + scrollY, b: r.bottom + scrollY }; });
  }
  function resize() {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    view.hw = view.hh * camera.aspect; view.portrait = camera.aspect < .95;
    view.cw = view.portrait ? view.hw : Math.min(view.hw, 660 / (innerHeight / 2) * view.hh);
    sky.material.uniforms.uAspect.value = camera.aspect; stars.material.uniforms.uHalf.value.set(view.hw, view.hh); uPx.value = dpr;
    measure();
  }
  const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  function target() {
    const mid = scrollY + innerHeight / 2, k = view.portrait ? "m" : "d"; let i = 0;
    while (i < stops.length - 1 && mid > stops[i].b) i++;
    const s = stops[i], A = STOPS[s.n];
    // hold inside a section, travel around its borders
    const pad = Math.min((s.b - s.a) * .42, innerHeight * .36);
    let o = null, t = 0;
    if (i < stops.length - 1 && mid > s.b - pad) { o = stops[i + 1]; const p2 = Math.min((o.b - o.a) * .42, innerHeight * .36); t = (mid - s.b + pad) / (pad + p2); }
    else if (i && mid < s.a + pad) { o = stops[i - 1]; const p2 = Math.min((o.b - o.a) * .42, innerHeight * .36); t = (s.a + pad - mid) / (pad + p2); }
    const B = o ? STOPS[o.n] : A; t = smooth(clamp(t, 0, 1));
    return { name: s.n, p: mix(A[k].p, B[k].p, t), g: mix(A[k].g, B[k].g, t), c: mix(A[k].c, B[k].c, t), light: lerp(A.light, B.light, t), s: A.s };
  }
  const cur = { p: null, g: null, c: null, light: 0 }, mouse = new Vector2(), ms = new Vector2();
  const drag = { on: false, x: 0, y: 0, rx: 0, ry: 0 };
  const L = [];
  const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); L.push(() => el.removeEventListener(ev, f, o)); };
  on(window, "pointermove", e => { if (e.pointerType === "mouse") mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (drag.on) { drag.ry += (e.clientX - drag.x) * .009; drag.rx = clamp(drag.rx + (e.clientY - drag.y) * .004, -.5, .5); drag.x = e.clientX; drag.y = e.clientY; } }, { passive: true });
  on(window, "pointerup", () => { drag.on = false; }); on(window, "pointercancel", () => { drag.on = false; });
  let lw = innerWidth; on(window, "resize", () => { if (innerWidth !== lw || !small) { lw = innerWidth; resize(); } else measure(); });
  const ro = new ResizeObserver(measure); ro.observe(document.body); L.push(() => ro.disconnect());

  /* ---- loop ---- */
  let raf = 0, last = 0, time = 0, intro = 0, dead = false, pinned = null, acc = 0, frames = 0, settle = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const real = (now - last) / 1000; last = now; const dt = Math.min(real, .05); if (real <= 0) return;
    tick(dt); renderer.render(scene, camera); adapt(real);
  }
  const q = new Euler();
  function tick(dt) {
    time += dt; uTime.value = time; intro = Math.min(1, intro + dt / 1.6);
    const T = target(), e = 1 - Math.exp(-dt * 5.2);
    if (!cur.p) { cur.p = T.p.slice(); cur.g = T.g.slice(); cur.c = T.c.slice(); cur.light = T.light; }
    for (const k of ["p", "g", "c"]) for (let i = 0; i < cur[k].length; i++) cur[k][i] += (T[k][i] - cur[k][i]) * e;
    cur.light += (T.light - cur.light) * e;
    ms.lerp(mouse, 1 - Math.exp(-dt * 3.5)); uMouse.value.copy(ms); uScroll.value = scrollY / innerHeight * .35;

    const [px, py, ps, rx, ry, rz] = cur.p, io = 1 - Math.pow(1 - intro, 4);
    if (T.name !== "app" && !drag.on) { drag.rx *= 1 - e; drag.ry *= 1 - e; } else if (!drag.on) { drag.rx *= Math.exp(-dt * 1.2); drag.ry *= Math.exp(-dt * 1.2); }
    kick *= Math.exp(-dt * 7);
    // portrait: in the "app" section the phone scrolls with its place in the page
    let ax = px, ay = py, as = ps, tied = false;
    if (view.portrait && (T.name === "how" || T.name === "app" || T.name === "trust")) {
      const r = opts.grip.getBoundingClientRect(), y = 1 - (r.top + r.height / 2) / innerHeight * 2;
      tied = true; ax = 0; ay = y; as = STOPS.app.m.p[2];
    }
    phone.visible = Math.abs(ay) < 1.9 && Math.abs(ax) < 1.45;
    phone.position.set(ax * view.cw * dir, ay * view.hh + Math.sin(time * .8) * .055 - (1 - io) * 1.6 - kick * .035, 0);
    phone.scale.setScalar(as * (view.portrait ? Math.min(1, view.hw / 1.5) : Math.min(1, view.hw / 5)));
    q.set((tied ? 0 : rx) - ms.y * .1 + Math.sin(time * .6) * .015 + drag.rx, (tied ? -6.2832 : ry) * dir + ms.x * .2 + Math.sin(time * .45) * .04 + drag.ry + (1 - io) * 1.3 * dir, (tied ? 0 : rz) * dir + kick * .012); phone.rotation.copy(q);

    const [gx, gy, gs] = cur.g, gk = gs * (view.portrait ? Math.min(1, view.hw / 1.5) : Math.min(1, view.hw / 5));
    gavel.visible = Math.abs(gy) < 1.5;
    gavel.scale.set(gk * dir, gk, gk);
    gavel.position.set(gx * view.cw * dir - LEN * .5 * gk * dir, gy * view.hh - (1 - io) * 1.2, 1.1);
    gavel.rotation.set(.3 - ms.y * .05, (-.42 + ms.x * .1 * dir) * dir, 0);
    if (gavel.visible) stepGavel(dt, (T.name === "hero" || T.name === "download") && intro >= 1);

    const [cx, cy, cs, co] = cur.c; cloud.visible = co > .01;
    if (cloud.visible) {
      catM = Math.min(1, catM + dt / 1.5); cloud.material.uniforms.uM.value = catM; cloud.material.uniforms.uO.value = co * (view.portrait ? .85 : 1);
      cloud.position.set(cx * view.cw * dir, cy * view.hh + Math.sin(time * .7) * .05, 0); cloud.scale.setScalar(cs * (view.portrait ? 1 : Math.min(1, view.hw / 5)));
      cloud.rotation.set(.2 - ms.y * .12, -.6 * dir + Math.sin(time * .28) * .42 + ms.x * .3, 0);
    }

    scrT = Math.min(1, scrT + dt / .7); scr.uM.value = 1 - Math.pow(1 - scrT, 3); scr.uD.value = dir;
    const want = pinned != null && T.name === "app" ? pinned : T.s; if (scrT >= 1) setScreen(want);

    camera.position.x = ms.x * .22; camera.position.y = ms.y * .14; camera.lookAt(0, 0, 0);
    scene.environmentRotation.y = ms.x * .35 + Math.sin(time * .16) * .22; scene.environmentIntensity = .5 + cur.light * .5;
    const G = sky.material.uniforms; G.uK.value = cur.light * io; const fx = cloud.visible && co > .5 ? cx : gavel.visible && !phone.visible ? gx : px;
    G.uGlow.value.x += (fx * view.cw / view.hw * dir * .5 + .5 - G.uGlow.value.x) * e; G.uGlow.value.y += ((view.portrait ? .62 : .5) - G.uGlow.value.y) * e;

    met.t += dt;
    if (met.t >= 0) {
      if (!meteor.visible) { const s = Math.random() < .5 ? -1 : 1, a = rand(.25, .55); met.o.set(-s * rand(.2, 1.1) * view.hw * 1.4, rand(.5, 1.1) * view.hh * 1.4, -7); met.v.set(Math.cos(a) * s, -Math.sin(a), 0); meteor.rotation.z = Math.atan2(met.v.y, met.v.x); meteor.scale.set(rand(1.8, 3), .035, 1); meteor.visible = true; }
      const k = met.t / .95; meteor.material.uniforms.uA.value = Math.sin(Math.min(1, k) * Math.PI) * .8; meteor.position.copy(met.o).addScaledVector(met.v, k * 6);
      if (k >= 1) { meteor.visible = false; met.t = -rand(7, 19); }
    }
    stepFlock(dt, time);
  }
  /* quality follows the real frame rate: resolution first, then shadows */
  function adapt(real) {
    if (real > .25) return; settle += real; if (settle < 2.5) return; acc += real; if (++frames < 50) return;
    const ms2 = acc / frames * 1000; acc = frames = 0;
    if (ms2 > 21 && dpr > .75) { dpr = Math.max(.75, dpr * .8); settle = 1; resize(); }
    else if (ms2 > 24 && key.castShadow) { key.castShadow = false; renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
  }
  function requestFrame() {}
  const start = () => { if (!raf && !dead && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  on(document, "visibilitychange", () => document.hidden ? stop() : start());
  on(canvas, "webglcontextlost", e => { e.preventDefault(); destroy(); onFail && onFail(); });

  function destroy() {
    if (dead) return; dead = true; stop(); L.forEach(f => f());
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    tex.forEach(t => t.dispose()); markTex.dispose(); envTarget.dispose(); renderer.dispose();
  }

  resize();
  for (const t of tex) { await pause(); if (!dead) renderer.initTexture(t); }
  await pause(); setCategory("cars"); cloud.visible = false;
  // one material at a time; light and shadow state comes from the whole scene
  const seen = new Set(), parts = [];
  scene.traverse(o => { if (o.material && !seen.has(o.material)) { seen.add(o.material); parts.push(o); } });
  // some browsers may never report a shader as ready: wait 5 s at most in all, then draw anyway
  const limit = new Promise(r => setTimeout(r, 5000));
  for (const o of parts) { await pause(); if (!dead) await Promise.race([limit, renderer.compileAsync(o, camera, scene).catch(() => {})]); }
  await pause();
  start();

  return {
    strike, setCategory, destroy, measure,
    pin: i => { pinned = i; },
    grab: e => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; },
    turn: a => { drag.ry += a; },
    refresh: (canvases, rtl) => { dir = rtl ? -1 : 1; canvases.forEach((c, i) => { if (c) { tex[i].image = c; tex[i].needsUpdate = true; } }); cur.p = null; measure(); },
    info: () => ({ dpr, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, weak }),
    /* for posters and tests: advance by hand, no clock */
    still: (n, dt) => { stop(); for (let i = 0; i < n; i++) tick(dt || 1 / 60); renderer.render(scene, camera); },
    flock: () => { fl.t = 0; launchFlock(); }, play: start
  };
}
