import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function createCardboardGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = hash - Math.floor(hash);
      const weave = Math.sin(x * 0.85) * 4 + Math.cos(y * 0.85) * 4;
      const val = Math.max(150, Math.min(255, Math.floor(204 + (noise - 0.5) * 34 + weave)));
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(16, 42, 81, 0.42)');
  grad.addColorStop(0.45, 'rgba(16, 42, 81, 0.2)');
  grad.addColorStop(0.78, 'rgba(16, 42, 81, 0.05)');
  grad.addColorStop(1, 'rgba(16, 42, 81, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function initHeroBox3D(): void {
  const wrap = document.getElementById('hero-box-3d');
  const fallback = document.getElementById('hero-box-fallback');
  if (!wrap) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    fallback?.removeAttribute('hidden');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  wrap.innerHTML = '';
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.3;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // Studio 3-point lighting matching the unboxing section + gentle underside fill for 360° flips
  const hemiLight = new THREE.HemisphereLight(0xf7efe0, 0x0a1730, 0.65);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff0d6, 1.46);
  keyLight.position.set(7.5, 5.2, 4.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x88bded, 0.45);
  fillLight.position.set(-7.0, 3.0, 4.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffdfad, 0.65);
  rimLight.position.set(-1.5, 5.0, -7.2);
  scene.add(rimLight);

  const bottomLight = new THREE.DirectionalLight(0xdce8ff, 0.62);
  bottomLight.position.set(2.0, -7.5, 3.4);
  scene.add(bottomLight);

  const grainTex = createCardboardGrainTexture();
  const contactShadowTex = createContactShadowTexture();

  const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const resolveAsset = (url: string): string =>
    url.startsWith('/') ? `${basePrefix}${url}` : url;

  const loader = new THREE.TextureLoader();
  const loadTex = (url: string, rotation = 0): THREE.Texture => {
    const tex = loader.load(resolveAsset(url), () => renderer.render(scene, camera));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    if (rotation !== 0) {
      tex.center.set(0.5, 0.5);
      tex.rotation = rotation;
    }
    return tex;
  };

  // Grounded soft studio contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(new THREE.CircleGeometry(2.55, 64), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.scale.set(1.26, 0.9, 1);
  shadowPlane.position.set(0, -1.35, 0);
  scene.add(shadowPlane);

  // Closed Buryat Bingo 3D box (lid seated cleanly on royal-blue base)
  const boxGroup = new THREE.Group();
  scene.add(boxGroup);

  const boxW = 3.4;
  const boxD = 2.28;
  const totalH = 0.64;
  const lidH = 0.54;
  const pad = 0.04;

  const royalBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x153a7c,
    roughness: 0.74,
    roughnessMap: grainTex,
    metalness: 0.0,
    specularIntensity: 0.28,
    sheen: 0.26,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x4b78c9),
    bumpMap: grainTex,
    bumpScale: 0.03,
  });

  const makeWrapMat = (url: string, rot = 0) =>
    new THREE.MeshPhysicalMaterial({
      map: loadTex(url, rot),
      roughness: 0.72,
      roughnessMap: grainTex,
      metalness: 0.0,
      specularIntensity: 0.25,
      sheen: 0.16,
      sheenRoughness: 0.76,
      bumpMap: grainTex,
      bumpScale: 0.024,
    });

  // Base rim visible slightly below the telescopic lid
  const baseCore = new THREE.Mesh(
    new RoundedBoxGeometry(boxW - 0.07, 0.16, boxD - 0.07, 3, 0.02),
    royalBlueMat
  );
  baseCore.position.y = -totalH / 2 + 0.08;
  boxGroup.add(baseCore);

  // Beveled telescopic lid core
  const lidCore = new THREE.Mesh(
    new RoundedBoxGeometry(boxW, lidH, boxD, 4, 0.032),
    royalBlueMat
  );
  const lidY = totalH / 2 - lidH / 2;
  lidCore.position.y = lidY;
  boxGroup.add(lidCore);

  // Printed wrap on all 6 faces (cover, 4 sides, and real bottom-back.png underside!)
  const topWrap = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - pad, boxD - pad),
    makeWrapMat('/images/box/lid-front.png')
  );
  topWrap.rotation.x = -Math.PI / 2;
  topWrap.position.set(0, lidY + lidH / 2 + 0.002, 0);

  const frontWrap = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - pad, lidH - pad),
    makeWrapMat('/images/box/lid-side-bottom.png')
  );
  frontWrap.position.set(0, lidY, boxD / 2 + 0.002);

  const backWrap = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - pad, lidH - pad),
    makeWrapMat('/images/box/lid-side-top.png')
  );
  backWrap.rotation.y = Math.PI;
  backWrap.position.set(0, lidY, -boxD / 2 - 0.002);

  const leftWrap = new THREE.Mesh(
    new THREE.PlaneGeometry(boxD - pad, lidH - pad),
    makeWrapMat('/images/box/lid-side-left.png', Math.PI / 2)
  );
  leftWrap.rotation.y = -Math.PI / 2;
  leftWrap.position.set(-boxW / 2 - 0.002, lidY, 0);

  const rightWrap = new THREE.Mesh(
    new THREE.PlaneGeometry(boxD - pad, lidH - pad),
    makeWrapMat('/images/box/lid-side-right.png', -Math.PI / 2)
  );
  rightWrap.rotation.y = Math.PI / 2;
  rightWrap.position.set(boxW / 2 + 0.002, lidY, 0);

  const bottomWrap = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - 0.11, boxD - 0.11),
    makeWrapMat('/images/box/bottom-back.png')
  );
  bottomWrap.rotation.x = Math.PI / 2;
  bottomWrap.position.set(0, -totalH / 2 - 0.002, 0);

  boxGroup.add(topWrap, frontWrap, backWrap, leftWrap, rightWrap, bottomWrap);

  // Starting showcase pose: tilted forward so the full cover art is hero-readable right away
  let targetRotY = -0.24;
  let targetRotX = 0.72;
  let smoothRotY = targetRotY;
  let smoothRotX = targetRotX;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let resumeAutoAt = 0;
  let clock = 0;

  function handleResize(): void {
    if (!wrap) return;
    const width = wrap.clientWidth || 560;
    const height = wrap.clientHeight || 460;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    // Frame the closed box generously with zero clipping on desktop, tablet, and mobile
    const dist = camera.aspect < 1.05 ? 8.2 / Math.max(camera.aspect, 0.75) : 7.5;
    camera.position.set(0, 0.55, dist);
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  handleResize();
  window.addEventListener('resize', handleResize);

  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.style.touchAction = 'none';

  dom.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    dom.style.cursor = 'grabbing';
    dom.setPointerCapture(e.pointerId);
  });

  dom.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    targetRotY += (e.clientX - lastX) * 0.009;
    targetRotX += (e.clientY - lastY) * 0.009;
    lastX = e.clientX;
    lastY = e.clientY;
    if (prefersReducedMotion) {
      smoothRotY = targetRotY;
      smoothRotX = targetRotX;
      boxGroup.rotation.set(smoothRotX, smoothRotY, 0);
      renderer.render(scene, camera);
    }
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    dom.style.cursor = 'grab';
    resumeAutoAt = performance.now() + 2400;
  };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);

  let rafId = 0;
  let lastNow = performance.now();

  function animate(now: number): void {
    rafId = requestAnimationFrame(animate);
    if (document.hidden) {
      lastNow = now;
      return;
    }

    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    clock += dt;

    // Gentle automatic turntable rotation when the user is not dragging
    if (!prefersReducedMotion && !isDragging && now >= resumeAutoAt) {
      targetRotY += dt * 0.28;
    }

    const damp = 1 - Math.exp(-9.5 * dt);
    smoothRotY += (targetRotY - smoothRotY) * damp;
    smoothRotX += (targetRotX - smoothRotX) * damp;

    const floatY = prefersReducedMotion ? 0 : Math.sin(clock * 1.45) * 0.06;
    const gentleRock = prefersReducedMotion || isDragging ? 0 : Math.sin(clock * 0.7) * 0.04;

    boxGroup.rotation.set(smoothRotX + gentleRock, smoothRotY, 0);
    boxGroup.position.y = floatY;

    // Softly scale & dim the studio shadow as the box floats or rotates
    const floatNorm = floatY / 0.06;
    shadowPlane.scale.set(1.24 * (1 - floatNorm * 0.03), 0.88 * (1 - floatNorm * 0.03), 1);
    shadowMat.opacity = 0.34 - floatNorm * 0.04;

    renderer.render(scene, camera);
  }

  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(animate);
  } else {
    boxGroup.rotation.set(smoothRotX, smoothRotY, 0);
    renderer.render(scene, camera);
  }

  window.addEventListener('beforeunload', () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    renderer.dispose();
  });
}
