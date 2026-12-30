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

  // Clean bright white-cream T20 cricket ball leather (subtle studio gradient, no dirty blotches)
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#eae8e2");
  grad.addColorStop(0.25, "#f7f6f2");
  grad.addColorStop(0.5, "#fbfaf7");
  grad.addColorStop(0.75, "#f5f3ee");
  grad.addColorStop(1, "#e2dfd7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, width, height);

  // Satin white lacquer polish (~0.30 roughness)
  rCtx.fillStyle = "rgb(78, 78, 78)";
  rCtx.fillRect(0, 0, width, height);

  // Ultra-fine pebbled leather micro-grain (subtle tactile feel without noisy spots)
  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 16000; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 0.6 + rand() * 1.1;
    const dark = rand() > 0.5;
    ctx.fillStyle = dark ? "rgba(182, 178, 168, 0.09)" : "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(x, y, r, r);

    const bVal = dark ? Math.floor(114 + rand() * 12) : Math.floor(132 + rand() * 14);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, r, r);

    if (rand() > 0.72) {
      const rVal = Math.floor(72 + rand() * 34);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x, y, r, r);
    }
  }

  // Subtle recessed leather seam trough & outer flap stitch lines painted directly onto map for crisp backing
  const seamY = height / 2;
  const troughGrad = ctx.createLinearGradient(0, seamY - 34, 0, seamY + 34);
  troughGrad.addColorStop(0, "rgba(170, 165, 152, 0)");
  troughGrad.addColorStop(0.22, "rgba(155, 148, 134, 0.14)");
  troughGrad.addColorStop(0.5, "rgba(120, 114, 98, 0.24)");
  troughGrad.addColorStop(0.78, "rgba(155, 148, 134, 0.14)");
  troughGrad.addColorStop(1, "rgba(170, 165, 152, 0)");
  ctx.fillStyle = troughGrad;
  ctx.fillRect(0, seamY - 34, width, 68);

  // Subtle debossed /// CF leather stamp matching studio ball aesthetic
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = "#3f3a34";
  ctx.translate(width * 0.62, seamY + 95);
  ctx.transform(1, 0, -0.24, 1, 0, 0);
  ctx.fillRect(0, 0, 7, 26);
  ctx.fillRect(12, 0, 7, 26);
  ctx.fillRect(24, 0, 7, 26);
  ctx.font = "700 28px 'Space Grotesk', sans-serif";
  ctx.fillText("CF", 40, 24);
  ctx.restore();

  // Subtle inner leather join crease
  ctx.strokeStyle = "rgba(110, 104, 92, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, seamY);
  ctx.lineTo(width, seamY);
  ctx.stroke();

  bCtx.fillStyle = "#a8a8a8";
  bCtx.fillRect(0, seamY - 22, width, 44);
  rCtx.fillStyle = "rgb(148, 148, 148)";
  rCtx.fillRect(0, seamY - 22, width, 44);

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

function buildStudioEnvTexture(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x080808);

  // Neutral top studio softboxes for crisp white leather specular contrast
  const floodMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const warmBounceMat = new THREE.MeshBasicMaterial({ color: 0xff7a22 });
  const bankGeo = new THREE.PlaneGeometry(4.6, 2.6);
  const bankPositions: [number, number, number, THREE.Material][] = [
    [5.8, 6.2, 5.2, floodMat],
    [-5.5, 5.4, 4.8, floodMat],
    [4.8, -3.4, -2.5, warmBounceMat],
    [-5.4, 3.8, -4.8, warmBounceMat],
  ];
  for (const [x, y, z, mat] of bankPositions) {
    const mesh = new THREE.Mesh(bankGeo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  }

  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshBasicMaterial({ color: 0x101010 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -6;
  envScene.add(floor);

  const envRT = pmrem.fromScene(envScene, 0.035);

  bankGeo.dispose();
  floodMat.dispose();
  warmBounceMat.dispose();
  floorGeo.dispose();
  floorMat.dispose();
  pmrem.dispose();

  return envRT;
}

function createKookaburraSeam(ballRadius: number): {
  group: THREE.Group;
  dispose: () => void;
} {
  const seamGroup = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Subtle cream leather center ridge welts flanking equator join
  const weltMat = new THREE.MeshStandardMaterial({
    color: 0xe6e1d4,
    roughness: 0.52,
    metalness: 0.02,
  });
  disposables.push(weltMat);

  for (const latOffset of [-0.014, 0.014]) {
    const ringRadius = Math.cos(latOffset) * (ballRadius + 0.002);
    const yPos = Math.sin(latOffset) * ballRadius;
    const weltGeo = new THREE.TorusGeometry(ringRadius, 0.016, 10, 96);
    disposables.push(weltGeo);
    const welt = new THREE.Mesh(weltGeo, weltMat);
    welt.rotation.x = Math.PI / 2;
    welt.position.y = yPos;
    seamGroup.add(welt);
  }

  // Classic 6-row white cricket ball seam with wide, bold chevron stitches:
  const stitchCount = 52;
  const rows: {
    lat: number;
    phase: number;
    tilt: number;
    isBlack: boolean;
    radiusScale: number;
  }[] = [
    // Wide center cream-white chevron zigzag seam
    { lat: -0.028, phase: 0, tilt: 0.64, isBlack: false, radiusScale: 1.015 },
    { lat: 0.028, phase: Math.PI / stitchCount, tilt: -0.64, isBlack: false, radiusScale: 1.015 },
    // Mid black zigzag rows (wider spacing)
    { lat: -0.092, phase: 0, tilt: 0.68, isBlack: true, radiusScale: 1.009 },
    { lat: 0.092, phase: Math.PI / stitchCount, tilt: -0.68, isBlack: true, radiusScale: 1.009 },
    // Outer black zigzag rows (wider spacing)
    { lat: -0.142, phase: Math.PI / stitchCount, tilt: -0.68, isBlack: true, radiusScale: 1.006 },
    { lat: 0.142, phase: 0, tilt: 0.68, isBlack: true, radiusScale: 1.006 },
  ];

  // Wider, bolder stitch capsules that read clearly as cricket ball seam threads
  const stitchGeo = new THREE.CapsuleGeometry(0.0155, 0.056, 4, 8);
    const seamRingCountMat = new THREE.Color(0xf6f2ea);
    void seamRingCountMat;
    const creamThreadMat = new THREE.MeshStandardMaterial({
      color: 0xf6f1e6,
      roughness: 0.44,
      metalness: 0.02,
    });
    const blackThreadMat = new THREE.MeshStandardMaterial({
      color: 0x9c9284,
      roughness: 0.48,
      metalness: 0.04,
    });
  disposables.push(stitchGeo, creamThreadMat, blackThreadMat);

  const creamMesh = new THREE.InstancedMesh(stitchGeo, creamThreadMat, stitchCount * 2);
  const blackMesh = new THREE.InstancedMesh(stitchGeo, blackThreadMat, stitchCount * 4);

  const dummy = new THREE.Object3D();
  const normal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const bitangent = new THREE.Vector3();
  const basis = new THREE.Matrix4();

  let creamIdx = 0;
  let blackIdx = 0;

  for (const row of rows) {
    for (let i = 0; i < stitchCount; i++) {
      const lon = (i / stitchCount) * Math.PI * 2 + row.phase;
      // Alternating chevron direction creates realistic zigzag lock-stitch look
      const zigAngle = (i % 2 === 0 ? 1 : -1) * row.tilt;
      const latOffset = (i % 2 === 0 ? 0.011 : -0.011) + row.lat;
      const cosLat = Math.cos(latOffset);
      const sinLat = Math.sin(latOffset);
      const r = ballRadius * row.radiusScale;

      normal.set(Math.cos(lon) * cosLat, sinLat, Math.sin(lon) * cosLat).normalize();
      dummy.position.copy(normal).multiplyScalar(r);

      tangent.set(-Math.sin(lon), 0, Math.cos(lon)).normalize();
      bitangent.crossVectors(normal, tangent).normalize();
      const stitchDir = tangent
        .clone()
        .multiplyScalar(Math.cos(zigAngle))
        .addScaledVector(bitangent, Math.sin(zigAngle))
        .normalize();
      const stitchSide = new THREE.Vector3().crossVectors(normal, stitchDir).normalize();

      basis.makeBasis(stitchSide, stitchDir, normal);
      dummy.quaternion.setFromRotationMatrix(basis);
      dummy.updateMatrix();

      if (row.isBlack) {
        blackMesh.setMatrixAt(blackIdx++, dummy.matrix);
      } else {
        creamMesh.setMatrixAt(creamIdx++, dummy.matrix);
      }
    }
  }

  creamMesh.instanceMatrix.needsUpdate = true;
  blackMesh.instanceMatrix.needsUpdate = true;
  seamGroup.add(creamMesh);
  seamGroup.add(blackMesh);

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
    renderer.toneMappingExposure = 1.06;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height, false);
    renderer.domElement.className = "cricket-ball-canvas";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = buildStudioEnvTexture(renderer);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.0, 6.0);

    // Dramatic studio lighting with warm orange rim illumination on obsidian black
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x141414, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.25);
    keyLight.position.set(-4.2, 5.4, 5.4);
    scene.add(keyLight);

    const rimOrange = new THREE.PointLight(0xff6500, 5.4, 15);
    rimOrange.position.set(4.1, -2.6, -2.1);
    scene.add(rimOrange);

    const backRim = new THREE.PointLight(0xff8533, 2.8, 14);
    backRim.position.set(3.4, 2.2, -3.5);
    scene.add(backRim);

    const bottomFill = new THREE.PointLight(0x3a2618, 1.15, 11);
    bottomFill.position.set(0.2, -4.1, 2.2);
    scene.add(bottomFill);

    const ballRadius = 1.28;
    const { map, bumpMap, roughnessMap } = createLeatherTextures();
    const sphereGeo = new THREE.SphereGeometry(ballRadius, 72, 72);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.032,
      roughnessMap,
      roughness: 0.65,
      metalness: 0.02,
      clearcoat: 0.34,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.85,
    });

    const parallaxGroup = new THREE.Group();
    const axisGroup = new THREE.Group();
    // Iconic diagonal pitch presentation (vertical-diagonal curved seam arc)
    axisGroup.rotation.z = 1.18;
    axisGroup.rotation.x = 0.24;

    const spinGroup = new THREE.Group();
    const ballMesh = new THREE.Mesh(sphereGeo, ballMat);
    spinGroup.add(ballMesh);

    const seam = createKookaburraSeam(ballRadius);
    spinGroup.add(seam.group);

    axisGroup.add(spinGroup);
    parallaxGroup.add(axisGroup);
    scene.add(parallaxGroup);

    // Subtle diffused shadow safely below the sphere
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext("2d")!;
    const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
    sGrad.addColorStop(0, "rgba(2, 6, 14, 0.58)");
    sGrad.addColorStop(0.55, "rgba(2, 6, 14, 0.22)");
    sGrad.addColorStop(1, "rgba(2, 6, 14, 0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(2.7, 0.72);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.set(0, -1.52, -0.15);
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
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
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

      // Smooth, composed studio rotation matching the reference aesthetic
      spinGroup.rotation.y += delta * 0.85;
      spinGroup.rotation.x = Math.sin(elapsed * 0.65) * 0.12;

      const bob = Math.sin(elapsed * 1.5) * 0.045;
      parallaxGroup.position.y = bob;
      const shadowScale = 1 - bob * 1.25;
      shadowPlane.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = 0.8 - bob * 0.9;

      const damp = 1 - Math.exp(-delta * 5.0);
      parallaxGroup.rotation.y += (pointerX * 0.25 - parallaxGroup.rotation.y) * damp;
      parallaxGroup.rotation.x += (pointerY * 0.18 - parallaxGroup.rotation.x) * damp;

      renderer.render(scene, camera);
      setWebglReady((prev) => (prev ? prev : true));
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      seam.dispose();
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
