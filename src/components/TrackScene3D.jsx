import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function speedToColor(speed, minSpeed = 70, maxSpeed = 355) {
  const t = Math.max(0, Math.min(1, (speed - minSpeed) / (maxSpeed - minSpeed)));
  const color = new THREE.Color();
  if (t < 0.35) {
    color.lerpColors(new THREE.Color('#00b4d8'), new THREE.Color('#00e676'), t / 0.35);
  } else if (t < 0.7) {
    color.lerpColors(new THREE.Color('#00e676'), new THREE.Color('#ffb800'), (t - 0.35) / 0.35);
  } else {
    color.lerpColors(new THREE.Color('#ffb800'), new THREE.Color('#ff1e17'), (t - 0.7) / 0.3);
  }
  return color;
}

function throttleBrakeToColor(throttle, brake) {
  if (brake > 15) return new THREE.Color('#ff2a2a');
  if (throttle > 85) return new THREE.Color('#00e676');
  return new THREE.Color('#ffb800');
}

/**
 * Builds a detailed 3D Formula 1 car mesh facing +Z with rotating wheels,
 * halo, suspension wishbones, dual-plane wings, sidepod intakes, and FIA rear light.
 */
function createF1CarMesh(teamColorHex, scale = 1, opacity = 1) {
  const group = new THREE.Group();
  const isTransparent = opacity < 1;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(teamColorHex),
    emissive: new THREE.Color(teamColorHex),
    emissiveIntensity: 0.22,
    roughness: 0.32,
    metalness: 0.45,
    transparent: isTransparent,
    opacity,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x16181f,
    roughness: 0.55,
    metalness: 0.25,
    transparent: isTransparent,
    opacity,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd2de,
    roughness: 0.3,
    metalness: 0.75,
    transparent: isTransparent,
    opacity,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x101114,
    roughness: 0.88,
    transparent: isTransparent,
    opacity,
  });

  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xe84a27,
    transparent: isTransparent,
    opacity,
  });

  // Floor / plank & diffuser
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 2.55), carbonMat);
  floor.position.set(0, 0.12, -0.05);
  group.add(floor);

  // Main monocoque tub
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 2.1), bodyMat);
  body.position.set(0, 0.28, 0.02);
  group.add(body);

  // Tapered nose cone (+Z front)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.95), bodyMat);
  nose.position.set(0, 0.22, 1.38);
  group.add(nose);

  // Sculpted sidepods + dark air intakes
  const sidepods = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.23, 1.05), bodyMat);
  sidepods.position.set(0, 0.25, -0.12);
  group.add(sidepods);

  const intakeGeo = new THREE.BoxGeometry(0.24, 0.14, 0.08);
  const intakeL = new THREE.Mesh(intakeGeo, carbonMat);
  intakeL.position.set(-0.4, 0.27, 0.41);
  const intakeR = intakeL.clone();
  intakeR.position.x = 0.4;
  group.add(intakeL, intakeR);

  // Cockpit, driver helmet + tinted visor, and Halo
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.56), carbonMat);
  cockpit.position.set(0, 0.42, 0.08);
  group.add(cockpit);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      emissive: new THREE.Color(teamColorHex),
      emissiveIntensity: 0.25,
      transparent: isTransparent,
      opacity,
    })
  );
  helmet.position.set(0, 0.54, 0.06);
  group.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.14), carbonMat);
  visor.position.set(0, 0.54, 0.14);
  group.add(visor);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.028, 8, 16, Math.PI),
    carbonMat
  );
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = Math.PI;
  halo.position.set(0, 0.52, 0.12);
  group.add(halo);

  // Engine airbox & shark fin
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.78), bodyMat);
  airbox.position.set(0, 0.48, -0.52);
  group.add(airbox);

  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.65), bodyMat);
  sharkFin.position.set(0, 0.56, -0.82);
  group.add(sharkFin);

  // Multi-element Front Wing + endplates
  const frontMain = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.045, 0.32), carbonMat);
  frontMain.position.set(0, 0.11, 1.72);
  const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.16), bodyMat);
  frontFlap.position.set(0, 0.15, 1.62);
  frontFlap.rotation.x = -0.18;
  const fwEndL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.38), bodyMat);
  fwEndL.position.set(-0.76, 0.18, 1.7);
  const fwEndR = fwEndL.clone();
  fwEndR.position.x = 0.76;
  group.add(frontMain, frontFlap, fwEndL, fwEndR);

  // Rear Wing + DRS flap + endplates + FIA rain light
  const rearMain = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.055, 0.28), carbonMat);
  rearMain.position.set(0, 0.68, -1.16);
  const rearDrs = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 0.18), bodyMat);
  rearDrs.position.set(0, 0.75, -1.24);
  rearDrs.rotation.x = 0.22;
  const rwEndL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.36), bodyMat);
  rwEndL.position.set(-0.6, 0.52, -1.16);
  const rwEndR = rwEndL.clone();
  rwEndR.position.x = 0.6;
  const rainLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff2200 })
  );
  rainLight.position.set(0, 0.24, -1.28);
  group.add(rearMain, rearDrs, rwEndL, rwEndR, rainLight);

  // Suspension wishbones
  const strutGeo = new THREE.BoxGeometry(1.15, 0.03, 0.06);
  const frontStrut = new THREE.Mesh(strutGeo, carbonMat);
  frontStrut.position.set(0, 0.24, 0.96);
  const rearStrut = new THREE.Mesh(strutGeo, carbonMat);
  rearStrut.position.set(0, 0.24, -0.84);
  group.add(frontStrut, rearStrut);

  // 4 Wheels with metallic rims & Pirelli sidewall stripe
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.25, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const stripeGeo = new THREE.TorusGeometry(0.18, 0.015, 6, 16);
  stripeGeo.rotateY(Math.PI / 2);

  const wheelPositions = [
    [-0.66, 0.24, 0.96],
    [0.66, 0.24, 0.96],
    [-0.7, 0.24, -0.84],
    [0.7, 0.24, -0.84],
  ];
  wheelPositions.forEach(([x, y, z]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(x, y, z);
    wheelGroup.add(new THREE.Mesh(wheelGeo, tireMat));
    wheelGroup.add(new THREE.Mesh(rimGeo, rimMat));
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.x = x < 0 ? -0.125 : 0.125;
    wheelGroup.add(stripe);
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  group.userData.wheels = wheels;
  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds detailed asphalt track surface, kerbs, white track-limit lines,
 * start/finish grid, gantry with 5 red lights, and InstancedMesh grandstands & floodlights.
 */
function buildTrackSurfaceGroup(curve, segments = 320, halfWidth = 1.75) {
  const trackGroup = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);

  const roadPositions = [];
  const roadIndices = [];
  const kerbLPositions = [];
  const kerbRPositions = [];
  const kerbColors = [];
  const kerbIndices = [];
  const edgeLPositions = [];
  const edgeRPositions = [];
  const edgeIndices = [];

  for (let i = 0; i <= segments; i++) {
    const t = (i % segments) / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = pt.clone().addScaledVector(side, -halfWidth);
    const right = pt.clone().addScaledVector(side, halfWidth);
    roadPositions.push(left.x, left.y + 0.02, left.z, right.x, right.y + 0.02, right.z);

    // White track-limit lines
    const edgeW = 0.08;
    const eLIn = pt.clone().addScaledVector(side, -(halfWidth - edgeW));
    const eRIn = pt.clone().addScaledVector(side, halfWidth - edgeW);
    edgeLPositions.push(left.x, left.y + 0.032, left.z, eLIn.x, eLIn.y + 0.032, eLIn.z);
    edgeRPositions.push(eRIn.x, eRIn.y + 0.032, eRIn.z, right.x, right.y + 0.032, right.z);

    // Outer kerbs
    const kerbWidth = 0.3;
    const kLOut = pt.clone().addScaledVector(side, -(halfWidth + kerbWidth));
    const kROut = pt.clone().addScaledVector(side, halfWidth + kerbWidth);
    kerbLPositions.push(kLOut.x, kLOut.y + 0.035, kLOut.z, left.x, left.y + 0.035, left.z);
    kerbRPositions.push(right.x, right.y + 0.035, right.z, kROut.x, kROut.y + 0.035, kROut.z);

    const isRed = Math.floor(i / 3) % 2 === 0;
    const kc = isRed ? new THREE.Color('#d92b1e') : new THREE.Color('#f4f1ea');
    kerbColors.push(kc.r, kc.g, kc.b, kc.r, kc.g, kc.b);

    if (i < segments) {
      const base = i * 2;
      roadIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      kerbIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      edgeIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();
  trackGroup.add(
    new THREE.Mesh(
      roadGeo,
      new THREE.MeshLambertMaterial({ color: 0x252830, side: THREE.DoubleSide })
    )
  );

  const makeEdgeMesh = (positions) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(edgeIndices);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe6e2d8, side: THREE.DoubleSide }));
  };
  trackGroup.add(makeEdgeMesh(edgeLPositions), makeEdgeMesh(edgeRPositions));

  const makeKerbMesh = (positions) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(kerbColors, 3));
    geo.setIndex(kerbIndices);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  };
  trackGroup.add(makeKerbMesh(kerbLPositions), makeKerbMesh(kerbRPositions));

  // Start/Finish overhead gantry with 5 F1 start light pods
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const gantry = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.24, 2.9, 0.24);
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0xd0d4dc });
  const pLeft = new THREE.Mesh(pillarGeo, pillarMat);
  pLeft.position.set(-halfWidth - 0.35, 1.45, 0);
  const pRight = new THREE.Mesh(pillarGeo, pillarMat);
  pRight.position.set(halfWidth + 0.35, 1.45, 0);
  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry((halfWidth + 0.45) * 2, 0.45, 0.34),
    new THREE.MeshLambertMaterial({ color: 0xc93616 })
  );
  crossbar.position.set(0, 2.75, 0);
  gantry.add(pLeft, pRight, crossbar);

  // 5 F1 starting light pods
  const lightGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xff2200 });
  for (let k = -2; k <= 2; k++) {
    const pod = new THREE.Mesh(lightGeo, lightMat);
    pod.position.set(k * 0.42, 2.46, 0.12);
    gantry.add(pod);
  }

  gantry.position.copy(startPt);
  gantry.lookAt(startPt.clone().add(startTan));
  trackGroup.add(gantry);

  // InstancedMesh Trackside Floodlight Towers (20 around circuit = 1 draw call)
  const towerCount = 20;
  const towerGeo = new THREE.BoxGeometry(0.18, 2.4, 0.18);
  const towerMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
  const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);

  const lampGeo = new THREE.BoxGeometry(0.55, 0.2, 0.28);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const lampInst = new THREE.InstancedMesh(lampGeo, lampMat, towerCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < towerCount; i++) {
    const t = (i + 0.5) / towerCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, halfWidth + 1.65);

    dummy.position.set(pos.x, pos.y + 1.2, pos.z);
    dummy.lookAt(pt.x, pos.y + 1.2, pt.z);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 2.45, pos.z);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);
  }
  trackGroup.add(towerInst, lampInst);

  // Gravel/Runoff outer apron + ARMCO barrier posts (InstancedMesh)
  const runoffPositions = [];
  const runoffIndices = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i % segments) / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const kOut = pt.clone().addScaledVector(side, halfWidth + 0.3);
    const rOut = pt.clone().addScaledVector(side, halfWidth + 1.45);
    runoffPositions.push(kOut.x, kOut.y + 0.01, kOut.z, rOut.x, rOut.y + 0.01, rOut.z);
    if (i < segments) {
      const base = i * 2;
      runoffIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const runoffGeo = new THREE.BufferGeometry();
  runoffGeo.setAttribute('position', new THREE.Float32BufferAttribute(runoffPositions, 3));
  runoffGeo.setIndex(runoffIndices);
  trackGroup.add(
    new THREE.Mesh(runoffGeo, new THREE.MeshLambertMaterial({ color: 0x4b4842, side: THREE.DoubleSide }))
  );

  // Staggered F1 Starting Grid Boxes + Checkered Start Line
  const gridGroup = new THREE.Group();
  const slotMat = new THREE.MeshBasicMaterial({ color: 0xf4f1ea, side: THREE.DoubleSide });
  for (let g = 0; g < 6; g++) {
    const tPos = (1 - (g + 1) * 0.012) % 1;
    const pt = curve.getPointAt(tPos);
    const tan = curve.getTangentAt(tPos).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const latOffset = g % 2 === 0 ? -0.65 : 0.65;
    const boxPos = pt.clone().addScaledVector(side, latOffset);
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.05), slotMat);
    slot.position.set(boxPos.x, boxPos.y + 0.04, boxPos.z);
    slot.rotation.x = -Math.PI / 2;
    slot.rotation.z = Math.atan2(tan.x, tan.z);
    gridGroup.add(slot);
  }
  trackGroup.add(gridGroup);

  // Parallel Pit Lane & Concrete Pit Wall along main straight
  const pitPts = [];
  for (let p = 0; p <= 16; p++) {
    const t = (0.9 + p * 0.012) % 1;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    pitPts.push(pt.clone().addScaledVector(side, -(halfWidth + 1.8)));
  }
  const pitCurve = new THREE.CatmullRomCurve3(pitPts, false);
  const pitWallGeo = new THREE.TubeGeometry(pitCurve, 24, 0.22, 4, false);
  trackGroup.add(new THREE.Mesh(pitWallGeo, new THREE.MeshLambertMaterial({ color: 0x9ca3af })));

  // InstancedMesh Barrier Posts (60 around outer perimeter = 1 draw call)
  const postCount = 60;
  const postGeo = new THREE.BoxGeometry(0.12, 0.45, 0.65);
  const postMat = new THREE.MeshLambertMaterial({ color: 0xb0b7c3 });
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount);
  for (let i = 0; i < postCount; i++) {
    const t = i / postCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, halfWidth + 1.5);
    dummy.position.set(pos.x, pos.y + 0.24, pos.z);
    dummy.lookAt(pos.x + tan.x, pos.y + 0.24, pos.z + tan.z);
    dummy.updateMatrix();
    postInst.setMatrixAt(i, dummy.matrix);
  }
  trackGroup.add(postInst);

  // InstancedMesh Tiered Grandstands + Roof Canopies (8 around circuit = 2 draw calls)
  const standTs = [0.04, 0.09, 0.22, 0.38, 0.54, 0.72, 0.86, 0.94];
  const standGeo = new THREE.BoxGeometry(4.2, 1.35, 1.7);
  const standMat = new THREE.MeshLambertMaterial({ color: 0x3b4252 });
  const standInst = new THREE.InstancedMesh(standGeo, standMat, standTs.length);

  const roofGeo = new THREE.BoxGeometry(4.4, 0.16, 2.0);
  const roofMat = new THREE.MeshLambertMaterial({ color: 0xc93616 });
  const roofInst = new THREE.InstancedMesh(roofGeo, roofMat, standTs.length);

  standTs.forEach((t, idx) => {
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, -(halfWidth + 3.2));
    dummy.position.set(pos.x, pos.y + 0.68, pos.z);
    dummy.lookAt(pt.x, pos.y + 0.68, pt.z);
    dummy.updateMatrix();
    standInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 1.55, pos.z);
    dummy.updateMatrix();
    roofInst.setMatrixAt(idx, dummy.matrix);
  });
  trackGroup.add(standInst, roofInst);

  return trackGroup;
}

export default function TrackScene3D({
  primary,
  comparison,
  comparisons = [],
  sampleIndex,
  colorMode = 'speed',
  cameraPreset = 'overview',
  trackView = false,
  theme = 'dark',
}) {
  const containerRef = useRef(null);
  const carsRef = useRef({ primaryCar: null, compareCars: [], ringMesh: null, centeredPts: [] });
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const sampleIdxRef = useRef(sampleIndex);
  sampleIdxRef.current = sampleIndex;
  const activeComparisons = comparisons.length ? comparisons : comparison ? [comparison] : [];

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !primary?.samples?.length) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const isLight = theme === 'light';
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(isLight ? 0xe8e3d9 : 0x131519, 0.005);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 500);
    camera.position.set(0, 42, 52);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    let currentPixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setSize(width, height);
    renderer.setPixelRatio(currentPixelRatio);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controlsRef.current = controls;

    // Ground / Grid
    if (trackView) {
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 140),
        new THREE.MeshLambertMaterial({ color: isLight ? 0xded9ce : 0x141816 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.75;
      scene.add(ground);
    }

    const grid = new THREE.GridHelper(
      100,
      32,
      isLight ? 0xbab3a6 : trackView ? 0x262c29 : 0x2b303a,
      isLight ? 0xd2cdc2 : trackView ? 0x1a1e1c : 0x1e2128
    );
    grid.position.y = -0.72;
    scene.add(grid);

    // Lightweight 2-light rig (fast GPU path)
    scene.add(new THREE.AmbientLight(0xffffff, 0.92));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(25, 48, 25);
    scene.add(dirLight);

    // Centered 3D track curve
    const rawPts = primary.samples.map((s) => new THREE.Vector3(s.point[0], s.point[1], s.point[2]));
    const box = new THREE.Box3().setFromPoints(rawPts);
    const center = box.getCenter(new THREE.Vector3());
    const centeredPts = rawPts.map((p) => p.clone().sub(center));

    const curve = new THREE.CatmullRomCurve3(centeredPts, true);

    if (trackView) {
      const trackSurface = buildTrackSurfaceGroup(curve, 320, 1.75);
      scene.add(trackSurface);
    }

    // Racing line / telemetry tube
    const tubularSegments = 320;
    const tubeRadius = trackView ? 0.15 : 0.42;
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, 8, true);

    const posAttr = tubeGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const radialSegments = 8;
    const vertsPerRing = radialSegments + 1;

    for (let i = 0; i <= tubularSegments; i++) {
      const sIdx = Math.floor((i / tubularSegments) * primary.samples.length) % primary.samples.length;
      const sample = primary.samples[sIdx];
      const c =
        colorMode === 'speed'
          ? speedToColor(sample.speed)
          : throttleBrakeToColor(sample.throttle, sample.brake);

      for (let j = 0; j < vertsPerRing; j++) {
        const idx = (i * vertsPerRing + j) * 3;
        if (idx + 2 < colors.length) {
          colors[idx] = c.r;
          colors[idx + 1] = c.g;
          colors[idx + 2] = c.b;
        }
      }
    }
    tubeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const tubeMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const trackMesh = new THREE.Mesh(tubeGeo, tubeMat);
    if (trackView) trackMesh.position.y = 0.08;
    scene.add(trackMesh);

    if (!trackView) {
      const startPt = centeredPts[0];
      const startFlag = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 2.2, 2.4),
        new THREE.MeshBasicMaterial({ color: isLight ? 0x18191c : 0xf4f1ea })
      );
      startFlag.position.set(startPt.x, startPt.y + 1.1, startPt.z);
      scene.add(startFlag);
    }

    // Sector 2 & 3 trackside pylons
    [0.333, 0.666].forEach((tVal, idx) => {
      const sPt = curve.getPointAt(tVal);
      const pylon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x38bdf8 : 0xf59e0b })
      );
      pylon.position.set(sPt.x, sPt.y + 0.8, sPt.z);
      scene.add(pylon);
    });

    // Detailed 3D F1 Car Models (Primary + all selected comparison drivers)
    const primaryCar = createF1CarMesh(primary.driver.color, trackView ? 1.18 : 1.35, 1);
    scene.add(primaryCar);

    const compareCars = activeComparisons.map((cmp) => {
      const car = createF1CarMesh(
        cmp.driver?.color || '#ffffff',
        trackView ? 1.06 : 1.2,
        0.92
      );
      scene.add(car);
      return { car, telemetry: cmp };
    });

    const ringGeo = new THREE.RingGeometry(1.65, 1.95, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0x18191c : 0xf4f1ea,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    scene.add(ringMesh);

    carsRef.current = { primaryCar, compareCars, ringMesh, centeredPts };

    // 60fps animation loop with automatic pixel-ratio guard to never drop below 30fps
    let animId;
    let lastTime = performance.now();
    let slowFrames = 0;

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (dt > 0.032 && currentPixelRatio > 1) {
        slowFrames += 1;
        if (slowFrames >= 6) {
          currentPixelRatio = 1;
          renderer.setPixelRatio(1);
        }
      } else {
        slowFrames = 0;
      }

      // Smooth wheel spin proportional to car speed
      const curSample = primary.samples[sampleIdxRef.current];
      const wheelSpin = ((curSample?.speed || 180) / 40) * dt * 2.5;
      primaryCar.userData.wheels?.forEach((w) => {
        w.rotation.x += wheelSpin;
      });
      compareCars.forEach(({ car }) => {
        car.userData.wheels?.forEach((w) => {
          w.rotation.x += wheelSpin;
        });
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [primary, comparison, comparisons, colorMode, trackView, theme]);

  // Update 3D F1 car positions & heading along the spline
  useEffect(() => {
    const { primaryCar, compareCars, ringMesh, centeredPts } = carsRef.current;
    if (!primaryCar || !centeredPts?.length) return;

    const total = centeredPts.length;
    const idx = Math.max(0, Math.min(total - 1, sampleIndex));
    const nextIdx = (idx + 1) % total;

    const p1 = centeredPts[idx];
    const p1Next = centeredPts[nextIdx];
    const yOffset = trackView ? 0.06 : 0.25;

    primaryCar.position.set(p1.x, p1.y + yOffset, p1.z);
    primaryCar.lookAt(p1Next.x, p1Next.y + yOffset, p1Next.z);
    ringMesh.position.set(p1.x, p1.y + yOffset + 0.05, p1.z);

    const p1Time = primary.samples[idx].timeSec;
    compareCars.forEach(({ car, telemetry: cmp }, cIdx) => {
      if (!cmp?.samples?.length) return;
      let cmpIdx = cmp.samples.findIndex((s) => s.timeSec >= p1Time);
      if (cmpIdx === -1) cmpIdx = total - 1;
      const cmpNextIdx = (cmpIdx + 1) % total;
      const p2 = centeredPts[cmpIdx];
      const p2Next = centeredPts[cmpNextIdx];
      // Slight lateral offset so multiple cars racing side-by-side remain distinct
      const latShift = (cIdx + 1) * 0.22;
      car.position.set(p2.x + latShift, p2.y + yOffset, p2.z);
      car.lookAt(p2Next.x + latShift, p2Next.y + yOffset, p2Next.z);
    });

    if (cameraPreset === 'chase' && cameraRef.current && controlsRef.current) {
      const lookTarget = p1.clone();
      controlsRef.current.target.lerp(lookTarget, 0.22);
      const tangent = p1Next.clone().sub(p1).normalize();
      const chaseOffset = tangent.multiplyScalar(-9).add(new THREE.Vector3(0, 4.5, 0));
      cameraRef.current.position.lerp(lookTarget.clone().add(chaseOffset), 0.14);
    }
  }, [sampleIndex, primary, comparison, cameraPreset, trackView]);

  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current) return;
    if (cameraPreset === 'overview') {
      cameraRef.current.position.set(0, 42, 52);
      controlsRef.current.target.set(0, 0, 0);
    } else if (cameraPreset === 'top') {
      cameraRef.current.position.set(0, 68, 0.1);
      controlsRef.current.target.set(0, 0, 0);
    }
  }, [cameraPreset]);

  return <div ref={containerRef} className="canvas-wrap" />;
}
