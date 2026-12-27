import * as THREE from './three.module.js';

// ---------------------------------------------------------------------------
// 01C 落子 · 本地 Three.js PBR 实体沙盘概念（与 01A 同一块沙盘，更高机位 + 抵达旗标 + 下一公里铜环路线）
// 单块连续大陆 · 真实材质 · 棚拍布光 · 铜牌铭文 · 无悬浮 UI 卡片
// ---------------------------------------------------------------------------
const TOP = 0.66;           // 桌面上表面高度
const TX = 23.6, TZ = 13.8; // 桌面尺寸
const BX = 18.6, BZ = 10.0; // 沙盘内槽尺寸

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
const camTarget = new THREE.Vector3(-3.85, -0.32, 0.15);
function setCamera() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  if (w < 760) {
    camera.fov = 44;
    camera.position.set(16.8, 26.5, 37.0);
    camTarget.set(-1.5, 1.1, 2.2);
  } else if (w < 1150) {
    camera.fov = 33;
    camera.position.set(13.8, 22.2, 29.6);
    camTarget.set(-2.3, 0.5, 0.7);
  } else {
    camera.fov = 29;
    camera.position.set(11.8, 20.4, 25.0);
    camTarget.set(-2.55, -0.1, 0.8);
  }
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();
}
setCamera();

// ---------------------------------------------------------------------------
// 基础工具：确定性随机、值噪声、平滑函数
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
// 河流路径与高度场
// ---------------------------------------------------------------------------
const riverPts = [[-4.0, -5.4], [-2.1, -2.8], [-0.9, -1.0], [0.0, 0.55], [1.7, 2.0], [3.0, 3.7], [3.65, 5.35]];
const riverSamples = [];
for (let i = 0; i < 140; i++) {
  const t = i / 139;
  const p = new THREE.CatmullRomCurve3(riverPts.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoint(t);
  riverSamples.push({ x: p.x, z: p.z, t, w: 0.25 + 0.36 * t });
}
function riverInfo(x, z) {
  let best = 1e9, bt = 0, bw = 0.4;
  for (let i = 0; i < riverSamples.length; i++) {
    const s = riverSamples[i];
    const d = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z);
    if (d < best) { best = d; bt = s.t; bw = s.w; }
  }
  return { d: Math.sqrt(best), w: bw, t: bt };
}

function baseHeight(x, z) {
  let h = 0.145 + 0.03 * (fbm(x * 1.55 + 23, z * 1.55 + 7) - 0.5);

  // A-01 区域经济：西北山地与台地
  const m1 = Math.exp(-(((x + 5.6) / 2.3) ** 2 + ((z + 2.2) / 1.75) ** 2) * 1.55);
  const m2 = Math.exp(-(((x + 3.8) / 1.55) ** 2 + ((z + 2.7) / 1.35) ** 2) * 1.7);
  const m3 = Math.exp(-(((x + 6.5) / 1.5) ** 2 + ((z + 0.5) / 1.7) ** 2) * 1.75);
  const mt = m1 * 1.05 + m2 * 0.72 + m3 * 0.62;
  if (mt > 0.0005) {
    const ridge = Math.pow(mt, 0.74) + 0.16 * Math.max(0, 1 - Math.abs(fbm(x * 1.9 + 2, z * 1.9 + 6) - 0.5) * 5) * Math.min(1, mt * 2);
    const rough = (fbm(x * 3.1 + 4, z * 3.1 + 9) - 0.5) * 0.36 * Math.min(1, mt * 2.2);
    h += ridge * 1.26 + rough;
  }

  // A-02 企业世界：东北平缓台地
  const rNE = Math.hypot(x - 4.6, z + 1.7);
  const neFlat = 1 - smoothstep(1.55, 2.55, rNE);
  const neDome = 0.16 * Math.exp(-(rNE * rNE) / 7.0);
  h = h * (1 - neFlat) + (0.235 + (h - 0.145) * 0.12) * neFlat + (1 - neFlat) * neDome;

  // A-04 未来教育：东南校园台地
  const rSE = Math.hypot((x - 4.7) * 0.88, z - 2.0);
  const seFlat = 1 - smoothstep(1.55, 2.75, rSE);
  h = h * (1 - seFlat) + 0.17 * seFlat + (1 - seFlat) * 0.07 * Math.exp(-(rSE * rSE) / 8.0);

  // A-03 数字创造：西南工坊平台
  const rSW = Math.hypot(x + 4.4, z - 2.1);
  const swFlat = 1 - smoothstep(1.75, 2.7, rSW);
  h = h * (1 - swFlat) + 0.16 * swFlat;

  // 河道下切
  const rv = riverInfo(x, z);
  h -= 0.205 * Math.exp(-Math.pow(rv.d / rv.w, 2) * 2.35);

  // 微起伏
  h += (fbm(x * 5.2 + 13, z * 5.2 + 3) - 0.5) * 0.035 * (1 - neFlat * 0.85) * (1 - seFlat * 0.85) * (1 - swFlat * 0.6);

  // 等高线层板感：轻微阶梯化，保留山体层次
  const q = Math.round(h / 0.085) * 0.085;
  h = h * 0.74 + q * 0.26;
  return Math.max(0.025, h);
}
const groundY = (x, z) => TOP + 0.03 + baseHeight(x, z);

// ---------------------------------------------------------------------------
// 程序化贴图：工作室环境、混凝土、铭牌
// ---------------------------------------------------------------------------
function makeEnvTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#39433f'); bg.addColorStop(0.42, '#232b28'); bg.addColorStop(1, '#0a0e0c');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  // 主柔光箱（左上）
  let rad = g.createRadialGradient(250, 150, 5, 250, 150, 220);
  rad.addColorStop(0, 'rgba(255,248,236,1)'); rad.addColorStop(0.24, 'rgba(255,243,224,.95)'); rad.addColorStop(1, 'rgba(255,240,220,0)');
  g.fillStyle = rad; g.fillRect(0, 0, 560, 420);
  // 冷色辅光（右后）
  rad = g.createRadialGradient(790, 190, 4, 790, 190, 190);
  rad.addColorStop(0, 'rgba(196,225,242,.95)'); rad.addColorStop(0.3, 'rgba(143,184,207,.55)'); rad.addColorStop(1, 'rgba(100,140,160,0)');
  g.fillStyle = rad; g.fillRect(560, 0, 464, 420);
  // 顶部条形灯
  rad = g.createRadialGradient(510, 58, 5, 510, 58, 330);
  rad.addColorStop(0, 'rgba(255,255,250,.95)'); rad.addColorStop(0.35, 'rgba(235,245,240,.4)'); rad.addColorStop(1, 'rgba(220,240,230,0)');
  g.fillStyle = rad; g.fillRect(120, 0, 800, 260);
  // 暖色低位反射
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
  // 矿物细脉与孔洞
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
  // 细颗粒与砂面斑点
  for (let i = 0; i < 7000; i++) {
    const dark = rng() > 0.5;
    g.fillStyle = dark ? `rgba(40,55,45,${0.04 + rng() * 0.08})` : `rgba(240,240,225,${0.03 + rng() * 0.07})`;
    g.beginPath(); g.arc(rng() * size, rng() * size, 0.35 + rng() * 1.1, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(5.2, 2.9);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function makePlaqueTexture(code, name, sub) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 224;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1024, 224);
  bg.addColorStop(0, '#2b231a'); bg.addColorStop(0.48, '#1d1813'); bg.addColorStop(1, '#2c2218');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 224);
  // 细拉丝
  for (let y = 0; y < 224; y += 2) {
    g.fillStyle = `rgba(210,170,120,${0.015 + rng() * 0.024})`;
    g.fillRect(0, y, 1024, 1);
  }
  g.strokeStyle = 'rgba(196,145,86,.66)'; g.lineWidth = 3; g.strokeRect(16, 16, 992, 192);
  g.strokeStyle = 'rgba(196,145,86,.2)'; g.lineWidth = 1; g.strokeRect(26, 26, 972, 172);
  g.textBaseline = 'middle';
  g.fillStyle = '#dfa66a'; g.font = '600 64px "IBM Plex Mono", monospace';
  g.fillText(code, 52, 114);
  g.fillStyle = '#f7eedc'; g.font = '600 108px "Noto Sans CJK SC", "Source Han Sans SC", sans-serif';
  g.fillText(name, 250, 114);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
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
key.position.set(-10.5, 15.0, 9.0);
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

const pool = new THREE.SpotLight(0xfff1dc, 270, 46, 0.5, 0.93, 1.35);
pool.position.set(-6.5, 18, 7.5);
pool.target.position.set(0.4, 0.6, 0);
scene.add(pool); scene.add(pool.target);

// 地面（暗场摄影棚地面，承接桌面投影）
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(180, 180),
  new THREE.MeshStandardMaterial({ color: 0x0d1210, roughness: 0.56, metalness: 0.08, envMapIntensity: 0.32 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.02;
floor.receiveShadow = true;
scene.add(floor);

// ---------------------------------------------------------------------------
// 桌面：冷灰矿物混凝土厚板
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
tableGeo.rotateX(-Math.PI / 2); // 顶面高度 = 0.56 + 0.075 + 0.075? 统一抬到 TOP
const table = new THREE.Mesh(tableGeo, tableMat);
table.position.y = TOP - (0.56 + 0.075);
table.castShadow = true; table.receiveShadow = true;
scene.add(table);

// 桌下薄黑钢底托，增加体量层次
const skirtMat = new THREE.MeshStandardMaterial({ color: 0x171c19, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.7 });
const skirt = new THREE.Mesh(new THREE.BoxGeometry(TX - 0.55, 0.18, TZ - 0.55), skirtMat);
skirt.position.y = 0.09;
skirt.castShadow = true; skirt.receiveShadow = true;
scene.add(skirt);

// ---------------------------------------------------------------------------
// 沙盘边框：深松绿粉末涂层金属 + 黄铜细嵌条
// ---------------------------------------------------------------------------
const frameMat = new THREE.MeshStandardMaterial({ color: 0x15271f, roughness: 0.44, metalness: 0.42, envMapIntensity: 0.8 });
const brass = new THREE.MeshStandardMaterial({ color: 0xb8854a, roughness: 0.26, metalness: 1.0, envMapIntensity: 1.15 });
const copper = new THREE.MeshStandardMaterial({ color: 0xa95731, roughness: 0.35, metalness: 0.78, envMapIntensity: 1.0 });
const charcoal = new THREE.MeshStandardMaterial({ color: 0x202724, roughness: 0.48, metalness: 0.3, envMapIntensity: 0.68 });
const stoneLight = new THREE.MeshStandardMaterial({ color: 0x9b9789, roughness: 0.7, metalness: 0.02, envMapIntensity: 0.52 });
const stoneMid = new THREE.MeshStandardMaterial({ color: 0x6f736b, roughness: 0.7, metalness: 0.03, envMapIntensity: 0.5 });
const ceramic = new THREE.MeshStandardMaterial({ color: 0xb4ad9c, roughness: 0.45, metalness: 0.02, envMapIntensity: 0.62 });
const glassDark = new THREE.MeshStandardMaterial({ color: 0x11302b, roughness: 0.14, metalness: 0.58, envMapIntensity: 1.2 });
const darkStone = new THREE.MeshStandardMaterial({ color: 0x1a2621, roughness: 0.52, metalness: 0.28, envMapIntensity: 0.65 });

function box(w, h, d, x, y, z, mat, ry = 0, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
}
function cyl(rt, rb, h, x, y, z, mat, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}

const wallH = 0.38, wallY = TOP + wallH / 2;
box(0.6, wallH, BZ + 0.8, -BX / 2 - 0.3, wallY, 0, frameMat);
box(0.6, wallH, BZ + 0.8, BX / 2 + 0.3, wallY, 0, frameMat);
box(BX + 1.2, wallH, 0.4, 0, wallY, -BZ / 2 - 0.2, frameMat);
box(BX + 1.2, wallH, 0.4, 0, wallY, BZ / 2 + 0.2, frameMat);
// 黄铜嵌条
box(0.025, 0.026, BZ + 0.82, -BX / 2 - 0.02, TOP + wallH + 0.005, 0, brass);
box(0.025, 0.026, BZ + 0.82, BX / 2 + 0.02, TOP + wallH + 0.005, 0, brass);
box(BX + 1.2, 0.026, 0.025, 0, TOP + wallH + 0.005, -BZ / 2 - 0.02, brass);
box(BX + 1.2, 0.026, 0.025, 0, TOP + wallH + 0.005, BZ / 2 + 0.02, brass);

// ---------------------------------------------------------------------------
// 连续大陆地形：高度场 + 顶点色 + 等高线
// ---------------------------------------------------------------------------
const terGeo = new THREE.PlaneGeometry(BX, BZ, 240, 132);
terGeo.rotateX(-Math.PI / 2);
const pos = terGeo.attributes.position;
const colors = new Float32Array(pos.count * 3);
const cLow = new THREE.Color(0x0b1a14), cMid = new THREE.Color(0x182a20), cHigh = new THREE.Color(0x283d31), cPeak = new THREE.Color(0x3c5042);
const tmpC = new THREE.Color();
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i), z = pos.getZ(i);
  const h = baseHeight(x, z);
  pos.setY(i, TOP + 0.03 + h);
  const n = clamp((h - 0.1) / 1.2, 0, 1);
  if (n < 0.34) tmpC.copy(cLow).lerp(cMid, n / 0.34);
  else if (n < 0.72) tmpC.copy(cMid).lerp(cHigh, (n - 0.34) / 0.38);
  else tmpC.copy(cHigh).lerp(cPeak, (n - 0.72) / 0.28);
  const grain = 0.9 + fbm(x * 6 + 2, z * 6 + 5) * 0.2;
  colors[i * 3] = tmpC.r * grain; colors[i * 3 + 1] = tmpC.g * grain; colors[i * 3 + 2] = tmpC.b * grain;
}
terGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
terGeo.computeVertexNormals();
const terrainTex = makeTerrainTexture();
const terMat = new THREE.MeshStandardMaterial({
  map: terrainTex, bumpMap: terrainTex, bumpScale: 0.032,
  vertexColors: true, roughness: 0.82, metalness: 0.03, envMapIntensity: 0.48
});
const terrain = new THREE.Mesh(terGeo, terMat);
terrain.name = 'terrain';
terrain.castShadow = true; terrain.receiveShadow = true;
scene.add(terrain);

// 等高线：沿高度场提取等值线段，呈激光蚀刻的浅铜色
(function addContours() {
  const nx = 200, nz = 110, levels = [];
  for (let lv = 0.24; lv <= 1.12; lv += 0.085) levels.push(lv);
  const hs = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = -BX / 2 + BX * i / nx, z = -BZ / 2 + BZ * j / nz;
    hs[j * (nx + 1) + i] = baseHeight(x, z);
  }
  const verts = [];
  const xAt = i => -BX / 2 + BX * i / nx, zAt = j => -BZ / 2 + BZ * j / nz;
  for (const lv of levels) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = hs[j * (nx + 1) + i], b = hs[j * (nx + 1) + i + 1], c = hs[(j + 1) * (nx + 1) + i + 1], d = hs[(j + 1) * (nx + 1) + i];
      const pts = [];
      const edge = (v1, v2, x1, z1, x2, z2) => {
        if ((v1 < lv && v2 >= lv) || (v2 < lv && v1 >= lv)) {
          const t = (lv - v1) / (v2 - v1);
          pts.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t]);
        }
      };
      const x0 = xAt(i), x1 = xAt(i + 1), z0 = zAt(j), z1 = zAt(j + 1);
      edge(a, b, x0, z0, x1, z0); edge(b, c, x1, z0, x1, z1); edge(c, d, x1, z1, x0, z1); edge(d, a, x0, z1, x0, z0);
      if (pts.length === 2) {
        verts.push(pts[0][0], TOP + 0.03 + lv + 0.012, pts[0][1], pts[1][0], TOP + 0.03 + lv + 0.012, pts[1][1]);
      } else if (pts.length === 4) {
        verts.push(pts[0][0], TOP + 0.03 + lv + 0.012, pts[0][1], pts[1][0], TOP + 0.03 + lv + 0.012, pts[1][1]);
        verts.push(pts[2][0], TOP + 0.03 + lv + 0.012, pts[2][1], pts[3][0], TOP + 0.03 + lv + 0.012, pts[3][1]);
      }
    }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const cl = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0xc3c6b2, transparent: true, opacity: 0.16 }));
  scene.add(cl);
})();

// 河流水面：沿路径的窄带，物理材质反光
(function addRiver() {
  const verts = [], uvs = [], idx = [];
  const N = riverSamples.length;
  for (let i = 0; i < N; i++) {
    const s = riverSamples[i];
    const a = riverSamples[Math.max(0, i - 1)], b = riverSamples[Math.min(N - 1, i + 1)];
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    const w = s.w * 1.08;
    verts.push(s.x + nx * w, TOP + 0.064, s.z + nz * w, s.x - nx * w, TOP + 0.064, s.z - nz * w);
    uvs.push(0, s.t * 12, 1, s.t * 12);
    if (i < N - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x061b18, roughness: 0.16, metalness: 0.16, envMapIntensity: 0.55, side: THREE.DoubleSide
  });
  const water = new THREE.Mesh(g, waterMat);
  water.name = 'river';
  water.receiveShadow = true;
  scene.add(water);
})();

// ---------------------------------------------------------------------------
// 道路 / 连桥（细石路面）
// ---------------------------------------------------------------------------
const roadMat = new THREE.MeshStandardMaterial({ color: 0x686357, roughness: 0.8, metalness: 0.02, envMapIntensity: 0.38 });
function addPath(points, radius = 0.034, closed = false) {
  const pts = points.map(([x, z]) => new THREE.Vector3(x, groundY(x, z) + 0.035, z));
  const curve = new THREE.CatmullRomCurve3(pts, closed);
  const geo = new THREE.TubeGeometry(curve, closed ? 100 : 64, radius, 5, closed);
  const m = new THREE.Mesh(geo, roadMat);
  m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
}
// 企业世界环路
addPath(Array.from({ length: 36 }, (_, i) => {
  const a = i / 36 * Math.PI * 2; return [4.6 + Math.cos(a) * 1.52, -1.7 + Math.sin(a) * 1.52];
}), 0.036, true);
// 中心到四区
addPath([[0.35, -0.12], [1.35, -0.55], [2.5, -1.05], [3.15, -1.55]], 0.032);
addPath([[0.35, -0.12], [-0.9, 0.45], [-2.1, 1.15], [-3.3, 1.7]], 0.032);
addPath([[0.35, -0.12], [1.15, 0.68], [2.15, 1.38], [3.1, 1.78]], 0.032);
addPath([[0.35, -0.12], [-0.8, -0.35], [-1.85, -0.75], [-2.9, -1.15]], 0.03);

// ---------------------------------------------------------------------------
// 下一公里：虚线铜嵌路线 + 三枚空心黄铜环（N-01 / N-02 / N-03）
// ---------------------------------------------------------------------------
const brassDull = new THREE.MeshStandardMaterial({ color: 0xc39458, roughness: 0.42, metalness: 0.9, envMapIntensity: 0.95 });
function addDashedRoute(points, endRing = true) {
  const pts = points.map(([x, z]) => new THREE.Vector3(x, groundY(x, z) + 0.05, z));
  const curve = new THREE.CatmullRomCurve3(pts, false);
  const L = curve.getLength();
  const dash = 0.115, gap = 0.10, n = Math.floor(L / (dash + gap));
  for (let i = 0; i < n; i++) {
    const t0 = (i * (dash + gap)) / L, t1 = Math.min(1, (i * (dash + gap) + dash) / L);
    if (t1 - t0 < 0.012) continue;
    const sub = curve.getPoints(4).map((p, k) => {
      const tt = t0 + (t1 - t0) * k / 4;
      const q = curve.getPointAt(tt);
      return new THREE.Vector3(q.x, q.y, q.z);
    });
    const sc = new THREE.CatmullRomCurve3(sub, false);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(sc, 8, 0.022, 5, false), brassDull);
    tube.castShadow = true; scene.add(tube);
  }
  const end = curve.getPointAt(1);
  if (endRing) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 48), brassDull);
    ring.rotation.x = Math.PI / 2; ring.position.set(end.x, end.y + 0.02, end.z); ring.castShadow = true; scene.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.011, 8, 36), brassDull);
    ring2.rotation.x = Math.PI / 2; ring2.position.set(end.x, end.y + 0.024, end.z); scene.add(ring2);
    cyl(0.008, 0.008, 0.5, end.x, end.y + 0.25, end.z, brassDull, 8);
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 32), brassDull);
    top.position.set(end.x, end.y + 0.53, end.z); top.castShadow = true; scene.add(top);
  }
}
// 三个“下一公里”节点：N-01 上方（后场）/ N-02 左侧 / N-03 右侧
addDashedRoute([[0.35, -0.12], [0.55, -1.05], [0.9, -2.2], [1.25, -3.2], [1.35, -4.25]]);
addDashedRoute([[0.35, -0.12], [-1.7, 0.75], [-3.9, 2.0], [-6.2, 2.55], [-8.1, 2.45]]);
addDashedRoute([[0.35, -0.12], [1.8, 0.5], [3.6, 0.9], [5.8, 0.85], [8.0, 0.45]]);

// ---------------------------------------------------------------------------
// 四区建筑与装置模型
// ---------------------------------------------------------------------------

const flagMat = new THREE.MeshStandardMaterial({ color: 0xff6a2b, roughness: 0.34, metalness: 0.18, emissive: 0x2a0a02, emissiveIntensity: 0.6, envMapIntensity: 0.8, side: THREE.DoubleSide });

function addFlag(x, z, yBase = null, scale = 1, faceAngle = -0.55) {
  const gy = yBase === null ? groundY(x, z) : yBase;
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scale, 0.095 * scale, 0.035, 20), brass);
  base.position.y = 0.018; base.castShadow = true; g.add(base);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * scale, 0.012 * scale, 0.62 * scale, 8), brass);
  rod.position.y = 0.33 * scale; rod.castShadow = true; g.add(rod);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.026 * scale, 12, 10), brass);
  finial.position.y = 0.65 * scale; g.add(finial);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0); flagShape.lineTo(0.27 * scale, 0.065 * scale); flagShape.lineTo(0, 0.145 * scale); flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ExtrudeGeometry(flagShape, { depth: 0.012 * scale, bevelEnabled: false }), flagMat);
  flag.position.set(0.01, 0.5 * scale, -0.006 * scale); flag.rotation.y = faceAngle; flag.castShadow = true; g.add(flag);
  g.position.set(x, gy, z);
  scene.add(g);
  return g;
}

// —— A-02 企业世界：环形总部群落 ——
(function enterpriseDistrict() {
  const cx = 4.6, cz = -1.7, cy = groundY(cx, cz);
  // 中心广场与铜环
  cyl(0.65, 0.69, 0.055, cx, cy + 0.02, cz, darkStone, 40);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.018, 8, 64), brass);
  ring.rotation.x = Math.PI / 2; ring.position.set(cx, cy + 0.055, cz); ring.castShadow = true; scene.add(ring);
  addFlag(cx, cz, cy + 0.045, 1.05, -0.6);

  // 内环 10 座塔楼
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.16;
    const r = 0.93 + (i % 2) * 0.07;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const h = 0.34 + ((i * 7) % 5) * 0.066;
    const w = 0.2 + (i % 3) * 0.026, d = 0.23 + ((i + 1) % 2) * 0.045;
    const mat = i % 3 === 0 ? charcoal : (i % 3 === 1 ? ceramic : stoneLight);
    const ry = -a + Math.PI / 2;
    const baseY = cy + 0.025;
    box(w, h, d, x, baseY + h / 2, z, mat, ry);
    // 水平带窗与屋顶压顶，形成真实楼层感
    box(w + 0.008, h * 0.15, d + 0.008, x, baseY + h * 0.34, z, glassDark, ry);
    box(w + 0.008, h * 0.12, d + 0.008, x, baseY + h * 0.63, z, glassDark, ry);
    box(w + 0.03, 0.02, d + 0.03, x, baseY + h + 0.01, z, i % 4 === 0 ? copper : charcoal, ry);
    if (i % 3 === 0) box(w * 0.35, 0.05, d * 0.35, x, baseY + h + 0.045, z, stoneMid, ry);
  }
  // 外环 16 座低层
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.08;
    const r = 1.94 + ((i % 3) - 1) * 0.09;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const h = 0.15 + ((i * 5) % 4) * 0.042;
    const w = 0.27 + (i % 2) * 0.05, d = 0.17 + (i % 3) * 0.022;
    box(w, h, d, x, cy + 0.025 + h / 2, z, i % 3 === 0 ? stoneMid : (i % 3 === 1 ? ceramic : stoneLight), -a + Math.PI / 2);
    box(w + 0.02, 0.016, d + 0.02, x, cy + 0.025 + h + 0.008, z, i % 4 === 1 ? copper : charcoal, -a + Math.PI / 2);
  }
  // 环形内院树阵
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.25;
    // 放在环路外侧的绿带
  }
})();

function gableRoof(x, y, z, w, d, h, ry, mat) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2 - 0.03, 0); sh.lineTo(w / 2 + 0.03, 0); sh.lineTo(0, h); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: d + 0.05, bevelEnabled: false });
  g.translate(0, 0, -(d + 0.05) / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; scene.add(m);
}

// —— A-04 未来教育：河谷校园聚落 ——
(function educationDistrict() {
  const cx = 4.7, cz = 2.0, cy = groundY(cx, cz);
  cyl(0.62, 0.66, 0.05, cx, cy + 0.018, cz, stoneMid, 40);
  const lawn = cyl(0.46, 0.46, 0.054, cx, cy + 0.022, cz, new THREE.MeshStandardMaterial({ color: 0x2e4b3b, roughness: 0.9 }), 32);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.014, 8, 48), brass);
  ring.rotation.x = Math.PI / 2; ring.position.set(cx, cy + 0.05, cz); ring.castShadow = true; scene.add(ring);
  addFlag(cx, cz, cy + 0.045, 0.98, -0.5);

  // 8 栋低层院落建筑绕校园布置
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.22;
    const r = 1.5 + (i % 2) * 0.18;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const h = 0.16 + ((i * 3) % 4) * 0.035;
    const w = 0.46, d = 0.24;
    box(w, h, d, x, cy + 0.02 + h / 2, z, i % 2 ? ceramic : stoneLight, -a + Math.PI / 2);
    // 真实双坡屋顶
    gableRoof(x, cy + 0.02 + h, z, w, d, 0.065, -a + Math.PI / 2, i % 3 === 0 ? copper : charcoal);
  }
  // 内部 4 个小亭
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + 0.72;
    const x = cx + Math.cos(a) * 1.03, z = cz + Math.sin(a) * 1.03;
    box(0.26, 0.14, 0.2, x, cy + 0.02 + 0.07, z, stoneLight, -a + Math.PI / 2);
    box(0.3, 0.018, 0.24, x, cy + 0.02 + 0.15, z, copper, -a + Math.PI / 2);
  }
  // 天文台小圆塔
  (function observatory() {
    const x = 5.95, z = 3.15, gy = groundY(x, z);
    cyl(0.19, 0.22, 0.34, x, gy + 0.19, z, ceramic, 24);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), copper);
    dome.position.set(x, gy + 0.36, z); dome.castShadow = true; scene.add(dome);
  })();
  // 校园小桥（中心通往 A-04 的跨河段）
  (function bridge() {
    const x = 1.98, z = 1.62, gy = TOP + 0.09;
    const br = box(0.78, 0.055, 0.28, x, gy + 0.11, z, stoneLight, -0.58);
    box(0.78, 0.03, 0.025, x, gy + 0.175, z + 0.12, brass, -0.58);
    box(0.78, 0.03, 0.025, x, gy + 0.175, z - 0.12, brass, -0.58);
  })();
})();

// —— A-03 数字创造：层叠圆形工坊台与几何装置 ——
(function digitalDistrict() {
  const cx = -4.4, cz = 2.1;
  let cy = groundY(cx, cz);
  const radii = [1.72, 1.34, 0.96, 0.58], hh = 0.058;
  for (let i = 0; i < radii.length; i++) {
    cyl(radii[i], radii[i], hh, cx, cy + hh / 2 + i * hh, cz, i === 3 ? darkStone : frameMat, 64);
    // 台阶铜环
    if (i < 3) {
      const rr = new THREE.Mesh(new THREE.TorusGeometry(radii[i] - 0.025, 0.011, 6, 72), brass);
      rr.rotation.x = Math.PI / 2; rr.position.set(cx, cy + (i + 1) * hh + 0.008, cz); scene.add(rr);
    }
  }
  const topY = cy + radii.length * hh;
  // 中央黄铜八面体
  const octa = new THREE.Mesh(new THREE.OctahedronGeometry(0.31, 0), brass);
  octa.position.set(cx, topY + 0.38, cz); octa.rotation.y = 0.45; octa.castShadow = true; scene.add(octa);
  cyl(0.14, 0.17, 0.09, cx, topY + 0.045, cz, charcoal, 20);
  // 三件陶瓷多面体
  const polyDefs = [
    [new THREE.IcosahedronGeometry(0.16, 0), -0.72, 0.3, 0.18, 1.15],
    [new THREE.DodecahedronGeometry(0.15, 0), 0.78, 0.31, 0.2, 0.55],
    [new THREE.TetrahedronGeometry(0.2, 0), 0.04, 1.0, 0.17, 0.8],
  ];
  for (const [geo, ox, oz, oy, ry] of polyDefs) {
    const px = cx + ox, pz = cz + oz;
    const py = cy + 2.5 * hh; // 落在第二层台面
    const m = new THREE.Mesh(geo, ceramic);
    m.position.set(px, py + oy, pz); m.rotation.y = ry; m.castShadow = true; scene.add(m);
    cyl(0.11, 0.13, 0.06, px, py + 0.03, pz, stoneMid, 16);
  }
  // 黄铜龙门架
  const gx = cx - 0.02, gz = cz;
  box(0.04, 0.58, 0.04, gx - 0.8, topY + 0.29, gz - 0.26, brass);
  box(0.04, 0.58, 0.04, gx + 0.8, topY + 0.29, gz - 0.26, brass);
  box(1.68, 0.045, 0.055, gx, topY + 0.59, gz - 0.26, brass);
  box(0.06, 0.13, 0.06, gx, topY + 0.5, gz - 0.26, charcoal);
  addFlag(cx - 1.58, cz - 1.05, cy, 0.92, -0.5);
})();

// —— A-01 区域经济：山地村落、观测塔与矿山台地 ——
(function regionalDistrict() {
  // 山脚小聚落
  const sheds = [[-3.15, -1.0, 0.22, 0.17, 0.19, -0.4], [-2.8, -0.7, 0.18, 0.14, 0.16, 0.3], [-3.45, -0.55, 0.2, 0.16, 0.18, 0.1], [-2.55, -1.18, 0.16, 0.13, 0.15, -0.2], [-2.95, -0.38, 0.15, 0.12, 0.13, 0.5]];
  for (const [x, z, w, h, d, ry] of sheds) {
    const gy = groundY(x, z);
    const m = box(w, h, d, x, gy + h / 2, z, rng() > 0.5 ? ceramic : stoneLight, ry);
    box(w * 0.92, 0.022, d * 1.08, x, gy + h + 0.011, z, copper, ry);
  }
  // 山顶观测塔
  const tx = -5.65, tz = -2.25, ty = groundY(tx, tz);
  cyl(0.055, 0.085, 0.34, tx, ty + 0.17, tz, charcoal, 12);
  cyl(0.13, 0.13, 0.035, tx, ty + 0.34, tz, brass, 16);
  cyl(0.075, 0.09, 0.12, tx, ty + 0.41, tz, glassDark, 12);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 12), copper);
  cap.position.set(tx, ty + 0.52, tz); cap.castShadow = true; scene.add(cap);
  // 山腰小旗
  addFlag(-3.42, -1.1, null, 0.98, -0.45);
})();

// ---------------------------------------------------------------------------
// 植被与岩石（InstancedMesh）
// ---------------------------------------------------------------------------
function placeTrees() {
  const spots = [];
  function tryAdd(x, z, scaleMin = 0.72, scaleMax = 1.25) {
    if (x < -BX / 2 + 0.25 || x > BX / 2 - 0.25 || z < -BZ / 2 + 0.25 || z > BZ / 2 - 0.25) return;
    const h = baseHeight(x, z);
    if (h < 0.09 || h > 1.25) return;
    if (riverInfo(x, z).d < 0.62) return;
    // 避开四区核心建筑
    if (Math.hypot(x - 4.6, z + 1.7) < 0.72) return;
    if (Math.hypot(x - 4.6, z + 1.7) > 0.82 && Math.hypot(x - 4.6, z + 1.7) < 2.34) return;
    if (Math.hypot(x - 4.7, z - 2.0) < 2.35) return;
    if (Math.hypot(x - 0.35, z + 0.12) < 1.05) return;
    if (Math.hypot(x + 4.4, z - 2.1) < 2.12) return;
    spots.push({ x, z, y: groundY(x, z), s: scaleMin + rng() * (scaleMax - scaleMin), rot: rng() * Math.PI * 2 });
  }
  // 山脚林带
  for (let i = 0; i < 105; i++) {
    const a = rng() * Math.PI * 2, r = 1.7 + rng() * 2.05;
    tryAdd(-4.9 + Math.cos(a) * r, -1.6 + Math.sin(a) * r * 0.8);
  }
  // 河岸树带
  for (let i = 0; i < 64; i++) {
    const s = riverSamples[Math.floor(8 + rng() * 112)];
    const side = rng() > 0.5 ? 1 : -1;
    const off = s.w + 0.34 + rng() * 0.95;
    const a = riverSamples[Math.min(139, Math.floor(8 + rng() * 112) + 1)];
    const dx = a.x - s.x, dz = a.z - s.z, l = Math.hypot(dx, dz) || 1;
    tryAdd(s.x + (-dz / l) * off * side, s.z + (dx / l) * off * side, 0.65, 1.1);
  }
  // 校园外围、企业外环
  for (let i = 0; i < 34; i++) {
    const a = rng() * Math.PI * 2, r = 2.45 + rng() * 0.95;
    tryAdd(4.7 + Math.cos(a) * r, 2.0 + Math.sin(a) * r * 0.8, 0.6, 1.0);
  }
  for (let i = 0; i < 48; i++) {
    const a = rng() * Math.PI * 2, r = 2.36 + rng() * 0.35;
    const x = 4.6 + Math.cos(a) * r, z = -1.7 + Math.sin(a) * r;
    const h = baseHeight(x, z);
    if (h > 0.1 && riverInfo(x, z).d > 0.6) spots.push({ x, z, y: groundY(x, z), s: 0.62 + rng() * 0.45, rot: rng() * 6 });
  }
  // 西南外围
  for (let i = 0; i < 48; i++) {
    const a = rng() * Math.PI * 2, r = 2.35 + rng() * 0.85;
    tryAdd(-4.4 + Math.cos(a) * r, 2.1 + Math.sin(a) * r * 0.78, 0.6, 0.95);
  }
  // 补充散点
  for (let i = 0; i < 42; i++) tryAdd(-9 + rng() * 18, -5 + rng() * 10, 0.55, 0.9);
  // 去重（简单网格）
  const seen = new Set(), out = [];
  for (const s of spots) {
    const k = `${Math.round(s.x * 8)},${Math.round(s.z * 8)}`;
    if (!seen.has(k)) { seen.add(k); out.push(s); }
  }
  return out;
}
(function buildTrees() {
  const spots = placeTrees();
  const pines = spots.filter((_, i) => i % 4 !== 0);
  const rounds = spots.filter((_, i) => i % 4 === 0);
  const trunkGeo = new THREE.CylinderGeometry(0.016, 0.026, 0.13, 6);
  const coneGeo = new THREE.ConeGeometry(0.115, 0.25, 8);
  const coneTopGeo = new THREE.ConeGeometry(0.078, 0.19, 8);
  const roundGeo = new THREE.IcosahedronGeometry(0.095, 1);
  const lobeGeo = new THREE.IcosahedronGeometry(0.068, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e3328, roughness: 0.92 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, envMapIntensity: 0.36 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  const cones = new THREE.InstancedMesh(coneGeo, crownMat, pines.length);
  const coneTops = new THREE.InstancedMesh(coneTopGeo, crownMat, pines.length);
  const spheres = new THREE.InstancedMesh(roundGeo, crownMat, rounds.length);
  const lobes = new THREE.InstancedMesh(lobeGeo, crownMat, rounds.length);
  [trunks, cones, coneTops, spheres, lobes].forEach(m => { m.castShadow = true; m.receiveShadow = true; });
  const dummy = new THREE.Object3D();
  const cA = new THREE.Color(0x1f3628), cB = new THREE.Color(0x3c5039), col = new THREE.Color();
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y + 0.065 * s.s, s.z); dummy.scale.set(s.s, s.s, s.s); dummy.rotation.y = s.rot; dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  });
  pines.forEach((s, i) => {
    const v = s.s * (0.9 + rng() * 0.28);
    dummy.position.set(s.x, s.y + (0.13 + 0.115) * s.s, s.z); dummy.scale.set(s.s, v, s.s); dummy.rotation.y = s.rot; dummy.updateMatrix();
    cones.setMatrixAt(i, dummy.matrix);
    col.copy(cA).lerp(cB, rng() * 0.8); cones.setColorAt(i, col);
    dummy.position.set(s.x, s.y + (0.13 + 0.225) * s.s, s.z); dummy.scale.set(s.s * 0.92, v, s.s * 0.92); dummy.rotation.y = s.rot + 0.4; dummy.updateMatrix();
    coneTops.setMatrixAt(i, dummy.matrix); coneTops.setColorAt(i, col.clone().multiplyScalar(1.06));
  });
  rounds.forEach((s, i) => {
    dummy.position.set(s.x, s.y + (0.13 + 0.105) * s.s, s.z); dummy.scale.set(s.s * 1.08, s.s * (0.85 + rng() * 0.22), s.s * 1.08); dummy.rotation.y = s.rot; dummy.updateMatrix();
    spheres.setMatrixAt(i, dummy.matrix);
    col.copy(cB).lerp(new THREE.Color(0x566a49), rng() * 0.5); spheres.setColorAt(i, col);
    dummy.position.set(s.x + 0.06 * s.s, s.y + (0.13 + 0.155) * s.s, s.z + 0.016 * s.s); dummy.scale.set(s.s * 0.72, s.s * 0.72, s.s * 0.72); dummy.rotation.y = s.rot + 1.1; dummy.updateMatrix();
    lobes.setMatrixAt(i, dummy.matrix); lobes.setColorAt(i, col.clone().multiplyScalar(0.92));
  });
  [trunks, cones, coneTops, spheres, lobes].forEach(m => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); });

  // 岩石
  const rocks = [];
  for (let i = 0; i < 90; i++) {
    const a = rng() * 6.283, r = 0.5 + rng() * 2.6;
    const x = -5.2 + Math.cos(a) * r, z = -2.0 + Math.sin(a) * r * 0.8;
    const h = baseHeight(x, z);
    if (h > 0.35 && x > -8.8 && x < -0.6 && z > -4.8 && z < 1.0) rocks.push({ x, z, y: groundY(x, z), s: 0.55 + rng() * 1.15, r: rng() * 6 });
  }
  const rockGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5f695d, roughness: 0.94, flatShading: true });
  const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
  rockMesh.castShadow = rockMesh.receiveShadow = true;
  const d = new THREE.Object3D();
  rocks.forEach((q, i) => {
    d.position.set(q.x, q.y + 0.045 * q.s, q.z); d.scale.set(q.s * 1.3, q.s * 0.65, q.s); d.rotation.set(q.r * 0.3, q.r, q.r * 0.4); d.updateMatrix();
    rockMesh.setMatrixAt(i, d.matrix);
  });
  rockMesh.instanceMatrix.needsUpdate = true;
  scene.add(rockMesh);
})();

// ---------------------------------------------------------------------------
// 中心观察位：黄铜圆盘 + 琥珀玻璃微光 + 细铜引线
// ---------------------------------------------------------------------------
(function observationPoint() {
  const cx = 0.35, cz = -0.12, cy = groundY(cx, cz);
  cyl(0.37, 0.41, 0.055, cx, cy + 0.025, cz, charcoal, 48);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.015, 8, 56), brass);
  ring.rotation.x = Math.PI / 2; ring.position.set(cx, cy + 0.058, cz); ring.castShadow = true; scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.008, 6, 48), brass);
  ring2.rotation.x = Math.PI / 2; ring2.position.set(cx, cy + 0.062, cz); scene.add(ring2);
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xff9a63, emissive: 0xff5a1f, emissiveIntensity: 2.8, roughness: 0.2 })
  );
  glow.position.set(cx, cy + 0.115, cz); scene.add(glow);
  const pl = new THREE.PointLight(0xff7b3a, 2.6, 2.3, 2);
  pl.position.set(cx, cy + 0.2, cz); scene.add(pl);
})();

// ---------------------------------------------------------------------------
// 桌沿黄铜铭牌（实体文字，不悬浮在地形上方）
// ---------------------------------------------------------------------------
function makePlaque(code, name, sub, x, z, w, h) {
  const tex = makePlaqueTexture(code, name, sub);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.62, envMapIntensity: 0.9 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, TOP + 0.008 + 0.003, z); // 略高于桌面，避免闪面
  m.receiveShadow = true; scene.add(m);
  // 薄黄铜边框
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.035, 0.012, h + 0.035), brass);
  fr.position.set(x, TOP + 0.004, z); fr.castShadow = true; scene.add(fr);
  return m;
}
makePlaque('C-01', '区域经济', '已抵达 · 三家公开运行', -7.1, 6.03, 2.28, 0.5);
makePlaque('C-02', '企业世界', '已抵达 · 晨报/研判/拍板闭环', -2.36, 6.03, 2.28, 0.5);
makePlaque('C-03', '数字创造', '已抵达 · 可交互作品与档案', 2.36, 6.03, 2.28, 0.5);
makePlaque('C-04', '未来教育', '已抵达 · 六章与两个完整游戏', 7.1, 6.03, 2.28, 0.5);

// 中央小铭牌：观察位与年份
(function centerPlate() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#16130f'; g.fillRect(0, 0, 768, 128);
  g.strokeStyle = 'rgba(196,145,86,.7)'; g.lineWidth = 3; g.strokeRect(8, 8, 752, 112);
  g.textBaseline = 'middle';
  g.fillStyle = '#d9a267'; g.font = '500 32px "IBM Plex Mono", monospace'; g.fillText('OBSERVATION POINT', 34, 64);
  g.fillStyle = '#f0e4cf'; g.font = '500 42px "Noto Sans CJK SC", sans-serif'; g.fillText('2026 Q4 · 凌哥观察位', 356, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.37), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.58, envMapIntensity: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, TOP + 0.006, -6.13); scene.add(m);
})();

// ---------------------------------------------------------------------------
// 镜头后期：浅景深（真实微距摄影感）+ 色彩分级 + 暗角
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
    uFocus: { value: 34.5 }, uNear: { value: camera.near }, uFar: { value: camera.far },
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
      float coc = clamp((abs(dist - uFocus) - 2.6) * uStrength, 0.0, uMaxBlur);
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
          float scoc = clamp((abs(sd - uFocus) - 2.6) * uStrength, 0.0, uMaxBlur);
          float w = smoothstep(0.0, 1.5, scoc + 0.4);
          acc += texture2D(tColor, suv).rgb * w; wsum += w;
        }
        col = acc / wsum;
      }
      // RenderTarget 为线性 HDR：在后期里完成 ACES + sRGB
      col *= 1.04;
      col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
      col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
      // 电影级色彩：轻微 S 曲线、冷暗部、暖高光
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = pow(col, vec3(0.985));
      col = mix(vec3(lum), col, 1.06);
      col += vec3(-0.006, 0.0, 0.008) * (1.0 - smoothstep(0.0, 0.45, lum));
      col += vec3(0.016, 0.009, 0.002) * smoothstep(0.45, 1.0, lum);
      // 轻暗角
      vec2 q = uv - 0.5;
      float vig = 1.0 - dot(q, q) * 0.42;
      col *= vig;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`
});
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
postQuad.frustumCulled = false;
postScene.add(postQuad);

// ---------------------------------------------------------------------------
// 相机轻微视差（不自动旋转，保持棚拍构图）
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
  setCamera();
  cameraBase.copy(camera.position);
});

let frame = 0, scheduled = false;
function renderFrame() {
  scheduled = false;
  frame++;
  camera.position.x = cameraBase.x + mx * 0.55;
  camera.position.y = cameraBase.y - my * 0.35;
  camera.lookAt(targetBase);
  camera.updateMatrixWorld();
  postMat.uniforms.uFocus.value = camera.position.distanceTo(targetBase) * 0.94;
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
window.addEventListener('resize', () => {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  rt.setSize(size.x, size.y);
  postMat.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
  scheduleRender();
});
// 字体就绪后绘制铭牌文字（避免 canvas 用回退字体）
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
  const s2 = new THREE.Spherical(__homeSph.radius * (0.975 + 0.025 * Math.cos(a)), __homeSph.phi + 0.028 * Math.sin(a + 0.5), __homeSph.theta + 0.19 * Math.sin(a));
  camera.position.setFromSpherical(s2).add(camTarget);
  camera.lookAt(camTarget); camera.updateMatrixWorld();
  postMat.uniforms.uFocus.value = camera.position.distanceTo(camTarget) * 0.94;
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  window.__ready = true;
  return true;
};
