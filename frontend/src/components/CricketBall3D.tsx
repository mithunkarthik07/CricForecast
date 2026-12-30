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

  // White T20 leather base
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#eef2f6");
  grad.addColorStop(0.5, "#f8fafc");
  grad.addColorStop(1, "#dde3ec");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, width, height);

  // Subtle leather grain pores + match wear
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 6500; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 0.6 + rand() * 1.4;
    const shade = rand() > 0.5 ? "rgba(180,192,210,0.22)" : "rgba(255,255,255,0.28)";
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, r, r);

    const bVal = Math.floor(116 + rand() * 24);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(x, y, r, r);
  }

  // Subtle pitch scuff marks on halves
  for (let s = 0; s < 14; s++) {
    const sx = rand() * width;
    const sy = rand() * height * 0.35 + (s % 2 === 0 ? 35 : 290);
    ctx.strokeStyle = "rgba(130, 146, 165, 0.14)";
    ctx.lineWidth = 1.5 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 18 + rand() * 26, sy + (rand() - 0.5) * 14);
    ctx.stroke();
  }

  // Central stitched equator seam lines (leather crease + dark seam threads)
  const seamY = height / 2;
  ctx.fillStyle = "rgba(15, 23, 42, 0.10)";
  ctx.fillRect(0, seamY - 16, width, 32);

  bCtx.fillStyle = "#b8b8b8";
  bCtx.fillRect(0, seamY - 14, width, 28);

  // Two parallel twin-row raised stitched seam grooves
  const rowOffsets = [-9, -3.5, 3.5, 9];
  for (const offset of rowOffsets) {
    const y = seamY + offset;
    for (let x = 4; x < width; x += 14) {
      // Stitch thread
      ctx.strokeStyle = Math.abs(offset) > 6 ? "#1e293b" : "#00b894";
      ctx.lineWidth = 2.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y - 1.2);
      ctx.lineTo(x + 8, y + 1.2);
      ctx.stroke();

      // Raised stitch height
      bCtx.strokeStyle = "#ffffff";
      bCtx.lineWidth = 2.4;
      bCtx.lineCap = "round";
      bCtx.beginPath();
      bCtx.moveTo(x, y - 1.2);
      bCtx.lineTo(x + 8, y + 1.2);
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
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
    renderer.toneMappingExposure = 1.08;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height, false);
    renderer.domElement.className = "cricket-ball-canvas";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.12, 5.4);

    // Floodlight atmosphere lighting
    const ambient = new THREE.AmbientLight(0xdce8ff, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(4.5, 4.8, 5.0);
    scene.add(keyLight);

    const rimTeal = new THREE.PointLight(0x00d4aa, 5.5, 14);
    rimTeal.position.set(-4.2, 1.5, -2.5);
    scene.add(rimTeal);

    const limeBounce = new THREE.PointLight(0xc5ff35, 1.6, 12);
    limeBounce.position.set(3.2, -3.5, 2.0);
    scene.add(limeBounce);

    const { map, bumpMap } = createLeatherTextures();
    const sphereGeo = new THREE.SphereGeometry(1.52, 64, 64);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map,
      bumpMap,
      bumpScale: 0.045,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.3,
      clearcoatRoughness: 0.25,
    });

    const ballGroup = new THREE.Group();
    const ballMesh = new THREE.Mesh(sphereGeo, ballMat);
    // Tilt seam cleanly so it faces viewer at an iconic angle
    ballMesh.rotation.z = 0.48;
    ballMesh.rotation.x = 0.24;
    ballGroup.add(ballMesh);

    // Tactile raised seam cord collar around equator
    const seamRingGeo = new THREE.TorusGeometry(1.524, 0.022, 12, 96);
    const seamRingMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.1,
    });
    const seamRing = new THREE.Mesh(seamRingGeo, seamRingMat);
    seamRing.rotation.x = Math.PI / 2;
    ballMesh.add(seamRing);

    scene.add(ballGroup);

    // Soft contact ground shadow disc
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext("2d")!;
    const sGrad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
    sGrad.addColorStop(0, "rgba(0,0,0,0.58)");
    sGrad.addColorStop(0.65, "rgba(0,0,0,0.20)");
    sGrad.addColorStop(1, "rgba(0,0,0,0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(3.4, 1.1);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.set(0, -1.88, -0.2);
    scene.add(shadowPlane);

    let pointerX = 0;
    let pointerY = 0;
    let isVisible = true;
    let rafId = 0;

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const handleResize = () => {
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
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

    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const t = clock.getElapsedTime();
      ballMesh.rotation.y = t * 0.36;
      ballGroup.position.y = Math.sin(t * 1.4) * 0.08;
      ballGroup.rotation.y += (pointerX * 0.28 - ballGroup.rotation.y) * 0.06;
      ballGroup.rotation.x += (pointerY * 0.18 - ballGroup.rotation.x) * 0.06;

      renderer.render(scene, camera);
      setWebglReady((prev) => (prev ? prev : true));
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      sphereGeo.dispose();
      ballMat.dispose();
      seamRingGeo.dispose();
      seamRingMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      map.dispose();
      bumpMap.dispose();
      shadowTex.dispose();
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
