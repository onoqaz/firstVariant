import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  TEST_POINTS,
  type CameraPreset,
  type CarHardwareState,
  type CircuitSolution,
  type ComponentId,
  type FuseId,
  type RelayId,
  type TestPointId,
  type ToolMode,
} from './circuitEngine';

interface CarScene3DProps {
  hwState: CarHardwareState;
  solution: CircuitSolution;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  toolMode: ToolMode;
  redProbe: TestPointId;
  blackProbe: TestPointId;
  selectedComponent: ComponentId | null;
  onSelectComponent: (id: ComponentId) => void;
  onPlaceProbe: (which: 'red' | 'black', tp: TestPointId) => void;
  onHoverChange: (label: string | null) => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [3.4, 2.15, 3.3], target: [0.0, 0.55, 0.35] },
  engine: { pos: [0.15, 2.05, 2.55], target: [0.0, 0.58, 1.30] },
  fusebox: { pos: [1.32, 1.28, 1.38], target: [0.58, 0.65, 1.03] },
  battery: { pos: [1.45, 1.25, 2.25], target: [0.55, 0.52, 1.56] },
  fan: { pos: [-0.85, 1.15, 2.75], target: [-0.08, 0.56, 1.82] },
  cabin: { pos: [2.45, 1.75, -0.35], target: [0.15, 0.48, -0.35] },
};

const TEST_POINT_COORDS: Record<TestPointId, [number, number, number]> = {
  TP_BAT_POS: [0.50, 0.72, 1.66],
  TP_BAT_NEG: [0.66, 0.72, 1.66],
  TP_CHASSIS_GND: [0.66, 0.43, 1.82],
  TP_ENGINE_GND: [0.40, 0.49, 1.40],
  TP_ALT_BPLUS: [-0.36, 0.67, 1.53],
  TP_STARTER_30: [0.34, 0.45, 1.06],
  TP_F1_IN: [0.66, 0.71, 0.90],
  TP_F1_OUT: [0.58, 0.71, 0.90],
  TP_F2_IN: [0.66, 0.71, 0.98],
  TP_F2_OUT: [0.58, 0.71, 0.98],
  TP_F3_IN: [0.66, 0.71, 1.06],
  TP_F3_OUT: [0.58, 0.71, 1.06],
  TP_F4_IN: [0.66, 0.71, 1.14],
  TP_F4_OUT: [0.58, 0.71, 1.14],
  TP_K1_30: [0.49, 0.73, 0.94],
  TP_K1_87: [0.44, 0.73, 0.94],
  TP_K2_30: [0.49, 0.73, 1.10],
  TP_K2_87: [0.44, 0.73, 1.10],
  TP_ECU_PWR: [-0.46, 0.76, 0.80],
  TP_FAN_IN: [-0.31, 0.64, 1.76],
  TP_FAN_MOTOR: [-0.25, 0.62, 1.84],
  TP_FUEL_PWR: [0.05, 0.49, -1.25],
  TP_BCM_PWR: [0.48, 0.59, 0.25],
};

const COMPONENT_LABELS: Record<ComponentId, string> = {
  BATTERY: 'Аккумулятор 12 В (AGM)',
  GND_CHASSIS: 'Масса на кузов (G100)',
  GND_ENGINE: 'Косичка массы ДВС (G102)',
  FUSEBOX: 'Монтажный блок предохранителей и реле',
  F1_MAIN: 'Предохранитель F1 MAIN (30A)',
  F2_FAN: 'Предохранитель F2 FAN (30A)',
  F3_FUEL: 'Предохранитель F3 FUEL (15A)',
  F4_BCM: 'Предохранитель F4 BCM (15A)',
  K1_EFI: 'Главное реле K1 EFI',
  K2_FAN: 'Реле вентилятора K2 FAN',
  STARTER: 'Стартер двигателя',
  ALTERNATOR: 'Генератор (14.3 В)',
  ECU: 'Блок управления двигателем (ЭБУ)',
  FAN: 'Электровентилятор радиатора',
  FAN_CONN: 'Разъём вентилятора радиатора',
  FUEL_PUMP: 'Модуль бензонасоса (в баке)',
  BCM: 'Салонный блок BCM (и доп. проводка)',
  ENGINE: 'Блок двигателя 4-цил. + катушки',
};

function createProbeMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.06, 12), tipMat);
  tip.rotation.x = Math.PI;
  tip.position.y = 0.03;
  g.add(tip);

  const gripMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.4,
    emissive: colorHex,
    emissiveIntensity: 0.2,
  });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.14, 14), gripMat);
  handle.position.y = 0.13;
  g.add(handle);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.015, 14), gripMat);
  collar.position.y = 0.068;
  g.add(collar);

  g.rotation.z = -0.22;
  return g;
}

export const CarScene3D: React.FC<CarScene3DProps> = ({
  hwState,
  solution,
  cameraPreset,
  cameraTrigger,
  toolMode,
  redProbe,
  blackProbe,
  selectedComponent,
  onSelectComponent,
  onPlaceProbe,
  onHoverChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const latestRef = useRef({
    hwState,
    solution,
    toolMode,
    redProbe,
    blackProbe,
    selectedComponent,
    onSelectComponent,
    onPlaceProbe,
    onHoverChange,
  });
  latestRef.current = {
    hwState,
    solution,
    toolMode,
    redProbe,
    blackProbe,
    selectedComponent,
    onSelectComponent,
    onPlaceProbe,
    onHoverChange,
  };

  const cameraAnimRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...CAMERA_PRESETS[cameraPreset].pos),
    targetLook: new THREE.Vector3(...CAMERA_PRESETS[cameraPreset].target),
  });

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    cameraAnimRef.current = {
      active: true,
      targetPos: new THREE.Vector3(...preset.pos),
      targetLook: new THREE.Vector3(...preset.target),
    };
  }, [cameraPreset, cameraTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.Fog(0x0b1120, 9, 20);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 50);
    const initCam = CAMERA_PRESETS[cameraPreset];
    camera.position.set(...initCam.pos);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(...initCam.target);
    controls.minDistance = 0.55;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;

    controls.addEventListener('start', () => {
      cameraAnimRef.current.active = false;
    });

    // Studio Garage Lighting
    scene.add(new THREE.AmbientLight(0xcbd5e1, 0.7));
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-4.5, 3.0, -3.5);
    scene.add(rimLight);

    // Workshop floor & grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(14, 28, 0x334155, 0x1e293b);
    grid.position.y = 0.002;
    scene.add(grid);

    // Bay lift / platform outline under car
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.02, 4.7),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    pad.position.y = 0.01;
    pad.receiveShadow = true;
    scene.add(pad);

    const interactiveObjects: THREE.Object3D[] = [];
    const thermalEntries: {
      compId: ComponentId;
      mat: THREE.MeshStandardMaterial;
      origColor: number;
      origEmissive: number;
      origEmissiveInt: number;
    }[] = [];

    const registerInteractive = (obj: THREE.Object3D, componentId: ComponentId) => {
      obj.traverse((child) => {
        child.userData.componentId = componentId;
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial) {
            thermalEntries.push({
              compId: componentId,
              mat,
              origColor: mat.color.getHex(),
              origEmissive: mat.emissive.getHex(),
              origEmissiveInt: mat.emissiveIntensity,
            });
          }
        }
      });
      interactiveObjects.push(obj);
    };

    // ---- CAR BODY & CHASSIS ----
    const carGroup = new THREE.Group();
    scene.add(carGroup);

    const bodyMeshes: THREE.Mesh[] = [];
    const wireOverlayMeshes: THREE.LineSegments[] = [];

    const makeBodyMaterial = (color: number, opacitySolid = 0.92) =>
      new THREE.MeshStandardMaterial({
        color,
        metalness: 0.55,
        roughness: 0.3,
        transparent: true,
        opacity: opacitySolid,
      });

    const bodyPaintMat = makeBodyMaterial(0x1d4ed8, 0.92);
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.35,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

    const addBodyShellPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot: [number, number, number] = [0, 0, 0],
      isHoodPart = false
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.castShadow = true;
      m.receiveShadow = true;
      if (!isHoodPart) carGroup.add(m);
      bodyMeshes.push(m);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.15 })
      );
      m.add(edges);
      wireOverlayMeshes.push(edges);
      return m;
    };

    // Left / right side skirts, fenders, rear quarter, trunk, roof, bumpers
    addBodyShellPart(new THREE.BoxGeometry(1.76, 0.18, 0.32), darkTrimMat, [0, 0.36, 2.08]); // front bumper
    addBodyShellPart(new THREE.BoxGeometry(1.76, 0.24, 0.34), darkTrimMat, [0, 0.42, -2.06]); // rear bumper
    addBodyShellPart(new THREE.BoxGeometry(0.18, 0.42, 1.48), bodyPaintMat, [-0.82, 0.58, 1.32]); // left fender
    addBodyShellPart(new THREE.BoxGeometry(0.18, 0.42, 1.48), bodyPaintMat, [0.82, 0.58, 1.32]); // right fender
    addBodyShellPart(new THREE.BoxGeometry(0.14, 0.46, 2.55), bodyPaintMat, [-0.84, 0.56, -0.68]); // left doors/quarter
    addBodyShellPart(new THREE.BoxGeometry(0.14, 0.46, 2.55), bodyPaintMat, [0.84, 0.56, -0.68]); // right doors/quarter
    addBodyShellPart(new THREE.BoxGeometry(1.64, 0.34, 0.92), bodyPaintMat, [0, 0.68, -1.55]); // trunk deck
    addBodyShellPart(new THREE.BoxGeometry(1.48, 0.08, 1.32), bodyPaintMat, [0, 1.24, -0.34]); // roof
    addBodyShellPart(new THREE.BoxGeometry(1.46, 0.44, 0.06), glassMat, [0, 1.03, 0.42], [-0.82, 0, 0]); // windshield
    addBodyShellPart(new THREE.BoxGeometry(1.44, 0.42, 0.06), glassMat, [0, 1.04, -1.08], [0.88, 0, 0]); // rear glass

    // Chassis floor pan & longitudinal frame rails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.65 });
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 3.9), railMat);
    leftRail.position.set(0.62, 0.31, 0);
    carGroup.add(leftRail);
    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 3.9), railMat);
    rightRail.position.set(-0.62, 0.31, 0);
    carGroup.add(rightRail);

    // 4 Wheels
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
    const wheelCoords: [number, number, number][] = [
      [0.86, 0.34, 1.35],
      [-0.86, 0.34, 1.35],
      [0.86, 0.34, -1.35],
      [-0.86, 0.34, -1.35],
    ];
    wheelCoords.forEach(([wx, wy, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 24), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.23, 16), rimMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      carGroup.add(wg);
    });

    // Headlights
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xfef08a,
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    [-0.64, 0.64].forEach((hx) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.08), headlightMat);
      lamp.position.set(hx, 0.62, 2.09);
      carGroup.add(lamp);
    });

    // Animated Hood
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 0.82, 0.62);
    carGroup.add(hoodGroup);
    const hoodMesh = addBodyShellPart(new THREE.BoxGeometry(1.46, 0.05, 1.44), bodyPaintMat, [0, 0.0, 0.72], [0.06, 0, 0], true);
    hoodGroup.add(hoodMesh);

    // ---- UNDER-HOOD & INTERNAL ELECTRICAL COMPONENTS ----

    // 1. Engine Block + Coils + Pulley (ENGINE)
    const engineGroup = new THREE.Group();
    engineGroup.position.set(0, 0.56, 1.28);
    carGroup.add(engineGroup);

    const blockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.34, 0.66),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.45 })
    );
    blockMesh.castShadow = true;
    engineGroup.add(blockMesh);

    const valveCover = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.1, 0.58),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
    );
    valveCover.position.y = 0.21;
    engineGroup.add(valveCover);

    const coilMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 4; i++) {
      const cMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0xf97316,
        emissiveIntensity: 0,
      });
      coilMats.push(cMat);
      const coil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), cMat);
      coil.position.set(0, 0.28, -0.18 + i * 0.12);
      engineGroup.add(coil);
    }

    const crankPulley = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.05, 20),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
    );
    crankPulley.rotation.x = Math.PI / 2;
    crankPulley.position.set(0, -0.05, 0.36);
    engineGroup.add(crankPulley);
    // Belt indicator spokes on pulley
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.025, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    crankPulley.add(spoke);
    registerInteractive(engineGroup, 'ENGINE');

    // 2. Radiator + Fan + Fan Connector (FAN, FAN_CONN)
    const radiatorCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.44, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 })
    );
    radiatorCore.position.set(0, 0.54, 1.90);
    carGroup.add(radiatorCore);

    const fanGroup = new THREE.Group();
    fanGroup.position.set(-0.08, 0.54, 1.82);
    carGroup.add(fanGroup);

    const fanShroud = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.025, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
    );
    fanGroup.add(fanShroud);

    const fanHub = new THREE.Group();
    fanGroup.add(fanHub);
    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    hubCap.rotation.x = Math.PI / 2;
    fanHub.add(hubCap);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.14, 0.015),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
      );
      const angle = (b / 6) * Math.PI * 2;
      blade.position.set(Math.cos(angle) * 0.1, Math.sin(angle) * 0.1, 0);
      blade.rotation.z = angle + Math.PI / 2;
      blade.rotation.y = 0.35;
      fanHub.add(blade);
    }
    registerInteractive(fanGroup, 'FAN');

    const fanConnGroup = new THREE.Group();
    fanConnGroup.position.set(-0.30, 0.63, 1.79);
    carGroup.add(fanConnGroup);
    const fanConnMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const fanConnBox = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.07), fanConnMat);
    fanConnGroup.add(fanConnBox);
    const fanOxideMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.025, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 })
    );
    fanOxideMesh.position.y = 0.02;
    fanConnGroup.add(fanOxideMesh);
    registerInteractive(fanConnGroup, 'FAN_CONN');

    // 3. Alternator (ALTERNATOR)
    const altGroup = new THREE.Group();
    altGroup.position.set(-0.36, 0.62, 1.54);
    carGroup.add(altGroup);
    const altBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.15, 18),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 })
    );
    altBody.rotation.x = Math.PI / 2;
    altGroup.add(altBody);
    const altPulley = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 })
    );
    altPulley.rotation.x = Math.PI / 2;
    altPulley.position.z = 0.1;
    const altSpoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.018, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b })
    );
    altPulley.add(altSpoke);
    altGroup.add(altPulley);
    registerInteractive(altGroup, 'ALTERNATOR');

    // 4. Starter (STARTER)
    const starterGroup = new THREE.Group();
    starterGroup.position.set(0.32, 0.43, 1.06);
    carGroup.add(starterGroup);
    const starterMotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 })
    );
    starterMotor.rotation.x = Math.PI / 2;
    starterGroup.add(starterMotor);
    const solenoid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 })
    );
    solenoid.rotation.x = Math.PI / 2;
    solenoid.position.set(0.05, 0.05, 0.01);
    starterGroup.add(solenoid);
    registerInteractive(starterGroup, 'STARTER');

    // 5. Battery + Negative Clamp (BATTERY)
    const batGroup = new THREE.Group();
    batGroup.position.set(0.58, 0.56, 1.56);
    carGroup.add(batGroup);
    const batCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.22, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    batCase.castShadow = true;
    batGroup.add(batCase);
    const batTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.27, 0.03, 0.23),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
    );
    batTop.position.y = 0.12;
    batGroup.add(batTop);
    const posPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.018, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5 })
    );
    posPost.position.set(-0.08, 0.15, 0.08);
    batGroup.add(posPost);
    const negPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.018, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 })
    );
    negPost.position.set(0.08, 0.15, 0.08);
    batGroup.add(negPost);
    const negClamp = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.008, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85 })
    );
    negClamp.rotation.x = Math.PI / 2;
    negClamp.position.set(0.08, 0.155, 0.08);
    batGroup.add(negClamp);
    registerInteractive(batGroup, 'BATTERY');

    // 6. Ground Points (GND_CHASSIS, GND_ENGINE)
    const gndChassisMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.35 });
    const gndChassisGroup = new THREE.Group();
    gndChassisGroup.position.set(0.66, 0.40, 1.82);
    gndChassisGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), gndChassisMat));
    carGroup.add(gndChassisGroup);
    registerInteractive(gndChassisGroup, 'GND_CHASSIS');

    const gndEngineMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.35 });
    const gndEngineGroup = new THREE.Group();
    gndEngineGroup.position.set(0.42, 0.45, 1.40);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.04), gndEngineMat);
    gndEngineGroup.add(strap);
    carGroup.add(gndEngineGroup);
    registerInteractive(gndEngineGroup, 'GND_ENGINE');

    // 7. Fuse Box + Fuses + Relays (FUSEBOX, F1..F4, K1, K2)
    const fuseBoxGroup = new THREE.Group();
    fuseBoxGroup.position.set(0.56, 0.62, 1.02);
    carGroup.add(fuseBoxGroup);

    const fuseBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.14, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    fuseBoxGroup.add(fuseBase);
    registerInteractive(fuseBase, 'FUSEBOX');

    const fuseLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.33, 0.03, 0.39),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        transparent: true,
        opacity: 0.85,
        roughness: 0.35,
      })
    );
    fuseLid.position.set(0, 0.09, 0);
    fuseBoxGroup.add(fuseLid);

    const fuseMeshes: Record<FuseId, { group: THREE.Group; mat: THREE.MeshStandardMaterial }> = {} as never;
    const fuseDefs: { id: FuseId; color: number; z: number }[] = [
      { id: 'F1_MAIN', color: 0x22c55e, z: -0.12 },
      { id: 'F2_FAN', color: 0x22c55e, z: -0.04 },
      { id: 'F3_FUEL', color: 0x3b82f6, z: 0.04 },
      { id: 'F4_BCM', color: 0x3b82f6, z: 0.12 },
    ];
    fuseDefs.forEach((f) => {
      const fg = new THREE.Group();
      fg.position.set(0.06, 0.08, f.z);
      const mat = new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.035), mat);
      fg.add(body);
      fuseBoxGroup.add(fg);
      fuseMeshes[f.id] = { group: fg, mat };
      registerInteractive(fg, f.id);
    });

    const relayMeshes: Record<RelayId, { group: THREE.Group; mat: THREE.MeshStandardMaterial }> = {} as never;
    const relayDefs: { id: RelayId; z: number }[] = [
      { id: 'K1_EFI', z: -0.08 },
      { id: 'K2_FAN', z: 0.08 },
    ];
    relayDefs.forEach((r) => {
      const rg = new THREE.Group();
      rg.position.set(-0.08, 0.09, r.z);
      const mat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4 });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.085), mat);
      rg.add(cube);
      fuseBoxGroup.add(rg);
      relayMeshes[r.id] = { group: rg, mat };
      registerInteractive(rg, r.id);
    });

    // 8. ECU (ECU)
    const ecuGroup = new THREE.Group();
    ecuGroup.position.set(-0.50, 0.72, 0.74);
    carGroup.add(ecuGroup);
    const ecuBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.06, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 })
    );
    ecuGroup.add(ecuBox);
    const ecuLedMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x22c55e,
      emissiveIntensity: 0,
    });
    const ecuLed = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), ecuLedMat);
    ecuLed.position.set(0.05, 0.035, 0.07);
    ecuGroup.add(ecuLed);
    registerInteractive(ecuGroup, 'ECU');

    // 9. Cabin BCM & Aftermarket Tracker Fault (BCM)
    const bcmGroup = new THREE.Group();
    bcmGroup.position.set(0.48, 0.50, 0.25);
    carGroup.add(bcmGroup);
    const bcmBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.20, 0.08, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    bcmGroup.add(bcmBox);
    const trackerMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 1.4,
    });
    const trackerBox = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.09), trackerMat);
    trackerBox.position.set(0.02, 0.065, 0.04);
    bcmGroup.add(trackerBox);
    registerInteractive(bcmGroup, 'BCM');

    // 10. Rear Fuel Pump (FUEL_PUMP)
    const pumpGroup = new THREE.Group();
    pumpGroup.position.set(0, 0.40, -1.25);
    carGroup.add(pumpGroup);
    const pumpCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.14, 18),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.45 })
    );
    pumpGroup.add(pumpCyl);
    const pumpLedMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x38bdf8,
      emissiveIntensity: 0,
    });
    const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 24), pumpLedMat);
    pumpRing.rotation.x = Math.PI / 2;
    pumpRing.position.y = 0.07;
    pumpGroup.add(pumpRing);
    registerInteractive(pumpGroup, 'FUEL_PUMP');

    // ---- WIRE HARNESSES & CURRENT PARTICLES ----
    interface WireDef {
      id: string;
      color: number;
      points: [number, number, number][];
      isActive: (s: CircuitSolution, hw: CarHardwareState) => boolean;
      speed: (s: CircuitSolution) => number;
    }

    const WIRE_DEFS: WireDef[] = [
      {
        id: 'bat-to-fusebox',
        color: 0xdc2626,
        points: [
          [0.50, 0.70, 1.66],
          [0.56, 0.68, 1.38],
          [0.64, 0.66, 1.06],
        ],
        isActive: (s) => s.currents.batteryTotalA > 0.08,
        speed: (s) => Math.min(1.8, 0.35 + s.currents.batteryTotalA * 0.04),
      },
      {
        id: 'bat-to-starter',
        color: 0xef4444,
        points: [
          [0.50, 0.68, 1.66],
          [0.44, 0.56, 1.38],
          [0.34, 0.45, 1.08],
        ],
        isActive: (s) => s.currents.starterA > 1,
        speed: () => 2.2,
      },
      {
        id: 'gnd-straps',
        color: 0x475569,
        points: [
          [0.66, 0.70, 1.66],
          [0.66, 0.42, 1.82],
          [0.42, 0.45, 1.40],
        ],
        isActive: (s) => s.currents.batteryTotalA > 0.08,
        speed: (s) => Math.min(1.6, 0.3 + s.currents.batteryTotalA * 0.04),
      },
      {
        id: 'efi-to-ecu',
        color: 0x2563eb,
        points: [
          [0.46, 0.68, 0.94],
          [0.10, 0.66, 0.74],
          [-0.46, 0.74, 0.76],
        ],
        isActive: (s) => s.ecuAlive,
        speed: () => 0.9,
      },
      {
        id: 'fan-harness',
        color: 0x14b8a6,
        points: [
          [0.46, 0.68, 1.10],
          [0.10, 0.64, 1.72],
          [-0.30, 0.63, 1.79],
          [-0.12, 0.56, 1.82],
        ],
        isActive: (s) => s.fanRunning,
        speed: () => 1.3,
      },
      {
        id: 'fuel-harness',
        color: 0xa855f7,
        points: [
          [0.58, 0.64, 1.06],
          [0.52, 0.36, 0.40],
          [0.36, 0.35, -0.60],
          [0.05, 0.42, -1.25],
        ],
        isActive: (s) => s.fuelPumpRunning,
        speed: () => 1.0,
      },
      {
        id: 'bcm-harness',
        color: 0xf59e0b,
        points: [
          [0.58, 0.64, 1.14],
          [0.54, 0.56, 0.68],
          [0.48, 0.52, 0.25],
        ],
        isActive: (s) => s.currents.bcmA > 0.08,
        speed: (s) => (s.currents.bcmA > 0.3 ? 0.85 : 0.45),
      },
    ];

    const wireParticleSystems: {
      def: WireDef;
      curve: THREE.CatmullRomCurve3;
      particles: THREE.Mesh[];
    }[] = [];

    WIRE_DEFS.forEach((def) => {
      const curve = new THREE.CatmullRomCurve3(def.points.map((p) => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.011, 8, false),
        new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.45 })
      );
      carGroup.add(tube);

      const particles: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const pm = new THREE.Mesh(
          new THREE.SphereGeometry(0.018, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        carGroup.add(pm);
        particles.push(pm);
      }
      wireParticleSystems.push({ def, curve, particles });
    });

    // ---- 3D TEST POINTS & MULTIMETER PROBES ----
    const testPointGroup = new THREE.Group();
    scene.add(testPointGroup);
    const tpMeshes: { id: TestPointId; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];

    (Object.keys(TEST_POINT_COORDS) as TestPointId[]).forEach((tpId) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 12), mat);
      mesh.position.set(...TEST_POINT_COORDS[tpId]);
      mesh.userData.testPointId = tpId;
      testPointGroup.add(mesh);
      tpMeshes.push({ id: tpId, mesh, mat });
    });

    const redProbeMesh = createProbeMesh(0xef4444);
    const blackProbeMesh = createProbeMesh(0x334155);
    scene.add(redProbeMesh);
    scene.add(blackProbeMesh);

    // Selection highlight ring
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.19, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.visible = false;
    scene.add(selectRing);

    // ---- RAYCASTING INTERACTION ----
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const getHit = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const { toolMode: mode } = latestRef.current;
      if (mode === 'probe-red' || mode === 'probe-black') {
        const tpHits = raycaster.intersectObjects(
          tpMeshes.map((t) => t.mesh),
          false
        );
        if (tpHits.length > 0) {
          const tpId = tpHits[0].object.userData.testPointId as TestPointId;
          return { kind: 'tp' as const, tpId };
        }
      }

      const compHits = raycaster.intersectObjects(interactiveObjects, true);
      if (compHits.length > 0) {
        const compId = compHits[0].object.userData.componentId as ComponentId | undefined;
        if (compId) return { kind: 'comp' as const, compId };
      }

      // Fallback test point hit even in hand mode
      const tpHits = raycaster.intersectObjects(
        tpMeshes.map((t) => t.mesh),
        false
      );
      if (tpHits.length > 0) {
        const tpId = tpHits[0].object.userData.testPointId as TestPointId;
        return { kind: 'tp' as const, tpId };
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = getHit(e);
      if (!hit) {
        renderer.domElement.style.cursor = 'grab';
        latestRef.current.onHoverChange(null);
      } else if (hit.kind === 'tp') {
        renderer.domElement.style.cursor = 'crosshair';
        latestRef.current.onHoverChange(`Точка замера: ${TEST_POINTS[hit.tpId].label}`);
      } else {
        renderer.domElement.style.cursor = 'pointer';
        latestRef.current.onHoverChange(COMPONENT_LABELS[hit.compId]);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // was an orbit drag
      const hit = getHit(e);
      if (!hit) return;

      const { toolMode: mode, onPlaceProbe: placeProbe, onSelectComponent: selComp } = latestRef.current;
      if (hit.kind === 'tp') {
        placeProbe(mode === 'probe-black' ? 'black' : 'red', hit.tpId);
      } else {
        selComp(hit.compId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ResizeObserver
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 300);
        const h = Math.max(entry.contentRect.height, 300);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    const steamParticles: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const sMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.45 });
      const sm = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), sMat);
      sm.visible = false;
      carGroup.add(sm);
      steamParticles.push({ mesh: sm, mat: sMat, phase: i / 10 });
    }

    // ---- ANIMATION LOOP ----
    let rafId = 0;
    let prevMs = performance.now();
    const startMs = prevMs;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const nowMs = performance.now();
      const dt = Math.min((nowMs - prevMs) / 1000, 0.05);
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;

      const { hwState: hw, solution: sol, toolMode: mode, redProbe: rTp, blackProbe: bTp, selectedComponent: selComp } =
        latestRef.current;

      // Scene background & fog switch for Thermal FLIR camera
      const targetBgHex = hw.thermalMode ? 0x070414 : 0x0b1120;
      if ((scene.background as THREE.Color).getHex() !== targetBgHex) {
        (scene.background as THREE.Color).setHex(targetBgHex);
        (scene.fog as THREE.Fog).color.setHex(targetBgHex);
      }

      // Smooth camera transition
      if (cameraAnimRef.current.active) {
        camera.position.lerp(cameraAnimRef.current.targetPos, 0.1);
        controls.target.lerp(cameraAnimRef.current.targetLook, 0.1);
        if (camera.position.distanceTo(cameraAnimRef.current.targetPos) < 0.02) {
          cameraAnimRef.current.active = false;
        }
      }
      controls.update();

      // Hood & fuse lid smooth angles
      const targetHoodRot = hw.hoodOpen ? -0.92 : 0.0;
      hoodGroup.rotation.x += (targetHoodRot - hoodGroup.rotation.x) * 0.14;

      const targetLidY = hw.fuseLidOpen ? 0.24 : 0.09;
      fuseLid.position.y += (targetLidY - fuseLid.position.y) * 0.16;
      fuseLid.position.x = hw.fuseLidOpen ? -0.18 : 0;

      // X-Ray or Thermal body transparency
      const hideBodyShell = hw.xrayMode || hw.thermalMode;
      bodyMeshes.forEach((m) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        const targetOpacity = hideBodyShell ? 0.12 : mat === glassMat ? 0.35 : 0.92;
        mat.opacity += (targetOpacity - mat.opacity) * 0.15;
        mat.depthWrite = !hideBodyShell;
      });
      wireOverlayMeshes.forEach((e) => {
        (e.material as THREE.LineBasicMaterial).opacity = hw.thermalMode ? 0.35 : hw.xrayMode ? 0.42 : 0.12;
      });

      // Battery negative clamp lift
      negClamp.position.y = hw.batteryNegConnected ? 0.155 : 0.22;

      // Restore static material base colors before per-frame & thermal pass
      if (!hw.thermalMode) {
        thermalEntries.forEach((entry) => {
          entry.mat.color.setHex(entry.origColor);
          entry.mat.emissive.setHex(entry.origEmissive);
          entry.mat.emissiveIntensity = entry.origEmissiveInt;
        });
      }

      // Ground oxidation colors
      gndChassisMat.color.setHex(hw.chassisGroundOxidized ? 0x84cc16 : 0xd97706);
      gndEngineMat.color.setHex(hw.engineGroundOxidized ? 0x84cc16 : 0xd97706);

      // Fan connector oxidation & state
      fanOxideMesh.visible = hw.connectors.FAN.oxidized;
      fanConnGroup.position.x = hw.connectors.FAN.connected ? -0.30 : -0.38;

      // Fuses & relays visuals (hide blown appearance while inserted so user must pull or probe!)
      (Object.keys(fuseMeshes) as FuseId[]).forEach((fid) => {
        const fm = fuseMeshes[fid];
        const fState = hw.fuses[fid];
        fm.group.position.y = fState.inserted ? 0.08 : 0.16;
        const revealBlown = fState.blown && !fState.inserted;
        fm.mat.color.setHex(revealBlown ? 0x78350f : fid === 'F1_MAIN' || fid === 'F2_FAN' ? 0x22c55e : 0x3b82f6);
        fm.mat.emissive.setHex(revealBlown ? 0xef4444 : 0x000000);
        fm.mat.emissiveIntensity = revealBlown ? 0.3 : 0;
      });

      (Object.keys(relayMeshes) as RelayId[]).forEach((rid) => {
        const rm = relayMeshes[rid];
        const rState = hw.relays[rid];
        rm.group.position.y = rState.inserted ? 0.09 : 0.18;
      });

      // Engine cranking / running rotation & vibration
      const rpm = sol.engineRpm;
      if (rpm > 0) {
        const angularVel = (rpm / 60) * 0.35;
        crankPulley.rotation.z -= angularVel * dt * 10;
        altPulley.rotation.z -= angularVel * dt * 15;
        engineGroup.position.x = Math.sin(elapsed * (rpm > 400 ? 48 : 22)) * (rpm > 400 ? 0.0025 : 0.008);
      } else {
        engineGroup.position.x = 0;
      }

      // Coils glow gently when running
      coilMats.forEach((cm, i) => {
        const pulse = sol.engineRunning ? 0.25 + 0.25 * Math.max(0, Math.sin(elapsed * 22 + i * 1.5)) : 0;
        cm.emissiveIntensity = pulse;
      });

      // Fan rotation & Overheat Steam
      if (sol.fanRunning) {
        fanHub.rotation.z += dt * 16;
      }
      const overheatingSteam = hw.fanTestOn && !sol.fanRunning && sol.ecuAlive;
      steamParticles.forEach((sp) => {
        sp.mesh.visible = overheatingSteam;
        if (overheatingSteam) {
          const p = (elapsed * 0.55 + sp.phase) % 1;
          sp.mesh.position.set(
            -0.08 + Math.sin(elapsed * 2.5 + sp.phase * 6) * 0.14,
            0.76 + p * 0.65,
            1.90 + Math.cos(elapsed * 1.8 + sp.phase * 4) * 0.05
          );
          sp.mesh.scale.setScalar(0.6 + p * 1.4);
          sp.mat.opacity = 0.42 * (1 - p);
        }
      });

      // Headlights dim realistically under voltage drop, ECU LED, Fuel Pump Ring, BCM fault tracker
      const bcmV = Math.max(0, sol.nodeVoltages.TP_BCM_PWR - sol.nodeVoltages.TP_CHASSIS_GND);
      headlightMat.emissiveIntensity = sol.headlightsLit ? Math.max(0.35, Math.min(2.0, (bcmV / 12.6) * 1.9)) : 0;
      ecuLedMat.emissiveIntensity = sol.ecuAlive ? 1.4 : 0;
      ecuGroup.position.x = hw.connectors.ECU.connected ? -0.50 : -0.56;
      pumpLedMat.emissiveIntensity = sol.fuelPumpRunning ? 1.3 : 0;
      trackerBox.visible = hw.bcmAwakeFault;
      trackerMat.emissiveIntensity = hw.bcmAwakeFault ? 0.6 + 0.6 * Math.sin(elapsed * 6) : 0;

      // FLIR Thermal Overlay Pass (recolors every component by I²R dissipation in Watts)
      if (hw.thermalMode) {
        thermalEntries.forEach((entry) => {
          const watts = sol.hotspots[entry.compId] ?? 0;
          if (watts >= 10) {
            entry.mat.color.setHex(0xfef08a);
            entry.mat.emissive.setHex(0xfacc15);
            entry.mat.emissiveIntensity = 0.85;
          } else if (watts >= 3.0) {
            entry.mat.color.setHex(0xf97316);
            entry.mat.emissive.setHex(0xea580c);
            entry.mat.emissiveIntensity = 0.65;
          } else if (watts >= 0.7) {
            entry.mat.color.setHex(0xc026d3);
            entry.mat.emissive.setHex(0xa855f7);
            entry.mat.emissiveIntensity = 0.4;
          } else {
            entry.mat.color.setHex(0x1e1b4b);
            entry.mat.emissive.setHex(0x312e81);
            entry.mat.emissiveIntensity = 0.2;
          }
        });
      }

      // Current flow particles
      wireParticleSystems.forEach(({ def, curve, particles }) => {
        const active = hw.showCurrentFlow && def.isActive(sol, hw);
        const spd = def.speed(sol);
        particles.forEach((p, idx) => {
          p.visible = active;
          if (active) {
            const t = (elapsed * spd + idx / particles.length) % 1;
            curve.getPointAt(t, p.position);
          }
        });
      });

      // Test point highlight & 3D probe placement
      const probeSelecting = mode === 'probe-red' || mode === 'probe-black';
      tpMeshes.forEach(({ id, mesh, mat }) => {
        const isRed = id === rTp;
        const isBlack = id === bTp;
        const scale = isRed || isBlack ? 1.35 : probeSelecting ? 1.25 : 0.85;
        mesh.scale.setScalar(scale);
        if (isRed) mat.color.setHex(0xef4444);
        else if (isBlack) mat.color.setHex(0x94a3b8);
        else mat.color.setHex(probeSelecting ? 0xfacc15 : 0x38bdf8);
      });

      redProbeMesh.position.set(...TEST_POINT_COORDS[rTp]);
      blackProbeMesh.position.set(...TEST_POINT_COORDS[bTp]);
      blackProbeMesh.rotation.z = 0.22;

      // Selection ring
      if (selComp) {
        selectRing.visible = true;
        const compTp = (Object.values(TEST_POINTS).find((t) => t.componentId === selComp)?.id ?? 'TP_BAT_POS') as TestPointId;
        const [tx, ty, tz] = TEST_POINT_COORDS[compTp];
        selectRing.position.set(tx, Math.max(0.05, ty - 0.08), tz);
        selectRing.rotation.z = elapsed * 1.5;
      } else {
        selectRing.visible = false;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full select-none outline-none" />;
};
