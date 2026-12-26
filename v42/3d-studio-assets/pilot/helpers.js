// 固定几何/贴图助手：由脚手架提供，AI 生成的 scene.js 直接调用。
// createFace 生成一个局部坐标下的 1×1 面片：
//   - 铰链在局部原点 (0,0,0)，面向局部 +Z 延伸 0..height
//   - 正反两面都有非镜像中文标签
//   - 四周有细亮边框

function hexToRgb(hex) {
  const n = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function cssRgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function makeLabelTexture(THREE, label, color) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const base = '#' + (typeof color === 'number' ? color : 0x3b82f6).toString(16).padStart(6, '0');

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, cssRgba(color, 0.95));
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, '#0b1220');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 柔光高光
  const glow = ctx.createRadialGradient(size * 0.32, size * 0.22, 10, size * 0.32, size * 0.22, size * 0.7);
  glow.addColorStop(0, 'rgba(255,255,255,0.30)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // 内框
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = 7;
  ctx.strokeRect(26, 26, size - 52, size - 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  // 主文字
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 232px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillText(String(label || ''), size / 2, size * 0.51);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function createFace({ THREE, label, color = 0x3b82f6, borderColor = 0xcfe8ff, width = 1, height = 1 }) {
  const group = new THREE.Group();
  const texture = makeLabelTexture(THREE, label, color);

  const geometry = new THREE.PlaneGeometry(width, height);
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.52,
    metalness: 0.08,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.97
  });

  // 朝上面（法线 +Y）：旋转 -90° 绕 X，再绕法线转 180°，让文字顶部朝 +Z。
  const top = new THREE.Mesh(geometry, material);
  top.position.set(0, 0.004, height / 2);
  top.rotation.set(-Math.PI / 2, 0, Math.PI);
  group.add(top);

  // 朝下面（法线 -Y）：另一份平面，保证从下方看也是正字。
  const bottom = new THREE.Mesh(geometry, material.clone());
  bottom.position.set(0, -0.004, height / 2);
  bottom.rotation.set(Math.PI / 2, 0, 0);
  group.add(bottom);

  // 边框
  const pts = [
    new THREE.Vector3(-width / 2, 0, 0),
    new THREE.Vector3(width / 2, 0, 0),
    new THREE.Vector3(width / 2, 0, height),
    new THREE.Vector3(-width / 2, 0, height),
    new THREE.Vector3(-width / 2, 0, 0)
  ];
  const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const lineMat = new THREE.LineBasicMaterial({ color: borderColor, transparent: true, opacity: 0.9 });
  const edgeTop = new THREE.Line(lineGeo, lineMat);
  edgeTop.position.y = 0.012;
  group.add(edgeTop);
  const edgeBottom = new THREE.Line(lineGeo, lineMat);
  edgeBottom.position.y = -0.012;
  group.add(edgeBottom);

  return group;
}