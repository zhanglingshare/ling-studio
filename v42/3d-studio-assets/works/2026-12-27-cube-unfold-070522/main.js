import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createScene } from './scene.js';

const FALLBACK_SPEC = {
  title: '正方体的展开与折叠',
  subtitle: '从平面展开图到立体纸盒，观察六个面的位置关系。',
  question: '把一个正方体沿棱剪开，铺成平面展开图；反过来，它又能折回正方体。六个面在折叠前后分别对应哪里？',
  steps: ['拖动画面旋转视角，先看展开图。', '拖动“折叠进度”滑杆，观察每个面如何立起来。', '折到 100% 后，对应正方体的上、下、前、后、左、右。'],
  mistake: '相对面在展开图中不相邻，通常隔着一个面；相邻面折叠后仍相邻。',
  check: {
    question: '在正方体展开图中，与“下”面相对的是哪个面？',
    options: ['前面', '上面', '后面'],
    answer: 1,
    explanation: '折叠后“上”面盖在“下”面正上方，它们是一组相对面。'
  }
};

function fillText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value || '';
}

function bootUI(spec) {
  fillText('title', spec.title);
  fillText('subtitle', spec.subtitle);
  fillText('question', spec.question);
  fillText('mistake', spec.mistake);

  const stepsEl = document.getElementById('steps');
  stepsEl.innerHTML = '';
  const steps = Array.isArray(spec.steps) && spec.steps.length ? spec.steps : FALLBACK_SPEC.steps;
  steps.slice(0, 4).forEach((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    stepsEl.appendChild(li);
  });

  const check = spec.check || FALLBACK_SPEC.check;
  fillText('quiz-q', check.question);
  const optionsEl = document.getElementById('quiz-options');
  const expEl = document.getElementById('quiz-exp');
  optionsEl.innerHTML = '';
  const options = Array.isArray(check.options) ? check.options : [];
  options.forEach((text, index) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt';
    btn.type = 'button';
    btn.textContent = text;
    btn.addEventListener('click', () => {
      optionsEl.querySelectorAll('button').forEach((b) => b.classList.remove('correct', 'wrong'));
      if (index === Number(check.answer)) btn.classList.add('correct');
      else btn.classList.add('wrong');
      expEl.textContent = check.explanation || '';
      expEl.classList.remove('hidden');
    });
    optionsEl.appendChild(btn);
  });
}

async function boot() {
  let spec = FALLBACK_SPEC;
  try {
    const res = await fetch('./spec.json', { cache: 'no-store' });
    if (res.ok) spec = { ...FALLBACK_SPEC, ...(await res.json()) };
  } catch (err) {
    console.warn('spec.json 读取失败，使用内置台本', err);
  }
  bootUI(spec);

  const wrap = document.getElementById('canvas-wrap');
  let width = wrap.clientWidth || 894;
  let height = wrap.clientHeight || 720;

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070c17);

  const BASE_CAMERA_POS = new THREE.Vector3(5.2, 5.0, 7.0);
  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
  camera.position.copy(BASE_CAMERA_POS);
  let userOrbited = false;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.45, 0.45);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minDistance = 4.5;
  controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();
  controls.addEventListener('start', () => { userOrbited = true; });

  // 竖屏 / 窄屏自动拉远相机，保证与横屏看到同样完整的展开图
  function fitView() {
    const aspect = width / height;
    camera.aspect = aspect;
    camera.fov = 34;
    if (!userOrbited) {
      const narrow = aspect < 1.05 ? (1.05 / Math.max(0.6, aspect)) : 1;
      const scale = Math.min(1.45, 1 + (narrow - 1) * 1.15);
      camera.position.copy(BASE_CAMERA_POS).multiplyScalar(scale);
    }
    camera.updateProjectionMatrix();
    controls.update();
  }
  fitView();

  scene.add(new THREE.HemisphereLight(0xa9c9ff, 0x0b1220, 1.0));
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(5, 9, 7);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x5d9bff, 1.4);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);
  const warmLight = new THREE.DirectionalLight(0xffc98a, 0.55);
  warmLight.position.set(4, 3, -6);
  scene.add(warmLight);

  const grid = new THREE.GridHelper(12, 24, 0x2f5a9a, 0x162a47);
  grid.position.y = -0.055;
  grid.material.transparent = true;
  grid.material.opacity = 0.32;
  grid.material.depthWrite = false;
  scene.add(grid);

  let sceneApi;
  try {
    sceneApi = createScene({ THREE, scene, camera, renderer, spec });
  } catch (err) {
    console.error('createScene 执行失败', err);
    window.__ERROR__ = String(err && err.stack ? err.stack : err);
    throw err;
  }

  const slider = document.getElementById('fold-slider');
  const foldValue = document.getElementById('fold-value');
  const playBtn = document.getElementById('play-btn');
  const resetBtn = document.getElementById('reset-btn');
  const duration = Number(sceneApi.duration) || 7000;

  let fold = 0;
  let playing = false;
  let lastTs = 0;

  function render() {
    controls.update();
    renderer.render(scene, camera);
  }

  function updateFoldUI() {
    const percent = Math.round(fold * 100);
    slider.value = String(Math.round(fold * 1000));
    foldValue.textContent = percent + '%';
    playBtn.textContent = playing ? '暂停' : (fold >= 0.999 ? '重新播放' : '播放折叠');
  }

  function setFold(t, renderNow = true) {
    fold = Math.min(1, Math.max(0, Number(t) || 0));
    if (typeof sceneApi.setFold === 'function') sceneApi.setFold(fold);
    updateFoldUI();
    if (renderNow) render();
  }

  function stopPlaying() {
    playing = false;
    updateFoldUI();
  }

  function tick(ts) {
    if (playing) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(80, ts - lastTs);
      lastTs = ts;
      const next = fold + dt / duration;
      if (next >= 1) {
        setFold(1, false);
        stopPlaying();
      } else {
        setFold(next, false);
      }
    }
    render();
    requestAnimationFrame(tick);
  }

  slider.addEventListener('input', () => {
    const nextValue = Number(slider.value);
    stopPlaying();
    setFold(nextValue / 1000);
  });

  resetBtn.addEventListener('click', () => {
    stopPlaying();
    setFold(0);
  });

  playBtn.addEventListener('click', () => {
    if (playing) {
      stopPlaying();
      return;
    }
    if (fold >= 0.999) setFold(0, false);
    playing = true;
    lastTs = 0;
    updateFoldUI();
  });

  window.addEventListener('resize', () => {
    width = wrap.clientWidth || width;
    height = wrap.clientHeight || height;
    renderer.setSize(width, height);
    fitView();
    if (sceneApi && typeof sceneApi.resize === 'function') sceneApi.resize(width, height);
    render();
  });

  // 统一给渲染工位/视频抓帧使用的确定性接口
  window.__scene = sceneApi;
  window.__duration = duration;
  window.__setFold = (t) => { stopPlaying(); setFold(t); };
  window.__seek = (ms) => {
    stopPlaying();
    const t = Math.min(1, Math.max(0, Number(ms) / duration));
    setFold(t);
    controls.update();
    renderer.render(scene, camera);
  };

  setFold(0);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
  window.__READY__ = true;
}

boot().catch((err) => {
  console.error('页面初始化失败', err);
  window.__ERROR__ = String(err && err.stack ? err.stack : err);
});