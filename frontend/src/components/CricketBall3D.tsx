import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { StaticCricketBallSvg } from "./StaticCricketBallSvg";

function hasWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (typeof navigator !== "undefined" && navigator.userAgent.toLowerCase().includes("jsdom")) {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

function createLeatherTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d")!;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext("2d")!;

  // Organic cream-ivory T20 white leather base (not stark plastic white)
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#d9d4c7");
  grad.addColorStop(0.25, "#ece8de");
  grad.addColorStop(0.5, "#f3f0e8");
  grad.addColorStop(0.75, "#ebe6db");
  grad.addColorStop(1, "#cfc9ba");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, width, height);

  // Polished leather base roughness (~0.32 -> grayscale ~82)
  rCtx.fillStyle = "rgb(86, 86, 86)";
  rCtx.fillRect(0, 0, width, height);

  // Multi-scale pebble grain leather cells & pores
  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 11000; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 0.7 + rand() * 1.8;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? "rgba(148, 140, 124, 0.16)" : "rgba(255, 252, 245, 0.24)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bVal = dark ? Math.floor(104 + rand() * 18) : Math.floor(134 + rand() * 20);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();

    if (rand() > 0.65) {
      const rVal = Math.floor(96 + rand() * 48);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x, y, r + 1, r + 1);
    }
  }

  // Subtle match wear scuffs (faint turf & soil marks away from brand-new look)
  for (let s = 0; s < 24; s++) {
    const sx = rand() * width;
    const inLowerHalf = s % 2 === 0;
    const sy = inLowerHalf ? 295 + rand() * 145 : 65 + rand() * 145;
    const len = 16 + rand() * 34;
    const angle = (rand() - 0.5) * 0.55;
    const isGrass = s % 3 === 0;
    ctx.strokeStyle = isGrass ? "rgba(86, 118, 72, 0.12)" : "rgba(128, 114, 92, 0.13)";
    ctx.lineWidth = 1.4 + rand() * 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
    ctx.stroke();

    // Scuffs are matte (higher roughness)
    rCtx.strokeStyle = "rgb(175, 175, 175)";
    rCtx.lineWidth = 3;
    rCtx.beginPath();
    rCtx.moveTo(sx, sy);
    rCtx.lineTo(sx + Math.cos(angle) * len, sy + Math.sin(angle) * len);
    rCtx.stroke();
  }

  // Quarter-seam subtle leather join shadow line
  ctx.strokeStyle = "rgba(96, 88, 74, 0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width * 0.5, 0);
  ctx.lineTo(width * 0.5, height);
  ctx.stroke();

  // Central stitched equator welt channel (matte dark recess beneath 3D stitches)
  const seamY = height / 2;
  const seamGrad = ctx.createLinearGradient(0, seamY - 22, 0, seamY + 22);
  seamGrad.addColorStop(0, "rgba(60, 56, 48, 0)");
  seamGrad.addColorStop(0.28, "rgba(48, 56, 64, 0.16)");
  seamGrad.addColorStop(0.5, "rgba(25, 34, 46, 0.24)");
  seamGrad.addColorStop(0.72, "rgba(48, 56, 64, 0.16)");
  seamGrad.addColorStop(1, "rgba(60, 56, 48, 0)");
  ctx.fillStyle = seamGrad;
  ctx.fillRect(0, seamY - 22, width, 44);

  bCtx.fillStyle = "#b4b4b4";
  bCtx.fillRect(0, seamY - 16, width, 32);

  rCtx.fillStyle = "rgb(165, 165, 165)";
  rCtx.fillRect(0, seamY - 18, width, 36);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap, roughnessMap };
}

function buildStadiumEnvTexture(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x070c14);

  // Overhead stadium floodlight tower banks for realistic specular reflections
  const floodMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff });
  const floodWarmMat = new THREE.MeshBasicMaterial({ color: 0xd9f2ec });
  const bankGeo = new THREE.PlaneGeometry(3.8, 2.1);
  const bankPositions: [number, number, number, THREE.Material][] = [
    [6.5, 6.2, 5.5, floodMat],
    [-6.2, 5.8, 4.8, floodMat],
    [0.5, 7.2, -5.5, floodWarmMat],
    [-5.8, 4.6, -5.0, floodWarmMat],
  ];
  for (const [x, y, z, mat] of bankPositions) {
    const mesh = new THREE.Mesh(bankGeo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  }

  // Subtle green outfield ground bounce
  const turfGeo = new THREE.PlaneGeometry(24, 24);
  const turfMat = new THREE.MeshBasicMaterial({ color: 0x163826 });
  const turf = new THREE.Mesh(turfGeo, turfMat);
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = -6;
  envScene.add(turf);

  const envRT = pmrem.fromScene(envScene, 0.035);

  bankGeo.dispose();
  floodMat.dispose();
  floodWarmMat.dispose();
  turfGeo.dispose();
  turfMat.dispose();
  pmrem.dispose();

  return envRT;
}

function createRaisedSeamGeometry(ballRadius: number): {
  group: THREE.Group;
  dispose: () => void;
} {
  const seamGroup = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Two twin leather seam welt ridges around the equator
  const weltMat = new THREE.MeshStandardMaterial({
    color: 0xd7d1c4,
    roughness: 0.58,
    metalness: 0.02,
  });
  disposables.push(weltMat);

  for (const latOffset of [-0.036, 0.036]) {
    const ringRadius = Math.cos(latOffset) * (ballRadius + 0.002);
    const yPos = Math.sin(latOffset) * ballRadius;
    const weltGeo = new THREE.TorusGeometry(ringRadius, 0.016, 12, 96);
    disposables.push(weltGeo);
    const welt = new THREE.Mesh(weltGeo, weltMat);
    welt.rotation.x = Math.PI / 2;
    welt.position.y = yPos;
    seamGroup.add(welt);
  }

  // Actual 3D raised stitched threads (4 parallel rows of 72 stitches = 288 stitches)
  const stitchCount = 72;
  const rows: { lat: number; phase: number; tilt: number; isAccent: boolean }[] = [
    { lat: -0.048, phase: 0, tilt: 0.34, isAccent: false },
    { lat: -0.018, phase: 0.04, tilt: -0.34, isAccent: true },
    { lat: 0.018, phase: 0.04, tilt: 0.34, isAccent: true },
    { lat: 0.048, phase: 0, tilt: -0.34, isAccent: false },
  ];

  const stitchGeo = new THREE.CapsuleGeometry(0.0105, 0.026, 4, 8);
  const outerStitchMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    roughness: 0.45,
    metalness: 0.04,
  });
  const innerStitchMat = new THREE.MeshStandardMaterial({
    color: 0x16302b,
    roughness: 0.48,
    metalness: 0.06,
  });
  disposables.push(stitchGeo, outerStitchMat, innerStitchMat);

  const outerMesh = new THREE.InstancedMesh(stitchGeo, outerStitchMat, stitchCount * 2);
  const innerMesh = new THREE.InstancedMesh(stitchGeo, innerStitchMat, stitchCount * 2);

  const dummy = new THREE.Object3D();
  const normal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const bitangent = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  let outerIdx = 0;
  let innerIdx = 0;

  for (const row of rows) {
    for (let i = 0; i < stitchCount; i++) {
      const lon = (i / stitchCount) * Math.PI * 2 + row.phase;
      const cosLat = Math.cos(row.lat);
      const sinLat = Math.sin(row.lat);
      const r = ballRadius + 0.01;

      normal.set(Math.cos(lon) * cosLat, sinLat, Math.sin(lon) * cosLat).normalize();
      dummy.position.copy(normal).multiplyScalar(r);

      // Align capsule along angled stitch direction tangent to sphere surface
      tangent.set(-Math.sin(lon), 0, Math.cos(lon)).normalize();
      bitangent.crossVectors(normal, tangent).normalize();
      const stitchDir = tangent
        .clone()
        .multiplyScalar(Math.cos(row.tilt))
        .addScaledVector(bitangent, Math.sin(row.tilt))
        .normalize();
      const stitchSide = new THREE.Vector3().crossVectors(normal, stitchDir).normalize();

      basis.makeBasis(stitchSide, stitchDir, normal);
      dummy.quaternion.setFromRotationMatrix(basis);
      dummy.updateMatrix();

      if (row.isAccent) {
        innerMesh.setMatrixAt(innerIdx++, dummy.matrix);
      } else {
        outerMesh.setMatrixAt(outerIdx++, dummy.matrix);
      }
    }
  }

  outerMesh.instanceMatrix.needsUpdate = true;
  innerMesh.instanceMatrix.needsUpdate = true;
  seamGroup.add(outerMesh);
  seamGroup.add(innerMesh);

  return {
    group: seamGroup,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export default function CricketBall3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [useFallback, setUseFallback] = useState(false);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || !hasWebGLSupport()) {
      setUseFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setUseFallback(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 460;
    renderer.setSize(width, height, false);
    renderer.domElement.className = "cricket-ball-canvas";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = buildStadiumEnvTexture(renderer);
    scene.environment = envRT.texture;

    // Generous framing distance so complete sphere + ground shadow have clear margins
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.0, 6.4);

    // Three-point floodlight illumination + stadium turf bounce
    const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x163826, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(4.6, 5.4, 4.8);
    scene.add(keyLight);

    const rimTeal = new THREE.PointLight(0x00d4aa, 4.2, 16);
    rimTeal.position.set(-4.6, 1.8, -3.0);
    scene.add(rimTeal);

    const turfBounce = new THREE.PointLight(0x34d399, 1.25, 10);
    turfBounce.position.set(1.2, -3.6, 1.6);
    scene.add(turfBounce);

    const ballRadius = 1.32;
    const { map, bumpMap, roughnessMap } = createLeatherTextures();
    const sphereGeo = new THREE.SphereGeometry(ballRadius, 72, 72);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.055,
      roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
      clearcoat: 0.36,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.9,
    });

    const parallaxGroup = new THREE.Group();
    const axisGroup = new THREE.Group();
    // Diagonal seam presentation
    axisGroup.rotation.z = 0.56;
    axisGroup.rotation.x = 0.28;

    const spinGroup = new THREE.Group();
    const ballMesh = new THREE.Mesh(sphereGeo, ballMat);
    spinGroup.add(ballMesh);

    const raisedSeam = createRaisedSeamGeometry(ballRadius);
    spinGroup.add(raisedSeam.group);

    axisGroup.add(spinGroup);
    parallaxGroup.add(axisGroup);
    scene.add(parallaxGroup);

    // Layered soft ground shadow disc safely below ball without clipping
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext("2d")!;
    const sGrad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 122);
    sGrad.addColorStop(0, "rgba(2, 6, 14, 0.65)");
    sGrad.addColorStop(0.55, "rgba(2, 6, 14, 0.26)");
    sGrad.addColorStop(1, "rgba(2, 6, 14, 0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(3.0, 0.82);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.set(0, -1.62, -0.15);
    scene.add(shadowPlane);

    let pointerX = 0;
    let pointerY = 0;
    let isVisible = true;
    let rafId = 0;

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      pointerY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    };

    const handleResize = () => {
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });
    window.addEventListener("resize", handleResize);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.05 }
      );
      observer.observe(container);
    }

    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) {
        lastTime = now;
        return;
      }

      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += delta;

      // Smooth diagonal spin around inclined seam axis
      spinGroup.rotation.y += delta * 0.42;

      // Gentle vertical levitation with proportional shadow response
      const bob = Math.sin(elapsed * 1.25) * 0.048;
      parallaxGroup.position.y = bob;
      const shadowScale = 1 - bob * 1.4;
      shadowPlane.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = 0.84 - bob * 1.1;

      // Frame-rate-independent damped cursor parallax
      const damp = 1 - Math.exp(-delta * 4.5);
      parallaxGroup.rotation.y += (pointerX * 0.24 - parallaxGroup.rotation.y) * damp;
      parallaxGroup.rotation.x += (pointerY * 0.16 - parallaxGroup.rotation.x) * damp;

      renderer.render(scene, camera);
      setWebglReady((prev) => (prev ? prev : true));
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      raisedSeam.dispose();
      sphereGeo.dispose();
      ballMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (useFallback) {
    return <StaticCricketBallSvg />;
  }

  return (
    <div
      ref={containerRef}
      className="cricket-ball-stage"
      aria-label="Interactive 3D white cricket ball model"
      role="img"
    >
      {!webglReady && <StaticCricketBallSvg />}
    </div>
  );
}
