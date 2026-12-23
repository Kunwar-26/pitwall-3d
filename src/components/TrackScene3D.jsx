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

function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 128, 128);

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.35, 'rgba(10,10,12,0.26)');
  grad.addColorStop(0.5, 'rgba(8,8,10,0.38)');
  grad.addColorStop(0.65, 'rgba(10,10,12,0.26)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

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
  tex.repeat.set(1, 64);
  return tex;
}

function createTurfTexture(isLight) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = isLight ? '#b8c4ac' : '#182419';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = isLight ? '#aebba1' : '#1d2b1e';
  ctx.fillRect(0, 0, 64, 128);

  for (let i = 0; i < 500; i++) {
    const x = (i * 53) % 128;
    const y = (i * 97) % 128;
    ctx.fillStyle = isLight ? 'rgba(80,100,70,0.1)' : 'rgba(60,95,62,0.14)';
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

function createF1CarMesh(teamColorHex, scale = 0.72, opacity = 1, tyreColorHex = '#e84a27') {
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
    color: new THREE.Color(tyreColorHex),
    transparent: isTransparent,
    opacity,
  });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 20),
    new THREE.MeshBasicMaterial({ color: 0x050608, transparent: true, opacity: 0.45 * opacity })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.045, 2.65), carbonMat);
  floor.position.set(0, 0.1, -0.05);
  group.add(floor);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.28), carbonMat);
  diffuser.position.set(0, 0.16, -1.32);
  diffuser.rotation.x = 0.28;
  group.add(diffuser);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 2.05), bodyMat);
  body.position.set(0, 0.27, 0.02);
  group.add(body);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.02), bodyMat);
  nose.position.set(0, 0.21, 1.38);
  nose.rotation.x = 0.11;
  group.add(nose);

  const sidepods = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 1.08), bodyMat);
  sidepods.position.set(0, 0.25, -0.14);
  group.add(sidepods);

  const intakeGeo = new THREE.BoxGeometry(0.22, 0.13, 0.08);
  const intakeL = new THREE.Mesh(intakeGeo, carbonMat);
  intakeL.position.set(-0.37, 0.27, 0.4);
  const intakeR = intakeL.clone();
  intakeR.position.x = 0.37;
  group.add(intakeL, intakeR);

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

  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.28, 0.78), bodyMat);
  airbox.position.set(0, 0.47, -0.52);
  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.65), bodyMat);
  sharkFin.position.set(0, 0.55, -0.82);
  group.add(airbox, sharkFin);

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

  const strutGeo = new THREE.BoxGeometry(1.14, 0.025, 0.055);
  const frontStrut = new THREE.Mesh(strutGeo, carbonMat);
  frontStrut.position.set(0, 0.22, 0.98);
  const rearStrut = new THREE.Mesh(strutGeo, carbonMat);
  rearStrut.position.set(0, 0.22, -0.84);
  group.add(frontStrut, rearStrut);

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

function isClearOfTrack(pos, curveSamples, minDistSq) {
  for (let i = 0; i < curveSamples.length; i++) {
    const p = curveSamples[i];
    const dx = pos.x - p.x;
    const dz = pos.z - p.z;
    if (dx * dx + dz * dz < minDistSq) return false;
  }
  return true;
}

/**
 * High-resolution (640-segment) smooth F1 circuit with clearance-checked
 * trackside scenery so no barriers, grandstands, or trees ever overlap the track.
 */
function buildTrackSurfaceGroup(curve, segments = 640, halfWidth = 1.9) {
  const trackGroup = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);
  const clearanceSamples = curve.getPoints(160);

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
  const barrierOuterPts = [];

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

    const edgeW = 0.09;
    const eLIn = pt.clone().addScaledVector(side, -(halfWidth - edgeW));
    const eRIn = pt.clone().addScaledVector(side, halfWidth - edgeW);
    edgeLPositions.push(left.x, left.y + 0.032, left.z, eLIn.x, eLIn.y + 0.032, eLIn.z);
    edgeRPositions.push(eRIn.x, eRIn.y + 0.032, eRIn.z, right.x, right.y + 0.032, right.z);

    const kerbWidth = 0.34;
    const kLOut = pt.clone().addScaledVector(side, -(halfWidth + kerbWidth));
    const kROut = pt.clone().addScaledVector(side, halfWidth + kerbWidth);
    kerbLPositions.push(kLOut.x, kLOut.y + 0.035, kLOut.z, left.x, left.y + 0.035, left.z);
    kerbRPositions.push(right.x, right.y + 0.035, right.z, kROut.x, kROut.y + 0.035, kROut.z);

    const isRed = Math.floor(i / 6) % 2 === 0;
    const kc = isRed ? new THREE.Color('#d92b1e') : new THREE.Color('#f4f1ea');
    kerbColors.push(kc.r, kc.g, kc.b, kc.r, kc.g, kc.b);

    const rOut = pt.clone().addScaledVector(side, halfWidth + kerbWidth + 1.35);
    runoffPositions.push(kROut.x, kROut.y + 0.01, kROut.z, rOut.x, rOut.y + 0.01, rOut.z);

    if (i < segments && i % 4 === 0) {
      barrierOuterPts.push(pt.clone().addScaledVector(side, halfWidth + 1.72).add(new THREE.Vector3(0, 0.22, 0)));
    }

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

  // Smooth continuous outer guardrail tube (1 draw call, zero segmented boxes)
  const barrierCurve = new THREE.CatmullRomCurve3(barrierOuterPts, true);
  trackGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(barrierCurve, 320, 0.14, 5, true),
      new THREE.MeshLambertMaterial({ color: 0xc2c8d4 })
    )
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

  // Start/Finish overhead gantry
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

  // Parallel Pit Wall & Paddock Garage Building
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
      new THREE.TubeGeometry(pitCurve, 32, 0.18, 4, false),
      new THREE.MeshLambertMaterial({ color: 0xa1a7b3 })
    )
  );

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

  const dummy = new THREE.Object3D();
  const minClearSq = (halfWidth + 1.45) * (halfWidth + 1.45);
  const towerPositions = [];
  for (let i = 0; i < 24; i++) {
    const t = (i + 0.5) / 24;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, halfWidth + 2.0);
    if (isClearOfTrack(pos, clearanceSamples, minClearSq)) {
      towerPositions.push({ pos, pt });
    }
  }

  const towerInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.16, 2.5, 0.16),
    new THREE.MeshLambertMaterial({ color: 0x6b7280 }),
    Math.max(1, towerPositions.length)
  );
  const lampInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.55, 0.2, 0.28),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
    Math.max(1, towerPositions.length)
  );
  towerPositions.forEach(({ pos, pt }, i) => {
    dummy.position.set(pos.x, pos.y + 1.25, pos.z);
    dummy.lookAt(pt.x, pos.y + 1.25, pt.z);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(pos.x, pos.y + 2.55, pos.z);
    dummy.updateMatrix();
    lampInst.setMatrixAt(i, dummy.matrix);
  });
  if (towerPositions.length) trackGroup.add(towerInst, lampInst);

  // Stepped Grandstands + Canopies (clearance-checked)
  const standTs = [0.05, 0.11, 0.24, 0.4, 0.56, 0.74, 0.86];
  const validStands = [];
  const standClearSq = (halfWidth + 2.2) * (halfWidth + 2.2);
  standTs.forEach((t) => {
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = pt.clone().addScaledVector(side, -(halfWidth + 3.8));
    if (isClearOfTrack(pos, clearanceSamples, standClearSq)) {
      validStands.push({ pt, side, pos });
    }
  });

  if (validStands.length) {
    const tier1Inst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.6, 0.6, 1.9),
      new THREE.MeshLambertMaterial({ color: 0x3b4252 }),
      validStands.length
    );
    const tier2Inst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.6, 0.6, 1.1),
      new THREE.MeshLambertMaterial({ color: 0x4b5563 }),
      validStands.length
    );
    const roofInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(4.8, 0.14, 2.2),
      new THREE.MeshLambertMaterial({ color: 0xc93616 }),
      validStands.length
    );

    validStands.forEach(({ pt, side, pos }, idx) => {
      dummy.position.set(pos.x, pos.y + 0.3, pos.z);
      dummy.lookAt(pt.x, pos.y + 0.3, pt.z);
      dummy.updateMatrix();
      tier1Inst.setMatrixAt(idx, dummy.matrix);

      const pos2 = pt.clone().addScaledVector(side, -(halfWidth + 4.2));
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
  }

  // Trackside Trees (clearance-checked so none ever sit on the tarmac)
  const validTrees = [];
  const treeClearSq = (halfWidth + 3.0) * (halfWidth + 3.0);
  for (let i = 0; i < 48; i++) {
    const t = (i + 0.25) / 48;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const dir = i % 2 === 0 ? 1 : -1;
    const dist = halfWidth + 5.2 + ((i * 1.7) % 4.0);
    const pos = pt.clone().addScaledVector(side, dir * dist);
    if (isClearOfTrack(pos, clearanceSamples, treeClearSq)) {
      validTrees.push(pos);
    }
  }

  if (validTrees.length) {
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.7, 6),
      new THREE.MeshLambertMaterial({ color: 0x4b382a }),
      validTrees.length
    );
    const foliageInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.75, 1.9, 7),
      new THREE.MeshLambertMaterial({ color: 0x264d2b }),
      validTrees.length
    );
    validTrees.forEach((pos, i) => {
      dummy.position.set(pos.x, pos.y + 0.35, pos.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(pos.x, pos.y + 1.5, pos.z);
      dummy.updateMatrix();
      foliageInst.setMatrixAt(i, dummy.matrix);
    });
    trackGroup.add(trunkInst, foliageInst);
  }

  return trackGroup;
}

/**
 * Finds continuous normalized spline progress [0..1) for a comparison driver
 * at a given elapsed lap time, interpolating smoothly between samples.
 */
function findContinuousProgressForTime(samples, targetTimeSec) {
  const n = samples.length;
  if (!n || !Number.isFinite(targetTimeSec)) return 0;
  for (let i = 0; i < n; i++) {
    if (samples[i].timeSec >= targetTimeSec) {
      const prevIdx = Math.max(0, i - 1);
      const t0 = prevIdx === 0 && i === 0 ? 0 : samples[prevIdx].timeSec;
      const t1 = samples[i].timeSec;
      const span = Math.max(0.0001, t1 - t0);
      const frac = Math.max(0, Math.min(1, (targetTimeSec - t0) / span));
      const res = ((prevIdx + frac) / n) % 1;
      return Math.max(0, Math.min(0.9999, Number.isFinite(res) ? res : 0));
    }
  }
  return 0.999;
}

export default function TrackScene3D({
  primary,
  comparison,
  comparisons = [],
  sampleIndex,
  playing = true,
  playbackSpeed = 1,
  onProgressTick,
  colorMode = 'speed',
  cameraPreset = 'overview',
  trackView = false,
  theme = 'dark',
}) {
  const containerRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const playingRef = useRef(playing);
  const speedRef = useRef(playbackSpeed);
  const cameraPresetRef = useRef(cameraPreset);
  const onTickRef = useRef(onProgressTick);
  const progressRef = useRef(0);
  const lastExternalIdxRef = useRef(sampleIndex);

  playingRef.current = playing;
  speedRef.current = playbackSpeed;
  cameraPresetRef.current = cameraPreset;
  onTickRef.current = onProgressTick;

  // Sync manual scrubs from slider or charts into continuous 60fps progressRef
  useEffect(() => {
    if (!primary?.samples?.length) return;
    if (Math.abs(sampleIndex - lastExternalIdxRef.current) > 1 || !playing) {
      progressRef.current = sampleIndex / primary.samples.length;
    }
  }, [sampleIndex, playing, primary]);

  const activeComparisons = comparisons.length ? comparisons : comparison ? [comparison] : [];

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !primary?.samples?.length) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const isLight = theme === 'light';
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(isLight ? 0xe8e3d9 : 0x131519, 0.0042);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 500);
    cameraRef.current = camera;
    if (cameraPresetRef.current === 'top') {
      camera.position.set(0, 68, 0.1);
    } else {
      camera.position.set(0, 42, 52);
    }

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
    controlsRef.current = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;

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

    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x262930, 0.85));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(28, 52, 24);
    scene.add(dirLight);

    const rawPts = primary.samples.map((s) => new THREE.Vector3(s.point[0], s.point[1], s.point[2]));
    const box = new THREE.Box3().setFromPoints(rawPts);
    const center = box.getCenter(new THREE.Vector3());
    const centeredPts = rawPts.map((p) => p.clone().sub(center));

    const curve = new THREE.CatmullRomCurve3(centeredPts, true, 'catmullrom', 0.5);
    curve.arcLengthDivisions = 600;

    if (trackView) {
      const trackSurface = buildTrackSurfaceGroup(curve, 640, 1.9);
      scene.add(trackSurface);
    }

    // Smooth 640-segment racing line tube
    const tubularSegments = 640;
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

    const trackMesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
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

    [0.333, 0.666].forEach((tVal, idx) => {
      const sPt = curve.getPointAt(tVal);
      const pylon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x38bdf8 : 0xf59e0b })
      );
      pylon.position.set(sPt.x, sPt.y + 0.8, sPt.z);
      scene.add(pylon);
    });

    const carScale = trackView ? 0.68 : 1.0;
    const primaryCar = createF1CarMesh(primary.driver.color, carScale, 1, primary.tyre?.color || '#e84a27');
    scene.add(primaryCar);

    const compareCars = activeComparisons.map((cmp) => {
      const car = createF1CarMesh(cmp.driver?.color || '#ffffff', carScale * 0.94, 0.94, cmp.tyre?.color || '#f59e0b');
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

    const up = new THREE.Vector3(0, 1, 0);
    const laneOffsets = [0, -0.98, 0.98, -0.5, 0.5];
    const yOffset = trackView ? 0.045 : 0.25;
    const nSamples = primary.samples.length;
    const baseLapDurationSec = 14;
    const tmpMat = new THREE.Matrix4();
    const targetQuat = new THREE.Quaternion();
    let initializedHeading = false;

    let animId;
    let lastTime = performance.now();
    let lastUiSync = 0;
    let slowFrames = 0;

    const orientCarSmoothly = (car, pos, lookPos, dt) => {
      tmpMat.lookAt(lookPos, pos, up);
      targetQuat.setFromRotationMatrix(tmpMat);
      if (!initializedHeading) {
        car.quaternion.copy(targetQuat);
      } else {
        car.quaternion.slerp(targetQuat, 1 - Math.exp(-12 * dt));
      }
    };

    const animate = (now) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.max(0.001, Math.min(0.05, (now - lastTime) / 1000));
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

      if (playingRef.current && Number.isFinite(dt)) {
        progressRef.current = (progressRef.current + (dt * speedRef.current) / baseLapDurationSec) % 1;
      }

      const rawT = Number.isFinite(progressRef.current) ? progressRef.current : 0;
      const t = Math.max(0, Math.min(0.9999, ((rawT % 1) + 1) % 1));
      const sampleIdx = Math.floor(t * nSamples) % nSamples;

      if (now - lastUiSync > 65) {
        lastUiSync = now;
        lastExternalIdxRef.current = sampleIdx;
        onTickRef.current?.(sampleIdx);
      }

      const p1 = curve.getPointAt(t);
      const tan1 = curve.getTangentAt(t).normalize();
      const side1 = new THREE.Vector3().crossVectors(tan1, up).normalize();
      const p1Pos = p1.clone().addScaledVector(side1, laneOffsets[0]);
      const p1Look = p1Pos.clone().add(tan1);

      primaryCar.position.set(p1Pos.x, p1Pos.y + yOffset, p1Pos.z);
      orientCarSmoothly(primaryCar, primaryCar.position, new THREE.Vector3(p1Look.x, p1Look.y + yOffset, p1Look.z), dt);
      ringMesh.position.set(p1Pos.x, p1Pos.y + yOffset + 0.04, p1Pos.z);

      const s0 = primary.samples[sampleIdx];
      const s1 = primary.samples[(sampleIdx + 1) % nSamples];
      const subFrac = (t * nSamples) - Math.floor(t * nSamples);
      const p1Time = s0.timeSec + (s1.timeSec >= s0.timeSec ? (s1.timeSec - s0.timeSec) * subFrac : 0);

      compareCars.forEach(({ car, telemetry: cmp }, cIdx) => {
        if (!cmp?.samples?.length) return;
        const cmpT = findContinuousProgressForTime(cmp.samples, p1Time);
        const p2 = curve.getPointAt(cmpT);
        const tan2 = curve.getTangentAt(cmpT).normalize();
        const side2 = new THREE.Vector3().crossVectors(tan2, up).normalize();
        const lane = laneOffsets[(cIdx + 1) % laneOffsets.length];
        const cPos = p2.clone().addScaledVector(side2, lane);
        const cLook = cPos.clone().add(tan2);

        car.position.set(cPos.x, cPos.y + yOffset, cPos.z);
        orientCarSmoothly(car, car.position, new THREE.Vector3(cLook.x, cLook.y + yOffset, cLook.z), dt);
      });
      initializedHeading = true;

      // Smooth wheel spin
      const wheelSpin = ((s0?.speed || 180) / 40) * dt * 2.5;
      primaryCar.userData.wheels?.forEach((w) => {
        w.rotation.x += wheelSpin;
      });
      compareCars.forEach(({ car }) => {
        car.userData.wheels?.forEach((w) => {
          w.rotation.x += wheelSpin;
        });
      });

      // Smooth frame-rate-independent Chase Cam damping
      if (cameraPresetRef.current === 'chase') {
        const camSmooth = 1 - Math.exp(-8 * dt);
        controls.target.lerp(p1Pos, camSmooth);
        const chaseOffset = tan1.clone().multiplyScalar(-8.5).add(new THREE.Vector3(0, 4.2, 0));
        camera.position.lerp(p1Pos.clone().add(chaseOffset), 1 - Math.exp(-6 * dt));
      }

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
