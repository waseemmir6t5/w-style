"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import styles from "./VirtualTryOnExperience.module.css";
import {
  createProceduralTryOnModel,
  type ProceduralTryOnOptions,
} from "./procedural-tryon";

export interface TryOnModelAsset {
  asset_url: string;
  asset_kind: "avatar" | "animation" | "garment" | "accessory";
  gender?: "male" | "female";
  size_profile?: string;
  product_variant_id?: number | null;
  display_name?: string;
}

interface AnimationChoice {
  key: string;
  name: string;
  clip: THREE.AnimationClip;
}

const VIEW_DIRECTIONS = {
  Front: [0, 0, 1],
  Right: [1, 0, 0],
  Back: [0, 0, -1],
  Left: [-1, 0, 0],
} as const;

function disposeObject(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

function animationLabel(asset: TryOnModelAsset, clip: THREE.AnimationClip, index: number) {
  return clip.name.trim() || asset.display_name || `Animation ${index + 1}`;
}

export default function RunwayThreeViewer({
  assets,
  label,
  demo,
}: {
  assets: TryOnModelAsset[];
  label: string;
  demo?: ProceduralTryOnOptions;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const animationChoicesRef = useRef<AnimationChoice[]>([]);
  const viewDistanceRef = useRef(3.8);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState<keyof typeof VIEW_DIRECTIONS>("Front");
  const [animationChoices, setAnimationChoices] = useState<AnimationChoice[]>([]);
  const [selectedAnimation, setSelectedAnimation] = useState("");
  const [animationPaused, setAnimationPaused] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    let proceduralModel: ReturnType<typeof createProceduralTryOnModel> | null = null;
    setStatus("loading");
    setError("");
    setAnimationChoices([]);
    setSelectedAnimation("");
    setAnimationPaused(false);
    animationChoicesRef.current = [];

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      const timer = window.setTimeout(() => {
        if (disposed) return;
        setError("This device or browser does not support WebGL 3D preview.");
        setStatus("error");
      }, 0);
      return () => {
        disposed = true;
        window.clearTimeout(timer);
      };
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(demo ? "#e9e2d7" : "#f6f4ef");
    const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
    camera.position.set(0, 0.9, viewDistanceRef.current);
    cameraRef.current = camera;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-label", `${label}, interactive 3D model`);
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd5cec3, 2.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(-3, 5, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xffffff, 1.2);
    fillLight.position.set(4, 2, -3);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 1.1;
    controls.maxDistance = 8;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = 2.85;
    controls.target.set(0, 0.88, 0);
    controlsRef.current = controls;

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    const resizeObserver = new ResizeObserver(() => {
      const { width, height } = mount.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });
    resizeObserver.observe(mount);

    const loader = new GLTFLoader();
    const timer = new THREE.Timer();
    timer.connect(document);
    const frameModel = (target: THREE.Object3D) => {
      modelRoot.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(target);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const modelHeight = Number.isFinite(size.y) && size.y > 0.01 ? size.y : 1.8;
      const frameSize = Math.max(modelHeight, size.x / Math.max(camera.aspect, 0.5), size.z);
      viewDistanceRef.current = Math.max(
        (frameSize * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 1.35,
        2
      );
      controls.target.copy(center);
      controls.minDistance = modelHeight * 0.55;
      controls.maxDistance = modelHeight * 4;
      camera.near = Math.max(modelHeight / 1000, 0.01);
      camera.far = modelHeight * 100;
      camera.position.set(center.x, center.y, center.z + viewDistanceRef.current);
      camera.updateProjectionMatrix();
      controls.update();
    };
    const loadAssets = async () => {
      if (demo) {
        proceduralModel = createProceduralTryOnModel(demo);
        modelRoot.add(proceduralModel.root);
        frameModel(proceduralModel.root.getObjectByName("procedural-avatar") ?? proceduralModel.root);
        setStatus("ready");
        return;
      }
      const results = await Promise.allSettled(
        assets.map((asset) => loader.loadAsync(asset.asset_url))
      );
      const models = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : []
      );
      if (disposed) {
        for (const model of models) disposeObject(model.scene);
        return;
      }
      if (models.length !== assets.length) {
        for (const model of models) disposeObject(model.scene);
        throw new Error("One or more GLB assets could not be loaded.");
      }

      const avatarIndex = assets.findIndex((asset) => asset.asset_kind === "avatar");
      const avatar = avatarIndex >= 0 ? models[avatarIndex] : null;
      const hasVisibleModel = assets.some((asset) => asset.asset_kind !== "animation");
      if (!avatar && !hasVisibleModel) {
        for (const model of models) disposeObject(model.scene);
        throw new Error("This animation needs a compatible avatar GLB for preview.");
      }

      const choices = assets.flatMap((asset, index) => {
        if (!avatar || (asset.asset_kind !== "avatar" && asset.asset_kind !== "animation")) return [];
        return models[index].animations.map((clip, clipIndex) => ({
          key: `${index}:${clipIndex}:${clip.name}`,
          name: animationLabel(asset, clip, clipIndex),
          clip,
        }));
      });

      for (let index = 0; index < models.length; index += 1) {
        if (assets[index].asset_kind === "animation") {
          disposeObject(models[index].scene);
        } else {
          modelRoot.add(models[index].scene);
        }
      }

      frameModel(avatar?.scene ?? modelRoot);

      if (choices.length > 0) {
        if (!avatar) throw new Error("This animation needs a compatible avatar GLB for preview.");
        const mixer = new THREE.AnimationMixer(avatar.scene);
        mixerRef.current = mixer;
        animationChoicesRef.current = choices;
        setAnimationChoices(choices);
        const idle = choices.find((choice) => /idle|stand|breath/i.test(choice.name)) ?? choices[0];
        const action = mixer.clipAction(idle.clip);
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.reset().fadeIn(0.35).play();
        actionRef.current = action;
        setSelectedAnimation(idle.key);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          mixer.timeScale = 0;
          setAnimationPaused(true);
        }
      }
      setStatus("ready");
    };

    void loadAssets().catch((caught: unknown) => {
      if (disposed) return;
      setError(caught instanceof Error ? caught.message : "A 3D asset could not be loaded.");
      setStatus("error");
    });

    renderer.setAnimationLoop(() => {
      controls.update();
      timer.update();
      const delta = timer.getDelta();
      mixerRef.current?.update(delta);
      proceduralModel?.update(timer.getElapsed());
      renderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      resizeObserver.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      timer.dispose();
      mixerRef.current?.stopAllAction();
      if (mixerRef.current) {
        mixerRef.current.uncacheRoot(mixerRef.current.getRoot());
      }
      mixerRef.current = null;
      actionRef.current = null;
      animationChoicesRef.current = [];
      controlsRef.current = null;
      cameraRef.current = null;
      disposeObject(modelRoot);
      scene.remove(modelRoot);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [assets, demo, label]);

  function setView(view: keyof typeof VIEW_DIRECTIONS) {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const direction = new THREE.Vector3(...VIEW_DIRECTIONS[view]);
    camera.position.copy(controls.target).add(direction.multiplyScalar(viewDistanceRef.current));
    controls.update();
    setActiveView(view);
  }

  function zoom(direction: -1 | 1) {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    const nextDistance = THREE.MathUtils.clamp(
      offset.length() + direction * -0.45,
      controls.minDistance,
      controls.maxDistance
    );
    camera.position.copy(controls.target).add(offset.setLength(nextDistance));
    controls.update();
  }

  function selectAnimation(key: string) {
    const choice = animationChoicesRef.current.find((entry) => entry.key === key);
    const mixer = mixerRef.current;
    if (!choice || !mixer) return;
    actionRef.current?.fadeOut(0.3);
    const action = mixer.clipAction(choice.clip);
    action.reset().fadeIn(0.3).play();
    actionRef.current = action;
    mixer.timeScale = 1;
    setSelectedAnimation(key);
    setAnimationPaused(false);
  }

  function toggleAnimation() {
    const mixer = mixerRef.current;
    if (!mixer || !actionRef.current) return;
    const paused = !animationPaused;
    mixer.timeScale = paused ? 0 : 1;
    setAnimationPaused(paused);
  }

  return (
    <div className={styles.viewerWrap}>
      <div ref={mountRef} className={styles.canvasMount} />
      {status !== "ready" && (
        <div className={styles.viewerStatus} role={status === "error" ? "alert" : "status"}>
          <span className={styles.viewerStatusIcon} aria-hidden="true">
            {status === "loading" ? "…" : "!"}
          </span>
          <strong>
            {status === "loading"
              ? demo ? "Building 3D runway preview" : "Loading approved 3D assets"
              : "3D preview unavailable"}
          </strong>
          {status === "error" && <span>{error}</span>}
        </div>
      )}
      {status === "ready" && (
        <>
          {animationChoices.length > 0 ? (
            <div className={styles.animationControl}>
              <label>
                Animation
                <select
                  aria-label="Avatar animation"
                  value={selectedAnimation}
                  onChange={(event) => selectAnimation(event.target.value)}
                >
                  {animationChoices.map((choice) => (
                    <option key={choice.key} value={choice.key}>{choice.name}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-label={animationPaused ? "Play animation" : "Pause animation"}
                onClick={toggleAnimation}
              >
                {animationPaused
                  ? <Play size={15} aria-hidden="true" />
                  : <Pause size={15} aria-hidden="true" />}
              </button>
            </div>
          ) : (
            <p className={styles.animationNotice} role="status">
              {demo
                ? "Procedural 3D demo · illustrative silhouette, not a validated garment-fit result."
                : assets.some((asset) => asset.asset_kind === "avatar")
                  ? "No animation clip is supplied; this model is static, but rotation controls remain available."
                  : "This asset has no compatible avatar animation; rotation controls remain available."}
            </p>
          )}
          <p className={styles.dragInstruction}>Drag to rotate · Scroll or use controls to zoom</p>
          <div className={styles.viewerControls} role="group" aria-label="3D model view controls">
            {(Object.keys(VIEW_DIRECTIONS) as (keyof typeof VIEW_DIRECTIONS)[]).map((view) => (
              <button
                type="button"
                key={view}
                aria-pressed={activeView === view}
                onClick={() => setView(view)}
              >
                {view}
              </button>
            ))}
            <span className={styles.controlDivider} aria-hidden="true" />
            <button type="button" aria-label="Zoom out" onClick={() => zoom(-1)}><Minus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label="Zoom in" onClick={() => zoom(1)}><Plus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label="Reset model view" onClick={() => setView("Front")}><RotateCcw size={15} aria-hidden="true" /></button>
          </div>
        </>
      )}
    </div>
  );
}
