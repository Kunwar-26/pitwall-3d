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
 * Builds a stylized 3D Formula 1 car mesh facing +Z.
 */
function createF1CarMesh(teamColorHex, scale = 1, opacity = 1) {
  const group = new THREE.Group();
  const isTransparent = opacity < 1;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(teamColorHex),
    emissive: new THREE.Color(teamColorHex),
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.4,
    transparent: isTransparent,
    opacity,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.6,
    metalness: 0.2,
    transparent: isTransparent,
    opacity,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.85,
    transparent: isTransparent,
    opacity,
  });

  // Main monocoque body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 2.2), bodyMat);
  body.position.set(0, 0.28, 0);
  group.add(body);

  // Tapered nose cone (+Z front)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.9), bodyMat);
  nose.position.set(0, 0.23, 1.35);
  group.add(nose);

  // Sidepods
  const sidepodGeo = new THREE.BoxGeometry(1.1, 0.22, 1.0);
  const sidepods = new THREE.Mesh(sidepodGeo, bodyMat);
  sidepods.position.set(0, 0.25, -0.1);
  group.add(sidepods);

  // Cockpit & halo + helmet
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.55), darkMat);
  cockpit.position.set(0, 0.44, 0.05);
  group.add(cockpit);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(teamColorHex),
      emissiveIntensity: 0.3,
      transparent: isTransparent,
      opacity,
    })
  );
  helmet.position.set(0, 0.54, 0.05);
  group.add(helmet);

  // Engine airbox / shark fin
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.75), bodyMat);
  airbox.position.set(0, 0.48, -0.55);
  group.add(airbox);

  // Front wing
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.34), darkMat);
  frontWing.position.set(0, 0.14, 1.65);
  group.add(frontWing);

  // Rear wing
  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.32), darkMat);
  rearWing.position.set(0, 0.66, -1.15);
  group.add(rearWing);

  const rearWingEndplateL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.36), bodyMat);
  rearWingEndplateL.position.set(-0.6, 0.48, -1.15);
  group.add(rearWingEndplateL);

  const rearWingEndplateR = rearWingEndplateL.clone();
  rearWingEndplateR.position.x = 0.6;
  group.add(rearWingEndplateR);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelPositions = [
    [-0.64, 0.24, 0.95],
    [0.64, 0.24, 0.95],
    [-0.68, 0.24, -0.82],
    [0.68, 0.24, -0.82],
  ];
  wheelPositions.forEach(([x, y, z]) => {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(x, y, z);
    group.add(wheel);
  });

  group.scale.setScalar(scale);
  return group;
}

/**
 * Builds a flat asphalt track ribbon + kerbs along the Catmull-Rom curve.
 */
function buildTrackSurfaceGroup(curve, segments = 360, halfWidth = 1.65) {
  const trackGroup = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);

  const roadPositions = [];
  const roadIndices = [];
  const kerbLPositions = [];
  const kerbRPositions = [];
  const kerbColors = [];
  const kerbIndices = [];

  for (let i = 0; i <= segments; i++) {
    const t = (i % segments) / segments;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = pt.clone().addScaledVector(side, -halfWidth);
    const right = pt.clone().addScaledVector(side, halfWidth);
    roadPositions.push(left.x, left.y + 0.02, left.z, right.x, right.y + 0.02, right.z);

    // Outer kerbs
    const kerbWidth = 0.28;
    const kLOut = pt.clone().addScaledVector(side, -(halfWidth + kerbWidth));
    const kROut = pt.clone().addScaledVector(side, halfWidth + kerbWidth);
    kerbLPositions.push(kLOut.x, kLOut.y + 0.03, kLOut.z, left.x, left.y + 0.03, left.z);
    kerbRPositions.push(right.x, right.y + 0.03, right.z, kROut.x, kROut.y + 0.03, kROut.z);

    const isRed = Math.floor(i / 3) % 2 === 0;
    const kc = isRed ? new THREE.Color('#e10600') : new THREE.Color('#f4f6f9');
    kerbColors.push(kc.r, kc.g, kc.b, kc.r, kc.g, kc.b);

    if (i < segments) {
      const base = i * 2;
      roadIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      kerbIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x222732,
    roughness: 0.85,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  trackGroup.add(new THREE.Mesh(roadGeo, roadMat));

  const makeKerbMesh = (positions) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(kerbColors, 3));
    geo.setIndex(kerbIndices);
    geo.computeVertexNormals();
    return new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
    );
  };

  trackGroup.add(makeKerbMesh(kerbLPositions));
  trackGroup.add(makeKerbMesh(kerbRPositions));

  // Start/Finish overhead gantry
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const gantry = new THREE.Group();
  const pillarGeo = new THREE.BoxGeometry(0.25, 2.8, 0.25);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, metalness: 0.5, roughness: 0.4 });
  const pLeft = new THREE.Mesh(pillarGeo, pillarMat);
  pLeft.position.set(-halfWidth - 0.3, 1.4, 0);
  const pRight = new THREE.Mesh(pillarGeo, pillarMat);
  pRight.position.set(halfWidth + 0.3, 1.4, 0);
  const crossbar = new THREE.Mesh(
    new THREE.BoxGeometry((halfWidth + 0.4) * 2, 0.48, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.4 })
  );
  crossbar.position.set(0, 2.7, 0);
  gantry.add(pLeft, pRight, crossbar);
  gantry.position.copy(startPt);
  gantry.lookAt(startPt.clone().add(startTan));
  trackGroup.add(gantry);

  return trackGroup;
}

export default function TrackScene3D({
  primary,
  comparison,
  sampleIndex,
  colorMode = 'speed',
  cameraPreset = 'overview',
  trackView = false,
  theme = 'dark',
}) {
  const containerRef = useRef(null);
  const carsRef = useRef({ primaryCar: null, compareCar: null, ringMesh: null, centeredPts: [] });
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !primary?.samples?.length) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const isLight = theme === 'light';
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(isLight ? 0xe8e3d9 : 0x131519, 0.0055);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 500);
    camera.position.set(0, 42, 52);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controlsRef.current = controls;

    // Ground / Grid
    if (trackView) {
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(140, 140),
        new THREE.MeshStandardMaterial({
          color: isLight ? 0xded9ce : 0x141816,
          roughness: 0.95,
        })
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

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
    dirLight.position.set(25, 48, 25);
    scene.add(dirLight);

    // Centered 3D track curve
    const rawPts = primary.samples.map((s) => new THREE.Vector3(s.point[0], s.point[1], s.point[2]));
    const box = new THREE.Box3().setFromPoints(rawPts);
    const center = box.getCenter(new THREE.Vector3());
    const centeredPts = rawPts.map((p) => p.clone().sub(center));

    const curve = new THREE.CatmullRomCurve3(centeredPts, true);

    if (trackView) {
      const trackSurface = buildTrackSurfaceGroup(curve, 360, 1.7);
      scene.add(trackSurface);
    }

    // Racing line / telemetry tube
    const tubularSegments = 360;
    const tubeRadius = trackView ? 0.16 : 0.42;
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, 10, true);

    const posAttr = tubeGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const radialSegments = 10;
    const vertsPerRing = radialSegments + 1;

    for (let i = 0; i <= tubularSegments; i++) {
      const sampleIdx = Math.floor((i / tubularSegments) * primary.samples.length) % primary.samples.length;
      const sample = primary.samples[sampleIdx];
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

    const tubeMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.2,
    });
    const trackMesh = new THREE.Mesh(tubeGeo, tubeMat);
    if (trackView) trackMesh.position.y = 0.08;
    scene.add(trackMesh);

    // Start/Finish marker for non-trackView
    if (!trackView) {
      const startPt = centeredPts[0];
      const startFlag = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 2.2, 2.4),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333 })
      );
      startFlag.position.set(startPt.x, startPt.y + 1.1, startPt.z);
      scene.add(startFlag);
    }

    // 3D F1 Car Models
    const primaryCar = createF1CarMesh(primary.driver.color, trackView ? 1.15 : 1.35, 1);
    const carLight = new THREE.PointLight(new THREE.Color(primary.driver.color), 2.2, 12);
    carLight.position.set(0, 1.4, 0.5);
    primaryCar.add(carLight);
    scene.add(primaryCar);

    // Sector 2 & 3 trackside pylons
    [0.333, 0.666].forEach((tVal, idx) => {
      const sPt = curve.getPointAt(tVal);
      const pylon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 1.6, 12),
        new THREE.MeshStandardMaterial({
          color: idx === 0 ? 0x00d2be : 0xffb800,
          emissive: idx === 0 ? 0x00d2be : 0xffb800,
          emissiveIntensity: 0.6,
        })
      );
      pylon.position.set(sPt.x, sPt.y + 0.8, sPt.z);
      scene.add(pylon);
    });

    const compareCar = createF1CarMesh(
      comparison?.driver?.color || '#ffffff',
      trackView ? 1.0 : 1.15,
      0.88
    );
    scene.add(compareCar);

    const ringGeo = new THREE.RingGeometry(1.55, 1.9, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    scene.add(ringMesh);

    carsRef.current = { primaryCar, compareCar, ringMesh, centeredPts };

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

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
  }, [primary, comparison, colorMode, trackView, theme]);

  // Update 3D F1 car positions & heading along the spline
  useEffect(() => {
    const { primaryCar, compareCar, ringMesh, centeredPts } = carsRef.current;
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

    if (comparison?.samples?.length && compareCar) {
      const p1Time = primary.samples[idx].timeSec;
      let cmpIdx = comparison.samples.findIndex((s) => s.timeSec >= p1Time);
      if (cmpIdx === -1) cmpIdx = total - 1;
      const cmpNextIdx = (cmpIdx + 1) % total;
      const p2 = centeredPts[cmpIdx];
      const p2Next = centeredPts[cmpNextIdx];
      compareCar.position.set(p2.x, p2.y + yOffset, p2.z);
      compareCar.lookAt(p2Next.x, p2Next.y + yOffset, p2Next.z);
    }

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
