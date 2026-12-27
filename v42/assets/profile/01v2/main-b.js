import * as THREE from './three.module.js';

// ---------------------------------------------------------------------------
// 01B 来路 · 本地 Three.js PBR 地质剖面实体模型概念
// 同一块大陆被切开：六层材质与嵌入物对应六层来路，实体铭牌，无悬浮 UI
// ---------------------------------------------------------------------------
const TOP = 0.66;
const TX = 22.4, TZ = 13.4;
const W = 11.4, D = 3.6;     // 剖面块尺寸
const X0 = 1.45, Z0 = 0.35;  // 剖面块中心
const Y0 = TOP + 0.22;       // 剖面块底面高度
const FRONT = D / 2;

const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1.5, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090e0c);
scene.fog = new THREE.FogExp2(0x090e0c, 0.011);

const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 120);
const camTarget = new THREE.Vector3(-2.25, 1.62, 0.35);
function setCamera() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  if (w < 760) {
    camera.fov = 46;
    camera.position.set(10.0, 15.2, 37.5);
    camTarget.set(-0.35, 2.15, 0.9);
  } else if (w < 1150) {
    camera.fov = 33;
    camera.position.set(6.8, 9.8, 23.5);
    camTarget.set(-1.25, 1.55, 0.45);
  } else {
    camera.fov = 30;
    camera.position.set(6.2, 9.2, 22.5);
    camTarget.set(-1.2, 1.45, 0.4);
  }
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();
}
setCamera();

// ---------------------------------------------------------------------------
// 基础工具
// ---------------------------------------------------------------------------
function mulberry32(a) {
  return function () {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261227);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hash2(ix, iz) {
  let n = ix * 374761393 + iz * 668265263;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return ((n >>> 0) % 100000) / 100000;
}
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm(x, z) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) { s += amp * vnoise(x * f, z * f); amp *= 0.5; f *= 2.03; }
  return s;
}

// ---------------------------------------------------------------------------
// 程序化贴图
// ---------------------------------------------------------------------------
function makeEnvTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#39433f'); bg.addColorStop(0.42, '#232b28'); bg.addColorStop(1, '#0a0e0c');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  let rad = g.createRadialGradient(250, 150, 5, 250, 150, 220);
  rad.addColorStop(0, 'rgba(255,248,236,1)'); rad.addColorStop(0.24, 'rgba(255,243,224,.95)'); rad.addColorStop(1, 'rgba(255,240,220,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 560, 420);
  rad = g.createRadialGradient(790, 190, 4, 790, 190, 190);
  rad.addColorStop(0, 'rgba(196,225,242,.95)'); rad.addColorStop(0.3, 'rgba(143,184,207,.55)'); rad.addColorStop(1, 'rgba(100,140,160,0)');
  g.fillStyle = rad; g.fillRect(560, 0, 464, 420);
  rad = g.createRadialGradient(510, 58, 5, 510, 58, 330);
  rad.addColorStop(0, 'rgba(255,255,250,.95)'); rad.addColorStop(0.35, 'rgba(235,245,240,.4)'); rad.addColorStop(1, 'rgba(220,240,230,0)');
  g.fillStyle = rad; g.fillRect(120, 0, 800, 260);
  rad = g.createRadialGradient(890, 400, 5, 890, 400, 160);
  rad.addColorStop(0, 'rgba(255,150,90,.5)'); rad.addColorStop(1, 'rgba(255,120,60,0)');
  g.fillStyle = rad; g.fillRect(700, 250, 324, 262);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeConcreteTexture() {
  const size = 512;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n1 = vnoise(x * 0.025, y * 0.025), n2 = vnoise(x * 0.11 + 9, y * 0.11 + 5), n3 = vnoise(x * 0.4 + 3, y * 0.4 + 7);
    let v = 187 + (n1 - 0.5) * 30 + (n2 - 0.5) * 16 + (n3 - 0.5) * 8;
    const i = (y * size + x) * 4;
    img.data[i] = v * 0.995; img.data[i + 1] = v * 1.0; img.data[i + 2] = v * 0.985; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${80 + rng() * 50},${85 + rng() * 45},${80 + rng() * 40},${0.025 + rng() * 0.055})`;
    g.lineWidth = 0.4 + rng() * 1.6;
    g.beginPath();
    let x = rng() * size, y = rng() * size;
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rng() - 0.45) * 95; y += (rng() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 1700; i++) {
    g.fillStyle = `rgba(${rng() > 0.5 ? 70 : 235},${rng() > 0.5 ? 75 : 238},${rng() > 0.5 ? 70 : 232},${0.04 + rng() * 0.08})`;
    g.beginPath(); g.arc(rng() * size, rng() * size, 0.3 + rng() * 1.25, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 2.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGrainTexture(baseR, baseG, baseB, speck = 0.2, rep = [4, 1.4]) {
  const size = 512;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = (fbm(x * 0.035 + 3, y * 0.035 + 7) - 0.5) * 0.5 + (vnoise(x * 0.35, y * 0.35) - 0.5) * 0.35 + (vnoise(x * 1.4, y * 1.4) - 0.5) * 0.2;
    const f = 1 + n * speck * 2;
    const i = (y * size + x) * 4;
    img.data[i] = clamp(baseR * f, 0, 255); img.data[i + 1] = clamp(baseG * f, 0, 255); img.data[i + 2] = clamp(baseB * f, 0, 255); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
function makeSandTexture() {
  const size = 512;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n1 = fbm(x * 0.03 + 4, y * 0.03 + 9), n2 = vnoise(x * 0.5, y * 0.5);
    // 水平层理
    const band = Math.sin((y + n1 * 26) * 0.22) * 0.5 + 0.5;
    let v = 175 + (n1 - 0.5) * 46 + (n2 - 0.5) * 20 + (band - 0.5) * 26;
    const i = (y * size + x) * 4;
    img.data[i] = clamp(v, 0, 255); img.data[i + 1] = clamp(v * 0.98, 0, 255); img.data[i + 2] = clamp(v * 0.94, 0, 255); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3.2, 1);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}
function makeTerrainTexture() {
  const size = 512;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n1 = fbm(x * 0.03 + 4, y * 0.03 + 9), n2 = fbm(x * 0.12 + 2, y * 0.12 + 5), n3 = vnoise(x * 0.8, y * 0.8);
    const v = 200 + (n1 - 0.5) * 46 + (n2 - 0.5) * 26 + (n3 - 0.5) * 16;
    const i = (y * size + x) * 4;
    img.data[i] = clamp(v, 0, 255); img.data[i + 1] = clamp(v * 1.01, 0, 255); img.data[i + 2] = clamp(v * 0.97, 0, 255); img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 6000; i++) {
    const dark = rng() > 0.5;
    g.fillStyle = dark ? `rgba(40,55,45,${0.04 + rng() * 0.08})` : `rgba(240,240,225,${0.03 + rng() * 0.07})`;
    g.beginPath(); g.arc(rng() * size, rng() * size, 0.35 + rng() * 1.1, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4.2, 1.4);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// 层铭牌（实体贴面）
function makeLayerTexture(code, name, sub) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 180;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1024, 180);
  bg.addColorStop(0, '#2a231b'); bg.addColorStop(0.5, '#1b1713'); bg.addColorStop(1, '#2a2118');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 180);
  for (let y = 0; y < 180; y += 2) { g.fillStyle = `rgba(210,170,120,${0.018 + rng() * 0.022})`; g.fillRect(0, y, 1024, 1); }
  g.strokeStyle = 'rgba(200,150,92,.7)'; g.lineWidth = 4; g.strokeRect(12, 12, 1000, 156);
  g.strokeStyle = 'rgba(200,150,92,.22)'; g.lineWidth = 1.5; g.strokeRect(22, 22, 980, 136);
  g.textBaseline = 'middle';
  g.fillStyle = '#e2aa6c'; g.font = '600 62px "IBM Plex Mono", monospace'; g.fillText(code, 46, 74);
  g.fillStyle = '#f7eedc'; g.font = '600 70px "Noto Sans CJK SC", "Source Han Sans SC", sans-serif'; g.fillText(name, 246, 72);
  g.fillStyle = 'rgba(215,196,166,.72)'; g.font = '400 34px "Noto Sans CJK SC", sans-serif'; g.fillText(sub, 48, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

// ---------------------------------------------------------------------------
// 环境与灯光
// ---------------------------------------------------------------------------
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = makeEnvTexture();
scene.environment = pmrem.fromEquirectangular(envTex).texture;
envTex.dispose();

scene.add(new THREE.HemisphereLight(0xb9c9bf, 0x060a08, 0.19));
const key = new THREE.DirectionalLight(0xfff0db, 3.45);
key.position.set(-9.5, 14.5, 8.5);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.camera.left = -15; key.shadow.camera.right = 15;
key.shadow.camera.top = 13; key.shadow.camera.bottom = -11;
key.shadow.camera.near = 2; key.shadow.camera.far = 48;
key.shadow.bias = -0.00038;
key.shadow.normalBias = 0.022;
key.shadow.radius = 3.2;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9cc8e4, 1.75);
rim.position.set(13, 8.5, -12);
scene.add(rim);
const fill = new THREE.DirectionalLight(0xffe7d0, 0.1);
fill.position.set(8, 5.5, 13);
scene.add(fill);
const pool = new THREE.SpotLight(0xfff1dc, 280, 46, 0.5, 0.93, 1.35);
pool.position.set(-4.5, 18, 7.5);
pool.target.position.set(1.0, 1.8, 0);
scene.add(pool); scene.add(pool.target);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  new THREE.MeshStandardMaterial({ color: 0x0d1210, roughness: 0.56, metalness: 0.08, envMapIntensity: 0.32 })
);
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; floor.receiveShadow = true; scene.add(floor);

// ---------------------------------------------------------------------------
// 冷灰矿物混凝土桌面
// ---------------------------------------------------------------------------
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
const concreteTex = makeConcreteTexture();
const tableMat = new THREE.MeshStandardMaterial({
  map: concreteTex, bumpMap: concreteTex, bumpScale: 0.035,
  color: 0x6c716d, roughness: 0.44, metalness: 0.07, envMapIntensity: 0.86
});
const tableGeo = new THREE.ExtrudeGeometry(roundedRectShape(TX, TZ, 0.42), {
  depth: 0.56, bevelEnabled: true, bevelThickness: 0.075, bevelSize: 0.075, bevelSegments: 4, curveSegments: 12
});
tableGeo.rotateX(-Math.PI / 2);
const table = new THREE.Mesh(tableGeo, tableMat);
table.position.set(1.2, TOP - 0.56 - 0.075, 0.2);
table.castShadow = true; table.receiveShadow = true; scene.add(table);
const skirt = new THREE.Mesh(new THREE.BoxGeometry(TX - 0.55, 0.18, TZ - 0.55), new THREE.MeshStandardMaterial({ color: 0x171c19, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.7 }));
skirt.position.set(1.2, 0.09, 0.2); skirt.castShadow = true; skirt.receiveShadow = true; scene.add(skirt);

// ---------------------------------------------------------------------------
// 材质
// ---------------------------------------------------------------------------
const brass = new THREE.MeshStandardMaterial({ color: 0xc08b4f, roughness: 0.26, metalness: 1.0, envMapIntensity: 1.15 });
const brassDull = new THREE.MeshStandardMaterial({ color: 0xa9824f, roughness: 0.42, metalness: 0.9, envMapIntensity: 0.95 });
const copper = new THREE.MeshStandardMaterial({ color: 0xaa5a34, roughness: 0.35, metalness: 0.78, envMapIntensity: 1.0 });
const charcoal = new THREE.MeshStandardMaterial({ color: 0x1e2522, roughness: 0.48, metalness: 0.32, envMapIntensity: 0.7 });
const steelBlue = new THREE.MeshStandardMaterial({ color: 0x55616b, roughness: 0.36, metalness: 0.78, envMapIntensity: 1.0 });
const ceramic = new THREE.MeshStandardMaterial({ color: 0xd0c8b4, roughness: 0.45, metalness: 0.02, envMapIntensity: 0.62 });
const stoneLight = new THREE.MeshStandardMaterial({ color: 0x999487, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.5 });
const glassDark = new THREE.MeshStandardMaterial({ color: 0x102c27, roughness: 0.14, metalness: 0.58, envMapIntensity: 1.2 });

const graniteTex = makeGrainTexture(150, 148, 138, 0.26, [4.5, 1.4]);
const graniteMat = new THREE.MeshStandardMaterial({ map: graniteTex, bumpMap: graniteTex, bumpScale: 0.02, color: 0x6a6a62, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.7 });
const slateTex = makeGrainTexture(70, 82, 78, 0.2, [4.5, 1.4]);
const slateMat = new THREE.MeshStandardMaterial({ map: slateTex, bumpMap: slateTex, bumpScale: 0.014, color: 0x4a5652, roughness: 0.52, metalness: 0.2, envMapIntensity: 0.75 });
const sandTex = makeSandTexture();
const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, bumpMap: sandTex, bumpScale: 0.04, color: 0xc7a27c, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.4 });
const sandDarkMat = new THREE.MeshStandardMaterial({ map: sandTex, bumpMap: sandTex, bumpScale: 0.04, color: 0x96633f, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.38 });
const sandLightMat = new THREE.MeshStandardMaterial({ map: sandTex, bumpMap: sandTex, bumpScale: 0.04, color: 0xd8b58f, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.4 });
const pineMat = new THREE.MeshStandardMaterial({ map: makeGrainTexture(58, 88, 70, 0.2, [4.5, 1.4]), bumpMap: slateTex, bumpScale: 0.015, color: 0x3e5c48, roughness: 0.82, metalness: 0.02, envMapIntensity: 0.45 });
const acrylicMat = new THREE.MeshPhysicalMaterial({
  color: 0x1c4339, roughness: 0.3, metalness: 0.02, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 0.3, clearcoat: 0.12, clearcoatRoughness: 0.2
});
const plinthMat = new THREE.MeshStandardMaterial({ color: 0x181d1a, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.75 });

// ---------------------------------------------------------------------------
// 剖面块
// ---------------------------------------------------------------------------
const block = new THREE.Group();
block.position.set(X0, Y0, Z0);
scene.add(block);

function bBox(w, h, d, x, y, z, mat, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; block.add(m); return m;
}
function bCylZ(r, h, x, y, z, mat, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; block.add(m); return m;
}
function bTube(points, r, mat, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2])), closed);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, r, 6, closed), mat);
  m.castShadow = true; block.add(m); return m;
}
function bTorus(r, tube, x, y, z, mat, rx = Math.PI / 2, ry = 0) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 56), mat);
  m.rotation.x = rx; m.rotation.y = ry; m.position.set(x, y, z); m.castShadow = true; block.add(m); return m;
}
function bPlane(w, h, x, y, z, mat, ry = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.rotation.x = rx; block.add(m); return m;
}

// 黑钢底托 + 黄铜嵌边
bBox(W + 0.7, 0.2, D + 0.7, 0, -0.1, 0, plinthMat);
bBox(W + 0.76, 0.024, 0.03, 0, 0.0, FRONT + 0.35, brass);
bBox(0.03, 0.024, D + 0.7, -W / 2 - 0.35, 0.0, 0, brass);
bBox(0.03, 0.024, D + 0.7, W / 2 + 0.35, 0.0, 0, brass);

const LAYERS = [
  { code: 'L-01', name: '数学建模', sub: '底层 · 抽象与推演', h: 0.68 },
  { code: 'L-02', name: '软件工程', sub: '可运行 · 可维护', h: 0.54 },
  { code: 'L-03', name: '数据与规则', sub: '只读约束 · 过程留痕', h: 0.46 },
  { code: 'L-04', name: '区域产业风洞', sub: '县域结构 · 路径比较', h: 0.60 },
  { code: 'L-05', name: '企业工作台', sub: '经营闭环 · 20260002 客户实例', h: 0.62 },
  { code: 'L-06', name: '数字创造与未来教育', sub: '表层 · 作品与教育', h: 0.52 },
];
const yAt = [];
{
  let y = 0;
  for (const L of LAYERS) { yAt.push(y); y += L.h; }
}
const totalH = yAt[5] + LAYERS[5].h;

// 每层右侧实体黄铜铭牌
function addLayerPlate(i, zOff = 0) {
  const L = LAYERS[i];
  const h = Math.min(L.h - 0.1, 0.4);
  const w = 3.1;
  const tex = makeLayerTexture(L.code, L.name, L.sub);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.58, envMapIntensity: 0.9 });
  const y = yAt[i] + L.h / 2;
  // 深色底座垫片，让铭牌物理嵌在剖面上
  bBox(w + 0.08, h + 0.08, 0.03, 3.78, y, FRONT + zOff + 0.015, charcoal);
  bPlane(w, h, 3.78, y, FRONT + zOff + 0.036, mat);
}

// —— L-01 数学建模：花岗岩基座 + 黄铜曲线、坐标系与几何体 ——
{
  const y = yAt[0], h = LAYERS[0].h;
  bBox(W, h, D, 0, y + h / 2, 0, graniteMat);
  const zf = FRONT + 0.012, cy = y + h / 2;
  // 坐标基线与刻度
  bBox(6.8, 0.014, 0.02, -1.8, cy - 0.22, zf, brass);
  bBox(0.014, 0.42, 0.02, -5.0, cy, zf, brass);
  for (let i = 0; i < 17; i++) bBox(0.012, i % 4 === 0 ? 0.07 : 0.035, 0.018, -5.0 + i * 0.42, cy - 0.22, zf, brassDull);
  // 正弦曲线 + 叠加谐波
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const x = -4.9 + i / 60 * 6.4;
      const yy = cy + Math.sin((x + 5.0) * (k === 0 ? 1.75 : 3.1) + k * 1.2) * (k === 0 ? 0.16 : 0.075);
      pts.push([x, yy, zf + 0.012 + k * 0.006]);
    }
    bTube(pts, k === 0 ? 0.016 : 0.011, k === 0 ? brass : copper);
  }
  // 黄金螺旋
  const sp = [];
  for (let i = 0; i <= 46; i++) {
    const th = i / 46 * Math.PI * 3.4, r = 0.035 * Math.exp(th * 0.2);
    sp.push([-3.75 + Math.cos(th) * r, cy + 0.02 + Math.sin(th) * r, zf + 0.022]);
  }
  bTube(sp, 0.012, brass);
  // 嵌入的半凸几何体
  const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), brass);
  octa.position.set(-1.1, cy + 0.02, zf + 0.07); octa.castShadow = true; block.add(octa);
  const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), ceramic);
  ico.position.set(-0.35, cy - 0.02, zf + 0.06); ico.rotation.y = 0.5; ico.castShadow = true; block.add(ico);
  const tet = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16, 0), copper);
  tet.position.set(0.5, cy - 0.06, zf + 0.055); tet.rotation.set(0.4, 0.7, 0.2); tet.castShadow = true; block.add(tet);
  addLayerPlate(0);
}

// —— L-02 软件工程：加工钢板 + 铜电路 + 螺栓 + 齿轮 ——
{
  const y = yAt[1], h = LAYERS[1].h;
  bBox(W, h, D, 0, y + h / 2, 0, steelBlue);
  const zf = FRONT + 0.012, cy = y + h / 2;
  // 面板拼缝
  bBox(0.018, h * 0.8, 0.02, -2.25, cy, zf, charcoal);
  bBox(4.4, 0.018, 0.02, -3.1, cy, zf, charcoal);
  // 铜电路走线（折线）
  const traces = [
    [[-4.95, cy - 0.13], [-4.2, cy - 0.13], [-4.2, cy + 0.05], [-3.3, cy + 0.05]],
    [[-4.95, cy - 0.05], [-4.5, cy - 0.05], [-4.5, cy + 0.13], [-3.6, cy + 0.13], [-3.6, cy + 0.18]],
    [[-3.0, cy - 0.15], [-2.55, cy - 0.15], [-2.55, cy + 0.02], [-1.7, cy + 0.02], [-1.7, cy + 0.12]],
    [[-2.95, cy + 0.15], [-2.1, cy + 0.15], [-2.1, cy + 0.07], [-0.9, cy + 0.07]],
    [[-1.75, cy - 0.13], [-1.35, cy - 0.13], [-1.35, cy - 0.02], [-0.45, cy - 0.02]],
  ];
  for (const tr of traces) {
    for (let k = 0; k < tr.length - 1; k++) {
      const [x1, y1] = tr[k], [x2, y2] = tr[k + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const m = bBox(len + 0.02, 0.022, 0.022, (x1 + x2) / 2, (y1 + y2) / 2, zf + 0.012, copper);
      if (Math.abs(x2 - x1) < 1e-4) m.rotation.z = Math.PI / 2;
    }
    const ex = tr[tr.length - 1][0], ey = tr[tr.length - 1][1];
    bCylZ(0.036, 0.035, ex, ey, zf + 0.024, brass, 18);
  }
  // 螺栓
  for (let i = 0; i < 6; i++) bCylZ(0.032, 0.03, -4.9 + i * 1.05, y + 0.07, zf + 0.02, brassDull, 6);
  // 齿轮
  const gx = 0.82, gy = cy + 0.02;
  bCylZ(0.12, 0.045, gx, gy, zf + 0.022, brass, 24);
  bCylZ(0.045, 0.055, gx, gy, zf + 0.028, charcoal, 16);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    const t = bBox(0.045, 0.05, 0.04, gx + Math.cos(a) * 0.14, gy + Math.sin(a) * 0.14, zf + 0.02, brass);
    t.rotation.z = a;
  }
  addLayerPlate(1);
}

// —— L-03 数据与规则：哑光石墨 + 黄铜标尺、柱列与十字准星 ——
{
  const y = yAt[2], h = LAYERS[2].h;
  bBox(W, h, D, 0, y + h / 2, 0, slateMat);
  const zf = FRONT + 0.012, cy = y + h / 2;
  // 标尺线
  bBox(6.9, 0.016, 0.02, -1.85, cy - 0.16, zf, brassDull);
  for (let i = 0; i < 28; i++) bBox(0.012, i % 5 === 0 ? 0.08 : 0.04, 0.018, -5.2 + i * 0.25, cy - 0.12, zf, brassDull);
  // 柱列（只读指标）
  const heights = [0.12, 0.2, 0.16, 0.26, 0.22, 0.3, 0.24, 0.18, 0.28, 0.2, 0.15, 0.23];
  for (let i = 0; i < heights.length; i++) {
    bBox(0.07, heights[i], 0.03, -5.0 + i * 0.135, cy + 0.04 + heights[i] / 2, zf, i % 4 === 0 ? copper : brass);
  }
  // 十字准星与规则环
  bTorus(0.16, 0.012, -2.45, cy + 0.02, zf + 0.022, brass);
  bBox(0.42, 0.014, 0.02, -2.45, cy + 0.02, zf + 0.026, brass);
  bBox(0.014, 0.42, 0.02, -2.45, cy + 0.02, zf + 0.026, brass);
  // 三条规则勾线
  for (let i = 0; i < 3; i++) {
    const yy = cy + 0.15 - i * 0.13;
    bBox(0.52, 0.026, 0.022, -1.35, yy, zf + 0.018, i === 1 ? copper : brassDull);
    bBox(0.14, 0.026, 0.022, -1.58, yy + 0.045, zf + 0.018, brassDull).rotation.z = Math.PI / 4;
  }
  addLayerPlate(2);
}

// —— L-04 区域产业风洞：砂岩层理 + 等高梯田 + 风洞铜环 ——
{
  const y = yAt[3], h = LAYERS[3].h;
  // 三段不同色砂岩叠层，前缘略挑出
  bBox(W, 0.2, D, 0, y + 0.1, 0, sandDarkMat);
  bBox(W - 0.06, 0.2, D + 0.04, 0, y + 0.3, 0.02, sandMat);
  bBox(W + 0.02, 0.2, D + 0.07, 0, y + 0.5, 0.035, sandLightMat);
  const zf = FRONT + 0.085, cy = y + h / 2;
  // 等高线梯田（铜色层板由左向右抬升）
  for (let i = 0; i < 7; i++) {
    const w = 2.2 - i * 0.25;
    bBox(w, 0.03, 0.05 + i * 0.012, -4.0 + w / 2, cy - 0.16 + i * 0.047, zf + 0.01, i % 3 === 2 ? brassDull : sandLightMat);
  }
  // 风洞半圆环 + 三条流线
  bTorus(0.22, 0.018, -1.25, cy + 0.02, zf + 0.02, brass, 0, 0);
  for (let i = 0; i < 3; i++) {
    bBox(1.5, 0.014, 0.02, -0.35, cy - 0.08 + i * 0.09, zf + 0.025, i === 1 ? brass : brassDull);
    bBox(0.06, 0.03, 0.026, -0.35 + 0.75, cy - 0.08 + i * 0.09, zf + 0.025, copper);
  }
  // 小三角山体（金属）
  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 4), copper);
  peak.position.set(-2.05, cy + 0.05, zf + 0.06); peak.rotation.y = Math.PI / 4; peak.castShadow = true; block.add(peak);
  addLayerPlate(3, 0.085);
}

// —— L-05 企业工作台：敞口剖面展柜 + 黄铜环路与内嵌城市 ——
{
  const y = yAt[4], h = LAYERS[4].h;
  // 深色哑光背板与底板，避免镜面反射盖住微缩城市
  bBox(W - 0.08, h - 0.06, 0.08, 0, y + h / 2, -D / 2 + 0.09, charcoal);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x12201b, roughness: 0.56, metalness: 0.16, envMapIntensity: 0.45 });
  bBox(W - 0.1, 0.04, D - 0.18, 0, y + 0.045, -0.02, floorMat);
  const cy = y + 0.085;
  // 环路 A（左）：黄铜环 + 九座塔楼
  bTorus(0.44, 0.022, -3.35, cy + 0.02, 0.45, brass, Math.PI / 2, 0);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const hh = 0.3 + (i % 3) * 0.075;
    const x = -3.35 + Math.cos(a) * 0.29, z = 0.45 + Math.sin(a) * 0.29;
    bBox(0.11, hh, 0.11, x, cy + hh / 2, z, i % 3 === 0 ? charcoal : (i % 3 === 1 ? ceramic : stoneLight));
    bBox(0.118, 0.024, 0.118, x, cy + hh * 0.66, z, glassDark);
    bBox(0.118, 0.02, 0.118, x, cy + hh * 0.38, z, glassDark);
  }
  bBox(0.12, 0.5, 0.12, -3.35, cy + 0.25, 0.45, copper);
  bBox(0.13, 0.03, 0.13, -3.35, cy + 0.515, 0.45, brass);
  // 前排天际线（靠近切面，层次清晰）
  const frontSky = [[-2.35, 0.16, 0.34], [-2.08, 0.13, 0.44], [-1.8, 0.16, 0.3], [-1.5, 0.12, 0.48], [-1.2, 0.16, 0.36], [-0.9, 0.14, 0.46], [-0.6, 0.17, 0.32], [-0.28, 0.13, 0.5], [0.02, 0.16, 0.38], [0.32, 0.13, 0.44], [0.62, 0.15, 0.34], [0.92, 0.13, 0.42]];
  for (let i = 0; i < frontSky.length; i++) {
    const [x, w, hh] = frontSky[i], z = 1.18 + (i % 2) * 0.22;
    const mat = i % 3 === 0 ? stoneLight : (i % 3 === 1 ? steelBlue : ceramic);
    bBox(w, hh, w, x, cy + hh / 2, z, mat);
    bBox(w + 0.008, hh * 0.13, w + 0.008, x, cy + hh * 0.7, z, glassDark);
    bBox(w + 0.008, hh * 0.11, w + 0.008, x, cy + hh * 0.42, z, glassDark);
    bBox(w * 0.64, 0.028, w * 0.64, x, cy + hh + 0.014, z, i % 2 ? charcoal : copper);
  }
  // 环路 B（右）：企业世界环
  bTorus(0.52, 0.02, 1.25, cy + 0.02, 0.62, brass, Math.PI / 2, 0);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.3, x = 1.25 + Math.cos(a) * 0.5, z = 0.62 + Math.sin(a) * 0.5;
    const hh = 0.24 + (i % 2) * 0.12;
    bBox(0.14, hh, 0.14, x, cy + hh / 2, z, i % 2 ? ceramic : stoneLight);
    bBox(0.148, 0.024, 0.148, x, cy + hh * 0.64, z, glassDark);
    bBox(0.148, 0.02, 0.148, x, cy + hh * 0.36, z, glassDark);
  }
  bBox(0.16, 0.54, 0.16, 1.25, cy + 0.27, 0.62, charcoal);
  bBox(0.17, 0.03, 0.17, 1.25, cy + 0.555, 0.62, brass);
  // 剖切面黄铜包边
  bBox(W + 0.04, 0.03, 0.03, 0, y + 0.015, FRONT, brass);
  bBox(W + 0.04, 0.03, 0.03, 0, y + h - 0.015, FRONT, brass);
  bBox(0.035, h, 0.035, -W / 2 + 0.01, y + h / 2, FRONT, brass);
  bBox(0.035, h, 0.035, W / 2 - 0.01, y + h / 2, FRONT, brass);
  // 内部暖光 + 琥珀节点
  const pl = new THREE.PointLight(0xff8a45, 1.5, 2.2, 2);
  pl.position.set(-3.35, y + 0.46, 0.7); block.add(pl);
  for (const lx of [-0.8, 0.9]) { const q = new THREE.PointLight(0xffd3a6, 1.8, 2.6, 2); q.position.set(lx, y + 0.42, 1.25); block.add(q); }
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffa26a, emissive: 0xff5a1f, emissiveIntensity: 2.6, roughness: 0.2 }));
  glow.position.set(-3.35, cy + 0.55, 0.45); block.add(glow);
  addLayerPlate(4);
}

// —— L-06 数字创造与未来教育：地表地形 + 校园/观测位 + 植被 ——
let topHeightFn;
{
  const y = yAt[5], h = LAYERS[5].h;
  bBox(W, h, D, 0, y + h / 2, 0, pineMat);
  const baseTop = y + h;
  // 表面地形：边缘归零，中间为左侧山地 + 右侧校园台地
  topHeightFn = (lx, lz) => {
    const edge = smoothstep(0, 0.75, Math.min(W / 2 - Math.abs(lx), D / 2 - Math.abs(lz)));
    const m1 = Math.exp(-(((lx + 3.7) / 1.8) ** 2 + ((lz + 0.1) / 1.15) ** 2) * 1.55) * 0.66;
    const m2 = Math.exp(-(((lx + 2.5) / 1.0) ** 2 + ((lz + 0.45) / 0.85) ** 2) * 1.8) * 0.28;
    const camp = Math.exp(-(((lx - 3.55) / 1.5) ** 2 + ((lz - 0.55) / 0.95) ** 2) * 2.1) * 0.09;
    const work = Math.exp(-(((lx + 0.6) / 0.95) ** 2 + ((lz - 0.95) / 0.6) ** 2) * 2.2) * 0.055;
    const n = 0.035 + (fbm(lx * 2.1 + 7, lz * 2.1 + 3) - 0.5) * 0.07;
    return Math.max(0, (n + m1 + m2 + camp + work) * edge);
  };
  const terGeo = new THREE.PlaneGeometry(W, D, 160, 52);
  terGeo.rotateX(-Math.PI / 2);
  const pos = terGeo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color(0x112119), cMid = new THREE.Color(0x1d3227), cHigh = new THREE.Color(0x2f4638), cPeak = new THREE.Color(0x4a5c4b);
  const tmpC = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), lz = pos.getZ(i);
    const hh = topHeightFn(lx, lz);
    pos.setY(i, hh);
    const n = clamp(hh / 0.9, 0, 1);
    if (n < 0.3) tmpC.copy(cLow).lerp(cMid, n / 0.3);
    else if (n < 0.72) tmpC.copy(cMid).lerp(cHigh, (n - 0.3) / 0.42);
    else tmpC.copy(cHigh).lerp(cPeak, (n - 0.72) / 0.28);
    const g = 0.9 + fbm(lx * 5 + 2, lz * 5 + 5) * 0.2;
    cols[i * 3] = tmpC.r * g; cols[i * 3 + 1] = tmpC.g * g; cols[i * 3 + 2] = tmpC.b * g;
  }
  terGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  terGeo.computeVertexNormals();
  const tTex = makeTerrainTexture();
  const terMat = new THREE.MeshStandardMaterial({ map: tTex, bumpMap: tTex, bumpScale: 0.03, vertexColors: true, roughness: 0.82, metalness: 0.03, envMapIntensity: 0.48 });
  const terrain = new THREE.Mesh(terGeo, terMat);
  terrain.position.set(0, baseTop, 0); terrain.castShadow = true; terrain.receiveShadow = true; block.add(terrain);
  const topY = (lx, lz) => baseTop + topHeightFn(lx, lz);

  // 观测位（中心黄铜盘 + 琥珀光点）
  const ox = 0.75, oz = 0.35, oy = topY(ox, oz);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 36), charcoal);
  disc.position.set(ox, oy + 0.02, oz); disc.castShadow = true; block.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.011, 8, 48), brass);
  ring.rotation.x = Math.PI / 2; ring.position.set(ox, oy + 0.045, oz); block.add(ring);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffa26a, emissive: 0xff5a1f, emissiveIntensity: 2.8, roughness: 0.2 }));
  glow.position.set(ox, oy + 0.085, oz); block.add(glow);
  const pl = new THREE.PointLight(0xff7b3a, 2.2, 2.0, 2); pl.position.set(ox, oy + 0.18, oz); block.add(pl);

  // 校园聚落（右侧台地）
  const houses = [[3.0, 0.5, 0.2, 0.13, 0.14], [3.34, 0.34, 0.17, 0.11, 0.13], [3.66, 0.55, 0.22, 0.14, 0.15], [3.86, 0.26, 0.18, 0.12, 0.13], [3.22, 0.83, 0.16, 0.1, 0.12], [2.72, 0.75, 0.15, 0.1, 0.11]];
  for (const [lx, lz, w, hh, d] of houses) {
    const gy = topY(lx, lz);
    const m = bBox(w, hh, d, lx, gy + hh / 2, lz, rng() > 0.5 ? ceramic : stoneLight);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.82, 0.085, 4), rng() > 0.35 ? copper : charcoal);
    roof.rotation.y = Math.PI / 4; roof.position.set(lx, gy + hh + 0.04, lz); roof.castShadow = true; block.add(roof);
  }
  // 校园天文台圆塔
  const obx = 4.35, obz = 0.62, oby = topY(obx, obz);
  const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 18), stoneLight); ob.position.set(obx, oby + 0.11, obz); ob.castShadow = true; block.add(ob);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), copper); dome.position.set(obx, oby + 0.22, obz); dome.castShadow = true; block.add(dome);
  // 数字工坊：铜色圆台 + 八面体
  const wx = -0.75, wz = 1.05, wy = topY(wx, wz);
  const wd = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.04, 28), glassDark); wd.position.set(wx, wy + 0.02, wz); block.add(wd);
  const wring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 40), brass); wring.rotation.x = Math.PI / 2; wring.position.set(wx, wy + 0.045, wz); block.add(wring);
  const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), brass); octa.position.set(wx, wy + 0.19, wz); octa.rotation.y = 0.5; octa.castShadow = true; block.add(octa);
  // 山顶观测塔
  const tx = -3.95, tz = -0.15, ty = topY(tx, tz);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 10), charcoal); tower.position.set(tx, ty + 0.11, tz); tower.castShadow = true; block.add(tower);
  const tcap = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.07, 10), copper); tcap.position.set(tx, ty + 0.255, tz); tcap.castShadow = true; block.add(tcap);

  // 植被：两棵锥松 + 圆冠
  const treeSpots = [];
  for (let i = 0; i < 150; i++) {
    const lx = -W / 2 + 0.25 + rng() * (W - 0.5), lz = -D / 2 + 0.25 + rng() * (D - 0.5);
    const hh = topHeightFn(lx, lz);
    if (hh < 0.015) continue;
    if (Math.hypot(lx - 3.55, lz - 0.55) < 1.05) continue;
    if (Math.hypot(lx - 0.75, lz - 0.35) < 0.42) continue;
    if (Math.hypot(lx + 0.75, lz - 1.05) < 0.42) continue;
    if (Math.hypot(lx + 3.95, lz + 0.15) < 0.2) continue;
    treeSpots.push({ lx, lz, y: topY(lx, lz), s: 0.7 + rng() * 0.65, rot: rng() * 6.28 });
    if (treeSpots.length >= 96) break;
  }
  const pineSpots = treeSpots.filter((_, i) => i % 3 !== 0);
  const roundSpots = treeSpots.filter((_, i) => i % 3 === 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, envMapIntensity: 0.36 });
  const coneGeo = new THREE.ConeGeometry(0.062, 0.16, 7);
  const roundGeo = new THREE.IcosahedronGeometry(0.055, 1);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.009, 0.014, 0.07, 5), new THREE.MeshStandardMaterial({ color: 0x3b3026, roughness: 0.92 }), treeSpots.length);
  const cones = new THREE.InstancedMesh(coneGeo, crownMat, pineSpots.length);
  const rounds = new THREE.InstancedMesh(roundGeo, crownMat, roundSpots.length);
  trunks.castShadow = cones.castShadow = rounds.castShadow = true;
  const dummy = new THREE.Object3D();
  const cA = new THREE.Color(0x1f3628), cB = new THREE.Color(0x3c5039), col = new THREE.Color();
  treeSpots.forEach((sp, i) => {
    dummy.position.set(sp.lx, sp.y + 0.035 * sp.s, sp.lz); dummy.scale.set(sp.s, sp.s, sp.s); dummy.rotation.set(0, sp.rot, 0); dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  });
  pineSpots.forEach((sp, i) => {
    dummy.position.set(sp.lx, sp.y + (0.07 + 0.08) * sp.s, sp.lz); dummy.scale.set(sp.s, sp.s * (0.9 + rng() * 0.3), sp.s); dummy.rotation.set(0, sp.rot, 0); dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix); col.copy(cA).lerp(cB, rng() * 0.8); cones.setColorAt(i, col);
  });
  roundSpots.forEach((sp, i) => {
    dummy.position.set(sp.lx, sp.y + (0.07 + 0.055) * sp.s, sp.lz); dummy.scale.set(sp.s, sp.s * 0.9, sp.s); dummy.rotation.set(0, sp.rot, 0); dummy.updateMatrix();
    rounds.setMatrixAt(i, dummy.matrix); col.copy(cB).lerp(new THREE.Color(0x556a49), rng() * 0.5); rounds.setColorAt(i, col);
  });
  [trunks, cones, rounds].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; block.add(m); });
  addLayerPlate(5);
}

// 顶盖黄铜细嵌条
bBox(W + 0.06, 0.024, 0.03, 0, totalH - 0.008, FRONT + 0.02, brass);

// 桌面主铭牌：01B 六层来路
(function deskPlate() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 180;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1024, 180);
  bg.addColorStop(0, '#2a231b'); bg.addColorStop(0.5, '#1a1612'); bg.addColorStop(1, '#2a2118');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 180);
  g.strokeStyle = 'rgba(200,150,92,.7)'; g.lineWidth = 4; g.strokeRect(12, 12, 1000, 156);
  g.textBaseline = 'middle';
  g.fillStyle = '#e2aa6c'; g.font = '600 52px "IBM Plex Mono", monospace'; g.fillText('01B', 46, 68);
  g.fillStyle = '#f7eedc'; g.font = '600 62px "Noto Sans CJK SC", sans-serif'; g.fillText('六层来路 · 判断力剖面', 190, 68);
  g.fillStyle = 'rgba(215,196,166,.7)'; g.font = '400 34px "IBM Plex Mono", monospace'; g.fillText('STRATIGRAPHY OF JUDGMENT / 2026 Q4', 48, 134);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.6, envMapIntensity: 0.9 });
  const z = 4.42, x = 1.65;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.012, 0.86), brass);
  frame.position.set(x, TOP + 0.006, z); frame.castShadow = true; scene.add(frame);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(4.78, 0.78), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + 0.016, z); m.receiveShadow = true; scene.add(m);
})();

// ---------------------------------------------------------------------------
// 后期：浅景深 + ACES/sRGB + 电影调色
// ---------------------------------------------------------------------------
const dbs = renderer.getDrawingBufferSize(new THREE.Vector2());
const rt = new THREE.WebGLRenderTarget(dbs.x, dbs.y, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType });
rt.depthTexture = new THREE.DepthTexture(dbs.x, dbs.y);
rt.depthTexture.format = THREE.DepthFormat;
rt.depthTexture.type = THREE.UnsignedIntType;

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture },
    uTexel: { value: new THREE.Vector2(1 / dbs.x, 1 / dbs.y) },
    uFocus: { value: 15.0 }, uNear: { value: camera.near }, uFar: { value: camera.far },
    uStrength: { value: 0.5 }, uMaxBlur: { value: 5.0 }
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tColor, tDepth;
    uniform vec2 uTexel;
    uniform float uFocus, uNear, uFar, uStrength, uMaxBlur;
    float linearDist(vec2 uv){
      float d = texture2D(tDepth, uv).x;
      float viewZ = (uNear * uFar) / ((uFar - uNear) * d - uFar);
      return -viewZ;
    }
    void main(){
      vec2 uv = vUv;
      float dist = linearDist(uv);
      float coc = clamp((abs(dist - uFocus) - 2.2) * uStrength, 0.0, uMaxBlur);
      vec3 col = texture2D(tColor, uv).rgb;
      if(coc > 0.15){
        vec3 acc = col; float wsum = 1.0;
        const int TAPS = 12;
        for(int i = 0; i < TAPS; i++){
          float fi = float(i);
          float ang = fi * 2.39996323;
          float rad = sqrt((fi + 0.5) / float(TAPS));
          vec2 off = vec2(cos(ang), sin(ang)) * rad * coc;
          vec2 suv = uv + off * uTexel;
          float sd = linearDist(suv);
          float scoc = clamp((abs(sd - uFocus) - 2.2) * uStrength, 0.0, uMaxBlur);
          float w = smoothstep(0.0, 1.5, scoc + 0.4);
          acc += texture2D(tColor, suv).rgb * w; wsum += w;
        }
        col = acc / wsum;
      }
      col *= 1.04;
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = pow(col, vec3(0.985));
      col = mix(vec3(lum), col, 1.06);
      col += vec3(-0.006, 0.0, 0.008) * (1.0 - smoothstep(0.0, 0.45, lum));
      col += vec3(0.016, 0.009, 0.002) * smoothstep(0.45, 1.0, lum);
      vec2 q = uv - 0.5;
      col *= 1.0 - dot(q, q) * 0.42;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`
});
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
postQuad.frustumCulled = false;
postScene.add(postQuad);

// ---------------------------------------------------------------------------
// 交互：轻微视差 + 按需渲染
// ---------------------------------------------------------------------------
const cameraBase = camera.position.clone();
const targetBase = camTarget;
let mx = 0, my = 0;
window.addEventListener('pointermove', e => {
  mx = (e.clientX / window.innerWidth - 0.5);
  my = (e.clientY / window.innerHeight - 0.5);
});
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  rt.setSize(size.x, size.y);
  postMat.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
  setCamera();
  cameraBase.copy(camera.position);
  scheduleRender();
});

let frame = 0, scheduled = false;
function renderFrame() {
  scheduled = false;
  frame++;
  camera.position.x = cameraBase.x + mx * 0.35;
  camera.position.y = cameraBase.y - my * 0.22;
  camera.lookAt(targetBase);
  camera.updateMatrixWorld();
  postMat.uniforms.uFocus.value = camera.position.distanceTo(targetBase) * 0.96;
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
  if (frame >= 2) window.__ready = true;
}
function scheduleRender() {
  if (!scheduled) { scheduled = true; requestAnimationFrame(renderFrame); }
}
window.addEventListener('pointermove', scheduleRender);
window.__scene = scene;
document.fonts.ready.then(() => {
  renderer.compile(scene, camera);
  scheduleRender();
  setTimeout(scheduleRender, 400);
});
setTimeout(() => { scheduleRender(); }, 1800);

// 录屏帧驱动：t ∈ [0,1] 无缝回环（固定基准机位上的缓动环绕 + 景深呼吸）
let __homeSph = null;
window.__renderAt = function(t){
  if (!__homeSph) __homeSph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(camTarget));
  const a = t * Math.PI * 2;
  const s2 = new THREE.Spherical(__homeSph.radius * (0.975 + 0.025 * Math.cos(a)), __homeSph.phi + 0.024 * Math.sin(a + 0.5), __homeSph.theta + 0.15 * Math.sin(a));
  camera.position.setFromSpherical(s2).add(camTarget);
  camera.lookAt(camTarget); camera.updateMatrixWorld();
  postMat.uniforms.uFocus.value = camera.position.distanceTo(camTarget) * 0.96;
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  window.__ready = true;
  return true;
};
