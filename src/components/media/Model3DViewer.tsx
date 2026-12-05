"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaViewerProps } from "./types";
import { Box, Maximize2, RotateCcw, RotateCw } from "lucide-react";

/**
 * Interactive 3D GLB/glTF viewer backed by Three.js + GLTFLoader + OrbitControls
 * (dynamically loaded ONLY after the user clicks Load 3D or opens the lightbox).
 * Poster-first, auto-rotate toggle (respects prefers-reduced-motion), keyboard arrows.
 */
export function Model3DViewer({
  item,
  projectTitle = "3D Model",
  palette,
  accent,
  accentInk,
  cardStyle,
  inLightbox = false,
  onOpenLightbox,
}: MediaViewerProps) {
  const [loadedScene, setLoadedScene] = useState(inLightbox);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<{
    autoRotate: boolean;
    reset: () => void;
    update: () => void;
  } | null>(null);
  const modelRootRef = useRef<{ rotation: { y: number; x: number } } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setAutoRotate(!reduced);
  }, []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    if (!loadedScene || !mountRef.current) return;
    let disposed = false;
    let frameId = 0;
    let renderer: import("three").WebGLRenderer | null = null;
    let resizeObserver: ResizeObserver | null = null;

    async function initThree() {
      const container = mountRef.current;
      if (!container) return;
      setLoading(true);
      setError(null);

      try {
        const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/controls/OrbitControls.js"),
        ]);

        if (disposed || !mountRef.current) return;

        const width = container.clientWidth || 640;
        const height = container.clientHeight || 420;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(palette.surfaceAlt);

        const camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 1000);
        camera.position.set(2.4, 1.8, 3.2);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.innerHTML = "";
        container.appendChild(renderer.domElement);

        // Studio lighting
        const hemi = new THREE.HemisphereLight(0xffffff, 0x444440, 1.4);
        scene.add(hemi);
        const dir1 = new THREE.DirectionalLight(0xffffff, 1.8);
        dir1.position.set(5, 8, 6);
        scene.add(dir1);
        const dir2 = new THREE.DirectionalLight(0xff5a36, 0.45);
        dir2.position.set(-5, 2, -4);
        scene.add(dir2);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.autoRotate = autoRotate;
        controls.autoRotateSpeed = 1.6;
        controlsRef.current = controls;

        const loader = new GLTFLoader();
        loader.load(
          item.url,
          (gltf) => {
            if (disposed) return;
            const root = gltf.scene;
            // Center & fit model cleanly into unit sphere
            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scale = 2.0 / maxDim;
            root.scale.setScalar(scale);
            root.position.sub(center.multiplyScalar(scale));
            scene.add(root);
            modelRootRef.current = root;
            controls.target.set(0, 0, 0);
            controls.update();
            setLoading(false);
          },
          undefined,
          () => {
            if (!disposed) {
              setError("Could not load 3D model file.");
              setLoading(false);
            }
          }
        );

        resizeObserver = new ResizeObserver(() => {
          if (!container || !renderer) return;
          const w = container.clientWidth || 640;
          const h = container.clientHeight || 420;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        });
        resizeObserver.observe(container);

        const animate = () => {
          if (disposed) return;
          frameId = window.requestAnimationFrame(animate);
          controls.update();
          renderer?.render(scene, camera);
        };
        animate();
      } catch {
        if (!disposed) {
          setError("WebGL 3D preview is unavailable in this browser.");
          setLoading(false);
        }
      }
    }

    void initThree();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      renderer?.dispose();
      controlsRef.current = null;
      modelRootRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedScene, item.url]);

  return (
    <div className="overflow-hidden" style={inLightbox ? undefined : cardStyle}>
      <div
        className="relative aspect-[16/10] w-full overflow-hidden"
        style={{
          backgroundColor: palette.surfaceAlt,
          minHeight: inLightbox ? "60vh" : "300px",
        }}
      >
        {!loadedScene ? (
          <button
            type="button"
            onClick={() => setLoadedScene(true)}
            aria-label={`Load interactive 3D model: ${item.alt_text || projectTitle}`}
            className="group relative flex h-full w-full flex-col items-center justify-center gap-3 p-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {item.poster_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.poster_url}
                alt={item.alt_text || `${projectTitle} 3D poster`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity group-hover:opacity-95"
              />
            ) : null}
            <div
              className="relative z-10 flex flex-col items-center gap-2 rounded-2xl border-2 px-6 py-4 text-center"
              style={{
                backgroundColor: palette.surface,
                color: palette.ink,
                borderColor: palette.border,
                boxShadow: `4px 4px 0 ${palette.border}`,
              }}
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl border-2"
                style={{
                  backgroundColor: accent,
                  color: accentInk,
                  borderColor: palette.border,
                }}
              >
                <Box className="h-5 w-5" />
              </span>
              <span className="text-sm font-extrabold">
                Load interactive 3D model
              </span>
              <span className="text-xs font-semibold" style={{ color: palette.muted }}>
                GLB / glTF · Drag to orbit, scroll to zoom
              </span>
            </div>
          </button>
        ) : (
          <div
            tabIndex={0}
            aria-label={`Interactive 3D viewer for ${item.alt_text || projectTitle}. Use arrow keys to rotate.`}
            onKeyDown={(e) => {
              const root = modelRootRef.current;
              if (!root) return;
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                root.rotation.y -= 0.2;
              } else if (e.key === "ArrowRight") {
                e.preventDefault();
                root.rotation.y += 0.2;
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                root.rotation.x -= 0.15;
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                root.rotation.x += 0.15;
              }
            }}
            className="relative h-full w-full focus-visible:outline-2"
          >
            <div ref={mountRef} className="h-full w-full" />

            {loading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                <span
                  className="rounded-xl border-2 px-4 py-2 text-xs font-extrabold"
                  style={{
                    backgroundColor: palette.surface,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  Loading 3D scene...
                </span>
              </div>
            )}

            {error && (
              <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                <p
                  className="rounded-xl border-2 px-4 py-3 text-xs font-bold"
                  style={{
                    backgroundColor: palette.surface,
                    color: palette.ink,
                    borderColor: palette.border,
                  }}
                >
                  {error}
                </p>
              </div>
            )}

            {/* 3D Controls overlay */}
            <div className="absolute left-3 bottom-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                aria-pressed={autoRotate}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                style={{
                  backgroundColor: autoRotate ? accent : palette.surface,
                  color: autoRotate ? accentInk : palette.ink,
                  borderColor: palette.border,
                  boxShadow: `2px 2px 0 ${palette.border}`,
                }}
              >
                <RotateCw className="h-3.5 w-3.5" />
                {autoRotate ? "Auto-rotate on" : "Auto-rotate off"}
              </button>
              <button
                type="button"
                onClick={() => {
                  controlsRef.current?.reset();
                  if (modelRootRef.current) {
                    modelRootRef.current.rotation.x = 0;
                    modelRootRef.current.rotation.y = 0;
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {(item.caption || (!inLightbox && onOpenLightbox)) && !inLightbox && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t-2 px-5 py-3"
          style={{ borderColor: `${palette.border}22` }}
        >
          {item.caption ? (
            <p className="text-xs font-medium" style={{ color: palette.muted }}>
              {item.caption}
            </p>
          ) : (
            <span />
          )}
          {onOpenLightbox && (
            <button
              type="button"
              onClick={onOpenLightbox}
              aria-label="Open 3D model in lightbox"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: palette.surfaceAlt,
                color: palette.ink,
                borderColor: palette.border,
              }}
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              Expand
            </button>
          )}
        </div>
      )}
    </div>
  );
}
