import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Camera, ChevronDown, ChevronUp, Layers, Palette, Sun, Compass } from 'lucide-react';
import type { ArchitecturalProject, CameraPreset, LightingPreset } from '../types/architecture';

interface Viewport3DProps {
  project: ArchitecturalProject;
  onCaptureSnapshot?: (dataUrl: string) => void;
  onOpenGallery?: () => void;
}

type MaterialOverride = 'default' | 'travertine' | 'concrete' | 'timber' | 'glass_bronze' | 'white_gfrc';

const MATERIAL_SWATCHES: Array<{ id: MaterialOverride; label: string; color: string }> = [
  { id: 'default', label: 'Original', color: 'linear-gradient(135deg, #2563EB, #F59E0B)' },
  { id: 'travertine', label: 'Travertine', color: '#E2D6C3' },
  { id: 'concrete', label: 'Concrete', color: '#94A3B8' },
  { id: 'timber', label: 'Timber', color: '#B47445' },
  { id: 'glass_bronze', label: 'Bronze', color: '#9A744C' },
  { id: 'white_gfrc', label: 'White GFRC', color: '#F1F5F9' },
];

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  hero: { pos: [26, 14.5, 27], target: [0, 2.5, 0], label: 'Hero' },
  aerial: { pos: [30, 28, 30], target: [0, 1.5, 0], label: 'Aerial' },
  street: { pos: [17, 3.0, 23], target: [0, 3.4, 0], label: 'Street' },
  courtyard: { pos: [-16, 9.5, 19], target: [0, 2.2, 0], label: 'Garden' },
  plan: { pos: [0.01, 38, 0.01], target: [0, 0, 0], label: 'Plan' },
};

const LIGHTING_PRESETS: Record<
  LightingPreset,
  {
    label: string;
    sky: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    interiorIntensity: number;
    exposure: number;
    dot: string;
  }
> = {
  golden_hour: {
    label: 'Golden',
    sky: 0xdbeafe,
    fogDensity: 0.0042,
    sunColor: 0xffb366,
    sunIntensity: 2.7,
    hemiSky: 0x93c5fd,
    hemiGround: 0x6b5b4b,
    hemiIntensity: 0.9,
    interiorIntensity: 1.8,
    exposure: 1.12,
    dot: '#F59E0B',
  },
  nordic_daylight: {
    label: 'Daylight',
    sky: 0xe0f2fe,
    fogDensity: 0.0038,
    sunColor: 0xfff8ed,
    sunIntensity: 2.2,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x64748b,
    hemiIntensity: 1.1,
    interiorIntensity: 0.7,
    exposure: 1.05,
    dot: '#38BDF8',
  },
  blue_hour: {
    label: 'Twilight',
    sky: 0x0f172a,
    fogDensity: 0.0055,
    sunColor: 0x60a5fa,
    sunIntensity: 0.95,
    hemiSky: 0x1e3a8a,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.72,
    interiorIntensity: 3.6,
    exposure: 1.25,
    dot: '#6366F1',
  },
  clay_study: {
    label: 'Clay BIM',
    sky: 0xf1f5f9,
    fogDensity: 0.0028,
    sunColor: 0xffffff,
    sunIntensity: 1.95,
    hemiSky: 0xffffff,
    hemiGround: 0x94a3b8,
    hemiIntensity: 0.95,
    interiorIntensity: 0.25,
    exposure: 1.02,
    dot: '#94A3B8',
  },
  blueprint_wire: {
    label: 'CAD Wire',
    sky: 0x091632,
    fogDensity: 0.0022,
    sunColor: 0x93c5fd,
    sunIntensity: 1.5,
    hemiSky: 0x3b82f6,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.85,
    interiorIntensity: 0.6,
    exposure: 1.08,
    dot: '#2563EB',
  },
};

function createMaterialTextures(kind: 'travertine' | 'concrete' | 'timber' | 'terrazzo' | 'grid'): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 512;
  cCanvas.height = 512;
  const cCtx = cCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  if (kind === 'travertine') {
    cCtx.fillStyle = '#e0d5c3';
    cCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 180; i++) {
      const y = (i * 2.9) % 512;
      cCtx.fillStyle = i % 3 === 0 ? 'rgba(170, 152, 128, 0.28)' : 'rgba(248, 243, 234, 0.24)';
      cCtx.fillRect(0, y, 512, 1 + (i % 3));
      bCtx.fillStyle = i % 3 === 0 ? 'rgba(90,90,90,0.35)' : 'rgba(175,175,175,0.25)';
      bCtx.fillRect(0, y, 512, 1 + (i % 2));
    }
    cCtx.strokeStyle = 'rgba(115, 102, 86, 0.22)';
    bCtx.strokeStyle = 'rgba(40, 40, 40, 0.55)';
    for (let y = 0; y < 512; y += 64) {
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(512, y);
      cCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(512, y);
      bCtx.stroke();
    }
  } else if (kind === 'concrete') {
    cCtx.fillStyle = '#9ea6ae';
    cCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3600; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      cCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(18,24,30,0.09)';
      cCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(190,190,190,0.25)' : 'rgba(70,70,70,0.25)';
      bCtx.fillRect(x, y, 2, 2);
    }
    cCtx.strokeStyle = 'rgba(45, 52, 60, 0.24)';
    bCtx.strokeStyle = 'rgba(35, 35, 35, 0.5)';
    for (let y = 0; y < 512; y += 32) {
      cCtx.beginPath();
      cCtx.moveTo(0, y);
      cCtx.lineTo(512, y);
      cCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(512, y);
      bCtx.stroke();
    }
  } else if (kind === 'timber') {
    cCtx.fillStyle = '#a67146';
    cCtx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 24) {
      cCtx.fillStyle = x % 48 === 0 ? 'rgba(120, 72, 38, 0.24)' : 'rgba(215, 158, 108, 0.16)';
      cCtx.fillRect(x, 0, 22, 512);
      cCtx.fillStyle = 'rgba(38, 20, 10, 0.38)';
      cCtx.fillRect(x + 22, 0, 2, 512);

      bCtx.fillStyle = 'rgba(155, 155, 155, 0.3)';
      bCtx.fillRect(x, 0, 22, 512);
      bCtx.fillStyle = 'rgba(35, 35, 35, 0.7)';
      bCtx.fillRect(x + 22, 0, 2, 512);
    }
  } else if (kind === 'terrazzo') {
    cCtx.fillStyle = '#eae8e1';
    cCtx.fillRect(0, 0, 512, 512);
    const specks = ['#7a766e', '#b5a895', '#4b5563', '#c9c2b2', '#9ca3af'];
    for (let i = 0; i < 700; i++) {
      const x = (i * 97) % 512;
      const y = (i * 53) % 512;
      cCtx.fillStyle = specks[i % specks.length];
      cCtx.fillRect(x, y, 2 + (i % 4), 2 + ((i + 1) % 3));
    }
  } else {
    cCtx.fillStyle = '#dbe4ee';
    cCtx.fillRect(0, 0, 512, 512);
    cCtx.strokeStyle = 'rgba(71, 85, 105, 0.24)';
    cCtx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 64) {
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i, 512);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(0, i);
      cCtx.lineTo(512, i);
      cCtx.stroke();
    }
  }

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.colorSpace = THREE.NoColorSpace;

  return { colorMap, bumpMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _scratchDummy = new THREE.Object3D();
const _scratchColor = new THREE.Color();

export const Viewport3D: React.FC<Viewport3DProps> = ({ project, onCaptureSnapshot, onOpenGallery }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [lighting, setLighting] = useState<LightingPreset>('golden_hour');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [materialOverride, setMaterialOverride] = useState<MaterialOverride>('default');
  const [sunHour, setSunHour] = useState<number>(16.5);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [webglLost, setWebglLost] = useState<boolean>(false);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    buildingGroup: THREE.Group;
    levelGroups: Array<{ group: THREE.Group; baseY: number; levelIndex: number }>;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    interiorLights: THREE.PointLight[];
    requestRender: () => void;
    cameraAnim: { active: boolean; pos: THREE.Vector3; target: THREE.Vector3 };
    explodeTarget: number;
    explodeCurrent: number;
    applyLighting: (preset: LightingPreset, hour: number) => void;
    rebuildModel: (proj: ArchitecturalProject, preset: LightingPreset, matOverride: MaterialOverride) => void;
  } | null>(null);

  const lightingRef = useRef(lighting);
  lightingRef.current = lighting;
  const sunHourRef = useRef(sunHour);
  sunHourRef.current = sunHour;
  const matOverrideRef = useRef(materialOverride);
  matOverrideRef.current = materialOverride;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => {
      setWebglLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeafe);
    scene.fog = new THREE.FogExp2(0xdbeafe, 0.0042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = container.clientWidth || 1024;
    const height = container.clientHeight || 620;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 240);
    camera.position.set(26, 14.5, 27);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 8;
    controls.maxDistance = 85;
    controls.target.set(0, 2.5, 0);

    const sunLight = new THREE.DirectionalLight(0xffb366, 2.7);
    sunLight.position.set(28, 16, 22);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x6b5b4b, 0.9);
    scene.add(hemiLight);

    const interiorLights: THREE.PointLight[] = [
      new THREE.PointLight(0xffcf8b, 1.8, 26, 1.5),
      new THREE.PointLight(0xffcf8b, 1.5, 26, 1.5),
    ];
    interiorLights[0].position.set(-4, 2.9, 0);
    interiorLights[1].position.set(5, 5.6, -2);
    interiorLights.forEach((l) => scene.add(l));

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = {
      travertine: createMaterialTextures('travertine'),
      concrete: createMaterialTextures('concrete'),
      timber: createMaterialTextures('timber'),
      terrazzo: createMaterialTextures('terrazzo'),
      grid: createMaterialTextures('grid'),
    };
    Object.values(textures).forEach((t) => {
      t.colorMap.anisotropy = maxAniso;
      t.bumpMap.anisotropy = maxAniso;
    });
    textures.grid.colorMap.repeat.set(16, 16);
    const contactShadowTex = createContactShadowTexture();

    // Ground site terrain, radial contact grounding, and stepped landscaped plinth
    const siteGroup = new THREE.Group();
    const groundGeo = new THREE.CircleGeometry(72, 64);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: textures.grid.colorMap,
      roughness: 0.9,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -0.44;
    groundMesh.receiveShadow = true;
    siteGroup.add(groundMesh);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 38),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.5,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.41;
    siteGroup.add(shadowPlane);

    // 3-tier stepped architectural stone plinth
    const plinthBase = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.24, 28),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.65,
        metalness: 0.35,
      })
    );
    plinthBase.position.y = -0.28;
    plinthBase.receiveShadow = true;
    siteGroup.add(plinthBase);

    const plinthTop = new THREE.Mesh(
      new THREE.BoxGeometry(34.6, 0.18, 26.6),
      new THREE.MeshStandardMaterial({
        color: 0xe2d9c8,
        map: textures.travertine.colorMap,
        bumpMap: textures.travertine.bumpMap,
        bumpScale: 0.03,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    plinthTop.position.y = -0.09;
    plinthTop.receiveShadow = true;
    plinthTop.castShadow = !isSoftwareGl;
    siteGroup.add(plinthTop);

    // Multi-part composite architectural trees via InstancedMesh (trunk LatheGeometry + 3 canopy tiers + contact shadow)
    const trunkProfile = [
      new THREE.Vector2(0.0, 0),
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.22, 0.45),
      new THREE.Vector2(0.15, 1.5),
      new THREE.Vector2(0.08, 2.6),
    ];
    const trunkGeo = new THREE.LatheGeometry(trunkProfile, 10);
    const canopyLowGeo = new THREE.DodecahedronGeometry(1.35, 1);
    canopyLowGeo.scale(1.0, 0.9, 1.0);
    canopyLowGeo.translate(0, 2.5, 0);
    const canopyMidGeo = new THREE.DodecahedronGeometry(1.08, 1);
    canopyMidGeo.scale(1.0, 1.05, 1.0);
    canopyMidGeo.translate(0, 3.65, 0);
    const canopyTopGeo = new THREE.ConeGeometry(0.75, 1.65, 8);
    canopyTopGeo.translate(0, 4.85, 0);
    const treeShadowGeo = new THREE.PlaneGeometry(3.2, 3.2);
    treeShadowGeo.rotateX(-Math.PI / 2);
    treeShadowGeo.translate(0, 0.02, 0);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4032, roughness: 0.92, metalness: 0.0 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.78, metalness: 0.02 });
    const treeShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    });

    const treeCoords: Array<[number, number, number]> = [
      [-21, -15, 1.12], [-23, -7, 0.92], [-20, 12, 1.18], [-15, 16, 0.88],
      [21, -14, 1.05], [22, -4, 1.15], [20, 11, 0.95], [14, -17, 1.2],
      [-6, -18, 0.92], [5, -18, 1.08], [24, 5, 1.0], [-24, 4, 1.12],
      [-18, 17, 0.9], [18, 16, 1.05], [-26, -12, 1.25], [26, -10, 1.18],
      [-12, -20, 1.0], [11, -20, 0.88], [0, -21, 1.15], [25, 14, 0.95],
      [-25, 14, 1.05],
    ];
    const count = treeCoords.length;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const canopiesLow = new THREE.InstancedMesh(canopyLowGeo, canopyMat, count);
    const canopiesMid = new THREE.InstancedMesh(canopyMidGeo, canopyMat, count);
    const canopiesTop = new THREE.InstancedMesh(canopyTopGeo, canopyMat, count);
    const treeShadows = new THREE.InstancedMesh(treeShadowGeo, treeShadowMat, count);

    trunks.castShadow = !isSoftwareGl;
    canopiesLow.castShadow = !isSoftwareGl;
    canopiesMid.castShadow = !isSoftwareGl;
    canopiesTop.castShadow = !isSoftwareGl;

    treeCoords.forEach(([x, z, scale], idx) => {
      _scratchDummy.position.set(x, -0.44, z);
      _scratchDummy.rotation.y = idx * 0.85;
      _scratchDummy.scale.setScalar(scale);
      _scratchDummy.updateMatrix();
      trunks.setMatrixAt(idx, _scratchDummy.matrix);
      canopiesLow.setMatrixAt(idx, _scratchDummy.matrix);
      canopiesMid.setMatrixAt(idx, _scratchDummy.matrix);
      canopiesTop.setMatrixAt(idx, _scratchDummy.matrix);
      treeShadows.setMatrixAt(idx, _scratchDummy.matrix);

      _scratchColor.setHSL(0.38 + (idx % 4) * 0.018, 0.28, 0.29 + (idx % 3) * 0.04);
      canopiesLow.setColorAt(idx, _scratchColor);
      _scratchColor.offsetHSL(0.01, 0.02, 0.03);
      canopiesMid.setColorAt(idx, _scratchColor);
      _scratchColor.offsetHSL(0.01, 0.0, 0.04);
      canopiesTop.setColorAt(idx, _scratchColor);
    });
    [trunks, canopiesLow, canopiesMid, canopiesTop, treeShadows].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    siteGroup.add(trunks, canopiesLow, canopiesMid, canopiesTop, treeShadows);
    scene.add(siteGroup);

    const buildingGroup = new THREE.Group();
    scene.add(buildingGroup);

    const cameraAnim = {
      active: false,
      pos: new THREE.Vector3(26, 14.5, 27),
      target: new THREE.Vector3(0, 2.5, 0),
    };

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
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

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        renderDirty = false;

        let needsMoreFrames = false;
        const eng = engineRef.current;

        if (eng && eng.cameraAnim.active) {
          const factor = 1 - Math.exp(-7 * dt);
          camera.position.lerp(eng.cameraAnim.pos, factor);
          controls.target.lerp(eng.cameraAnim.target, factor);
          if (
            camera.position.distanceTo(eng.cameraAnim.pos) < 0.08 &&
            controls.target.distanceTo(eng.cameraAnim.target) < 0.08
          ) {
            eng.cameraAnim.active = false;
          } else {
            needsMoreFrames = true;
          }
        }

        if (eng && Math.abs(eng.explodeCurrent - eng.explodeTarget) > 0.002) {
          eng.explodeCurrent = THREE.MathUtils.damp(eng.explodeCurrent, eng.explodeTarget, 8, dt);
          eng.levelGroups.forEach((lvl) => {
            lvl.group.position.y = lvl.baseY + lvl.levelIndex * eng.explodeCurrent * 4.2;
          });
          needsMoreFrames = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      if (engineRef.current) {
        engineRef.current.cameraAnim.active = false;
      }
    });

    function disposeGroup(group: THREE.Group) {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });
      group.clear();
    }

    function makeMaterialFor(matKey: string, preset: LightingPreset): THREE.MeshStandardMaterial {
      if (preset === 'blueprint_wire') {
        return new THREE.MeshStandardMaterial({
          color: 0x1d4ed8,
          roughness: 0.65,
          metalness: 0.15,
          transparent: true,
          opacity: 0.34,
        });
      }
      if (preset === 'clay_study') {
        return new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.85,
          metalness: 0.05,
        });
      }
      switch (matKey) {
        case 'travertine':
          return new THREE.MeshStandardMaterial({
            color: 0xede5d7,
            map: textures.travertine.colorMap,
            bumpMap: textures.travertine.bumpMap,
            bumpScale: 0.035,
            roughness: 0.64,
            metalness: 0.04,
          });
        case 'timber':
        case 'oak':
        case 'cedar':
          return new THREE.MeshStandardMaterial({
            color: matKey === 'cedar' ? 0x6f4a32 : 0xc9915e,
            map: textures.timber.colorMap,
            bumpMap: textures.timber.bumpMap,
            bumpScale: 0.04,
            roughness: 0.6,
            metalness: 0.03,
          });
        case 'terrazzo':
          return new THREE.MeshStandardMaterial({
            color: 0xeeece5,
            map: textures.terrazzo.colorMap,
            roughness: 0.32,
            metalness: 0.08,
          });
        case 'glass_bronze':
        case 'bronze':
          return new THREE.MeshPhysicalMaterial({
            color: 0x9b744d,
            roughness: 0.22,
            metalness: 0.9,
            anisotropy: 0.75,
            clearcoat: 0.4,
          });
        case 'white_gfrc':
          return new THREE.MeshStandardMaterial({
            color: 0xf6f6f2,
            roughness: 0.5,
            metalness: 0.04,
          });
        case 'concrete':
        default:
          return new THREE.MeshStandardMaterial({
            color: 0xadb4bc,
            map: textures.concrete.colorMap,
            bumpMap: textures.concrete.bumpMap,
            bumpScale: 0.04,
            roughness: 0.78,
            metalness: 0.06,
          });
      }
    }

    function rebuildModel(proj: ArchitecturalProject, preset: LightingPreset, matOverride: MaterialOverride) {
      disposeGroup(buildingGroup);
      const levelGroups: Array<{ group: THREE.Group; baseY: number; levelIndex: number }> = [];

      const isWire = preset === 'blueprint_wire';
      const isClay = preset === 'clay_study';
      const activeMatKey = matOverride === 'default' ? proj.primaryMaterial : matOverride;

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: isClay ? 0xcbd5e1 : 0xdbeafe,
        metalness: 0.05,
        roughness: 0.06,
        transmission: isSoftwareGl || isClay || isWire ? 0 : 0.78,
        transparent: true,
        opacity: isWire ? 0.28 : isClay ? 0.52 : isSoftwareGl ? 0.4 : 0.94,
        ior: 1.52,
        thickness: 0.25,
        clearcoat: 1.0,
        depthWrite: false,
      });

      const trimMat = new THREE.MeshStandardMaterial({
        color: isClay ? 0x94a3b8 : isWire ? 0x3b82f6 : 0x1e293b,
        roughness: 0.28,
        metalness: isClay ? 0.1 : 0.88,
      });

      const accentBronzeMat = new THREE.MeshStandardMaterial({
        color: isClay ? 0x94a3b8 : isWire ? 0x60a5fa : 0x9b744d,
        roughness: 0.26,
        metalness: isClay ? 0.1 : 0.86,
      });

      const primaryMat = makeMaterialFor(activeMatKey, preset);

      proj.levels.forEach((lvl, lvlIdx) => {
        const lvlGroup = new THREE.Group();
        const baseY = lvl.elevation;
        lvlGroup.position.y = baseY;

        let minX = -8, maxX = 8, minZ = -6, maxZ = 6;
        if (lvl.rooms.length > 0) {
          minX = Math.min(...lvl.rooms.map((r) => r.x));
          maxX = Math.max(...lvl.rooms.map((r) => r.x + r.width));
          minZ = Math.min(...lvl.rooms.map((r) => r.y));
          maxZ = Math.max(...lvl.rooms.map((r) => r.y + r.depth));
        }
        const overhang = lvl.slabOverhang || 1.2;
        const slabW = maxX - minX + overhang * 2;
        const slabD = maxZ - minZ + overhang * 2;
        const centerX = (minX + maxX) / 2;
        const centerZ = (minZ + maxZ) / 2;

        // Beveled ExtrudeGeometry floor slab + fascia trim
        const slabShape = new THREE.Shape();
        slabShape.moveTo(-slabW / 2, -slabD / 2);
        slabShape.lineTo(slabW / 2, -slabD / 2);
        slabShape.lineTo(slabW / 2, slabD / 2);
        slabShape.lineTo(-slabW / 2, slabD / 2);
        slabShape.closePath();

        const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
          depth: 0.28,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.04,
          bevelSegments: 2,
        });
        slabGeo.rotateX(Math.PI / 2);
        const slabMesh = new THREE.Mesh(slabGeo, primaryMat);
        slabMesh.position.set(centerX, 0.32, centerZ);
        slabMesh.castShadow = !isSoftwareGl;
        slabMesh.receiveShadow = true;
        lvlGroup.add(slabMesh);

        const fasciaMesh = new THREE.Mesh(
          new THREE.BoxGeometry(slabW + 0.14, 0.16, slabD + 0.14),
          trimMat
        );
        fasciaMesh.position.set(centerX, 0.22, centerZ);
        lvlGroup.add(fasciaMesh);

        if (isWire) {
          const edges = new THREE.EdgesGeometry(slabGeo, 15);
          lvlGroup.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x60a5fa })));
        }

        // Composite 3-part structural columns (baseplate + shaft + capital)
        const colH = lvl.floorHeight;
        const baseGeo = new THREE.BoxGeometry(0.48, 0.08, 0.48);
        const shaftGeo = new THREE.CylinderGeometry(0.16, 0.18, colH - 0.16, 12);
        const capGeo = new THREE.BoxGeometry(0.44, 0.08, 0.44);

        const colPositions: Array<[number, number]> = [
          [minX + 0.25, minZ + 0.25],
          [maxX - 0.25, minZ + 0.25],
          [minX + 0.25, maxZ - 0.25],
          [maxX - 0.25, maxZ - 0.25],
          [centerX, minZ + 0.25],
          [centerX, maxZ - 0.25],
        ];
        colPositions.forEach(([cx, cz]) => {
          const colGroup = new THREE.Group();
          const b = new THREE.Mesh(baseGeo, accentBronzeMat);
          b.position.y = 0.36;
          const s = new THREE.Mesh(shaftGeo, trimMat);
          s.position.y = 0.32 + colH / 2;
          s.castShadow = !isSoftwareGl;
          const c = new THREE.Mesh(capGeo, accentBronzeMat);
          c.position.y = 0.28 + colH;
          colGroup.add(b, s, c);
          colGroup.position.set(cx, 0, cz);
          lvlGroup.add(colGroup);
        });

        // Rooms: floor finish, glazing + mullions + transoms, glowing ceiling coves & 3D interior furnishings
        lvl.rooms.forEach((room) => {
          const rx = room.x + room.width / 2;
          const rz = room.y + room.depth / 2;
          const wallH = Math.min(room.ceilingHeight || lvl.floorHeight - 0.35, lvl.floorHeight - 0.2);

          if (room.zone === 'outdoor') {
            if (lvlIdx > 0) {
              const railGlass = new THREE.Mesh(new THREE.BoxGeometry(room.width, 0.98, 0.05), glassMat);
              railGlass.position.set(rx, 0.85, room.y + room.depth - 0.08);
              railGlass.renderOrder = 3;
              lvlGroup.add(railGlass);

              const railCurve = new THREE.LineCurve3(
                new THREE.Vector3(room.x, 1.36, room.y + room.depth - 0.08),
                new THREE.Vector3(room.x + room.width, 1.36, room.y + room.depth - 0.08)
              );
              const topRail = new THREE.Mesh(
                new THREE.TubeGeometry(railCurve, 4, 0.035, 8, false),
                accentBronzeMat
              );
              lvlGroup.add(topRail);
            }
            return;
          }

          const floorMesh = new THREE.Mesh(
            new THREE.BoxGeometry(room.width - 0.12, 0.06, room.depth - 0.12),
            makeMaterialFor(matOverride === 'default' ? room.material : activeMatKey, preset)
          );
          floorMesh.position.set(rx, 0.35, rz);
          floorMesh.receiveShadow = true;
          lvlGroup.add(floorMesh);

          // Interior 3D furniture silhouettes (multi-part groups) so glass interiors feel lived-in
          if (room.zone === 'living' && room.width >= 5 && room.depth >= 4) {
            const furniture = new THREE.Group();
            const sofaMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd3, roughness: 0.85 });
            const tableMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.45, metalness: 0.1 });
            const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 1.05), sofaMat);
            sofaBase.position.set(0, 0.21, 0.4);
            const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.22), sofaMat);
            sofaBack.position.set(0, 0.52, 0.82);
            const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.34, 16), tableMat);
            table.position.set(0, 0.17, -0.7);
            furniture.add(sofaBase, sofaBack, table);
            furniture.position.set(rx, 0.38, rz);
            lvlGroup.add(furniture);
          } else if (room.zone === 'private' && room.width >= 4.5 && room.depth >= 4) {
            const bed = new THREE.Group();
            const frame = new THREE.Mesh(
              new THREE.BoxGeometry(2.1, 0.35, 2.3),
              new THREE.MeshStandardMaterial({ color: 0x7c583c, roughness: 0.65 })
            );
            frame.position.y = 0.18;
            const mattress = new THREE.Mesh(
              new THREE.BoxGeometry(1.95, 0.24, 2.1),
              new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })
            );
            mattress.position.y = 0.42;
            bed.add(frame, mattress);
            bed.position.set(rx, 0.38, rz);
            lvlGroup.add(bed);
          }

          if (!isClay && !isWire) {
            const glowMat = new THREE.MeshStandardMaterial({
              color: 0xfff7e6,
              emissive: 0xffc670,
              emissiveIntensity: preset === 'blue_hour' ? 1.65 : 0.48,
              roughness: 0.45,
            });
            const coffer = new THREE.Mesh(
              new THREE.BoxGeometry(room.width * 0.55, 0.04, room.depth * 0.55),
              glowMat
            );
            coffer.position.set(rx, wallH + 0.26, rz);
            lvlGroup.add(coffer);
          }

          const hasWindowOn = (dir: 'N' | 'S' | 'E' | 'W') =>
            room.windows?.some((w) => w.wall === dir) ?? false;

          const buildWall = (w: number, d: number, px: number, pz: number, isGlazed: boolean) => {
            const wallMesh = new THREE.Mesh(
              new THREE.BoxGeometry(w, wallH, d),
              isGlazed ? glassMat : primaryMat
            );
            wallMesh.position.set(px, wallH / 2 + 0.32, pz);
            wallMesh.castShadow = !isSoftwareGl && !isGlazed;
            wallMesh.receiveShadow = true;
            if (isGlazed) wallMesh.renderOrder = 2;
            lvlGroup.add(wallMesh);

            if (isGlazed && !isWire) {
              const span = Math.max(w, d);
              const mullionCount = Math.max(2, Math.floor(span / 2.5));
              for (let m = 0; m <= mullionCount; m++) {
                const t = -span / 2 + (span * m) / mullionCount;
                const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, wallH, 0.14), trimMat);
                if (w >= d) mul.position.set(px + t, wallH / 2 + 0.32, pz);
                else mul.position.set(px, wallH / 2 + 0.32, pz + t);
                lvlGroup.add(mul);
              }
              // Horizontal mid-transom bar
              const transom = new THREE.Mesh(
                new THREE.BoxGeometry(w >= d ? span : 0.12, 0.07, w >= d ? 0.12 : span),
                accentBronzeMat
              );
              transom.position.set(px, wallH * 0.72 + 0.32, pz);
              lvlGroup.add(transom);
            }
          };

          buildWall(room.width, 0.22, rx, room.y + 0.11, hasWindowOn('N'));
          buildWall(room.width, 0.22, rx, room.y + room.depth - 0.11, hasWindowOn('S'));
          buildWall(0.22, room.depth, room.x + room.width - 0.11, rz, hasWindowOn('E'));
          buildWall(0.22, room.depth, room.x + 0.11, rz, hasWindowOn('W'));
        });

        // Roof cap on top-most level
        if (lvlIdx === proj.levels.length - 1) {
          const roofY = lvl.floorHeight + 0.32;
          if (proj.roofType === 'gable_nordic') {
            const roofShape = new THREE.Shape();
            roofShape.moveTo(-slabW / 2 - 1.2, 0);
            roofShape.lineTo(0, 3.2);
            roofShape.lineTo(slabW / 2 + 1.2, 0);
            roofShape.lineTo(slabW / 2 + 1.2, -0.32);
            roofShape.lineTo(0, 2.85);
            roofShape.lineTo(-slabW / 2 - 1.2, -0.32);
            roofShape.closePath();

            const extrude = new THREE.ExtrudeGeometry(roofShape, {
              depth: slabD + 1.6,
              bevelEnabled: true,
              bevelThickness: 0.06,
              bevelSize: 0.06,
            });
            extrude.translate(0, 0, -(slabD + 1.6) / 2);
            const roofMesh = new THREE.Mesh(extrude, makeMaterialFor('timber', preset));
            roofMesh.position.set(centerX, roofY, centerZ);
            roofMesh.castShadow = !isSoftwareGl;
            lvlGroup.add(roofMesh);

            const ridge = new THREE.Mesh(
              new THREE.BoxGeometry(0.28, 0.34, slabD + 1.8),
              trimMat
            );
            ridge.position.set(centerX, roofY + 3.15, centerZ);
            lvlGroup.add(ridge);
          } else if (proj.roofType === 'parametric_shell') {
            const archCount = 7;
            for (let i = 0; i < archCount; i++) {
              const zPos = minZ + (slabD * i) / (archCount - 1) - overhang * 0.5;
              const ribGeo = new THREE.TorusGeometry(slabW * 0.48, 0.24, 10, 32, Math.PI);
              const rib = new THREE.Mesh(ribGeo, primaryMat);
              rib.position.set(centerX, roofY - 0.55, zPos);
              rib.castShadow = !isSoftwareGl;
              lvlGroup.add(rib);
            }
            const capSlab = new THREE.Mesh(new THREE.BoxGeometry(slabW + 1.4, 0.35, slabD + 1.4), primaryMat);
            capSlab.position.set(centerX, roofY + 0.2, centerZ);
            lvlGroup.add(capSlab);
          } else if (proj.roofType === 'stepped_podium') {
            const roofSlab = new THREE.Mesh(
              new THREE.BoxGeometry(slabW + 1.1, 0.36, slabD + 1.1),
              primaryMat
            );
            roofSlab.position.set(centerX, roofY + 0.18, centerZ);
            roofSlab.castShadow = !isSoftwareGl;
            roofSlab.receiveShadow = true;
            lvlGroup.add(roofSlab);

            const crownBox = new THREE.Mesh(
              new THREE.BoxGeometry(slabW * 0.62, 1.85, slabD * 0.62),
              glassMat
            );
            crownBox.position.set(centerX, roofY + 1.1, centerZ);
            lvlGroup.add(crownBox);

            const crownCap = new THREE.Mesh(
              new THREE.BoxGeometry(slabW * 0.68, 0.28, slabD * 0.68),
              accentBronzeMat
            );
            crownCap.position.set(centerX, roofY + 2.08, centerZ);
            lvlGroup.add(crownCap);

            const finCount = 6;
            for (let f = 0; f < finCount; f++) {
              const fx = centerX - slabW * 0.28 + (slabW * 0.56 * f) / (finCount - 1);
              const fin = new THREE.Mesh(
                new THREE.BoxGeometry(0.12, 2.2, slabD * 0.66),
                accentBronzeMat
              );
              fin.position.set(fx, roofY + 1.25, centerZ);
              lvlGroup.add(fin);
            }
          } else if (proj.roofType === 'courtyard_atrium') {
            const atriumHoleW = Math.max(4, slabW * 0.36);
            const atriumHoleD = Math.max(3.5, slabD * 0.36);
            const outerShape = new THREE.Shape();
            outerShape.moveTo(-(slabW + 1.2) / 2, -(slabD + 1.2) / 2);
            outerShape.lineTo((slabW + 1.2) / 2, -(slabD + 1.2) / 2);
            outerShape.lineTo((slabW + 1.2) / 2, (slabD + 1.2) / 2);
            outerShape.lineTo(-(slabW + 1.2) / 2, (slabD + 1.2) / 2);
            outerShape.closePath();

            const holePath = new THREE.Path();
            holePath.moveTo(-atriumHoleW / 2, -atriumHoleD / 2);
            holePath.lineTo(atriumHoleW / 2, -atriumHoleD / 2);
            holePath.lineTo(atriumHoleW / 2, atriumHoleD / 2);
            holePath.lineTo(-atriumHoleW / 2, atriumHoleD / 2);
            holePath.closePath();
            outerShape.holes.push(holePath);

            const atriumRoofGeo = new THREE.ExtrudeGeometry(outerShape, {
              depth: 0.36,
              bevelEnabled: true,
              bevelThickness: 0.04,
              bevelSize: 0.04,
              bevelSegments: 2,
            });
            atriumRoofGeo.rotateX(Math.PI / 2);
            const atriumRoof = new THREE.Mesh(atriumRoofGeo, primaryMat);
            atriumRoof.position.set(centerX, roofY + 0.36, centerZ);
            atriumRoof.castShadow = !isSoftwareGl;
            atriumRoof.receiveShadow = true;
            lvlGroup.add(atriumRoof);

            const skylightRim = new THREE.Mesh(
              new THREE.BoxGeometry(atriumHoleW + 0.3, 0.22, atriumHoleD + 0.3),
              accentBronzeMat
            );
            skylightRim.position.set(centerX, roofY + 0.45, centerZ);
            lvlGroup.add(skylightRim);
          } else {
            const roofSlab = new THREE.Mesh(
              new THREE.BoxGeometry(slabW + 1.4, 0.38, slabD + 1.4),
              primaryMat
            );
            roofSlab.position.set(centerX, roofY + 0.19, centerZ);
            roofSlab.castShadow = !isSoftwareGl;
            roofSlab.receiveShadow = true;
            lvlGroup.add(roofSlab);

            const parapet = new THREE.Mesh(
              new THREE.BoxGeometry(slabW + 1.5, 0.24, slabD + 1.5),
              trimMat
            );
            parapet.position.set(centerX, roofY + 0.32, centerZ);
            lvlGroup.add(parapet);
          }
        }

        buildingGroup.add(lvlGroup);
        levelGroups.push({ group: lvlGroup, baseY, levelIndex: lvlIdx });
      });

      // Architectural site & sculptural features
      proj.features.forEach((feat) => {
        if (feat.type === 'pool' || feat.type === 'courtyard_water') {
          const basin = new THREE.Mesh(
            new THREE.BoxGeometry(feat.width + 0.7, feat.height, feat.depth + 0.7),
            trimMat
          );
          basin.position.set(feat.x, feat.y, feat.z);
          buildingGroup.add(basin);

          const coping = new THREE.Mesh(
            new THREE.BoxGeometry(feat.width + 0.9, 0.08, feat.depth + 0.9),
            primaryMat
          );
          coping.position.set(feat.x, feat.y + feat.height / 2 + 0.02, feat.z);
          buildingGroup.add(coping);

          const waterGeo = new THREE.PlaneGeometry(feat.width, feat.depth);
          waterGeo.rotateX(-Math.PI / 2);
          const water = new THREE.Mesh(
            waterGeo,
            new THREE.MeshPhysicalMaterial({
              color: isClay ? 0x94a3b8 : 0x0284c7,
              roughness: 0.05,
              metalness: 0.18,
              clearcoat: 1.0,
              clearcoatRoughness: 0.04,
            })
          );
          water.position.set(feat.x, feat.y + feat.height / 2 + 0.05, feat.z);
          water.receiveShadow = true;
          buildingGroup.add(water);

          if (feat.type === 'courtyard_water') {
            for (let s = -2; s <= 2; s++) {
              const stone = new THREE.Mesh(
                new THREE.BoxGeometry(1.45, 0.12, 0.85),
                makeMaterialFor('concrete', preset)
              );
              stone.position.set(
                feat.x + (s % 2 === 0 ? -0.35 : 0.35),
                feat.y + feat.height / 2 + 0.08,
                feat.z + s * 1.8
              );
              stone.receiveShadow = true;
              buildingGroup.add(stone);
            }
          }
        } else if (feat.type === 'pergola') {
          const finCount = Math.max(7, Math.floor(feat.width / 0.75));
          const finGeo = new THREE.BoxGeometry(0.11, feat.height, feat.depth);
          const finMat = makeMaterialFor(feat.material, preset);
          for (let i = 0; i < finCount; i++) {
            const fx = feat.x - feat.width / 2 + (feat.width * i) / (finCount - 1);
            const fin = new THREE.Mesh(finGeo, finMat);
            fin.position.set(fx, feat.y, feat.z);
            fin.castShadow = !isSoftwareGl;
            buildingGroup.add(fin);
          }
        } else if (feat.type === 'skylight') {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(feat.width / 2, 0.16, 12, 32),
            accentBronzeMat
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(feat.x, feat.y + 0.1, feat.z);
          const dome = new THREE.Mesh(
            new THREE.CylinderGeometry(feat.width / 2 - 0.1, feat.width / 2 - 0.1, feat.height, 24),
            glassMat
          );
          dome.position.set(feat.x, feat.y, feat.z);
          buildingGroup.add(ring, dome);
        } else {
          const core = new THREE.Mesh(
            new THREE.BoxGeometry(feat.width, feat.height, feat.depth),
            makeMaterialFor(feat.material, preset)
          );
          core.position.set(feat.x, feat.y, feat.z);
          core.castShadow = !isSoftwareGl;
          buildingGroup.add(core);
        }
      });

      const maxElev = proj.levels.length > 0
        ? proj.levels[proj.levels.length - 1].elevation + proj.levels[proj.levels.length - 1].floorHeight * 0.55
        : 5.5;
      interiorLights[0].position.set(-4, 2.6, 0);
      interiorLights[1].position.set(4.5, Math.max(4.8, maxElev), -1.5);

      if (engineRef.current) {
        engineRef.current.levelGroups = levelGroups;
      }

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      requestRender();
    }

    function applyLighting(preset: LightingPreset, hour: number) {
      const cfg = LIGHTING_PRESETS[preset];
      scene.background = new THREE.Color(cfg.sky);
      scene.fog = new THREE.FogExp2(cfg.sky, cfg.fogDensity);

      // Map sun hour (6..20) to physical sun elevation & azimuth arc
      const norm = THREE.MathUtils.clamp((hour - 6) / 14, 0, 1);
      const angle = norm * Math.PI;
      const radius = 34;
      sunLight.position.set(
        Math.cos(angle) * radius,
        Math.max(4, Math.sin(angle) * 32),
        18 + Math.sin(angle * 0.5) * 10
      );

      sunLight.color.setHex(cfg.sunColor);
      sunLight.intensity = cfg.sunIntensity;
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      interiorLights.forEach((l) => {
        l.intensity = cfg.interiorIntensity;
      });
      renderer.toneMappingExposure = cfg.exposure;
      requestRender();
    }

    engineRef.current = {
      renderer,
      scene,
      camera,
      controls,
      buildingGroup,
      levelGroups: [],
      sunLight,
      hemiLight,
      interiorLights,
      requestRender,
      cameraAnim,
      explodeTarget: 0,
      explodeCurrent: 0,
      applyLighting,
      rebuildModel,
    };

    applyLighting(lightingRef.current, sunHourRef.current);
    rebuildModel(project, lightingRef.current, matOverrideRef.current);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      disposeGroup(buildingGroup);
      Object.values(textures).forEach((t) => {
        t.colorMap.dispose();
        t.bumpMap.dispose();
      });
      contactShadowTex.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.applyLighting(lighting, sunHour);
    eng.rebuildModel(project, lighting, materialOverride);
  }, [project, lighting, materialOverride]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.applyLighting(lighting, sunHour);
  }, [sunHour]);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.explodeTarget = explodeFactor;
    eng.requestRender();
  }, [explodeFactor]);

  const handleCameraSelect = (preset: CameraPreset) => {
    setCameraPreset(preset);
    const eng = engineRef.current;
    if (!eng) return;
    const targetCfg = CAMERA_PRESETS[preset];
    const heightScale = Math.max(1, 0.85 + project.levels.length * 0.14);
    const midY = Math.max(2.2, project.levels.length * 1.45);
    _targetPos.set(
      targetCfg.pos[0] * (preset === 'plan' ? 1 : heightScale),
      targetCfg.pos[1] * heightScale,
      targetCfg.pos[2] * (preset === 'plan' ? 1 : heightScale)
    );
    _targetLook.set(targetCfg.target[0], preset === 'plan' ? 0 : midY, targetCfg.target[2]);
    eng.cameraAnim.pos.copy(_targetPos);
    eng.cameraAnim.target.copy(_targetLook);
    eng.cameraAnim.active = true;
    eng.requestRender();
  };

  const handleCaptureRender = () => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.renderer.render(eng.scene, eng.camera);
    const dataUrl = eng.renderer.domElement.toDataURL('image/png');
    if (onCaptureSnapshot) {
      onCaptureSnapshot(dataUrl);
    }
    const link = document.createElement('a');
    link.download = `${project.title.toLowerCase().replace(/\s+/g, '-')}-3d-render.png`;
    link.href = dataUrl;
    link.click();
    setSnapshotNotice('3D PBR Snapshot Saved');
    window.setTimeout(() => setSnapshotNotice(null), 2400);
  };

  const formatHour = (h: number) => {
    const hrs = Math.floor(h);
    const mins = Math.round((h - hrs) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  return (
    <div className="relative w-full h-[540px] sm:h-[620px] lg:h-[calc(100vh-14.5rem)] lg:min-h-[580px] rounded-2xl overflow-hidden border border-slate-300/80 dark:border-slate-800 bg-slate-950 shadow-sm select-none">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

      {webglLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-white p-6 text-center">
          <p className="text-sm font-medium">WebGL rendering context paused. Restoring architectural viewport...</p>
        </div>
      )}

      {/* Compact Top-Left Project HUD */}
      <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none max-w-[72%]">
        <div className="bg-slate-950/88 text-white px-4 py-2.5 rounded-xl border border-white/15 shadow-lg">
          <p className="text-[11px] font-medium text-sky-300 truncate">
            {project.primarySoftware} · {project.levels.length} Levels · {project.totalAreaSqm.toLocaleString()} m²
          </p>
          <p className="text-sm font-semibold truncate">{project.title}</p>
        </div>
      </div>

      {/* Top-Right Capture Snapshot CTA */}
      <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-2">
        {snapshotNotice && (
          <button
            type="button"
            onClick={() => onOpenGallery?.()}
            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow cursor-pointer"
          >
            {snapshotNotice} · View Gallery &rarr;
          </button>
        )}
        <button
          type="button"
          onClick={handleCaptureRender}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4" />
          <span>Capture 3D Render</span>
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (solid/rgba only, zero backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(980px,95%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1 px-3.5 py-1 rounded-t-lg bg-slate-950/90 text-slate-200 hover:text-white text-[11px] font-medium border border-b-0 border-white/15 inline-flex items-center gap-1.5 cursor-pointer"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Studio Dock' : 'Hide Controls'}</span>
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl bg-slate-950/92 border border-white/15 p-3 text-white space-y-2.5 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
              {/* Atmosphere & Lighting Presets */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
                <Sun className="w-4 h-4 text-amber-400 shrink-0 mr-1" />
                {(Object.keys(LIGHTING_PRESETS) as LightingPreset[]).map((key) => {
                  const cfg = LIGHTING_PRESETS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setLighting(key)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        lighting === key
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: cfg.dot }}
                      />
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Camera Angles */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
                <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0 mr-0.5" />
                {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleCameraSelect(key)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      cameraPreset === key
                        ? 'bg-white text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-white/10">
              {/* Material Finish Swatches */}
              <div className="flex items-center gap-2 overflow-x-auto">
                <Palette className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="text-[11px] text-slate-300 whitespace-nowrap">Facade:</span>
                {MATERIAL_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setMaterialOverride(sw.id)}
                    title={sw.label}
                    className={`min-h-[30px] px-2 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                      materialOverride === sw.id
                        ? 'border-amber-400 bg-white/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm border border-white/20 shrink-0"
                      style={{ background: sw.color }}
                    />
                    <span>{sw.label}</span>
                  </button>
                ))}
              </div>

              {/* Sun Time & Exploded Floor Sliders */}
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <div className="flex items-center gap-2">
                  <label htmlFor="sun-hour" className="text-[11px] text-slate-300 whitespace-nowrap">
                    Sun
                  </label>
                  <input
                    id="sun-hour"
                    type="range"
                    min={6.5}
                    max={19.5}
                    step={0.25}
                    value={sunHour}
                    onChange={(e) => setSunHour(Number(e.target.value))}
                    className="w-20 accent-amber-400 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-amber-300 w-10">
                    {formatHour(sunHour)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <label htmlFor="explode-floors" className="text-[11px] text-slate-300 whitespace-nowrap">
                    Explode
                  </label>
                  <input
                    id="explode-floors"
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={explodeFactor}
                    onChange={(e) => setExplodeFactor(Number(e.target.value))}
                    className="w-20 accent-sky-400 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-sky-300 w-8 text-right">
                    {Math.round(explodeFactor * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
