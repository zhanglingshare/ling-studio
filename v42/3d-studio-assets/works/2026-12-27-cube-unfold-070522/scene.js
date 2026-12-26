import { createFace } from './helpers.js';

export function createScene({ THREE, scene, camera, renderer, spec }) {
  const root = new THREE.Group();
  scene.add(root);

  // 底面
  const base = createFace({ THREE, label: '下', color: 0x3b82f6 });
  base.position.set(0, 0, -0.5);
  root.add(base);

  // 四个侧面的 mount 和 hinge
  const mountFront = new THREE.Group();
  mountFront.position.set(0, 0, 0.5);
  mountFront.rotation.y = 0;
  root.add(mountFront);

  const frontHinge = new THREE.Group();
  frontHinge.add(createFace({ THREE, label: '前', color: 0x06b6d4 }));
  mountFront.add(frontHinge);

  const mountBack = new THREE.Group();
  mountBack.position.set(0, 0, -0.5);
  mountBack.rotation.y = Math.PI;
  root.add(mountBack);

  const backHinge = new THREE.Group();
  backHinge.add(createFace({ THREE, label: '后', color: 0x8b5cf6 }));
  mountBack.add(backHinge);

  const mountRight = new THREE.Group();
  mountRight.position.set(0.5, 0, 0);
  mountRight.rotation.y = Math.PI / 2;
  root.add(mountRight);

  const rightHinge = new THREE.Group();
  rightHinge.add(createFace({ THREE, label: '右', color: 0xf59e0b }));
  mountRight.add(rightHinge);

  const mountLeft = new THREE.Group();
  mountLeft.position.set(-0.5, 0, 0);
  mountLeft.rotation.y = -Math.PI / 2;
  root.add(mountLeft);

  const leftHinge = new THREE.Group();
  leftHinge.add(createFace({ THREE, label: '左', color: 0x10b981 }));
  mountLeft.add(leftHinge);

  // 顶面
  const topMount = new THREE.Group();
  topMount.position.set(0, 0, 1);
  frontHinge.add(topMount);

  const topHinge = new THREE.Group();
  topMount.add(topHinge);
  topHinge.add(createFace({ THREE, label: '上', color: 0xec4899 }));

  // 折叠动画函数
  function setFold(t) {
    const f = Math.min(1, Math.max(0, Number(t) || 0));
    const a = -Math.PI / 2 * f;
    frontHinge.rotation.x = a;
    backHinge.rotation.x = a;
    rightHinge.rotation.x = a;
    leftHinge.rotation.x = a;
    topHinge.rotation.x = a;
  }

  // 返回控制接口
  return {
    duration: 7000,
    setFold,
    dispose() {
      // 清理资源
      root.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    }
  };
}
