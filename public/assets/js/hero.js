import * as THREE from "three";

// Simplex noise (Ashima / Stefan Gustavson, MIT) for vertex displacement
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const blobVertex = /* glsl */ `
uniform float uTime; uniform float uAmp; uniform vec2 uMouse;
varying vec3 vNormal; varying vec3 vView; varying float vNoise;
${NOISE}
float field(vec3 p){
  return snoise(p*1.1 + vec3(uTime*0.18, uTime*0.12, 0.0)) * 0.6
       + snoise(p*2.4 - vec3(0.0, uTime*0.25, uTime*0.1)) * 0.25;
}
void main(){
  vec3 p = position;
  float n = field(normalize(p) + vec3(uMouse*0.35, 0.0));
  vec3 displaced = p + normal * n * uAmp;
  // recompute normal via neighbours
  vec3 up = abs(normal.y) > 0.99 ? vec3(1.0,0.0,0.0) : vec3(0.0,1.0,0.0);
  vec3 t = normalize(cross(normal, up));
  vec3 b = normalize(cross(normal, t));
  float e = 0.01;
  vec3 pa = p + t*e; vec3 pb = p + b*e;
  pa += normalize(pa) * field(normalize(pa) + vec3(uMouse*0.35,0.0)) * uAmp;
  pb += normalize(pb) * field(normalize(pb) + vec3(uMouse*0.35,0.0)) * uAmp;
  vec3 nrm = normalize(cross(pa - displaced, pb - displaced));
  if (dot(nrm, normal) < 0.0) nrm = -nrm;
  vNoise = n;
  vNormal = normalize(normalMatrix * nrm);
  vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const blobFragment = /* glsl */ `
uniform float uTime;
varying vec3 vNormal; varying vec3 vView; varying float vNoise;
vec3 palette(float t){
  // blue -> cyan -> warm amber -> violet (iridescent sweep)
  vec3 a=vec3(0.5,0.5,0.6), b=vec3(0.5,0.45,0.4), c=vec3(1.0,1.0,1.0), d=vec3(0.58,0.42,0.22);
  return a + b*cos(6.28318*(c*t + d));
}
void main(){
  float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.4);
  vec3 L = normalize(vec3(-0.6, 0.8, 0.6));
  float diff = max(dot(vNormal, L), 0.0);
  float spec = pow(max(dot(reflect(-L, vNormal), vView), 0.0), 42.0);
  vec3 base = mix(vec3(0.02,0.03,0.06), vec3(0.05,0.12,0.25), diff);
  vec3 irid = palette(fres*0.9 + vNoise*0.35 + uTime*0.03);
  vec3 col = base + irid * (fres*1.25 + 0.06) + spec * vec3(0.85,0.95,1.0)*0.8;
  col += vec3(0.29,0.62,1.0) * pow(fres, 4.0) * 0.6;
  gl_FragColor = vec4(col, 1.0);
}`;

export function initHero(canvas, { reduceMotion = false } = {}) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true }) || canvas.getContext("webgl", { antialias: true, alpha: true });
  if (!gl) throw new Error("WebGL not supported");

  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  const group = new THREE.Group();
  scene.add(group);

  // Blob
  const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.38 }, uMouse: { value: new THREE.Vector2() } };
  const detail = innerWidth < 700 ? 64 : 120;
  const blob = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.35, detail),
    new THREE.ShaderMaterial({ vertexShader: blobVertex, fragmentShader: blobFragment, uniforms })
  );
  group.add(blob);

  // Orbit ring of points
  const ringGeo = new THREE.BufferGeometry();
  const RING = 900;
  const rp = new Float32Array(RING * 3);
  for (let i = 0; i < RING; i++) {
    const a = (i / RING) * Math.PI * 2;
    const r = 2.25 + (Math.random() - 0.5) * 0.35;
    rp[i * 3] = Math.cos(a) * r;
    rp[i * 3 + 1] = (Math.random() - 0.5) * 0.06;
    rp[i * 3 + 2] = Math.sin(a) * r;
  }
  ringGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  const ring = new THREE.Points(ringGeo, new THREE.PointsMaterial({ color: 0x5ce1e6, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false }));
  ring.rotation.set(1.15, 0, 0.35);
  group.add(ring);

  // Starfield
  const STARS = innerWidth < 700 ? 500 : 1200;
  const sp = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const r = 6 + Math.random() * 14;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    sp[i * 3] = r * Math.sin(p) * Math.cos(t);
    sp[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    sp[i * 3 + 2] = -Math.abs(r * Math.cos(p));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0.5, depthWrite: false }));
  scene.add(stars);

  // Small satellite cubes (nod to the "blocky" shorts + products orbiting)
  const sats = [];
  const satMat = new THREE.MeshBasicMaterial({ color: 0xe8e8e8, wireframe: true, transparent: true, opacity: 0.35 });
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), satMat);
    m.userData = { a: (i / 6) * Math.PI * 2, r: 2.25, s: 0.15 + Math.random() * 0.1 };
    ring.add(m);
    sats.push(m);
  }

  // Layout: blob to the right on desktop, centered behind text on mobile
  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const mobile = w < 900;
    group.position.set(mobile ? 0.4 : 1.9, mobile ? 0.9 : 0.1, 0);
    group.scale.setScalar(mobile ? 0.78 : 1);
  };
  layout();
  addEventListener("resize", layout);

  // Input
  const mouse = new THREE.Vector2();
  const target = new THREE.Vector2();
  addEventListener("pointermove", (e) => {
    target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  }, { passive: true });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) clock.getDelta(); });

  const clock = new THREE.Clock();
  let t = 0;
  const frame = () => {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    t += reduceMotion ? 0 : dt;
    mouse.lerp(target, 0.05);

    const scroll = Math.min(scrollY / innerHeight, 1.2);
    uniforms.uTime.value = t;
    uniforms.uMouse.value.copy(mouse);
    uniforms.uAmp.value = 0.38 + scroll * 0.25 + Math.abs(mouse.x) * 0.06;

    blob.rotation.y = t * 0.12 + mouse.x * 0.4;
    blob.rotation.x = mouse.y * 0.3;
    ring.rotation.z = 0.35 + t * 0.08;
    sats.forEach((m, i) => {
      const a = m.userData.a + t * m.userData.s;
      m.position.set(Math.cos(a) * m.userData.r, 0, Math.sin(a) * m.userData.r);
      m.rotation.set(t + i, t * 0.7, 0);
    });
    stars.rotation.y = t * 0.01 + mouse.x * 0.05;
    stars.rotation.x = mouse.y * 0.03;

    group.rotation.x = scroll * 0.6;
    camera.position.z = 6.2 + scroll * 1.6;
    camera.position.y = -scroll * 0.6;

    renderer.render(scene, camera);
  };

  return new Promise((resolve) => {
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
    frame();
    resolve();
  });
}
