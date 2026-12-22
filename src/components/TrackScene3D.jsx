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
  if (brake > 15) {
    return new THREE.Color('#ff2a2a');
  }
  if (throttle > 85) {
    return new THREE.Color('#00e676');
  }
  return new THREE.Color('#ffb800');
}

export default function TrackScene3D({
  primary,
  comparison,
  sampleIndex,
  colorMode = 'speed',
  cameraPreset = 'overview',
}) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const carsRef = useRef({ primaryMesh: null, compareMesh: null, ringMesh: null });
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !primary?.samples?.length) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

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

    // Subtle spatial grid
    const grid = new THREE.GridHelper(90, 30, 0x263248, 0x151c28);
    grid.position.y = -0.8;
    scene.add(grid);

    // Ambient + directional lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(25, 45, 25);
    scene.add(dirLight);

    // Build centered 3D track curve
    const rawPts = primary.samples.map((s) => new THREE.Vector3(s.point[0], s.point[1], s.point[2]));
    const box = new THREE.Box3().setFromPoints(rawPts);
    const center = box.getCenter(new THREE.Vector3());
    const centeredPts = rawPts.map((p) => p.clone().sub(center));

    const curve = new THREE.CatmullRomCurve3(centeredPts, true);
    const tubularSegments = 360;
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.42, 10, true);

    // Vertex colors based on speed or throttle/brake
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
    scene.add(trackMesh);

    // Start/Finish marker
    const startPt = centeredPts[0];
    const startFlagGeo = new THREE.BoxGeometry(0.4, 2.2, 2.4);
    const startFlagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x333333 });
    const startFlag = new THREE.Mesh(startFlagGeo, startFlagMat);
    startFlag.position.set(startPt.x, startPt.y + 1.1, startPt.z);
    scene.add(startFlag);

    // Car markers
    const carGeo = new THREE.SphereGeometry(0.85, 20, 20);
    const primaryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(primary.driver.color),
      emissive: new THREE.Color(primary.driver.color),
      emissiveIntensity: 0.6,
    });
    const primaryMesh = new THREE.Mesh(carGeo, primaryMat);
    scene.add(primaryMesh);

    const compareMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(comparison?.driver?.color || '#ffffff'),
      emissive: new THREE.Color(comparison?.driver?.color || '#ffffff'),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.85,
    });
    const compareMesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 16), compareMat);
    scene.add(compareMesh);

    const ringGeo = new THREE.RingGeometry(1.1, 1.45, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    scene.add(ringMesh);

    carsRef.current = { primaryMesh, compareMesh, ringMesh, centeredPts };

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
  }, [primary, comparison, colorMode]);

  // Update car positions on sampleIndex change
  useEffect(() => {
    const { primaryMesh, compareMesh, ringMesh, centeredPts } = carsRef.current;
    if (!primaryMesh || !centeredPts?.length) return;

    const idx = Math.max(0, Math.min(centeredPts.length - 1, sampleIndex));
    const p1 = centeredPts[idx];
    primaryMesh.position.set(p1.x, p1.y + 0.8, p1.z);
    ringMesh.position.set(p1.x, p1.y + 0.25, p1.z);

    if (comparison?.samples?.length && compareMesh) {
      const p1Time = primary.samples[idx].timeSec;
      let cmpIdx = comparison.samples.findIndex((s) => s.timeSec >= p1Time);
      if (cmpIdx === -1) cmpIdx = centeredPts.length - 1;
      const p2 = centeredPts[cmpIdx];
      compareMesh.position.set(p2.x, p2.y + 0.72, p2.z);
    }

    if (cameraPreset === 'chase' && cameraRef.current && controlsRef.current) {
      const lookTarget = p1.clone();
      controlsRef.current.target.lerp(lookTarget, 0.2);
      const offset = new THREE.Vector3(10, 8, 12);
      cameraRef.current.position.lerp(lookTarget.clone().add(offset), 0.12);
    }
  }, [sampleIndex, primary, comparison, cameraPreset]);

  // Camera presets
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
