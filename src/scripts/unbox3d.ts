import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Generates a deterministic matte linen-cardboard micro-texture (paper tooth + fine cross-weave)
 * used as bumpMap & roughnessMap so cardboard has authentic tactile finish with zero plastic glare.
 */
function createCardboardGrainTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B8B8B8';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const microNoise = (nextRand() - 0.5) * 42;
      const linenX = Math.sin(x * 1.15) * 10;
      const linenY = Math.sin(y * 1.15) * 10;
      const v = Math.max(40, Math.min(245, 182 + microNoise + linenX + linenY));
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/**
 * Generates a subtle layered chipboard edge texture (cream paper / greyboard core / cream paper)
 * so the edges of boards, cards, and punchboard tokens look like real multi-layer cardboard.
 */
function createLayeredEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F3ECE0';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#CFC5B4';
  ctx.fillRect(0, 18, 64, 28);
  ctx.fillStyle = '#B8AE9C';
  ctx.fillRect(0, 26, 64, 12);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft radial studio contact-shadow texture so the box feels physically
 * grounded on Deep Baikal Navy space rather than floating in a void.
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(3, 8, 18, 0.62)');
  grad.addColorStop(0.32, 'rgba(3, 8, 18, 0.38)');
  grad.addColorStop(0.64, 'rgba(3, 8, 18, 0.13)');
  grad.addColorStop(0.86, 'rgba(3, 8, 18, 0.03)');
  grad.addColorStop(1.0, 'rgba(3, 8, 18, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a true rounded-corner flat cardstock piece (board or playing card)
 * with beveled edges, front artwork plane, back plane, and layered cardboard rim.
 */
function createRoundedCardstock(
  width: number,
  height: number,
  thickness: number,
  cornerRadius: number,
  frontMat: THREE.Material,
  backMat: THREE.Material,
  edgeMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(cornerRadius, width * 0.25, height * 0.25);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  // Extruded layered cardboard core with soft die-cut edge bevel
  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.35,
    bevelSegments: 2,
    curveSegments: 10,
  });
  extrudeGeo.translate(0, 0, -thickness / 2);
  const coreMesh = new THREE.Mesh(extrudeGeo, edgeMat);
  group.add(coreMesh);

  // Rounded front & back printed laminate faces with exact [0..1] UVs
  const faceGeo = new THREE.ShapeGeometry(shape, 10);
  const pos = faceGeo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + width / 2) / width;
    uv[i * 2 + 1] = (pos.getY(i) + height / 2) / height;
  }
  faceGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));

  const frontMesh = new THREE.Mesh(faceGeo, frontMat);
  frontMesh.position.z = thickness * 0.88;
  group.add(frontMesh);

  const backMesh = new THREE.Mesh(faceGeo, backMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -thickness * 0.88;
  group.add(backMesh);

  return group;
}

export function initUnbox3D(): void {
  const section = document.getElementById('hero-unbox-section') || document.getElementById('inside-the-box');
  const canvasWrap = document.getElementById('unbox-canvas-wrap');
  const fallback = document.getElementById('unbox-static-fallback');
  const progressBar = document.getElementById('unbox-progress-fill');
  const heroCopyBlock = document.getElementById('hero-copy-block');
  const stageButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-unbox-stage]'));

  if (!section || !canvasWrap) return;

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

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Khronos PBR Neutral preserves true print-artwork saturation & vivid colors (no ACES desaturation)
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  canvasWrap.innerHTML = '';
  canvasWrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Soft studio environment calibrated for a thin, crisp specular highlight (not wide plastic glare)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.08).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  // Sculpted Cinema-4D style studio lighting: raking warm key light brings out linen cardboard grain & beveled shadows
  const hemiLight = new THREE.HemisphereLight(0xf7efe0, 0x0a1730, 0.62);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff0d6, 1.48);
  keyLight.position.set(8.2, 4.8, 3.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x7bb4eb, 0.42);
  fillLight.position.set(-7.2, 2.8, 4.5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffdfad, 0.68);
  rimLight.position.set(-1.5, 5.2, -7.2);
  scene.add(rimLight);

  // Restrained underside directional fill — illuminates bottom-back.png on 360° flip without flattening top shadows
  const bottomLight = new THREE.DirectionalLight(0xdce8ff, 0.58);
  bottomLight.position.set(2.2, -7.5, 3.2);
  scene.add(bottomLight);

  const grainTex = createCardboardGrainTexture();
  const layeredEdgeTex = createLayeredEdgeTexture();
  const contactShadowTex = createContactShadowTexture();

  const basePrefix = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const resolveAsset = (url: string): string =>
    url.startsWith('/') ? `${basePrefix}${url}` : url;

  const loader = new THREE.TextureLoader();
  const loadTex = (url: string, rotation = 0): THREE.Texture => {
    const tex = loader.load(resolveAsset(url), () => renderFrame());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    if (rotation !== 0) {
      tex.center.set(0.5, 0.5);
      tex.rotation = rotation;
    }
    return tex;
  };

  // Master pivot framed cleanly on desktop right & mobile center
  const orbitGroup = new THREE.Group();
  scene.add(orbitGroup);

  // Subtle grounded studio contact shadow plane beneath the box base
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(new THREE.CircleGeometry(2.55, 64), contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.scale.set(1.24, 0.9, 1);
  contactShadow.position.set(0, -0.58, 0);
  orbitGroup.add(contactShadow);

  const boxGroup = new THREE.Group();
  boxGroup.rotation.order = 'ZYX';
  orbitGroup.add(boxGroup);

  // Real physical box dimensions (telescopic lid seats tightly almost flush to the bottom when closed)
  const boxW = 3.4;
  const boxD = 2.28;
  const baseH = 0.62;
  const lidH = 0.6;
  const wallT = 0.085;

  // Exact sampled print color (#19609d from lid-side-bottom.png) with thin, crisp gloss varnish highlight
  const royalBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x19609d,
    roughness: 0.54,
    roughnessMap: grainTex,
    metalness: 0.0,
    ior: 1.46,
    specularIntensity: 0.34,
    clearcoat: 0.44,
    clearcoatRoughness: 0.16,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });

  const trayTopMat = new THREE.MeshPhysicalMaterial({
    color: 0x19609d,
    roughness: 0.78,
    roughnessMap: grainTex,
    metalness: 0.0,
    specularIntensity: 0.2,
    bumpMap: grainTex,
    bumpScale: 0.02,
  });

  // Procedural inner-cavity ambient occlusion texture so the hollow lid interior has real depth & soft corner shadows
  const createCavityAOTexture = (baseHex: string, edgeHex: string): THREE.CanvasTexture => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Soft inner shadow along all 4 walls where walls meet the inner lid ceiling
    const border = 44;
    const drawEdge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, edgeHex);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx, ry, rw, rh);
    };
    drawEdge(0, 0, 0, border, 0, 0, size, border);
    drawEdge(0, size, 0, size - border, 0, size - border, size, border);
    drawEdge(0, 0, border, 0, 0, 0, border, size);
    drawEdge(size, 0, size - border, 0, size - border, 0, border, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const lidCavityTex = createCavityAOTexture('#f6f4ef', 'rgba(16, 36, 72, 0.26)');
  const lidInsideMat = new THREE.MeshStandardMaterial({
    map: lidCavityTex,
    roughness: 0.9,
    metalness: 0.0,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });

  const lidInnerWallMat = new THREE.MeshStandardMaterial({
    color: 0xeae6dd,
    roughness: 0.88,
    metalness: 0.0,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });

  const wellDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0c244f,
    roughness: 0.84,
    metalness: 0.0,
  });

  const chipboardEdgeMat = new THREE.MeshStandardMaterial({
    map: layeredEdgeTex,
    roughness: 0.88,
    metalness: 0.0,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });

  // =========================================================================
  // 1. BOX BASE + TWO-COMPARTMENT ROYAL BLUE INSERT TRAY (beveled edges)
  // =========================================================================
  const baseGroup = new THREE.Group();
  boxGroup.add(baseGroup);

  const innerW = boxW - 0.08;
  const innerD = boxD - 0.08;

  const bottomBackTex = loadTex('/images/box/bottom-back.png');
  const floorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(innerW, 0.06, innerD),
    [
      royalBlueMat,
      royalBlueMat,
      wellDarkMat,
      new THREE.MeshPhysicalMaterial({
        map: bottomBackTex,
        roughness: 0.54,
        roughnessMap: grainTex,
        metalness: 0.0,
        ior: 1.46,
        specularIntensity: 0.34,
        clearcoat: 0.44,
        clearcoatRoughness: 0.16,
        bumpMap: grainTex,
        bumpScale: 0.01,
      }),
      royalBlueMat,
      royalBlueMat,
    ]
  );
  floorMesh.position.y = 0.03;
  floorMesh.receiveShadow = true;
  baseGroup.add(floorMesh);

  // Softly beveled outer walls using RoundedBoxGeometry
  const wallFront = new THREE.Mesh(new RoundedBoxGeometry(innerW, baseH, wallT, 3, 0.02), royalBlueMat);
  wallFront.position.set(0, baseH / 2, innerD / 2 - wallT / 2);
  wallFront.castShadow = true;
  wallFront.receiveShadow = true;
  const wallBack = wallFront.clone();
  wallBack.position.z = -wallFront.position.z;

  const wallLeft = new THREE.Mesh(new RoundedBoxGeometry(wallT, baseH, innerD - wallT * 1.4, 3, 0.02), royalBlueMat);
  wallLeft.position.set(-innerW / 2 + wallT / 2, baseH / 2, 0);
  wallLeft.castShadow = true;
  wallLeft.receiveShadow = true;
  const wallRight = wallLeft.clone();
  wallRight.position.x = -wallLeft.position.x;
  baseGroup.add(wallFront, wallBack, wallLeft, wallRight);

  // Two-compartment royal-blue insert tray with crisp recessed inner niche walls
  const trayY = baseH - 0.12;
  const wellWallH = 0.44;
  const wellWallY = baseH / 2 - 0.05;
  const wellWallT = 0.032;
  const trayInnerWallMat = new THREE.MeshStandardMaterial({
    color: 0x134b7d,
    roughness: 0.84,
    metalness: 0.0,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });

  const topStripFront = new THREE.Mesh(new RoundedBoxGeometry(innerW - wallT * 1.8, 0.05, 0.34, 2, 0.012), trayTopMat);
  topStripFront.position.set(0, trayY, innerD / 2 - wallT - 0.17);
  const topStripBack = topStripFront.clone();
  topStripBack.position.z = -topStripFront.position.z;

  const leftEdgeStrip = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.05, innerD - wallT * 1.8, 2, 0.012), trayTopMat);
  leftEdgeStrip.position.set(-innerW / 2 + wallT + 0.18, trayY, 0);
  const rightEdgeStrip = leftEdgeStrip.clone();
  rightEdgeStrip.position.x = -leftEdgeStrip.position.x;

  const centerBridge = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.46, innerD - wallT * 1.8, 2, 0.015), trayTopMat);
  centerBridge.position.set(0.05, baseH / 2 - 0.04, 0);

  // Inner vertical niche walls framing both the left token well and right card deck well
  const wellInnerZ = innerD / 2 - wallT - 0.34;
  const wellOuterX = innerW / 2 - wallT - 0.36;
  const nicheFrontWall = new THREE.Mesh(new THREE.BoxGeometry(wellOuterX * 2, wellWallH, wellWallT), trayInnerWallMat);
  nicheFrontWall.position.set(0, wellWallY, wellInnerZ);
  const nicheBackWall = nicheFrontWall.clone();
  nicheBackWall.position.z = -wellInnerZ;

  const nicheLeftWall = new THREE.Mesh(new THREE.BoxGeometry(wellWallT, wellWallH, wellInnerZ * 2), trayInnerWallMat);
  nicheLeftWall.position.set(-wellOuterX, wellWallY, 0);
  const nicheRightWall = nicheLeftWall.clone();
  nicheRightWall.position.x = wellOuterX;

  const nicheMidLeft = new THREE.Mesh(new THREE.BoxGeometry(wellWallT, wellWallH, wellInnerZ * 2), trayInnerWallMat);
  nicheMidLeft.position.set(0.05 - 0.17, wellWallY, 0);
  const nicheMidRight = new THREE.Mesh(new THREE.BoxGeometry(wellWallT, wellWallH, wellInnerZ * 2), trayInnerWallMat);
  nicheMidRight.position.set(0.05 + 0.17, wellWallY, 0);

  baseGroup.add(
    topStripFront,
    topStripBack,
    leftEdgeStrip,
    rightEdgeStrip,
    centerBridge,
    nicheFrontWall,
    nicheBackWall,
    nicheLeftWall,
    nicheRightWall,
    nicheMidLeft,
    nicheMidRight
  );

  // Punchboard Soyombo tokens (layered chipboard rim + matte-satin printed red/gold face)
  const tokenTex = loadTex('/images/tokens/token-soyombo.png');
  const tokenRimMat = new THREE.MeshStandardMaterial({
    map: layeredEdgeTex,
    color: 0xdec48f,
    roughness: 0.82,
    metalness: 0.0,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });
  const tokenFaceMat = new THREE.MeshPhysicalMaterial({
    map: tokenTex,
    roughness: 0.64,
    roughnessMap: grainTex,
    metalness: 0.0,
    specularIntensity: 0.24,
    bumpMap: grainTex,
    bumpScale: 0.008,
  });
  const coinGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.026, 32);

  const wellCoinOffsets = [
    [-1.02, 0.12, -0.34, 0.12, 0.4, 0.18],
    [-0.72, 0.13, -0.28, -0.15, 0.9, -0.1],
    [-0.44, 0.12, -0.32, 0.08, 1.4, 0.22],
    [-0.95, 0.13, 0.04, -0.1, 2.1, -0.15],
    [-0.64, 0.14, 0.08, 0.18, 0.2, 0.08],
    [-0.36, 0.12, 0.02, -0.12, 1.1, 0.2],
    [-0.98, 0.12, 0.36, 0.14, 2.7, -0.1],
    [-0.68, 0.13, 0.34, -0.18, 0.6, 0.15],
    [-0.42, 0.13, 0.32, 0.1, 1.8, -0.12],
    [-0.84, 0.19, -0.14, 0.22, 0.5, -0.16],
    [-0.54, 0.2, -0.1, -0.18, 1.3, 0.14],
    [-0.78, 0.2, 0.2, 0.15, 2.4, 0.12],
    [-0.5, 0.21, 0.18, -0.14, 0.9, -0.2],
    [-0.66, 0.25, 0.02, 0.1, 1.7, 0.08],
  ];

  wellCoinOffsets.forEach(([x, y, z, rx, ry, rz]) => {
    const c = new THREE.Mesh(coinGeo, [tokenRimMat, tokenFaceMat, tokenFaceMat]);
    c.position.set(x, y, z);
    c.rotation.set(rx, ry, rz);
    baseGroup.add(c);
  });

  // Base card deck inside RIGHT well with rounded corners & layered paper edges
  const cardBackTex = loadTex('/images/cards/card-back.png');
  const cardBackMat = new THREE.MeshPhysicalMaterial({
    map: cardBackTex,
    roughness: 0.62,
    roughnessMap: grainTex,
    metalness: 0.0,
    specularIntensity: 0.24,
    bumpMap: grainTex,
    bumpScale: 0.008,
  });

  // Exact card dimensions shared 1:1 between the deck stack in the niche and the flying cards
  const cardW = 0.82;
  const cardH = 1.14;

  const deckStack = new THREE.Mesh(
    new RoundedBoxGeometry(cardW, 0.32, cardH, 3, 0.03),
    [chipboardEdgeMat, chipboardEdgeMat, cardBackMat, chipboardEdgeMat, chipboardEdgeMat, chipboardEdgeMat]
  );
  deckStack.position.set(0.76, 0.22, 0);
  baseGroup.add(deckStack);

  // =========================================================================
  // 2. TRUE HOLLOW TELESCOPIC BOX LID (Top Plate + 4 Separate Beveled Walls)
  // =========================================================================
  const lidGroup = new THREE.Group();
  boxGroup.add(lidGroup);

  const makeLidMat = (url: string, rot = 0) =>
    new THREE.MeshPhysicalMaterial({
      map: loadTex(url, rot),
      roughness: 0.54,
      roughnessMap: grainTex,
      metalness: 0.0,
      ior: 1.46,
      specularIntensity: 0.34,
      clearcoat: 0.44,
      clearcoatRoughness: 0.16,
      bumpMap: grainTex,
      bumpScale: 0.012,
    });

  const pad = 0.036;
  const lidY = baseH - lidH / 2 + 0.014;
  const lidWallT = 0.068;
  const lidTopT = 0.055;

  // Hollow lid construction: top cardboard slab + 4 outer walls creating a real recessed interior cavity
  const lidTopSlab = new THREE.Mesh(
    new RoundedBoxGeometry(boxW, lidTopT, boxD, 3, 0.02),
    royalBlueMat
  );
  lidTopSlab.position.set(0, lidY + lidH / 2 - lidTopT / 2, 0);
  lidTopSlab.castShadow = true;
  lidTopSlab.receiveShadow = true;

  const lidWallFront = new THREE.Mesh(
    new RoundedBoxGeometry(boxW, lidH, lidWallT, 3, 0.02),
    royalBlueMat
  );
  lidWallFront.position.set(0, lidY, boxD / 2 - lidWallT / 2);
  lidWallFront.castShadow = true;
  lidWallFront.receiveShadow = true;

  const lidWallBack = lidWallFront.clone();
  lidWallBack.position.z = -lidWallFront.position.z;

  const lidWallLeft = new THREE.Mesh(
    new RoundedBoxGeometry(lidWallT, lidH, boxD - lidWallT * 1.3, 3, 0.02),
    royalBlueMat
  );
  lidWallLeft.position.set(-boxW / 2 + lidWallT / 2, lidY, 0);
  lidWallLeft.castShadow = true;
  lidWallLeft.receiveShadow = true;

  const lidWallRight = lidWallLeft.clone();
  lidWallRight.position.x = -lidWallLeft.position.x;

  // Recessed interior ceiling plane (with baked corner ambient occlusion) seated deep inside the hollow lid
  const innerCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - lidWallT * 1.9, boxD - lidWallT * 1.9),
    lidInsideMat
  );
  innerCeiling.rotation.x = Math.PI / 2;
  innerCeiling.position.set(0, lidY + lidH / 2 - lidTopT - 0.002, 0);
  innerCeiling.receiveShadow = true;

  // Subtle darker inner wall liners for crisp depth perception when flipped
  const innerWallH = lidH - lidTopT - 0.01;
  const innerWallY = lidY - lidTopT / 2;
  const innerFrontLiner = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - lidWallT * 1.95, innerWallH),
    lidInnerWallMat
  );
  innerFrontLiner.rotation.y = Math.PI;
  innerFrontLiner.position.set(0, innerWallY, boxD / 2 - lidWallT - 0.001);

  const innerBackLiner = new THREE.Mesh(
    new THREE.PlaneGeometry(boxW - lidWallT * 1.95, innerWallH),
    lidInnerWallMat
  );
  innerBackLiner.position.set(0, innerWallY, -boxD / 2 + lidWallT + 0.001);

  const innerLeftLiner = new THREE.Mesh(
    new THREE.PlaneGeometry(boxD - lidWallT * 1.95, innerWallH),
    lidInnerWallMat
  );
  innerLeftLiner.rotation.y = Math.PI / 2;
  innerLeftLiner.position.set(-boxW / 2 + lidWallT + 0.001, innerWallY, 0);

  const innerRightLiner = new THREE.Mesh(
    new THREE.PlaneGeometry(boxD - lidWallT * 1.95, innerWallH),
    lidInnerWallMat
  );
  innerRightLiner.rotation.y = -Math.PI / 2;
  innerRightLiner.position.set(boxW / 2 - lidWallT - 0.001, innerWallY, 0);

  lidGroup.add(
    lidTopSlab,
    lidWallFront,
    lidWallBack,
    lidWallLeft,
    lidWallRight,
    innerCeiling,
    innerFrontLiner,
    innerBackLiner,
    innerLeftLiner,
    innerRightLiner
  );

  // Inset printed outer wrap planes seated cleanly on the beveled lid exterior
  const topWrap = new THREE.Mesh(new THREE.PlaneGeometry(boxW - pad, boxD - pad), makeLidMat('/images/box/lid-front.png'));
  topWrap.rotation.x = -Math.PI / 2;
  topWrap.position.set(0, lidY + lidH / 2 + 0.002, 0);
  topWrap.receiveShadow = true;

  const frontWrap = new THREE.Mesh(new THREE.PlaneGeometry(boxW - pad, lidH - pad), makeLidMat('/images/box/lid-side-bottom.png'));
  frontWrap.position.set(0, lidY, boxD / 2 + 0.002);
  frontWrap.receiveShadow = true;

  const backWrap = new THREE.Mesh(new THREE.PlaneGeometry(boxW - pad, lidH - pad), makeLidMat('/images/box/lid-side-top.png'));
  backWrap.rotation.y = Math.PI;
  backWrap.position.set(0, lidY, -boxD / 2 - 0.002);
  backWrap.receiveShadow = true;

  const leftWrap = new THREE.Mesh(new THREE.PlaneGeometry(boxD - pad, lidH - pad), makeLidMat('/images/box/lid-side-left.png', Math.PI / 2));
  leftWrap.rotation.y = -Math.PI / 2;
  leftWrap.position.set(-boxW / 2 - 0.002, lidY, 0);
  leftWrap.receiveShadow = true;

  const rightWrap = new THREE.Mesh(new THREE.PlaneGeometry(boxD - pad, lidH - pad), makeLidMat('/images/box/lid-side-right.png', -Math.PI / 2));
  rightWrap.rotation.y = Math.PI / 2;
  rightWrap.position.set(boxW / 2 + 0.002, lidY, 0);
  rightWrap.receiveShadow = true;

  lidGroup.add(topWrap, frontWrap, backWrap, leftWrap, rightWrap);

  // =========================================================================
  // 3. ROUNDED-CORNER CARDSTOCK BOARDS, CARDS & TOKENS (COLLISION-FREE QUADRANTS)
  // =========================================================================
  interface AnimatedPiece {
    mesh: THREE.Object3D;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startRot: THREE.Euler;
    endRot: THREE.Euler;
    startDelay: number;
    duration: number;
    arcHeight: number;
  }

  const pieces: AnimatedPiece[] = [];

  const boardBackMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5f3ee,
    roughness: 0.84,
    roughnessMap: grainTex,
    metalness: 0.0,
    specularIntensity: 0.14,
    bumpMap: grainTex,
    bumpScale: 0.012,
  });

  // QUADRANT 1 (UPPER-BACK-LEFT): Two full-size rounded-corner matte cardstock 4x4 Boards.
  // Boards lift FIRST (exploreT 0.00 -> 0.46) and clear the box completely before cards/tokens rise!
  // board-02 right edge ends strictly at x = -0.35 + 1.01 = +0.66; lid left edge starts at x = +1.13 (ZERO OVERLAP).
  const boardDefs = [
    {
      url: '/images/boards/board-01.png',
      endPos: new THREE.Vector3(-1.55, 1.56, -1.68),
      endRot: new THREE.Euler(0.05, 0.22, 0.1),
    },
    {
      url: '/images/boards/board-02.png',
      endPos: new THREE.Vector3(-0.35, 1.66, -2.02),
      endRot: new THREE.Euler(0.05, -0.08, -0.04),
    },
  ];

  boardDefs.forEach((b, idx) => {
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: loadTex(b.url),
      roughness: 0.76,
      roughnessMap: grainTex,
      metalness: 0.0,
      specularIntensity: 0.18,
      bumpMap: grainTex,
      bumpScale: 0.014,
    });
    const boardObj = createRoundedCardstock(2.02, 3.06, 0.012, 0.12, frontMat, boardBackMat, chipboardEdgeMat);
    const startPos = new THREE.Vector3(0, baseH - 0.02 + idx * 0.016, 0);
    const startRot = new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2);
    boardObj.position.copy(startPos);
    boardObj.rotation.copy(startRot);
    boxGroup.add(boardObj);
    pieces.push({
      mesh: boardObj,
      startPos,
      endPos: b.endPos,
      startRot,
      endRot: b.endRot,
      startDelay: idx * 0.04,
      duration: 0.44,
      arcHeight: 0.78,
    });
  });

  // QUADRANT 2 (FRONT-RIGHT): Five rounded-corner Picture Cards matching the exact deck size (0.82 x 1.14).
  // Begin lifting ONLY after boards have cleared the box footprint (startDelay >= 0.42).
  const cardDefs = [
    { url: '/images/cards/gal.png', endPos: new THREE.Vector3(0.38, 1.4, 0.62), endRot: new THREE.Euler(-0.08, 0.04, 0.1) },
    { url: '/images/cards/bule.png', endPos: new THREE.Vector3(1.06, 1.5, 0.68), endRot: new THREE.Euler(-0.08, -0.06, -0.02) },
    { url: '/images/cards/morin.png', endPos: new THREE.Vector3(1.72, 1.34, 0.58), endRot: new THREE.Euler(-0.1, -0.16, -0.12) },
    { url: '/images/cards/ezhy.png', endPos: new THREE.Vector3(2.26, 1.04, 0.4), endRot: new THREE.Euler(-0.12, -0.26, -0.22) },
    { url: '/images/cards/aba.png', endPos: new THREE.Vector3(-0.24, 1.18, 0.88), endRot: new THREE.Euler(-0.06, 0.14, 0.14) },
  ];

  cardDefs.forEach((c, idx) => {
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: loadTex(c.url),
      roughness: 0.66,
      roughnessMap: grainTex,
      metalness: 0.0,
      specularIntensity: 0.22,
      bumpMap: grainTex,
      bumpScale: 0.012,
    });
    const cardObj = createRoundedCardstock(cardW, cardH, 0.006, 0.06, frontMat, cardBackMat, chipboardEdgeMat);
    const startPos = new THREE.Vector3(0.76, 0.4 + idx * 0.01, 0);
    const startRot = new THREE.Euler(Math.PI / 2, 0, 0);
    cardObj.position.copy(startPos);
    cardObj.rotation.copy(startRot);
    boxGroup.add(cardObj);
    pieces.push({
      mesh: cardObj,
      startPos,
      endPos: c.endPos,
      startRot,
      endRot: c.endRot,
      startDelay: 0.42 + idx * 0.04,
      duration: 0.42,
      arcHeight: 0.62,
    });
  });

  // QUADRANT 3 (FRONT-LEFT): Six punchboard Soyombo Tokens floating cleanly in front of cards (z >= 1.18).
  // Begin lifting ONLY after boards have completely cleared the box (startDelay >= 0.44).
  const coinArcs = [
    new THREE.Vector3(-1.35, 0.96, 1.28),
    new THREE.Vector3(-0.86, 1.14, 1.44),
    new THREE.Vector3(-0.36, 0.92, 1.48),
    new THREE.Vector3(0.18, 1.0, 1.42),
    new THREE.Vector3(0.72, 0.86, 1.34),
    new THREE.Vector3(-0.68, 0.72, 1.18),
  ];

  coinArcs.forEach((endPos, idx) => {
    const mesh = new THREE.Mesh(coinGeo, [tokenRimMat, tokenFaceMat, tokenFaceMat]);
    const startPos = new THREE.Vector3(-0.7 + ((idx % 3) - 1) * 0.22, 0.28, ((idx % 2) - 0.5) * 0.3);
    const startRot = new THREE.Euler(0, idx * 0.7, 0);
    const endRot = new THREE.Euler(0.95 + (idx % 2) * 0.22, idx * 0.8 + 1.1, (idx - 2.5) * 0.12);
    mesh.position.copy(startPos);
    mesh.rotation.copy(startRot);
    boxGroup.add(mesh);
    pieces.push({
      mesh,
      startPos,
      endPos,
      startRot,
      endRot,
      startDelay: 0.44 + idx * 0.032,
      duration: 0.4,
      arcHeight: 0.54,
    });
  });

  // =========================================================================
  // 4. CONTINUOUS 60FPS DAMPED LOOP (TURN -> OPEN -> EXPLORE)
  // =========================================================================
  const state = {
    targetProgress: prefersReducedMotion ? 1 : 0,
    smoothProgress: prefersReducedMotion ? 1 : 0,
  };
  let targetDragRotY = 0;
  let targetDragRotX = 0;
  let dragRotY = 0;
  let dragRotX = 0;
  let autoSpinY = 0;
  let resumeAutoAt = 0;
  let targetHoverY = 0;
  let targetHoverX = 0;
  let smoothHoverY = 0;
  let smoothHoverX = 0;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let clock = 0;
  const MIN_ZOOM = 1.0;
  const MAX_ZOOM = 1.5; // +50% max zoom on the open box
  let targetZoom = 1.0;
  let smoothZoom = 1.0;
  let canZoomNow = false;
  const activePointers = new Map<number, { x: number; y: number }>();
  let pinchStartDist = 0;
  let pinchStartZoom = 1.0;

  const zoomControls = document.getElementById('unbox-zoom-controls');
  const zoomInBtn = document.getElementById('unbox-zoom-in') as HTMLButtonElement | null;
  const zoomOutBtn = document.getElementById('unbox-zoom-out') as HTMLButtonElement | null;
  const zoomResetBtn = document.getElementById('unbox-zoom-reset') as HTMLButtonElement | null;

  const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

  function updateZoomUI(isOpen: boolean): void {
    canZoomNow = isOpen;
    if (zoomControls) {
      zoomControls.classList.toggle('is-visible', isOpen);
      zoomControls.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    }
    if (zoomInBtn) zoomInBtn.disabled = targetZoom >= MAX_ZOOM - 0.01;
    if (zoomOutBtn) zoomOutBtn.disabled = targetZoom <= MIN_ZOOM + 0.01;
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(targetZoom * 100)}%`;
    }
  }

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function updateStageUI(p: number): void {
    const activeIdx = p < 0.33 ? 0 : p < 0.65 ? 1 : 2;
    stageButtons.forEach((btn, idx) => {
      const active = idx === activeIdx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'step' : 'false');
    });
    if (progressBar) {
      progressBar.style.width = `${(clamp01(p) * 100).toFixed(2)}%`;
    }
  }

  // Responsive framing state (Hero: big & higher on the right -> Scroll: centered full unboxing showcase)
  let isDesktopView = window.innerWidth > 720;
  let desktopStartOrbitX = 1.74;
  let desktopStartCamZ = 8.6;
  let desktopEndCamZ = 9.4;
  let mobileStartCamZ = 7.4;
  let mobileEndCamZ = 11.4;

  function applyProgress(p: number, tSec: number): void {
    // Strictly sequenced 3-stage windows: Turn (0..0.34) -> Open (0.32..0.64) -> Explore (0.60..1.0)
    const turnT = easeInOutCubic(clamp01(p / 0.34));
    const openT = easeOutCubic(clamp01((p - 0.32) / 0.32));
    const exploreT = easeOutCubic(clamp01((p - 0.6) / 0.4));
    // Smooth hero-to-centerstage choreography
    const centerT = easeInOutCubic(clamp01((p - 0.04) / 0.42));

    const zoomOpenBlend = clamp01((openT - 0.12) / 0.22);
    const effectiveZoom = 1 + (smoothZoom - 1) * zoomOpenBlend;

    let lookX = 0;
    let lookY = 0.18;
    let baseCamY = 1.15;
    let baseCamZ = desktopStartCamZ;

    if (isDesktopView) {
      // Start upright & clearly separated to the right of Hero text; glide cleanly to center when laying flat & opening
      orbitGroup.position.x = THREE.MathUtils.lerp(desktopStartOrbitX, -0.52, centerT);
      orbitGroup.position.y = THREE.MathUtils.lerp(-0.14, -0.62, centerT);
      baseCamZ = THREE.MathUtils.lerp(desktopStartCamZ, desktopEndCamZ, centerT);
      baseCamY = THREE.MathUtils.lerp(1.15, 2.85, centerT);
      lookX = THREE.MathUtils.lerp(0.24, 0, centerT);
      lookY = THREE.MathUtils.lerp(0.18, 0.56, centerT);

      // Softly fade & glide the left Hero text out of the way so the centered 3D unboxing owns the full viewport
      if (heroCopyBlock) {
        const copyFade = 1 - easeOutCubic(clamp01((p - 0.02) / 0.26));
        heroCopyBlock.style.opacity = copyFade.toFixed(3);
        heroCopyBlock.style.transform = `translate3d(${(-44 * (1 - copyFade)).toFixed(1)}px, 0, 0)`;
        heroCopyBlock.style.pointerEvents = copyFade > 0.15 ? 'auto' : 'none';
      }
    } else {
      // Mobile framing: closed upright box fills stage cleanly; zooms smoothly out on scroll to fit open lid + flying pieces
      orbitGroup.position.x = THREE.MathUtils.lerp(0.05, -0.52, centerT);
      orbitGroup.position.y = THREE.MathUtils.lerp(0.12, -0.78, centerT);
      baseCamZ = THREE.MathUtils.lerp(mobileStartCamZ, mobileEndCamZ, centerT);
      baseCamY = THREE.MathUtils.lerp(1.45, 3.05, centerT);
      lookX = THREE.MathUtils.lerp(0, -0.12, centerT);
      lookY = THREE.MathUtils.lerp(0.12, 0.52, centerT);

      if (heroCopyBlock) {
        heroCopyBlock.style.opacity = '1';
        heroCopyBlock.style.transform = 'none';
        heroCopyBlock.style.pointerEvents = 'auto';
      }
    }

    camera.position.x = lookX + (0 - lookX) / effectiveZoom;
    camera.position.y = lookY + (baseCamY - lookY) / effectiveZoom;
    camera.position.z = baseCamZ / effectiveZoom;
    camera.lookAt(lookX, lookY, 0);

    const openForZoom = openT > 0.15;
    if (!openForZoom && targetZoom !== MIN_ZOOM) {
      targetZoom = MIN_ZOOM;
    }
    if (openForZoom !== canZoomNow) {
      updateZoomUI(openForZoom);
    }

    const idleFloat = prefersReducedMotion ? 0 : Math.sin(tSec * 1.25) * 0.04;
    // Gentle pendulum sway around the vertical axis while standing closed
    const gentleRockY = prefersReducedMotion || isDragging ? 0 : Math.sin(tSec * 1.05) * 0.11 * (1 - openT);

    // Closed Hero pose: upright leaned ~16.5deg right showing bottom edge slightly
    // On scroll: smoothly lays flat onto the table while leveling right-tilt -> opens lid & fans out pieces
    const spinY = THREE.MathUtils.lerp(-0.1, 0.04, turnT);
    const tiltX = THREE.MathUtils.lerp(0.96, 0.48, turnT) + openT * 0.04 - exploreT * 0.12;
    const tiltZ = -0.29 * (1 - turnT);

    const totalRotY = spinY + gentleRockY + dragRotY + smoothHoverY;
    boxGroup.rotation.y = totalRotY;
    boxGroup.rotation.x = tiltX + dragRotX + smoothHoverX;
    boxGroup.rotation.z = tiltZ;
    boxGroup.position.y = -openT * 0.22 - exploreT * 0.12 + idleFloat;

    // Sync grounded studio contact shadow beneath whichever edge touches lowest
    const floatNorm = idleFloat / 0.04;
    const uprightFactor = clamp01(Math.cos(boxGroup.rotation.x) + 0.35);
    contactShadow.position.y = THREE.MathUtils.lerp(-1.14, -0.58, turnT) - openT * 0.22 - exploreT * 0.12;
    contactShadow.rotation.z = -totalRotY;
    contactShadow.scale.set(
      THREE.MathUtils.lerp(1.05, 1.24, turnT) * (1 + floatNorm * 0.03),
      THREE.MathUtils.lerp(0.68, 0.9, turnT) * (1 + floatNorm * 0.03),
      1
    );
    contactShadowMat.opacity = THREE.MathUtils.lerp(0.24, 0.34, turnT) * (1 - floatNorm * 0.1) * uprightFactor;

    // Stage 2 (OPEN): Lid lifts vertically clear of base walls BEFORE gliding to upper-right quadrant.
    // Final x = +2.68 (left edge ≈ +1.13, strictly clear of board-02 at +0.66 AND generous right margin).
    const liftPhase = easeOutCubic(clamp01(openT / 0.48));
    const glidePhase = easeInOutCubic(clamp01((openT - 0.32) / 0.68));
    lidGroup.position.y = liftPhase * 1.28 + glidePhase * 0.46;
    lidGroup.position.x = glidePhase * 2.68;
    lidGroup.position.z = -glidePhase * 0.88;
    lidGroup.rotation.x = glidePhase * 0.24;
    lidGroup.rotation.y = -glidePhase * 0.42;
    lidGroup.rotation.z = -glidePhase * 0.1;

    // Stage 3 (EXPLORE): Boards lift first & clear completely; cards & tokens follow into distinct quadrants
    pieces.forEach((piece, idx) => {
      const localRaw = clamp01((exploreT - piece.startDelay) / piece.duration);
      const localT = easeOutCubic(localRaw);
      const rotT = easeInOutCubic(clamp01((localT - 0.24) / 0.76));
      const pieceBob = prefersReducedMotion ? 0 : Math.sin(tSec * 1.45 + idx * 0.65) * 0.028 * localT;

      piece.mesh.position.lerpVectors(piece.startPos, piece.endPos, localT);
      piece.mesh.position.y += Math.sin(localT * Math.PI) * piece.arcHeight + pieceBob;
      piece.mesh.rotation.set(
        THREE.MathUtils.lerp(piece.startRot.x, piece.endRot.x, rotT),
        THREE.MathUtils.lerp(piece.startRot.y, piece.endRot.y, rotT),
        THREE.MathUtils.lerp(piece.startRot.z, piece.endRot.z, rotT)
      );
      piece.mesh.visible = openT > 0.08 || exploreT > 0;
    });

    updateStageUI(p);
  }

  function renderFrame(): void {
    applyProgress(state.smoothProgress, clock);
    renderer.render(scene, camera);
  }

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

    const scrollDamp = 1 - Math.exp(-7.2 * dt);
    const orbitDamp = 1 - Math.exp(-11.5 * dt);

    state.smoothProgress += (state.targetProgress - state.smoothProgress) * scrollDamp;
    smoothHoverY += (targetHoverY - smoothHoverY) * scrollDamp;
    smoothHoverX += (targetHoverX - smoothHoverX) * scrollDamp;
    dragRotY += (targetDragRotY - dragRotY) * orbitDamp;
    dragRotX += (targetDragRotX - dragRotX) * orbitDamp;
    smoothZoom += (targetZoom - smoothZoom) * orbitDamp;

    applyProgress(state.smoothProgress, clock);
    renderer.render(scene, camera);
  }

  function handleResize(): void {
    if (!canvasWrap) return;
    const width = canvasWrap.clientWidth || window.innerWidth;
    const height = canvasWrap.clientHeight || 720;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    isDesktopView = window.innerWidth > 720;
    if (isDesktopView) {
      const narrowFactor = clamp01((1.65 - camera.aspect) / 0.55);
      desktopStartOrbitX = 1.74 + narrowFactor * 0.16;
      desktopStartCamZ = 8.6 + narrowFactor * 1.9;
      desktopEndCamZ = 9.4 + narrowFactor * 1.8;
    } else {
      // Canvas uses 4:3 / landscape ratio so closed upright box fills width cleanly and open unboxing never clips
      mobileStartCamZ = camera.aspect >= 1.55 ? 7.4 : 8.2 / Math.max(camera.aspect / 1.33, 0.9);
      mobileEndCamZ = camera.aspect >= 1.55 ? 9.8 : 11.4 / Math.max(camera.aspect / 1.33, 0.9);
    }

    camera.updateProjectionMatrix();
    renderFrame();
  }

  handleResize();
  window.addEventListener('resize', handleResize);

  if (!prefersReducedMotion) {
    rafId = requestAnimationFrame(animate);
  }

  const dom = renderer.domElement;
  dom.style.cursor = 'grab';
  dom.style.touchAction = 'pan-y';

  const setTargetZoom = (nextZoom: number) => {
    targetZoom = clampZoom(Math.round(nextZoom * 100) / 100);
    updateZoomUI(canZoomNow);
    if (prefersReducedMotion) {
      smoothZoom = targetZoom;
      renderFrame();
    }
  };

  zoomInBtn?.addEventListener('click', () => setTargetZoom(targetZoom + 0.25));
  zoomOutBtn?.addEventListener('click', () => setTargetZoom(targetZoom - 0.25));
  zoomResetBtn?.addEventListener('click', () => {
    setTargetZoom(targetZoom > 1.05 ? MIN_ZOOM : MAX_ZOOM);
  });

  // Trackpad/desktop pinch-zoom (Ctrl+Wheel) when box is open
  dom.addEventListener(
    'wheel',
    (e) => {
      if (!canZoomNow || (!e.ctrlKey && !e.metaKey)) return;
      e.preventDefault();
      const delta = -e.deltaY * 0.004;
      setTargetZoom(targetZoom + delta);
    },
    { passive: false }
  );

  const getPinchDistance = (): number => {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  };

  dom.addEventListener('pointerdown', (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      isDragging = false;
      pinchStartDist = getPinchDistance();
      pinchStartZoom = targetZoom;
      dom.style.cursor = 'grab';
      return;
    }
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    dom.style.cursor = 'grabbing';
    dom.setPointerCapture(e.pointerId);
  });
  dom.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2 && canZoomNow && pinchStartDist > 10) {
      const ratio = getPinchDistance() / pinchStartDist;
      setTargetZoom(pinchStartZoom * ratio);
      return;
    }
    if (isDragging && activePointers.size <= 1) {
      targetDragRotY += (e.clientX - lastX) * 0.008;
      // Full 360° vertical rotation unlocked so users can flip the box and inspect the underside design
      targetDragRotX += (e.clientY - lastY) * 0.008;
      lastX = e.clientX;
      lastY = e.clientY;
      if (prefersReducedMotion) {
        dragRotY = targetDragRotY;
        dragRotX = targetDragRotX;
        renderFrame();
      }
    } else if (!prefersReducedMotion && !isDragging) {
      const rect = dom.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetHoverY = nx * 0.16;
      targetHoverX = ny * 0.09;
    }
  });
  const endDrag = (e?: PointerEvent) => {
    if (e) activePointers.delete(e.pointerId);
    if (isDragging) {
      resumeAutoAt = performance.now() + 2400;
    }
    if (activePointers.size < 2) {
      pinchStartDist = 0;
    }
    isDragging = false;
    dom.style.cursor = 'grab';
  };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);
  dom.addEventListener('pointerleave', () => {
    targetHoverY = 0;
    targetHoverX = 0;
  });

  let st: ScrollTrigger | null = null;
  if (!prefersReducedMotion) {
    st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: '+=1150',
      pin: true,
      scrub: true,
      anticipatePin: 1,
      onUpdate: (self) => {
        state.targetProgress = self.progress;
      },
    });
  } else {
    state.targetProgress = 1;
    state.smoothProgress = 1;
    renderFrame();
  }

  // "Watch it unfold" CTA smoothly scrolls into the open state right inside Hero
  const unfoldTrigger = document.getElementById('hero-unfold-trigger');
  unfoldTrigger?.addEventListener('click', (e) => {
    if (st && !prefersReducedMotion) {
      e.preventDefault();
      const scrollY = st.start + (st.end - st.start) * 0.92;
      window.dispatchEvent(new CustomEvent('buryat:scrollTo', { detail: { top: scrollY } }));
    }
  });

  const stageTargets = [0.16, 0.52, 0.96];
  stageButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const target = stageTargets[idx] ?? 1;
      if (st && !prefersReducedMotion) {
        const scrollY = st.start + (st.end - st.start) * target;
        window.dispatchEvent(new CustomEvent('buryat:scrollTo', { detail: { top: scrollY } }));
      } else {
        state.targetProgress = target;
        state.smoothProgress = target;
        renderFrame();
      }
    });
  });

  window.addEventListener('beforeunload', () => {
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    renderer.dispose();
  });
}
