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
 * Generates procedural tarmac & grass textures once in memory (zero network cost).
 */
function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle rubbered-in racing groove down center
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.35, 'rgba(10,10,12,0.28)');
  grad.addColorStop(0.5, 'rgba(8,8,10,0.4)');
  grad.addColorStop(0.65, 'rgba(10,10,12,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Fine asphalt aggregate speckles
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 128;
    const y = (i * 137) % 128;
    const v = 30 + ((i * 29) % 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 1, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 48);
  return tex;
}

function createTurfTexture(isLight) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = isLight ? '#b8c4ac' : '#182419';
  ctx.fillRect(0, 0, 128, 128);

  // Mowed turf bands
  ctx.fillStyle = isLight ? '#aebba1' : '#1d2b1e';
  ctx.fillRect(0, 0, 64, 128);

  for (let i = 0; i < 600; i++) {
    const x = (i * 53) % 128;
    const y = (i * 97) % 128;
    ctx.fillStyle = isLight ? 'rgba(80,100,70,0.12)' : 'rgba(60,95,62,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

function createCheckerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f4f1ea' : '#141518';
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/**
 * Builds a realistic, proportional 3D Formula 1 car mesh facing +Z
 * with sloped nose, halo + center pillar, sculpted sidepods, diffuser,
 * staggered front/rear Pirelli tyres, and grounded shadow disc.
 */
function createF1CarMesh(teamColorHex, scale = 0.85, opacity = 1) {
  const group = new THREE.Group();
  const isTransparent = opacity < 1;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(teamColorHex),
    emissive: new THREE.Color(teamColorHex),
    emissiveIntensity: 0.2,
    roughness: 0.28,
    metalness: 0.5,
    transparent: isTransparent,
    opacity,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x15171d,
    roughness: 0.52,
    metalness: 0.3,
    transparent: isTransparent,
    opacity,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.8,
    transparent: isTransparent,
    opacity,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x101114,
    roughness: 0.9,
    transparent: isTransparent,
    opacity,
  });

  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xe84a27,
    transparent: isTransparent,
    opacity,
  });

  // Grounded contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 20),
    new THREE.MeshBasicMaterial({ color: 0x050608, transparent: true, opacity: 0.45 * opacity })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  // Underfloor & Venturi tunnels + rear diffuser
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.045, 2.65), carbonMat);
  floor.position.set(0, 0.1, -0.05);
  group.add(floor);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.28), carbonMat);
  diffuser.position.set(0, 0.16, -1.32);
  diffuser.rotation.x = 0.28;
  group.add(diffuser);

  // Monocoque survival cell
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 2.05), bodyMat);
  body.position.set(0, 0.27, 0.02);
  group.add(body);

  // Sloped nose cone (+Z front)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.02), bodyMat);
  nose.position.set(0, 0.21, 1.38);
  nose.rotation.x = 0.11;
  group.add(nose);

  // Sculpted sidepods + recessed air intakes
  const sidepods = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 1.08), bodyMat);
  sidepods.position.set(0, 0.25, -0.14);
  group.add(sidepods);

  const intakeGeo = new THREE.BoxGeometry(0.22, 0.13, 0.08);
  const intakeL = new THREE.Mesh(intakeGeo, carbonMat);
  intakeL.position.set(-0.37, 0.27, 0.4);
  const intakeR = intakeL.clone();
  intakeR.position.x = 0.37;
  group.add(intakeL, intakeR);

  // Cockpit, driver helmet + visor, and Halo + center strut
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.54), carbonMat);
  cockpit.position.set(0, 0.41, 0.08);
  group.add(cockpit);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      emissive: new THREE.Color(teamColorHex),
      emissiveIntensity: 0.28,
      transparent: isTransparent,
      opacity,
    })
  );
  helmet.position.set(0, 0.52, 0.06);
  group.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.13), carbonMat);
  visor.position.set(0, 0.52, 0.14);
  group.add(visor);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 8, 16, Math.PI), carbonMat);
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = Math.PI;
  halo.position.set(0, 0.51, 0.12);
  const haloPillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.04), carbonMat);
  haloPillar.position.set(0, 0.45, 0.31);
  haloPillar.rotation.x = -0.35;
  group.add(halo, haloPillar);

  // Engine airbox & tapered shark fin
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.28, 0.78), bodyMat);
  airbox.position.set(0, 0.47, -0.52);
  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.65), bodyMat);
  sharkFin.position.set(0, 0.55, -0.82);
  group.add(airbox, sharkFin);

  // Multi-element Front Wing + sculpted endplates
  const frontMain = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 0.32), carbonMat);
  frontMain.position.set(0, 0.1, 1.76);
  const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.038, 0.16), bodyMat);
  frontFlap.position.set(0, 0.14, 1.66);
  frontFlap.rotation.x = -0.2;
  const fwEndL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.17, 0.38), bodyMat);
  fwEndL.position.set(-0.75, 0.17, 1.74);
  const fwEndR = fwEndL.clone();
  fwEndR.position.x = 0.75;
  group.add(frontMain, frontFlap, fwEndL, fwEndR);

  // Rear Wing + DRS flap + beam wing + FIA rain light
  const rearMain = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 0.26), carbonMat);
  rearMain.position.set(0, 0.67, -1.18);
  const rearDrs = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.042, 0.16), bodyMat);
  rearDrs.position.set(0, 0.74, -1.25);
  rearDrs.rotation.x = 0.22;
  const rwEndL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.34), bodyMat);
  rwEndL.position.set(-0.57, 0.51, -1.18);
  const rwEndR = rwEndL.clone();
  rwEndR.position.x = 0.57;
  const rainLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.11, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xff2200 })
  );
  rainLight.position.set(0, 0.23, -1.32);
  group.add(rearMain, rearDrs, rwEndL, rwEndR, rainLight);

  // Suspension wishbones
  const strutGeo = new THREE.BoxGeometry(1.14, 0.025, 0.055);
  const frontStrut = new THREE.Mesh(strutGeo, carbonMat);
  frontStrut.position.set(0, 0.22, 0.98);
  const rearStrut = new THREE.Mesh(strutGeo, carbonMat);
  rearStrut.position.set(0, 0.22, -0.84);
  group.add(frontStrut, rearStrut);

  // 4 Wheels: narrower fronts, wider rears + metallic wheel covers & Pirelli stripe
  const wheels = [];
  const wheelConfigs = [
    { pos: [-0.64, 0.23, 0.98], width: 0.22, side: -1 },
    { pos: [0.64, 0.23, 0.98], width: 0.22, side: 1 },
    { pos: [-0.68, 0.24, -0.84], width: 0.28, side: -1 },
    { pos: [0.68, 0.24, -0.84], width: 0.28, side: 1 },
  ];
  const stripeGeo = new THREE.TorusGeometry(0.175, 0.015, 6, 16);
  stripeGeo.rotateY(Math.PI / 2);

  wheelConfigs.forEach(({ pos, width, side }) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(pos[0], pos[1], pos[2]);
    const tGeo = new THREE.CylinderGeometry(0.235, 0.235, width, 16);
    tGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.13, 0.13, width + 0.01, 12);
    rGeo.rotateZ(Math.PI / 2);
    wheelGroup.add(new THREE.Mesh(tGeo, tireMat));
    wheelGroup.add(new THREE.Mesh(rGeo, rimMat));
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.x = side * (width * 0.5 + 0.005);
    wheelGroup.add(stripe);
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  });

  group.userData.wheels = wheels;
  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds a realistic F1 circuit with textured asphalt, racing groove, gravel traps,
 * checkered start line, grid boxes, pit lane & garages, continuous barriers,
 * stepped grandstands, floodlight towers, and trackside trees (InstancedMesh).
 */
function buildTrackSurfaceGroup(curve, segments = 320, halfWidth = 2.0) {
  const trackGroup = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);

  const roadPositions = [];
  const roadUVs = [];
  const roadIndices = [];
  const kerbLPositions = [];
  const kerbRPositions = [];
  const kerbColors = [];
  const kerbIndices = [];
  const edgeLPositions = [];
  const edgeRPositions = [];
  const edgeIndices = [];
  const runoffPositions = [];
  const runoffIndices = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const t = (i % segments) / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = pt.clone().addScaledVector(side, -halfWidth);
    const right = pt.clone().addScaledVector(side, halfWidth);
    roadPositions.push(left.x, left.y + 0.02, left.z, right.x, right.y + 0.02, right.z);
    roadUVs.push(0, u, 1, u);

    // White track-limit lines
    const edgeW = 0.09;
    const eLIn = pt.clone().addScaledVector(side, -(halfWidth - edgeW));
    const eRIn = pt.clone().addScaledVector(side, halfWidth - edgeW);
    edgeLPositions.push(left.x, left.y + 0.032, left.z, eLIn.x, eLIn.y + 0.032, eLIn.z);
    edgeRPositions.push(eRIn.x, eRIn.y + 0.032, eRIn.z, right.x, right.y + 0.032, right.z);

    // Red & white FIA kerbs
    const kerbWidth = 0.34;
    const kLOut = pt.clone().addScaledVector(side, -(halfWidth + kerbWidth));
    const kROut = pt.clone().addScaledVector(side, halfWidth + kerbWidth);
    kerbLPositions.push(kLOut.x, kLOut.y + 0.035, kLOut.z, left.x, left.y + 0.035, left.z);
    kerbRPositions.push(right.x, right.y + 0.035, right.z, kROut.x, kROut.y + 0.035, kROut.z);

    const isRed = Math.floor(i / 3) % 2 === 0;
    const kc = isRed ? new THREE.Color('#d92b1e') : new THREE.Color('#f4f1ea');
    kerbColors.push(kc.r, kc.g, kc.b, kc.r, kc.g, kc.b);

    // Outer gravel/runoff apron
    const rOut = pt.clone().addScaledVector(side, halfWidth + kerbWidth + 1.35);
    runoffPositions.push(kROut.x, kROut.y + 0.01, kROut.z, rOut.x, rOut.y + 0.01, rOut.z);

    if (i < segments) {
      const base = i * 2;
      roadIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      kerbIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      edgeIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      runoffIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUVs, 2));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();
  trackGroup.add(
    new THREE.Mesh(
      roadGeo,
      new THREE.MeshLambertMaterial({ map: createAsphaltTexture(), side: THREE.DoubleSide })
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

  const runoffGeo = new THREE.BufferGeometry();
  runoffGeo.setAttribute('position', new THREE.Float32BufferAttribute(runoffPositions, 3));
  runoffGeo.setIndex(runoffIndices);
  trackGroup.add(
    new THREE.Mesh(runoffGeo, new THREE.MeshLambertMaterial({ color: 0x5c5549, side: THREE.DoubleSide }))
  );

  // Checkered Start/Finish Line + Staggered Grid Boxes
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const checkerStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(halfWidth * 1.9, 0.75),
    new THREE.MeshBasicMaterial({ map: createCheckerTexture(), side: THREE.DoubleSide })
  );
  checkerStrip.position.set(startPt.x, startPt.y + 0.042, startPt.z);
  checkerStrip.rotation.order = 'YXZ';
  checkerStrip.rotation.y = Math.atan2(startTan.x, startTan.z);
  checkerStrip.rotation.x = -Math.PI / 2;
  trackGroup.add(checkerStrip);

  const slotMat = new THREE.MeshBasicMaterial({ color: 0xf4f1ea, side: THREE.DoubleSide });
  for (let g = 0; g < 6; g++) {
    const tPos = (1 - (g + 1) * 0.011) % 1;
    const pt = curve.getPointAt(tPos);
    const tan = curve.getTangentAt(tPos).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const latOffset = g % 2 === 0 ? -0.7 : 0.7;
    const boxPos = pt.clone().addScaledVector(side, latOffset);
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), slotMat);
    slot.position.set(boxPos.x, boxPos.y + 0.04, boxPos.z);
    slot.rotation.order = 'YXZ';
    slot.rotation.y = Math.atan2(tan.x, tan.z);
    slot.rotation.x = -Math.PI / 2;
    trackGroup.add(slot);
  }

  // Start/Finish overhead gantry with 5 F1 start light pods
  const gantry = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.24, 3.0, 0.24);
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0xd0d4dc });
  const pLeft = new THREE.Mesh(pillarGeo, pillarMat);
  pLeft.position.set(-halfWidth - 0.4, 1.5, 0);
  const pRight = new THREE.Mesh(pillarGeo, pillarMat);
  pRight.position.set(halfWidth + 0.4, 1.5, 0);
  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry((halfWidth + 0.5) * 2, 0.46, 0.36),
    new THREE.MeshLambertMaterial({ color: 0xc93616 })
  );
  crossbar.position.set(0, 2.85, 0);
  gantry.add(pLeft, pRight, crossbar);

  const lightGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xff2200 });
  for (let k = -2; k <= 2; k++) {
    const pod = new THREE.Mesh(lightGeo, lightMat);
    pod.position.set(k * 0.45, 2.55, 0.14);
    gantry.add(pod);
  }
  gantry.position.copy(startPt);
  gantry.lookAt(startPt.clone().add(startTan));
  trackGroup.add(gantry);

  // Parallel Pit Lane, Concrete Pit Wall & Paddock Garage Building
  const pitPts = [];
  for (let p = 0; p <= 16; p++) {
    const t = (0.9 + p * 0.012) % 1;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    pitPts.push(pt.clone().addScaledVector(side, -(halfWidth + 1.45)));
  }
  const pitCurve = new THREE.CatmullRomCurve3(pitPts, false);
  trackGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(pitCurve, 24, 0.18, 4, false),
      new THREE.MeshLambertMaterial({ color: 0xa1a7b3 })
    )
  );

  // Paddock Garage Building behind Pit Wall
  const pitMidPt = curve.getPointAt(0.98);
  const pitMidTan = curve.getTangentAt(0.98).normalize();
  const pitMidSide = new THREE.Vector3().crossVectors(pitMidTan, up).normalize();
  const garagePos = pitMidPt.clone().addScaledVector(pitMidSide, -(halfWidth + 3.8));
  const garage = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.45, 11.5),
    new THREE.MeshLambertMaterial({ color: 0x2d323e })
  );
  garage.position.set(garagePos.x, garagePos.y + 0.72, garagePos.z);
  garage.lookAt(pitMidPt.x, garagePos.y + 0.72, pitMidPt.z);
  trackGroup.add(garage);

  // Continuous Guardrail Barrier Segments (InstancedMesh)
  const dummy = new THREE.Object3D();
  const railCount = 120;
  const railGeo = new THREE.BoxGeometry(0.14, 0.42, 1.15);
  const railMat = new THREE.MeshLambertMaterial({ color: 0xc2c8d4 });
  const railInst = new THREE.InstancedMesh(railGeo, railMat, railCount);
  for (let i = 0; i < railCount; i++) {
    const t = i / railCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, halfWidth + 1.72);
    dummy.position.set(pos.x, pos.y + 0.22, pos.z);
    dummy.lookAt(pos.x + tan.x, pos.y + 0.22, pos.z + tan.z);
    dummy.updateMatrix();
    railInst.setMatrixAt(i, dummy.matrix);
  }
  trackGroup.add(railInst);

  // Floodlight Towers (InstancedMesh)
  const towerCount = 20;
  const towerInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.16, 2.5, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x6b7280 }),
    towerCount
  );
  const lampInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.55, 0.2, 0.28),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
    towerCount
  );
  for (let i = 0; i < towerCount; i++) {
    const t = (i + 0.5) / towerCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, halfWidth + 1.9);

    dummy.position.set(pos.x, pos.y + 1.25, pos.z);
    dummy.lookAt(pt.x, pos.y + 1.25, pt.z);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 2.55, pos.z);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);
  }
  trackGroup.add(towerInst, lampInst);

  // Stepped Grandstands + Canopies (InstancedMesh)
  const standTs = [0.05, 0.11, 0.24, 0.4, 0.56, 0.74, 0.86];
  const tier1Inst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(4.6, 0.6, 1.9),
    new THREE.MeshLambertMaterial({ color: 0x3b4252 }),
    standTs.length
  );
  const tier2Inst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(4.6, 0.6, 1.1),
    new THREE.MeshLambertMaterial({ color: 0x4b5563 }),
    standTs.length
  );
  const roofInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(4.8, 0.14, 2.2),
    new THREE.MeshLambertMaterial({ color: 0xc93616 }),
    standTs.length
  );

  standTs.forEach((t, idx) => {
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, -(halfWidth + 3.5));

    dummy.position.set(pos.x, pos.y + 0.3, pos.z);
    dummy.lookAt(pt.x, pos.y + 0.3, pt.z);
    dummy.updateMatrix();
    tier1Inst.setMatrixAt(idx, dummy.matrix);

    const pos2 = pt.clone().addScaledVector(side, -(halfWidth + 3.9));
    dummy.position.set(pos2.x, pos2.y + 0.9, pos2.z);
    dummy.lookAt(pt.x, pos2.y + 0.9, pt.z);
    dummy.updateMatrix();
    tier2Inst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 1.65, pos.z);
    dummy.lookAt(pt.x, pos.y + 1.65, pt.z);
    dummy.updateMatrix();
    roofInst.setMatrixAt(idx, dummy.matrix);
  });
  trackGroup.add(tier1Inst, tier2Inst, roofInst);

  // Trackside Trees (InstancedMesh cones + trunks = 2 draw calls)
  const treeCount = 36;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.7, 6),
    new THREE.MeshLambertMaterial({ color: 0x4b382a }),
    treeCount
  );
  const foliageInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.75, 1.9, 7),
    new THREE.MeshLambertMaterial({ color: 0x264d2b }),
    treeCount
  );
  for (let i = 0; i < treeCount; i++) {
    const t = (i + 0.25) / treeCount;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const dir = i % 2 === 0 ? 1 : -1;
    const dist = halfWidth + 4.8 + ((i * 1.7) % 3.5);
    const pos = pt.clone().addScaledVector(side, dir * dist);

    dummy.position.set(pos.x, pos.y + 0.35, pos.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 1.5, pos.z);
    dummy.updateMatrix();
    foliageInst.setMatrixAt(i, dummy.matrix);
  }
  trackGroup.add(trunkInst, foliageInst);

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
    scene.fog = new THREE.FogExp2(isLight ? 0xe8e3d9 : 0x131519, 0.0045);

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

    // Turf Ground & Grid
    if (trackView) {
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 160),
        new THREE.MeshLambertMaterial({ map: createTurfTexture(isLight) })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.75;
      scene.add(ground);
    } else {
      const grid = new THREE.GridHelper(
        100,
        32,
        isLight ? 0xbab3a6 : 0x2b303a,
        isLight ? 0xd2cdc2 : 0x1e2128
      );
      grid.position.y = -0.72;
      scene.add(grid);
    }

    // Natural sky/ground hemisphere + directional light
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x262930, 0.85));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(28, 52, 24);
    scene.add(dirLight);

    // Centered 3D track curve
    const rawPts = primary.samples.map((s) => new THREE.Vector3(s.point[0], s.point[1], s.point[2]));
    const box = new THREE.Box3().setFromPoints(rawPts);
    const center = box.getCenter(new THREE.Vector3());
    const centeredPts = rawPts.map((p) => p.clone().sub(center));

    const curve = new THREE.CatmullRomCurve3(centeredPts, true);

    if (trackView) {
      const trackSurface = buildTrackSurfaceGroup(curve, 320, 2.0);
      scene.add(trackSurface);
    }

    // Racing line / telemetry tube
    const tubularSegments = 320;
    const tubeRadius = trackView ? 0.12 : 0.42;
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
    if (trackView) trackMesh.position.y = 0.055;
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

    // Properly scaled 3D F1 Car Models (never overlap across the 4-unit-wide track)
    const carScale = trackView ? 0.78 : 1.05;
    const primaryCar = createF1CarMesh(primary.driver.color, carScale, 1);
    scene.add(primaryCar);

    const compareCars = activeComparisons.map((cmp) => {
      const car = createF1CarMesh(cmp.driver?.color || '#ffffff', carScale * 0.94, 0.94);
      scene.add(car);
      return { car, telemetry: cmp };
    });

    const ringGeo = new THREE.RingGeometry(1.15, 1.38, 24);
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

  // Update 3D F1 car positions using track-perpendicular lateral lanes so cars never overlap
  useEffect(() => {
    const { primaryCar, compareCars, ringMesh, centeredPts } = carsRef.current;
    if (!primaryCar || !centeredPts?.length) return;

    const total = centeredPts.length;
    const up = new THREE.Vector3(0, 1, 0);
    const idx = Math.max(0, Math.min(total - 1, sampleIndex));
    const nextIdx = (idx + 1) % total;

    const p1 = centeredPts[idx];
    const p1Next = centeredPts[nextIdx];
    const tan1 = p1Next.clone().sub(p1).normalize();
    const side1 = new THREE.Vector3().crossVectors(tan1, up).normalize();
    const yOffset = trackView ? 0.045 : 0.25;

    // Lane offsets across the track width (-0.75, +0.75, -1.25, +1.25, 0)
    const laneOffsets = [-0.65, 0.65, -1.25, 1.25, 0];
    const p1Pos = p1.clone().addScaledVector(side1, laneOffsets[0]);
    const p1Look = p1Next.clone().addScaledVector(side1, laneOffsets[0]);

    primaryCar.position.set(p1Pos.x, p1Pos.y + yOffset, p1Pos.z);
    primaryCar.lookAt(p1Look.x, p1Look.y + yOffset, p1Look.z);
    ringMesh.position.set(p1Pos.x, p1Pos.y + yOffset + 0.04, p1Pos.z);

    const p1Time = primary.samples[idx].timeSec;
    compareCars.forEach(({ car, telemetry: cmp }, cIdx) => {
      if (!cmp?.samples?.length) return;
      let cmpIdx = cmp.samples.findIndex((s) => s.timeSec >= p1Time);
      if (cmpIdx === -1) cmpIdx = total - 1;
      const cmpNextIdx = (cmpIdx + 1) % total;
      const p2 = centeredPts[cmpIdx];
      const p2Next = centeredPts[cmpNextIdx];
      const tan2 = p2Next.clone().sub(p2).normalize();
      const side2 = new THREE.Vector3().crossVectors(tan2, up).normalize();

      const lane = laneOffsets[(cIdx + 1) % laneOffsets.length];
      const cPos = p2.clone().addScaledVector(side2, lane);
      const cLook = p2Next.clone().addScaledVector(side2, lane);

      car.position.set(cPos.x, cPos.y + yOffset, cPos.z);
      car.lookAt(cLook.x, cLook.y + yOffset, cLook.z);
    });

    if (cameraPreset === 'chase' && cameraRef.current && controlsRef.current) {
      const lookTarget = p1Pos.clone();
      controlsRef.current.target.lerp(lookTarget, 0.22);
      const chaseOffset = tan1.clone().multiplyScalar(-8.5).add(new THREE.Vector3(0, 4.2, 0));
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
