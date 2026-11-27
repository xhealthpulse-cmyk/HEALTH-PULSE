import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BODY_ORGANS,
  CAMERA_PRESETS,
  type AnatomySystemId,
  type CameraPresetId,
  type OrganId,
} from '../data/bodyOrgans';

export interface ProjectedLabelPoint {
  organId: OrganId;
  x: number;
  y: number;
  visible: boolean;
}

export interface CameraOrientationAngles {
  azimuthDeg: number;
  polarDeg: number;
}

export interface Body3DController {
  selectOrgan: (organId: OrganId, moveCamera?: boolean) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  setSystemVisible: (systemId: AnatomySystemId, visible: boolean) => void;
  setLayerOpacity: (
    layer: 'integumentary' | 'muscular' | 'skeletal',
    opacity: number,
  ) => void;
  setAutoRotate: (enabled: boolean) => void;
  dispose: () => void;
}

interface SceneCallbacks {
  onSelectOrgan: (organId: OrganId) => void;
  onHoverOrgan: (organId: OrganId | null) => void;
  onProjectLabels: (
    points: ProjectedLabelPoint[],
    width: number,
    height: number,
  ) => void;
  onCameraOrient: (angles: CameraOrientationAngles) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

// Pre-allocated math helpers outside animation loop (zero per-frame GC)
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _camOffset = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/* -------------------------------------------------------------------------- */
/*  Procedural Anatomical Albedo, Bump & Iris Textures                        */
/* -------------------------------------------------------------------------- */

function createMuscleTextures(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (aCtx && bCtx) {
    aCtx.fillStyle = '#9c2d26';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Deep muscle fiber fascicles
    for (let x = 0; x < size; x += 2) {
      const wave = Math.sin(x * 0.32) * 20 + Math.cos(x * 0.11) * 14;
      const micro = ((x * 37) % 13) - 6;
      const r = Math.min(225, Math.max(95, 162 + wave + micro));
      const g = Math.min(92, Math.max(26, 46 + wave * 0.45));
      const b = Math.min(82, Math.max(22, 38 + wave * 0.35));
      aCtx.fillStyle = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
      aCtx.fillRect(x, 0, 2, size);

      const bumpVal = Math.min(255, Math.max(0, 128 + wave * 2.4 + micro * 2));
      bCtx.fillStyle = `rgb(${Math.round(bumpVal)},${Math.round(bumpVal)},${Math.round(bumpVal)})`;
      bCtx.fillRect(x, 0, 2, size);
    }

    // Fine silver-white perimysium connective fascia striations
    aCtx.lineWidth = 1.1;
    bCtx.lineWidth = 1.1;
    for (let i = 0; i < 64; i += 1) {
      const x = (i * 19 + (i % 5) * 3) % size;
      aCtx.strokeStyle =
        i % 3 === 0 ? 'rgba(248, 224, 212, 0.28)' : 'rgba(62, 14, 14, 0.24)';
      aCtx.beginPath();
      aCtx.moveTo(x, 0);
      aCtx.bezierCurveTo(x + 5, size * 0.33, x - 5, size * 0.67, x, size);
      aCtx.stroke();

      bCtx.strokeStyle = i % 3 === 0 ? 'rgba(40,40,40,0.45)' : 'rgba(220,220,220,0.35)';
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.bezierCurveTo(x + 5, size * 0.33, x - 5, size * 0.67, x, size);
      bCtx.stroke();
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { albedo, bump };
}

function createBoneTextures(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (aCtx && bCtx) {
    aCtx.fillStyle = '#e7dcc4';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#828282';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 900; i += 1) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      const w = 2 + (i % 7);
      const h = 1 + (i % 4);
      const alpha = 0.04 + (i % 5) * 0.015;
      aCtx.fillStyle =
        i % 2 === 0
          ? `rgba(132,112,86,${alpha})`
          : `rgba(255,250,240,${alpha})`;
      aCtx.fillRect(x, y, w, h);

      bCtx.fillStyle =
        i % 2 === 0 ? 'rgba(90,90,90,0.35)' : 'rgba(175,175,175,0.3)';
      bCtx.fillRect(x, y, w, h);
    }
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { albedo, bump };
}

function createBrainTextures(maxAniso: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  if (aCtx && bCtx) {
    aCtx.fillStyle = '#df9a8b';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(0, 0, size, size);

    aCtx.lineCap = 'round';
    bCtx.lineCap = 'round';

    for (let row = 12; row < size; row += 22) {
      // Deep sulci creases
      aCtx.strokeStyle = 'rgba(105, 34, 34, 0.65)';
      aCtx.lineWidth = 6.5;
      aCtx.beginPath();
      for (let x = 0; x <= size; x += 10) {
        const y =
          row +
          Math.sin(x * 0.065 + row * 0.4) * 8 +
          Math.cos(x * 0.14 - row) * 4;
        if (x === 0) aCtx.moveTo(x, y);
        else aCtx.lineTo(x, y);
      }
      aCtx.stroke();

      bCtx.strokeStyle = '#1e1e1e';
      bCtx.lineWidth = 8;
      bCtx.beginPath();
      for (let x = 0; x <= size; x += 10) {
        const y =
          row +
          Math.sin(x * 0.065 + row * 0.4) * 8 +
          Math.cos(x * 0.14 - row) * 4;
        if (x === 0) bCtx.moveTo(x, y);
        else bCtx.lineTo(x, y);
      }
      bCtx.stroke();

      // Gyri ridges highlight
      aCtx.strokeStyle = 'rgba(249, 206, 192, 0.52)';
      aCtx.lineWidth = 4;
      aCtx.beginPath();
      for (let x = 0; x <= size; x += 10) {
        const y = row - 6 + Math.sin(x * 0.065 + row * 0.4) * 8;
        if (x === 0) aCtx.moveTo(x, y);
        else aCtx.lineTo(x, y);
      }
      aCtx.stroke();
    }
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = maxAniso;

  return { albedo, bump };
}

function createIrisTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 124);
    grad.addColorStop(0, '#0a0f18');
    grad.addColorStop(0.24, '#0f2f4d');
    grad.addColorStop(0.55, '#2563eb');
    grad.addColorStop(0.84, '#0ea5e9');
    grad.addColorStop(1, '#0c1e33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Radial iris fibers
    for (let i = 0; i < 96; i += 1) {
      const angle = (i / 96) * Math.PI * 2;
      ctx.strokeStyle =
        i % 2 === 0 ? 'rgba(125, 211, 252, 0.34)' : 'rgba(15, 23, 42, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 30, cy + Math.sin(angle) * 30);
      ctx.lineTo(cx + Math.cos(angle) * 116, cy + Math.sin(angle) * 116);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createLungTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c97e89';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(74, 34, 44, 0.38)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 120; i += 1) {
      const cx = (i * 53) % size;
      const cy = (i * 97) % size;
      const r = 8 + (i % 13);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPedestalGridTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#09101a';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(45, 212, 191, 0.2)');
    grad.addColorStop(0.55, 'rgba(139, 92, 246, 0.1)');
    grad.addColorStop(1, 'rgba(9, 16, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 2;
    for (const r of [64, 122, 180, 232]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 45, cy + Math.sin(a) * 45);
      ctx.lineTo(cx + Math.cos(a) * 234, cy + Math.sin(a) * 234);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Organic Lofted Mesh Builder (Continuous Realistic Anatomical Contours)    */
/* -------------------------------------------------------------------------- */

interface LoftRing {
  y: number;
  rx: number;
  rz: number;
  cx?: number;
  cz?: number;
  pinchFront?: number; // anatomical chest/linea-alba groove
  pinchBack?: number; // spinal furrow
}

function buildLoftedSurface(
  rings: LoftRing[],
  radialSegments = 32,
  capBottom = true,
  capTop = true,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const rowStride = radialSegments + 1;
  for (let r = 0; r < rings.length; r += 1) {
    const ring = rings[r];
    const v = r / Math.max(1, rings.length - 1);
    const cx = ring.cx ?? 0;
    const cz = ring.cz ?? 0;
    for (let s = 0; s <= radialSegments; s += 1) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let radiusZ = ring.rz;
      if (ring.pinchFront && sinT > 0.7) {
        radiusZ *= 1 - ring.pinchFront * Math.pow((sinT - 0.7) / 0.3, 2);
      }
      if (ring.pinchBack && sinT < -0.7) {
        radiusZ *= 1 - ring.pinchBack * Math.pow((-sinT - 0.7) / 0.3, 2);
      }

      positions.push(cx + cosT * ring.rx, ring.y, cz + sinT * radiusZ);
      uvs.push(u * 2, v * 3);
    }
  }

  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let s = 0; s < radialSegments; s += 1) {
      const a = r * rowStride + s;
      const b = (r + 1) * rowStride + s;
      const c = (r + 1) * rowStride + (s + 1);
      const d = r * rowStride + (s + 1);
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  if (capBottom && rings.length > 0) {
    const centerIdx = positions.length / 3;
    const first = rings[0];
    positions.push(first.cx ?? 0, first.y, first.cz ?? 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < radialSegments; s += 1) {
      indices.push(centerIdx, s, s + 1);
    }
  }

  if (capTop && rings.length > 0) {
    const centerIdx = positions.length / 3;
    const last = rings[rings.length - 1];
    const base = (rings.length - 1) * rowStride;
    positions.push(last.cx ?? 0, last.y, last.cz ?? 0);
    uvs.push(0.5, 1);
    for (let s = 0; s < radialSegments; s += 1) {
      indices.push(centerIdx, base + s + 1, base + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHaustratedTube(
  points: [number, number, number][],
  baseRadius: number,
  haustraFreq = 18,
  tubularSegments = 56,
  radialSegments = 14,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
  );
  const geo = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    baseRadius,
    radialSegments,
    false,
  );
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();
  const offset = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    const ringIdx = Math.floor(i / (radialSegments + 1));
    const t = Math.min(1, ringIdx / tubularSegments);
    curve.getPointAt(t, center);
    vertex.fromBufferAttribute(pos, i);
    offset.copy(vertex).sub(center);
    const bulge = 1 + 0.16 * Math.sin(t * Math.PI * haustraFreq);
    offset.multiplyScalar(bulge);
    vertex.copy(center).add(offset);
    pos.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function tagInteractiveOrgan(obj: THREE.Object3D, organId: OrganId) {
  obj.userData.organId = organId;
  obj.traverse((child) => {
    child.userData.organId = organId;
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
    }
  });
}

function addTube(
  parent: THREE.Group,
  points: [number, number, number][],
  radius: number,
  mat: THREE.Material,
  tubularSegments = 18,
  radialSegments = 10,
  castShadow = true,
) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
  );
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false),
    mat,
  );
  mesh.castShadow = castShadow;
  parent.add(mesh);
  return mesh;
}

/* -------------------------------------------------------------------------- */
/*  Main Realistic Anatomical Scene Builder                                   */
/* -------------------------------------------------------------------------- */

export function buildHumanBodyScene(
  mountEl: HTMLElement,
  callbacks: SceneCallbacks,
): Body3DController {
  const isSoftwareGl = detectSoftwareWebGL();
  const callbacksRef = { current: callbacks };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040705);
  scene.fog = new THREE.FogExp2(0x040705, 0.038);

  const width = Math.max(320, mountEl.clientWidth);
  const height = Math.max(320, mountEl.clientHeight);

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
  camera.position.set(...CAMERA_PRESETS.full.position);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';

  mountEl.innerHTML = '';
  mountEl.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  // Clinical Studio 3-Point + Warm/Green Rim Lighting
  const hemiLight = new THREE.HemisphereLight(0xdcfce7, 0x0b1610, 1.02);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e8, 2.25);
  keyLight.position.set(2.8, 5.2, 3.9);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -2.0;
  keyLight.shadow.camera.right = 2.0;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -0.5;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd1fae5, 0.72);
  fillLight.position.set(-2.6, 2.8, 2.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x22c55e, 1.05);
  rimLight.position.set(-2.6, 3.8, -3.2);
  scene.add(rimLight);

  // High-detail Procedural PBR Maps
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const muscleTexSet = createMuscleTextures(maxAniso);
  const boneTexSet = createBoneTextures(maxAniso);
  const brainTexSet = createBrainTextures(maxAniso);
  const irisTex = createIrisTexture(maxAniso);
  const lungTex = createLungTexture(maxAniso);
  const gridTex = createPedestalGridTexture(maxAniso);
  const contactShadowTex = createContactShadowTexture();

  // Grounded Diagnostic Pedestal
  const pedestalGroup = new THREE.Group();
  const pedestalBaseMat = new THREE.MeshStandardMaterial({
    color: 0x070c09,
    metalness: 0.76,
    roughness: 0.3,
  });
  const pedestalTrimMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.42,
    metalness: 0.6,
    roughness: 0.25,
  });

  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.26, 0.04, 64),
    pedestalBaseMat,
  );
  baseDisc.position.y = 0.02;
  baseDisc.receiveShadow = true;
  pedestalGroup.add(baseDisc);

  const gridTop = new THREE.Mesh(
    new THREE.CircleGeometry(1.14, 64),
    new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.52,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  gridTop.rotation.x = -Math.PI / 2;
  gridTop.position.y = 0.042;
  gridTop.receiveShadow = true;
  pedestalGroup.add(gridTop);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.012, 12, 64),
    pedestalTrimMat,
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 0.044;
  pedestalGroup.add(outerRing);

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.92),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.045;
  pedestalGroup.add(contactShadow);
  scene.add(pedestalGroup);

  /* ------------------------------------------------------------------------ */
  /*  8 Symmetrical Anatomical Layers                                         */
  /* ------------------------------------------------------------------------ */

  const bodyRoot = new THREE.Group();
  const systemGroups: Record<AnatomySystemId, THREE.Group> = {
    skeletal: new THREE.Group(),
    muscular: new THREE.Group(),
    nervous: new THREE.Group(),
    cardiovascular: new THREE.Group(),
    respiratory: new THREE.Group(),
    digestive: new THREE.Group(),
    lymphatic: new THREE.Group(),
    integumentary: new THREE.Group(),
  };
  (Object.keys(systemGroups) as AnatomySystemId[]).forEach((sysId) => {
    bodyRoot.add(systemGroups[sysId]);
  });

  // Realistic PBR Materials
  const boneMat = new THREE.MeshStandardMaterial({
    map: boneTexSet.albedo,
    bumpMap: boneTexSet.bump,
    bumpScale: 0.008,
    color: 0xf4ecd8,
    roughness: 0.46,
    metalness: 0.04,
    transparent: true,
    opacity: 1,
  });
  const cartilageMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe0e6,
    roughness: 0.3,
    metalness: 0.02,
    clearcoat: 0.35,
    transparent: true,
    opacity: 0.94,
  });
  const toothMat = new THREE.MeshPhysicalMaterial({
    color: 0xf9f5eb,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.65,
    transparent: true,
    opacity: 1,
  });
  const femurBoneMat = new THREE.MeshStandardMaterial({
    map: boneTexSet.albedo,
    bumpMap: boneTexSet.bump,
    bumpScale: 0.008,
    color: 0xf4ecd8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
    roughness: 0.44,
    metalness: 0.05,
    transparent: true,
    opacity: 1,
  });
  const muscleMat = new THREE.MeshPhysicalMaterial({
    map: muscleTexSet.albedo,
    bumpMap: muscleTexSet.bump,
    bumpScale: 0.018,
    color: 0xdf5546,
    roughness: 0.48,
    metalness: 0.03,
    clearcoat: 0.18,
    clearcoatRoughness: 0.48,
    sheen: 0.28,
    sheenColor: new THREE.Color(0xfca5a5),
    transparent: true,
    opacity: 0.88,
  });
  const bicepsMuscleMat = new THREE.MeshPhysicalMaterial({
    map: muscleTexSet.albedo,
    bumpMap: muscleTexSet.bump,
    bumpScale: 0.018,
    color: 0xe35b4c,
    emissive: 0x38bdf8,
    emissiveIntensity: 0,
    roughness: 0.46,
    metalness: 0.04,
    clearcoat: 0.22,
    clearcoatRoughness: 0.45,
    transparent: true,
    opacity: 0.9,
  });
  const deepMuscleMat = new THREE.MeshStandardMaterial({
    map: muscleTexSet.albedo,
    bumpMap: muscleTexSet.bump,
    bumpScale: 0.014,
    color: 0x922c26,
    roughness: 0.62,
    metalness: 0.03,
    transparent: true,
    opacity: 0.88,
  });
  const tendonMat = new THREE.MeshPhysicalMaterial({
    color: 0xede7dc,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.3,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffffff),
    transparent: true,
    opacity: 0.92,
  });
  const skinShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xcab4a6,
    emissive: 0x10283a,
    emissiveIntensity: 0.12,
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.4,
    clearcoatRoughness: 0.35,
    sheen: 0.35,
    sheenColor: new THREE.Color(0x2dd4bf),
    transmission: isSoftwareGl ? 0 : 0.18,
    thickness: 0.45,
    ior: 1.38,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const arteryMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    metalness: 0.06,
    clearcoat: 0.45,
  });
  const veinMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.4,
  });
  const nerveMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x713f12,
    emissiveIntensity: 0.24,
    roughness: 0.38,
    metalness: 0.06,
  });
  const lymphMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    emissive: 0x3f6212,
    emissiveIntensity: 0.25,
    roughness: 0.34,
    metalness: 0.08,
  });

  // Organ Selection Registry
  const organMaterials = new Map<OrganId, THREE.MeshStandardMaterial[]>();
  const organHighlightHalos = new Map<OrganId, THREE.Mesh>();
  const clickableTargets: THREE.Object3D[] = [];
  const labelAnchors = new Map<OrganId, THREE.Vector3>();

  function registerOrgan(
    id: OrganId,
    targetObj: THREE.Object3D,
    mats: THREE.MeshStandardMaterial[],
    anchorWorldPos: [number, number, number],
    hitProxyScale?: [number, number, number],
    hitProxyCenter?: [number, number, number],
    haloRadius?: [number, number, number],
  ) {
    tagInteractiveOrgan(targetObj, id);
    organMaterials.set(id, mats);
    clickableTargets.push(targetObj);
    labelAnchors.set(id, new THREE.Vector3(...anchorWorldPos));

    if (hitProxyScale && hitProxyCenter) {
      const proxy = new THREE.Mesh(
        new THREE.BoxGeometry(...hitProxyScale),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(...hitProxyCenter);
      proxy.userData.organId = id;
      proxy.layers.enable(1);
      bodyRoot.add(proxy);
      clickableTargets.push(proxy);
    }

    const haloScale = haloRadius || [0.12, 0.12, 0.12];
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.BackSide,
      }),
    );
    halo.scale.set(...haloScale);
    halo.position.set(...anchorWorldPos);
    halo.visible = false;
    bodyRoot.add(halo);
    organHighlightHalos.set(id, halo);
  }

  /* ------------------------------------------------------------------------ */
  /*  1. SKELETAL SYSTEM (Anatomical Skull, Costal Ribcage, Pelvis, Femurs)   */
  /* ------------------------------------------------------------------------ */
  const skel = systemGroups.skeletal;

  // Sculpted Cranium + Facial Orbits + Cheekbones + Maxilla + Mandible + Teeth
  const skullDome = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.19,
      28,
      24,
      Math.PI * 0.72,
      Math.PI * 1.56,
      Math.PI * 0.22,
      Math.PI * 0.62,
    ),
    boneMat,
  );
  skullDome.scale.set(0.86, 1.04, 1.02);
  skullDome.position.set(0, 3.255, -0.012);
  skullDome.castShadow = true;
  skel.add(skullDome);

  const supraOrbital = new THREE.Mesh(
    new THREE.TorusGeometry(0.056, 0.012, 10, 20, Math.PI * 1.1),
    boneMat,
  );
  supraOrbital.position.set(-0.06, 3.24, 0.135);
  supraOrbital.rotation.z = 0.12;
  skel.add(supraOrbital);
  const supraOrbitalR = supraOrbital.clone();
  supraOrbitalR.position.set(0.06, 3.24, 0.135);
  supraOrbitalR.rotation.z = -0.12;
  skel.add(supraOrbitalR);

  const nasalBridge = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 10), boneMat);
  nasalBridge.rotation.x = 0.48;
  nasalBridge.position.set(0, 3.21, 0.175);
  skel.add(nasalBridge);

  const mandible = new THREE.Mesh(
    buildLoftedSurface(
      [
        { y: 3.04, rx: 0.062, rz: 0.074, cz: 0.065 },
        { y: 3.08, rx: 0.088, rz: 0.095, cz: 0.052 },
        { y: 3.14, rx: 0.104, rz: 0.098, cz: 0.036 },
      ],
      24,
    ),
    boneMat,
  );
  skel.add(mandible);

  // Upper & lower teeth arc
  for (let t = -4; t <= 4; t += 1) {
    const angle = t * 0.16;
    const tx = Math.sin(angle) * 0.062;
    const tz = 0.108 + Math.cos(angle) * 0.045;
    const upperTooth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0065, 0.012, 4, 8),
      toothMat,
    );
    upperTooth.position.set(tx, 3.136, tz);
    skel.add(upperTooth);
    const lowerTooth = upperTooth.clone();
    lowerTooth.position.set(tx * 0.95, 3.112, tz - 0.004);
    skel.add(lowerTooth);
  }

  // Manubrium, Sternum & Xiphoid
  const manubrium = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.034, 0.075, 8), boneMat);
  manubrium.scale.set(1.22, 1, 0.42);
  manubrium.position.set(0, 2.73, 0.138);
  skel.add(manubrium);

  const sternumBody = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.3, 0.02), boneMat);
  sternumBody.position.set(0, 2.54, 0.158);
  sternumBody.rotation.x = -0.08;
  skel.add(sternumBody);

  // Symmetrical 8-pair Ribcage with Costal Cartilage
  for (let r = 0; r < 8; r += 1) {
    const t = r / 7;
    const y = 2.68 - t * 0.46;
    const widthX = 0.205 + Math.sin(t * Math.PI * 0.85) * 0.11;
    const frontZ = 0.142 - t * 0.018;

    for (const side of [-1, 1] as const) {
      // Bony posterior & lateral rib
      addTube(
        skel,
        [
          [0, y + 0.015, -0.145],
          [side * widthX * 0.82, y + 0.01, -0.09],
          [side * widthX, y - 0.015, 0.02],
          [side * widthX * 0.72, y - 0.035, frontZ * 0.86],
        ],
        0.0115,
        boneMat,
        14,
        8,
      );
      // Hyaline costal cartilage joining sternum
      addTube(
        skel,
        [
          [side * widthX * 0.72, y - 0.035, frontZ * 0.86],
          [side * 0.025, y - 0.04 + t * 0.015, frontZ],
        ],
        0.0105,
        cartilageMat,
        8,
        8,
      );
    }
  }

  // Bilateral Clavicles, Scapulae, Arm Bones, Pelvis, Femurs, Tibia/Fibula
  const femurGroup = new THREE.Group();
  for (const side of [-1, 1] as const) {
    // S-curved Clavicle
    addTube(
      skel,
      [
        [side * 0.03, 2.76, 0.135],
        [side * 0.18, 2.795, 0.11],
        [side * 0.365, 2.77, 0.025],
      ],
      0.0155,
      boneMat,
      12,
    );

    // Iliac Crest / Pelvis Wing
    addTube(
      skel,
      [
        [side * 0.045, 1.72, -0.11],
        [side * 0.215, 1.78, -0.03],
        [side * 0.26, 1.71, 0.06],
        [side * 0.14, 1.56, 0.095],
        [side * 0.02, 1.53, 0.11],
      ],
      0.026,
      boneMat,
      16,
    );

    // Humerus + Radius/Ulna + Hand Carpals
    const humeralHead = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), boneMat);
    humeralHead.position.set(side * 0.39, 2.7, 0.0);
    skel.add(humeralHead);

    addTube(
      skel,
      [
        [side * 0.39, 2.68, 0.0],
        [side * 0.445, 2.43, 0.01],
        [side * 0.485, 2.2, 0.02],
      ],
      0.023,
      boneMat,
      12,
    );
    addTube(
      skel,
      [
        [side * 0.478, 2.18, 0.02],
        [side * 0.51, 1.96, 0.045],
        [side * 0.545, 1.75, 0.078],
      ],
      0.014,
      boneMat,
      10,
    );
    addTube(
      skel,
      [
        [side * 0.495, 2.18, 0.022],
        [side * 0.532, 1.96, 0.052],
        [side * 0.562, 1.75, 0.084],
      ],
      0.0125,
      boneMat,
      10,
    );
    for (let f = -2; f <= 2; f += 1) {
      addTube(
        skel,
        [
          [side * (0.55 + f * 0.006), 1.74, 0.08 + f * 0.013],
          [side * (0.57 + f * 0.008), 1.62, 0.09 + f * 0.017],
        ],
        0.0058,
        boneMat,
        6,
      );
    }

    // Femur (clickable thigh bone with anatomical femoral neck + condyles + patella)
    const femurHead = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), femurBoneMat);
    femurHead.position.set(side * 0.165, 1.56, 0.0);
    femurGroup.add(femurHead);

    addTube(
      femurGroup,
      [
        [side * 0.165, 1.56, 0.0],
        [side * 0.2, 1.52, 0.0],
        [side * 0.184, 1.24, 0.014],
        [side * 0.172, 0.93, 0.012],
      ],
      0.032,
      femurBoneMat,
      16,
    );

    const patella = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), femurBoneMat);
    patella.scale.set(0.95, 1.1, 0.65);
    patella.position.set(side * 0.172, 0.89, 0.036);
    femurGroup.add(patella);

    // Tibia & Fibula + Tarsal Foot
    addTube(
      skel,
      [
        [side * 0.17, 0.86, 0.01],
        [side * 0.168, 0.5, 0.005],
        [side * 0.168, 0.12, 0.0],
      ],
      0.025,
      boneMat,
      12,
    );
    addTube(
      skel,
      [
        [side * 0.195, 0.82, -0.01],
        [side * 0.196, 0.48, -0.012],
        [side * 0.19, 0.12, -0.01],
      ],
      0.012,
      boneMat,
      10,
    );
    addTube(
      skel,
      [
        [side * 0.17, 0.09, -0.01],
        [side * 0.17, 0.075, 0.135],
      ],
      0.024,
      boneMat,
      8,
    );
  }
  skel.add(femurGroup);
  registerOrgan(
    'femur',
    femurGroup,
    [femurBoneMat],
    [0.19, 1.24, 0.03],
    [0.18, 0.72, 0.16],
    [0.18, 1.24, 0.01],
    [0.11, 0.36, 0.11],
  );

  // Spine & Intervertebral Discs
  const spineGroup = new THREE.Group();
  const vertebraMat = new THREE.MeshStandardMaterial({
    map: boneTexSet.albedo,
    bumpMap: boneTexSet.bump,
    bumpScale: 0.008,
    color: 0xebe0ca,
    emissive: 0x3b3224,
    emissiveIntensity: 0.14,
    roughness: 0.46,
    metalness: 0.06,
    transparent: true,
    opacity: 1,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0x1e293b,
    emissiveIntensity: 0.2,
    roughness: 0.42,
    metalness: 0.1,
    transparent: true,
    opacity: 1,
  });

  const vertebraCount = 17;
  for (let i = 0; i < vertebraCount; i += 1) {
    const t = i / (vertebraCount - 1);
    const y = 1.72 + t * 1.32;
    const zCurve = -0.145 + Math.sin(t * Math.PI * 1.8) * 0.026;
    const radius = 0.044 - t * 0.014;

    const vertebra = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.04, 0.05, 14),
      vertebraMat,
    );
    vertebra.position.set(0, y, zCurve);
    spineGroup.add(vertebra);

    const spinousProcess = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.03, 0.046),
      vertebraMat,
    );
    spinousProcess.position.set(0, y, zCurve - radius - 0.012);
    spineGroup.add(spinousProcess);

    if (i < vertebraCount - 1) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.016, 12),
        discMat,
      );
      disc.position.set(0, y + 0.04, zCurve);
      spineGroup.add(disc);
    }
  }
  skel.add(spineGroup);
  registerOrgan(
    'spine',
    spineGroup,
    [vertebraMat, discMat],
    [0, 2.38, -0.16],
    [0.16, 1.36, 0.18],
    [0, 2.38, -0.15],
    [0.14, 0.65, 0.14],
  );

  /* ------------------------------------------------------------------------ */
  /*  2. MUSCULAR SYSTEM (Sculpted Ecorché + Pectorals + Abs + Tendons)       */
  /* ------------------------------------------------------------------------ */
  const musc = systemGroups.muscular;

  // Sculpted Posterior Torso (Latissimus Dorsi + Erector Spinae)
  const backTorso = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.245,
      0.205,
      0.66,
      24,
      1,
      true,
      Math.PI * 0.62,
      Math.PI * 0.76,
    ),
    deepMuscleMat,
  );
  backTorso.scale.set(1.24, 1, 0.72);
  backTorso.position.set(0, 2.42, -0.025);
  musc.add(backTorso);

  // White Aponeurosis / Linea Alba Central Tendon Band
  const lineaAlba = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.008, 0.44, 10),
    tendonMat,
  );
  lineaAlba.position.set(0, 2.02, 0.175);
  musc.add(lineaAlba);

  const bicepsGroup = new THREE.Group();
  for (const side of [-1, 1] as const) {
    // Sculpted Pectoralis Major Fan
    const pec = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 2.48, rx: 0.115, rz: 0.048, cx: side * 0.15, cz: 0.155 },
          { y: 2.59, rx: 0.142, rz: 0.056, cx: side * 0.16, cz: 0.165 },
          { y: 2.71, rx: 0.118, rz: 0.042, cx: side * 0.18, cz: 0.14 },
        ],
        20,
      ),
      muscleMat,
    );
    pec.rotation.y = -side * 0.22;
    musc.add(pec);

    // Rectus Abdominis 3-pack segments per side + Obliques
    for (let row = 0; row < 3; row += 1) {
      const abPad = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), muscleMat);
      abPad.scale.set(1.15, 0.85, 0.52);
      abPad.position.set(side * 0.052, 2.24 - row * 0.115, 0.165 - row * 0.006);
      musc.add(abPad);
    }

    const oblique = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 1.76, rx: 0.058, rz: 0.085, cx: side * 0.225, cz: 0.01 },
          { y: 1.98, rx: 0.052, rz: 0.092, cx: side * 0.222, cz: 0.005 },
          { y: 2.18, rx: 0.056, rz: 0.088, cx: side * 0.238, cz: 0.0 },
        ],
        18,
      ),
      deepMuscleMat,
    );
    musc.add(oblique);

    // Facial Masseter & Zygomaticus
    const masseter = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), muscleMat);
    masseter.scale.set(0.64, 1.22, 0.86);
    masseter.position.set(side * 0.094, 3.135, 0.045);
    musc.add(masseter);

    const zygomatic = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.1, 10), muscleMat);
    zygomatic.rotation.z = -side * 0.62;
    zygomatic.position.set(side * 0.072, 3.185, 0.116);
    musc.add(zygomatic);

    // Sternocleidomastoid & Trapezius
    addTube(
      musc,
      [
        [side * 0.09, 3.09, -0.02],
        [side * 0.064, 2.96, 0.03],
        [side * 0.028, 2.86, 0.068],
      ],
      0.023,
      muscleMat,
      12,
    );
    addTube(
      musc,
      [
        [side * 0.062, 3.08, -0.06],
        [side * 0.145, 2.92, -0.05],
        [side * 0.31, 2.79, -0.02],
      ],
      0.038,
      deepMuscleMat,
      12,
    );

    // Sculpted 3-head Shoulder Deltoid Cap
    const deltoid = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 2.55, rx: 0.065, rz: 0.068, cx: side * 0.405, cz: 0.005 },
          { y: 2.68, rx: 0.098, rz: 0.095, cx: side * 0.395, cz: 0.0 },
          { y: 2.78, rx: 0.072, rz: 0.068, cx: side * 0.365, cz: 0.0 },
        ],
        20,
      ),
      muscleMat,
    );
    deltoid.castShadow = true;
    musc.add(deltoid);

    // Clickable Sculpted Biceps Brachii + Bicipital Tendon
    const bicep = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 2.24, rx: 0.042, rz: 0.044, cx: side * 0.47, cz: 0.022 },
          { y: 2.41, rx: 0.068, rz: 0.066, cx: side * 0.448, cz: 0.015 },
          { y: 2.56, rx: 0.056, rz: 0.056, cx: side * 0.422, cz: 0.008 },
        ],
        22,
      ),
      bicepsMuscleMat,
    );
    bicep.castShadow = true;
    bicepsGroup.add(bicep);

    // Elbow & Forearm Flexors + Wrist Tendon Cuff
    const elbowTendon = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), tendonMat);
    elbowTendon.position.set(side * 0.485, 2.2, 0.02);
    musc.add(elbowTendon);

    const forearm = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 1.77, rx: 0.034, rz: 0.03, cx: side * 0.548, cz: 0.078 },
          { y: 1.97, rx: 0.048, rz: 0.046, cx: side * 0.522, cz: 0.052 },
          { y: 2.16, rx: 0.056, rz: 0.054, cx: side * 0.492, cz: 0.028 },
        ],
        20,
      ),
      muscleMat,
    );
    forearm.castShadow = true;
    musc.add(forearm);

    const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.04, 14), tendonMat);
    wristBand.scale.set(0.75, 1, 0.9);
    wristBand.position.set(side * 0.555, 1.75, 0.08);
    musc.add(wristBand);

    for (let f = -2; f <= 2; f += 1) {
      addTube(
        musc,
        [
          [side * (0.55 + f * 0.007), 1.74, 0.08 + f * 0.014],
          [side * (0.57 + f * 0.009), 1.62, 0.09 + f * 0.018],
        ],
        0.008,
        muscleMat,
        6,
      );
    }

    // Sculpted Continuous Thigh (Quadriceps + Adductors) -> Knee Tendon -> Gastrocnemius Calf -> Achilles
    const thigh = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 0.96, rx: 0.072, rz: 0.072, cx: side * 0.172, cz: 0.012 },
          { y: 1.15, rx: 0.092, rz: 0.094, cx: side * 0.175, cz: 0.01 },
          { y: 1.38, rx: 0.106, rz: 0.108, cx: side * 0.178, cz: 0.005 },
          { y: 1.58, rx: 0.104, rz: 0.108, cx: side * 0.174, cz: 0.0 },
        ],
        24,
      ),
      muscleMat,
    );
    thigh.castShadow = true;
    musc.add(thigh);

    const kneeCapTendon = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), tendonMat);
    kneeCapTendon.scale.set(0.95, 1.15, 0.78);
    kneeCapTendon.position.set(side * 0.172, 0.89, 0.02);
    musc.add(kneeCapTendon);

    const calf = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 0.14, rx: 0.036, rz: 0.038, cx: side * 0.17, cz: 0.0 },
          { y: 0.34, rx: 0.048, rz: 0.054, cx: side * 0.17, cz: -0.012 },
          { y: 0.58, rx: 0.072, rz: 0.08, cx: side * 0.171, cz: -0.016 },
          { y: 0.81, rx: 0.062, rz: 0.068, cx: side * 0.172, cz: 0.0 },
        ],
        22,
      ),
      muscleMat,
    );
    calf.castShadow = true;
    musc.add(calf);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.15, 8, 14), tendonMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1, 1, 0.7);
    foot.position.set(side * 0.17, 0.088, 0.072);
    musc.add(foot);
  }
  musc.add(bicepsGroup);
  registerOrgan(
    'biceps',
    bicepsGroup,
    [bicepsMuscleMat],
    [-0.45, 2.43, 0.03],
    [0.16, 0.46, 0.16],
    [-0.445, 2.43, 0.012],
    [0.12, 0.24, 0.12],
  );

  /* ------------------------------------------------------------------------ */
  /*  3. NERVOUS SYSTEM (Folded Cortex Brain + Realistic Cornea Eyes + Nerves)*/
  /* ------------------------------------------------------------------------ */
  const nerv = systemGroups.nervous;

  const brainGroup = new THREE.Group();
  const brainMat = new THREE.MeshPhysicalMaterial({
    map: brainTexSet.albedo,
    bumpMap: brainTexSet.bump,
    bumpScale: 0.026,
    color: 0xf1a897,
    emissive: 0x5c231c,
    emissiveIntensity: 0.12,
    roughness: 0.46,
    metalness: 0.03,
    clearcoat: 0.32,
    clearcoatRoughness: 0.4,
  });
  const cerebellumMat = new THREE.MeshStandardMaterial({
    map: brainTexSet.albedo,
    bumpMap: brainTexSet.bump,
    bumpScale: 0.016,
    color: 0xc98b79,
    emissive: 0x451a14,
    emissiveIntensity: 0.12,
    roughness: 0.56,
    metalness: 0.04,
  });
  for (const side of [-1, 1] as const) {
    const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.114, 28, 22), brainMat);
    hemi.scale.set(0.68, 0.88, 1.18);
    hemi.position.set(side * 0.047, 3.292, -0.005);
    brainGroup.add(hemi);
  }
  const cerebellum = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 14), cerebellumMat);
  cerebellum.scale.set(1.36, 0.7, 0.86);
  cerebellum.position.set(0, 3.19, -0.065);
  brainGroup.add(cerebellum);

  const brainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.017, 0.12, 12), cerebellumMat);
  brainStem.position.set(0, 3.13, -0.03);
  brainGroup.add(brainStem);

  nerv.add(brainGroup);
  registerOrgan(
    'brain',
    brainGroup,
    [brainMat, cerebellumMat],
    [-0.06, 3.31, 0.04],
    [0.24, 0.28, 0.28],
    [0, 3.27, 0],
    [0.18, 0.16, 0.19],
  );

  // Realistic Eyes (Sclera + Radial Iris Texture + Cornea Gloss Dome)
  const eyesGroup = new THREE.Group();
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    emissive: 0x1e293b,
    emissiveIntensity: 0.12,
    roughness: 0.16,
    clearcoat: 0.85,
  });
  const irisMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.14,
    roughness: 0.14,
    clearcoat: 0.9,
  });
  for (const side of [-1, 1] as const) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.03, 18, 16), scleraMat);
    globe.position.set(side * 0.06, 3.226, 0.132);
    eyesGroup.add(globe);

    const irisDisc = new THREE.Mesh(new THREE.CircleGeometry(0.0155, 24), irisMat);
    irisDisc.position.set(side * 0.06, 3.226, 0.1625);
    eyesGroup.add(irisDisc);
  }
  nerv.add(eyesGroup);
  registerOrgan(
    'eyes',
    eyesGroup,
    [scleraMat, irisMat],
    [0.065, 3.23, 0.16],
    [0.22, 0.1, 0.14],
    [0, 3.225, 0.14],
    [0.12, 0.07, 0.08],
  );

  // Spinal Cord + Brachial & Sciatic Nerve Plexus
  addTube(
    nerv,
    [
      [0, 3.12, -0.05],
      [0, 2.7, -0.125],
      [0, 2.2, -0.115],
      [0, 1.72, -0.12],
    ],
    0.011,
    nerveMat,
    18,
    8,
    false,
  );
  for (const side of [-1, 1] as const) {
    addTube(
      nerv,
      [
        [side * 0.02, 2.94, -0.04],
        [side * 0.16, 2.82, 0.01],
        [side * 0.36, 2.71, 0.015],
        [side * 0.44, 2.4, 0.02],
        [side * 0.51, 1.98, 0.06],
      ],
      0.0042,
      nerveMat,
      16,
      6,
      false,
    );
    addTube(
      nerv,
      [
        [side * 0.03, 1.76, -0.09],
        [side * 0.13, 1.56, -0.02],
        [side * 0.16, 1.22, 0.02],
        [side * 0.168, 0.72, 0.01],
      ],
      0.0046,
      nerveMat,
      16,
      6,
      false,
    );
  }

  /* ------------------------------------------------------------------------ */
  /*  4. CARDIOVASCULAR SYSTEM (Coronary Heart + Vessels + Kidneys)           */
  /* ------------------------------------------------------------------------ */
  const cardio = systemGroups.cardiovascular;

  const heartGroup = new THREE.Group();
  const heartMat = new THREE.MeshPhysicalMaterial({
    map: muscleTexSet.albedo,
    bumpMap: muscleTexSet.bump,
    bumpScale: 0.012,
    color: 0xc9352b,
    emissive: 0x6b1414,
    emissiveIntensity: 0.2,
    roughness: 0.32,
    metalness: 0.06,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });
  const heartAortaMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.18,
    roughness: 0.3,
    clearcoat: 0.5,
  });
  const heartVenaMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.18,
    roughness: 0.32,
    clearcoat: 0.45,
  });

  const heartInner = new THREE.Group();
  heartInner.position.set(0.045, 2.46, 0.075);

  const ventricle = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.145, 24), heartMat);
  ventricle.rotation.z = Math.PI - 0.36;
  ventricle.rotation.x = 0.16;
  heartInner.add(ventricle);

  const atrium = new THREE.Mesh(new THREE.SphereGeometry(0.056, 20, 18), heartMat);
  atrium.position.set(-0.02, 0.032, 0);
  heartInner.add(atrium);

  // Aortic Arch + Coronary Arteries + Vena Cava
  addTube(
    heartInner,
    [
      [-0.01, 0.04, 0.01],
      [-0.018, 0.125, 0.0],
      [-0.045, 0.14, -0.025],
      [-0.058, 0.04, -0.045],
    ],
    0.016,
    heartAortaMat,
    16,
  );
  addTube(
    heartInner,
    [
      [-0.04, 0.035, 0.02],
      [-0.048, 0.13, 0.018],
    ],
    0.015,
    heartVenaMat,
    10,
  );
  addTube(
    heartInner,
    [
      [-0.01, 0.04, 0.058],
      [0.012, -0.01, 0.058],
      [0.025, -0.055, 0.045],
    ],
    0.0042,
    heartAortaMat,
    10,
  );
  heartGroup.add(heartInner);
  cardio.add(heartGroup);
  registerOrgan(
    'heart',
    heartGroup,
    [heartMat, heartAortaMat, heartVenaMat],
    [0.045, 2.46, 0.1],
    [0.18, 0.22, 0.18],
    [0.045, 2.46, 0.075],
    [0.13, 0.15, 0.13],
  );

  // Descending Aorta & Vena Cava + Bilateral Carotid/Brachial/Femoral Trees
  addTube(
    cardio,
    [
      [-0.012, 2.48, 0.03],
      [-0.012, 2.08, -0.02],
      [-0.01, 1.72, -0.01],
    ],
    0.0135,
    arteryMat,
    14,
  );
  addTube(
    cardio,
    [
      [0.016, 2.48, 0.03],
      [0.016, 2.08, -0.02],
      [0.016, 1.72, -0.01],
    ],
    0.0135,
    veinMat,
    14,
  );
  for (const side of [-1, 1] as const) {
    addTube(
      cardio,
      [
        [side * 0.055, 3.09, 0.015],
        [side * 0.05, 2.94, 0.02],
        [side * 0.042, 2.74, 0.03],
      ],
      0.0075,
      veinMat,
      10,
    );
    addTube(
      cardio,
      [
        [side * 0.042, 3.09, 0.02],
        [side * 0.038, 2.94, 0.025],
        [side * 0.03, 2.72, 0.035],
      ],
      0.0068,
      arteryMat,
      10,
    );
    addTube(
      cardio,
      [
        [side * 0.04, 2.68, 0.05],
        [side * 0.22, 2.72, 0.06],
        [side * 0.41, 2.64, 0.04],
        [side * 0.45, 2.36, 0.06],
        [side * 0.5, 2.0, 0.08],
      ],
      0.0062,
      arteryMat,
      16,
    );
    addTube(
      cardio,
      [
        [side * 0.06, 2.66, 0.045],
        [side * 0.24, 2.69, 0.055],
        [side * 0.42, 2.58, 0.05],
        [side * 0.46, 2.34, 0.07],
        [side * 0.54, 1.78, 0.095],
      ],
      0.0062,
      veinMat,
      16,
    );
    addTube(
      cardio,
      [
        [side * 0.02, 1.72, 0.01],
        [side * 0.09, 1.6, 0.05],
        [side * 0.145, 1.32, 0.065],
        [side * 0.16, 0.85, 0.03],
        [side * 0.165, 0.35, 0.02],
      ],
      0.0078,
      arteryMat,
      16,
    );
    addTube(
      cardio,
      [
        [side * 0.03, 1.72, 0.005],
        [side * 0.11, 1.6, 0.04],
        [side * 0.165, 1.32, 0.055],
        [side * 0.175, 0.85, 0.025],
        [side * 0.18, 0.35, 0.015],
      ],
      0.0082,
      veinMat,
      16,
    );
  }

  // Kidneys & Ureters
  const kidneysGroup = new THREE.Group();
  const kidneyMat = new THREE.MeshPhysicalMaterial({
    color: 0x992b36,
    emissive: 0x4d0e18,
    emissiveIntensity: 0.2,
    roughness: 0.34,
    clearcoat: 0.45,
  });
  const ureterMat = new THREE.MeshStandardMaterial({
    color: 0xd9a89a,
    emissive: 0x52261e,
    emissiveIntensity: 0.14,
    roughness: 0.44,
  });
  for (const side of [-1, 1] as const) {
    const kidneyY = side === -1 ? 2.04 : 2.08;
    const bean = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.038, 0.055, 10, 16),
      kidneyMat,
    );
    bean.rotation.z = side * 0.22;
    bean.scale.set(0.95, 1.0, 0.72);
    bean.position.set(side * 0.14, kidneyY, -0.055);
    kidneysGroup.add(bean);

    addTube(
      kidneysGroup,
      [
        [side * 0.115, kidneyY - 0.02, -0.05],
        [side * 0.085, 1.86, -0.03],
        [side * 0.04, 1.7, 0.015],
      ],
      0.0075,
      ureterMat,
      10,
    );
  }
  cardio.add(kidneysGroup);
  registerOrgan(
    'kidneys',
    kidneysGroup,
    [kidneyMat, ureterMat],
    [0.14, 2.08, -0.02],
    [0.34, 0.36, 0.18],
    [0, 1.94, -0.05],
    [0.09, 0.1, 0.08],
  );

  /* ------------------------------------------------------------------------ */
  /*  5. RESPIRATORY SYSTEM (Cartilage-Ringed Trachea + Multi-Lobe Lungs)     */
  /* ------------------------------------------------------------------------ */
  const resp = systemGroups.respiratory;
  const lungsGroup = new THREE.Group();
  const lungMat = new THREE.MeshPhysicalMaterial({
    map: lungTex,
    color: 0xc67c88,
    emissive: 0x4c1d28,
    emissiveIntensity: 0.14,
    roughness: 0.52,
    clearcoat: 0.2,
  });
  const airwayMat = new THREE.MeshStandardMaterial({
    color: 0xe2d5cc,
    emissive: 0x3b2f2a,
    emissiveIntensity: 0.12,
    roughness: 0.4,
  });
  const trachea = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.023, 0.28, 16),
    airwayMat,
  );
  trachea.position.set(0, 2.75, 0.015);
  lungsGroup.add(trachea);

  for (let ring = 0; ring < 8; ring += 1) {
    const cRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.023, 0.003, 6, 16),
      cartilageMat,
    );
    cRing.rotation.x = Math.PI / 2;
    cRing.position.set(0, 2.64 + ring * 0.028, 0.015);
    lungsGroup.add(cRing);
  }

  for (const side of [-1, 1] as const) {
    const upperLobe = new THREE.Mesh(new THREE.SphereGeometry(0.114, 22, 18), lungMat);
    upperLobe.scale.set(0.84, 1.38, 0.78);
    upperLobe.position.set(side * 0.155, 2.52, 0.015);
    lungsGroup.add(upperLobe);

    const lowerLobe = new THREE.Mesh(new THREE.SphereGeometry(0.104, 20, 18), lungMat);
    lowerLobe.scale.set(0.92, 0.94, 0.8);
    lowerLobe.position.set(side * 0.168, 2.38, 0.01);
    lungsGroup.add(lowerLobe);
  }
  resp.add(lungsGroup);
  registerOrgan(
    'lungs',
    lungsGroup,
    [lungMat, airwayMat],
    [-0.17, 2.52, 0.06],
    undefined,
    undefined,
    [0.24, 0.25, 0.18],
  );

  /* ------------------------------------------------------------------------ */
  /*  6. DIGESTIVE SYSTEM (Liver + Stomach + Haustrated Colon + Intestine)    */
  /* ------------------------------------------------------------------------ */
  const dig = systemGroups.digestive;

  const liverGroup = new THREE.Group();
  const liverMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f3322,
    emissive: 0x451209,
    emissiveIntensity: 0.16,
    roughness: 0.34,
    clearcoat: 0.45,
  });
  const gallMat = new THREE.MeshPhysicalMaterial({
    color: 0x4d7c3f,
    emissive: 0x1a3816,
    emissiveIntensity: 0.2,
    roughness: 0.28,
    clearcoat: 0.5,
  });

  const rightLobe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 22, 18), liverMat);
  rightLobe.scale.set(1.16, 0.72, 0.84);
  rightLobe.rotation.z = 0.25;
  rightLobe.position.set(-0.105, 2.19, 0.055);
  liverGroup.add(rightLobe);

  const leftLobe = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.17, 18), liverMat);
  leftLobe.rotation.z = -Math.PI / 2 - 0.18;
  leftLobe.scale.set(0.85, 1, 0.74);
  leftLobe.position.set(-0.005, 2.21, 0.065);
  liverGroup.add(leftLobe);

  const gallbladder = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 12), gallMat);
  gallbladder.scale.set(0.85, 1.35, 0.85);
  gallbladder.position.set(-0.095, 2.11, 0.08);
  liverGroup.add(gallbladder);

  dig.add(liverGroup);
  registerOrgan(
    'liver',
    liverGroup,
    [liverMat, gallMat],
    [-0.12, 2.19, 0.09],
    undefined,
    undefined,
    [0.16, 0.12, 0.13],
  );

  // Stomach + Haustrated Colon + Coiled Small Intestine
  const stomachGroup = new THREE.Group();
  const stomachMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6a17c,
    emissive: 0x6b321a,
    emissiveIntensity: 0.14,
    roughness: 0.42,
    clearcoat: 0.28,
  });
  const colonMat = new THREE.MeshPhysicalMaterial({
    color: 0xc97b5d,
    emissive: 0x5c2614,
    emissiveIntensity: 0.14,
    roughness: 0.48,
    clearcoat: 0.22,
  });
  const smallGutMat = new THREE.MeshPhysicalMaterial({
    color: 0xefb08c,
    emissive: 0x6b341b,
    emissiveIntensity: 0.14,
    roughness: 0.44,
    clearcoat: 0.24,
  });

  addTube(
    stomachGroup,
    [
      [0.015, 2.26, 0.04],
      [0.105, 2.18, 0.075],
      [0.14, 2.08, 0.085],
      [0.065, 2.02, 0.07],
      [-0.015, 2.03, 0.05],
    ],
    0.048,
    stomachMat,
    20,
    14,
  );

  const colonMesh = new THREE.Mesh(
    buildHaustratedTube(
      [
        [-0.145, 1.72, 0.065],
        [-0.15, 1.94, 0.075],
        [-0.06, 1.98, 0.085],
        [0.06, 1.97, 0.085],
        [0.15, 1.94, 0.075],
        [0.145, 1.72, 0.065],
        [0.04, 1.64, 0.045],
      ],
      0.036,
      20,
      58,
      14,
    ),
    colonMat,
  );
  colonMesh.castShadow = true;
  stomachGroup.add(colonMesh);

  addTube(
    stomachGroup,
    [
      [-0.085, 1.9, 0.078],
      [0.085, 1.88, 0.085],
      [-0.095, 1.83, 0.085],
      [0.09, 1.8, 0.085],
      [-0.085, 1.76, 0.08],
      [0.08, 1.73, 0.078],
      [-0.05, 1.69, 0.07],
    ],
    0.025,
    smallGutMat,
    36,
    12,
  );

  dig.add(stomachGroup);
  registerOrgan(
    'stomach',
    stomachGroup,
    [stomachMat, colonMat, smallGutMat],
    [-0.08, 1.86, 0.1],
    [0.34, 0.64, 0.2],
    [0.0, 1.92, 0.065],
    [0.2, 0.26, 0.15],
  );

  /* ------------------------------------------------------------------------ */
  /*  7. LYMPHATIC SYSTEM                                                     */
  /* ------------------------------------------------------------------------ */
  const lymphGroup = systemGroups.lymphatic;
  const lymphClickGroup = new THREE.Group();

  addTube(
    lymphClickGroup,
    [
      [0.0, 1.92, 0.0],
      [-0.01, 2.32, 0.015],
      [0.03, 2.74, 0.04],
    ],
    0.0055,
    lymphMat,
    14,
    6,
    false,
  );
  for (const side of [-1, 1] as const) {
    addTube(
      lymphClickGroup,
      [
        [side * 0.06, 2.95, 0.03],
        [side * 0.12, 2.78, 0.055],
        [side * 0.34, 2.66, 0.045],
        [side * 0.47, 2.26, 0.065],
        [side * 0.53, 1.82, 0.09],
      ],
      0.004,
      lymphMat,
      16,
      6,
      false,
    );
    addTube(
      lymphClickGroup,
      [
        [side * 0.06, 1.76, 0.04],
        [side * 0.14, 1.54, 0.065],
        [side * 0.175, 1.15, 0.055],
        [side * 0.18, 0.65, 0.03],
      ],
      0.004,
      lymphMat,
      14,
      6,
      false,
    );
    const nodePositions: [number, number, number][] = [
      [side * 0.075, 2.92, 0.035],
      [side * 0.27, 2.65, 0.048],
      [side * 0.29, 2.62, 0.04],
      [side * 0.135, 1.57, 0.065],
      [side * 0.155, 1.53, 0.062],
    ];
    for (const np of nodePositions) {
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), lymphMat);
      node.position.set(...np);
      lymphClickGroup.add(node);
    }
  }
  lymphGroup.add(lymphClickGroup);
  registerOrgan(
    'lymphatic',
    lymphClickGroup,
    [lymphMat],
    [0.5, 1.98, 0.08],
    [0.14, 0.55, 0.14],
    [0.49, 2.02, 0.07],
    [0.1, 0.22, 0.1],
  );

  /* ------------------------------------------------------------------------ */
  /*  8. INTEGUMENTARY SYSTEM (Continuous Lofted Human Silhouette Shell)      */
  /* ------------------------------------------------------------------------ */
  const skin = systemGroups.integumentary;

  // Continuous Head -> Neck -> Shoulders -> Ribcage -> Waist -> Hips
  const sculptedBodyShell = new THREE.Mesh(
    buildLoftedSurface(
      [
        { y: 1.54, rx: 0.26, rz: 0.165, cz: 0.01 },
        { y: 1.7, rx: 0.285, rz: 0.185, cz: 0.012 },
        { y: 1.92, rx: 0.255, rz: 0.175, cz: 0.012, pinchFront: 0.04 },
        { y: 2.18, rx: 0.275, rz: 0.185, cz: 0.015, pinchFront: 0.05 },
        { y: 2.48, rx: 0.345, rz: 0.215, cz: 0.018, pinchFront: 0.04 },
        { y: 2.72, rx: 0.39, rz: 0.185, cz: 0.01 },
        { y: 2.83, rx: 0.155, rz: 0.115, cz: 0.006 },
        { y: 2.98, rx: 0.108, rz: 0.105, cz: 0.008 },
        { y: 3.06, rx: 0.125, rz: 0.125, cz: 0.032 },
        { y: 3.18, rx: 0.168, rz: 0.182, cz: 0.015 },
        { y: 3.31, rx: 0.188, rz: 0.21, cz: 0.002 },
        { y: 3.43, rx: 0.145, rz: 0.165, cz: -0.008 },
        { y: 3.49, rx: 0.04, rz: 0.045, cz: -0.01 },
      ],
      38,
      true,
      true,
    ),
    skinShellMat,
  );
  sculptedBodyShell.renderOrder = 6;
  skin.add(sculptedBodyShell);

  for (const side of [-1, 1] as const) {
    // Continuous Arm Shell (Shoulder -> Bicep -> Forearm -> Wrist -> Hand)
    const armShell = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 1.62, rx: 0.048, rz: 0.068, cx: side * 0.568, cz: 0.09 },
          { y: 1.75, rx: 0.046, rz: 0.052, cx: side * 0.555, cz: 0.08 },
          { y: 1.98, rx: 0.066, rz: 0.068, cx: side * 0.522, cz: 0.052 },
          { y: 2.2, rx: 0.068, rz: 0.07, cx: side * 0.486, cz: 0.022 },
          { y: 2.44, rx: 0.088, rz: 0.088, cx: side * 0.445, cz: 0.012 },
          { y: 2.68, rx: 0.115, rz: 0.11, cx: side * 0.39, cz: 0.0 },
        ],
        24,
      ),
      skinShellMat,
    );
    armShell.renderOrder = 6;
    skin.add(armShell);

    // Continuous Leg Shell (Ankle -> Calf -> Knee -> Thigh -> Hip)
    const legShell = new THREE.Mesh(
      buildLoftedSurface(
        [
          { y: 0.09, rx: 0.055, rz: 0.115, cx: side * 0.17, cz: 0.05 },
          { y: 0.2, rx: 0.052, rz: 0.056, cx: side * 0.17, cz: 0.005 },
          { y: 0.54, rx: 0.088, rz: 0.096, cx: side * 0.17, cz: -0.01 },
          { y: 0.88, rx: 0.084, rz: 0.088, cx: side * 0.172, cz: 0.008 },
          { y: 1.24, rx: 0.122, rz: 0.128, cx: side * 0.176, cz: 0.006 },
          { y: 1.56, rx: 0.132, rz: 0.136, cx: side * 0.172, cz: 0.0 },
        ],
        26,
      ),
      skinShellMat,
    );
    legShell.renderOrder = 6;
    skin.add(legShell);
  }

  scene.add(bodyRoot);

  // Orbit Controls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 1.1;
  controls.maxDistance = 6.8;
  controls.minPolarAngle = 0.15;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.target.set(...CAMERA_PRESETS.full.target);
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.55;

  let activeOrgan: OrganId | null = 'kidneys';
  let hoveredOrgan: OrganId | null = null;
  let cameraTransitionActive = false;
  let autoRotateEnabled = false;

  let targetSkinOpacity = 0.24;
  let targetMuscleOpacity = 0.88;
  let targetSkeletalOpacity = 1.0;

  _desiredCamPos.set(...CAMERA_PRESETS.full.position);
  _desiredTarget.set(...CAMERA_PRESETS.full.target);

  controls.addEventListener('start', () => {
    cameraTransitionActive = false;
  });

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Raycasting on Layer 1
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastHoverCheck = 0;

  function updatePointerCoords(ev: PointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function isObjectHierarchyVisible(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  function pickOrganAtPointer(ev: PointerEvent): OrganId | null {
    updatePointerCoords(ev);
    _raycaster.layers.set(1);
    _raycaster.setFromCamera(_pointer, camera);
    const hits = _raycaster.intersectObjects(clickableTargets, true);
    for (const hit of hits) {
      if (!isObjectHierarchyVisible(hit.object)) continue;
      const id = hit.object.userData?.organId as OrganId | undefined;
      if (id && BODY_ORGANS[id]) {
        return id;
      }
    }
    return null;
  }

  const onPointerDown = (ev: PointerEvent) => {
    pointerDownX = ev.clientX;
    pointerDownY = ev.clientY;
  };

  const onPointerUp = (ev: PointerEvent) => {
    const dist = Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY);
    if (dist > 6) return;
    const picked = pickOrganAtPointer(ev);
    if (picked) {
      activeOrgan = picked;
      callbacksRef.current.onSelectOrgan(picked);
    }
  };

  const onPointerMove = (ev: PointerEvent) => {
    const now = performance.now();
    if (now - lastHoverCheck < 50) return;
    lastHoverCheck = now;
    const hovered = pickOrganAtPointer(ev);
    if (hovered !== hoveredOrgan) {
      hoveredOrgan = hovered;
      renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
      callbacksRef.current.onHoverOrgan(hovered);
    }
  };

  const onPointerLeave = () => {
    if (hoveredOrgan !== null) {
      hoveredOrgan = null;
      renderer.domElement.style.cursor = 'grab';
      callbacksRef.current.onHoverOrgan(null);
    }
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerleave', onPointerLeave);

  const handleContextLost = (ev: Event) => {
    ev.preventDefault();
    callbacksRef.current.onContextLost();
  };
  const handleContextRestored = () => {
    callbacksRef.current.onContextRestored();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener(
    'webglcontextrestored',
    handleContextRestored,
  );

  let viewWidth = width;
  let viewHeight = height;
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(280, Math.floor(entry.contentRect.width));
      const h = Math.max(280, Math.floor(entry.contentRect.height));
      viewWidth = w;
      viewHeight = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
  });
  resizeObserver.observe(mountEl);

  let disposed = false;
  let frameId = 0;
  let prevTime = performance.now();
  let elapsed = 0;
  let lastOverlayPush = 0;

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const delta = Math.min(0.1, (now - prevTime) / 1000);
    prevTime = now;
    elapsed += delta;

    // Biological heartbeat & respiration
    const beatCycle = (elapsed * 1.15) % 1;
    const lub = Math.exp(-Math.pow((beatCycle - 0.14) / 0.045, 2));
    const dub = 0.65 * Math.exp(-Math.pow((beatCycle - 0.28) / 0.045, 2));
    heartInner.scale.setScalar(1 + (lub + dub) * 0.068);

    const breathWave = 0.5 - 0.5 * Math.cos(elapsed * 1.35);
    lungsGroup.scale.set(
      1 + breathWave * 0.042,
      1 + breathWave * 0.02,
      1 + breathWave * 0.042,
    );

    // Layer opacities
    skinShellMat.opacity = THREE.MathUtils.damp(
      skinShellMat.opacity,
      targetSkinOpacity,
      9,
      delta,
    );
    skin.visible =
      systemGroups.integumentary.visible && skinShellMat.opacity > 0.015;

    for (const m of [muscleMat, bicepsMuscleMat, deepMuscleMat, tendonMat]) {
      m.opacity = THREE.MathUtils.damp(
        m.opacity,
        m === tendonMat ? Math.min(1, targetMuscleOpacity + 0.08) : targetMuscleOpacity,
        9,
        delta,
      );
      m.depthWrite = m.opacity > 0.86;
    }
    for (const m of [boneMat, femurBoneMat, vertebraMat, discMat, toothMat]) {
      m.opacity = THREE.MathUtils.damp(m.opacity, targetSkeletalOpacity, 9, delta);
      m.depthWrite = m.opacity > 0.86;
    }

    // Highlight selected & hovered organ
    organMaterials.forEach((mats, organId) => {
      const isSelected = activeOrgan === organId;
      const isHovered = hoveredOrgan === organId;
      const isStructuralBoneOrMuscle = organId === 'biceps' || organId === 'femur';
      const targetEmissive = isSelected
        ? 0.62
        : isHovered
          ? 0.36
          : isStructuralBoneOrMuscle
            ? 0
            : 0.14;

      for (const m of mats) {
        m.emissiveIntensity = THREE.MathUtils.damp(
          m.emissiveIntensity,
          targetEmissive,
          9,
          delta,
        );
      }

      const halo = organHighlightHalos.get(organId);
      if (halo) {
        const haloMat = halo.material as THREE.MeshBasicMaterial;
        const sysVisible = systemGroups[BODY_ORGANS[organId].systemId].visible;
        const showHalo = (isSelected || isHovered) && sysVisible;
        halo.visible = showHalo;
        const targetHaloOpacity = isSelected ? 0.24 : isHovered ? 0.14 : 0;
        haloMat.opacity = THREE.MathUtils.damp(
          haloMat.opacity,
          targetHaloOpacity,
          10,
          delta,
        );
      }
    });

    if (cameraTransitionActive) {
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        _desiredCamPos.x,
        5.5,
        delta,
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        _desiredCamPos.y,
        5.5,
        delta,
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        _desiredCamPos.z,
        5.5,
        delta,
      );
      controls.target.x = THREE.MathUtils.damp(
        controls.target.x,
        _desiredTarget.x,
        6,
        delta,
      );
      controls.target.y = THREE.MathUtils.damp(
        controls.target.y,
        _desiredTarget.y,
        6,
        delta,
      );
      controls.target.z = THREE.MathUtils.damp(
        controls.target.z,
        _desiredTarget.z,
        6,
        delta,
      );

      if (
        camera.position.distanceTo(_desiredCamPos) < 0.015 &&
        controls.target.distanceTo(_desiredTarget) < 0.015
      ) {
        cameraTransitionActive = false;
      }
    }

    controls.autoRotate = autoRotateEnabled && !cameraTransitionActive;
    controls.update();
    renderer.render(scene, camera);

    if (now - lastOverlayPush > 32) {
      lastOverlayPush = now;
      const projected: ProjectedLabelPoint[] = [];
      labelAnchors.forEach((anchor, organId) => {
        const sysId = BODY_ORGANS[organId].systemId;
        const sysVisible = systemGroups[sysId].visible;
        _projVec.copy(anchor).project(camera);
        const onScreen =
          sysVisible &&
          _projVec.z >= -1 &&
          _projVec.z <= 1 &&
          _projVec.x >= -0.95 &&
          _projVec.x <= 0.95 &&
          _projVec.y >= -0.95 &&
          _projVec.y <= 0.95;
        projected.push({
          organId,
          x: ((_projVec.x + 1) / 2) * viewWidth,
          y: ((-_projVec.y + 1) / 2) * viewHeight,
          visible: onScreen,
        });
      });
      callbacksRef.current.onProjectLabels(projected, viewWidth, viewHeight);

      _camOffset.copy(camera.position).sub(controls.target);
      const radius = Math.max(0.01, _camOffset.length());
      const azimuthDeg = THREE.MathUtils.radToDeg(
        Math.atan2(_camOffset.x, _camOffset.z),
      );
      const polarDeg = THREE.MathUtils.radToDeg(
        Math.acos(THREE.MathUtils.clamp(_camOffset.y / radius, -1, 1)),
      );
      callbacksRef.current.onCameraOrient({ azimuthDeg, polarDeg });
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    selectOrgan(organId: OrganId, moveCamera = true) {
      activeOrgan = organId;
      if (moveCamera) {
        const preset = CAMERA_PRESETS[BODY_ORGANS[organId].cameraPreset];
        _desiredCamPos.set(...preset.position);
        _desiredTarget.set(...preset.target);
        cameraTransitionActive = true;
      }
    },
    setCameraPreset(presetId: CameraPresetId) {
      const preset = CAMERA_PRESETS[presetId];
      _desiredCamPos.set(...preset.position);
      _desiredTarget.set(...preset.target);
      cameraTransitionActive = true;
    },
    setSystemVisible(systemId: AnatomySystemId, visible: boolean) {
      systemGroups[systemId].visible = visible;
    },
    setLayerOpacity(
      layer: 'integumentary' | 'muscular' | 'skeletal',
      opacity: number,
    ) {
      const clamped = THREE.MathUtils.clamp(opacity, 0, 1);
      if (layer === 'integumentary') targetSkinOpacity = clamped;
      else if (layer === 'muscular') targetMuscleOpacity = clamped;
      else if (layer === 'skeletal') targetSkeletalOpacity = clamped;
    },
    setAutoRotate(enabled: boolean) {
      autoRotateEnabled = enabled;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost,
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      muscleTexSet.albedo.dispose();
      muscleTexSet.bump.dispose();
      boneTexSet.albedo.dispose();
      boneTexSet.bump.dispose();
      brainTexSet.albedo.dispose();
      brainTexSet.bump.dispose();
      irisTex.dispose();
      lungTex.dispose();
      gridTex.dispose();
      contactShadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
    },
  };
}
