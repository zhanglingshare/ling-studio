import { createFace } from './helpers.js';

export function createScene({ THREE, scene, camera, renderer, spec }) {
  const root = new THREE.Group();
  scene.add(root);

  // 底面
  const base = createFace({ THREE, label: '下', color: 0x3b82f6 });
  base.position.set(0, 0, -0.5);
  root.add(base);

  // 四个侧面的 mount 组
  const frontMount = new THREE.Group();
  frontMount.position.set(0, 0, 0.5);
  frontMount.rotation.y = 0;
  root.add(frontMount);

  const backMount = new THREE.Group();
  backMount.position.set(0, 0, -0.5);
  backMount.rotation.y = Math.PI;
  root.add(backMount);

  const rightMount = new THREE.Group();
  rightMount.position.set(0.5, 0, 0);
  rightMount.rotation.y = Math.PI / 2;
  root.add(rightMount);

  const leftMount = new THREE.Group();
  leftMount.position.set(-0.5, 0, 0);
  leftMount.rotation.y = -Math.PI / 2;
  root.add(leftMount);

  // 铰链组
  const frontHinge = new THREE.Group();
  const backHinge = new THREE.Group();
  const rightHinge = new THREE.Group();
  const leftHinge = new THREE.Group();

  frontHinge.add(createFace({ THREE, label: '前', color: 0x06b6d4 }));
  backHinge.add(createFace({ THREE, label: '后', color: 0x8b5cf6 }));
  rightHinge.add(createFace({ THREE, label: '右', color: 0xf59e0b }));
  leftHinge.add(createFace({ THREE, label: '左', color: 0x10b981 }));

  frontMount.add(frontHinge);
  backMount.add(backHinge);
  rightMount.add(rightHinge);
  leftMount.add(leftHinge);

  // 顶面
  const topMount = new THREE.Group();
  topMount.position.set(0, 0, 1);
  frontHinge.add(topMount);

  const topHinge = new THREE.Group();
  topMount.add(topHinge);
  topHinge.add(createFace({ THREE, label: '上', color: 0xec4899 }));

  // 动画控制函数
  const setFold = (t) => {
    const f = Math.min(1, Math.max(0, Number(t) || 0));
    const a = -Math.PI / 2 * f;
    frontHinge.rotation.x = a;
    backHinge.rotation.x = a;
    rightHinge.rotation.x = a;
    leftHinge.rotation.x = a;
    topHinge.rotation.x = a;
  };

  return {
    duration: 7000,
    setFold,
    dispose() {}
  };
}
