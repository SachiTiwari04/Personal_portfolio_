import { useEffect, useRef } from "react";
import * as THREE from "three";
import setCharacter from "./utils/character";
import setLighting from "./utils/lighting";
import { useLoading } from "../../context/LoadingProvider";
import handleResize from "./utils/resizeUtils";
import {
  handleMouseMove,
  handleTouchEnd,
  handleHeadRotation,
  handleTouchMove,
} from "./utils/mouseUtils";
import setAnimations from "./utils/animationUtils";
import { setProgress } from "../Loading";
import {
  getScrollTop,
  measureSectionBoundaries,
  SectionBoundaries,
} from "./utils/scrollProgress";

// ─────────────────────────────────────────────────────────────────────────────
// Scroll-driven section states.
//
// Choreography model: HOLD → transition → HOLD → transition → HOLD → fade.
// Driven by real scroll position (ScrollSmoother) against real DOM section
// boundaries — not continuous drift from pixel 0 of every section.
// ─────────────────────────────────────────────────────────────────────────────

interface SectionState {
  camX: number; camY: number; camZ: number;   // camera world position
  tgtX: number; tgtY: number;                  // camera lookAt target
  charX: number;                               // character.position.x (screen-left/right)
  charY: number;                               // character.position.y
  charRotY: number;                            // character.rotation.y
  scaleXYZ: number;                            // uniform character scale
  opacity: number;                             // character-container opacity
}

// How much of a viewport height is used for each transition between holds.
// Not sacred — tune freely.
const HOLD_BUFFER_VH = 0.55;

// ─── lerp speed — smaller = smoother / lazier ────────────────────────────────
const LERP_SPEED = 0.055;

// Utility: smoothstep for nicer section blending
function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Blend two states with a 0-1 factor
function blendStates(a: SectionState, b: SectionState, t: number): SectionState {
  const lerp = THREE.MathUtils.lerp;
  return {
    camX: lerp(a.camX, b.camX, t),
    camY: lerp(a.camY, b.camY, t),
    camZ: lerp(a.camZ, b.camZ, t),
    tgtX: lerp(a.tgtX, b.tgtX, t),
    tgtY: lerp(a.tgtY, b.tgtY, t),
    charX: lerp(a.charX, b.charX, t),
    charY: lerp(a.charY, b.charY, t),
    charRotY: lerp(a.charRotY, b.charRotY, t),
    scaleXYZ: lerp(a.scaleXYZ, b.scaleXYZ, t),
    opacity: lerp(a.opacity, b.opacity, t),
  };
}

// Converts a LOCAL (unscaled, pre-shift) bounding-box Y coordinate into the
// actual WORLD-space Y after the character's scale + vertical shift are
// applied. Camera framing must always be derived from this, never from the
// raw box coordinates alone (Bug 2).
function toWorldY(localY: number, scale: number, charY: number): number {
  return localY * scale + charY;
}

// Derives the 3 held poses (+ the career fade state) from the model's real
// bounding box. Pure function so it can be re-run on desktop/mobile
// breakpoint changes without re-loading the model.
function computeSectionStates(
  box: THREE.Box3,
  modelHeight: number,
  modelMidY: number
): { hero: SectionState; about: SectionState; whatIdo: SectionState; career: SectionState } {
  // tan(15°) — half of the 30° vertical FOV used by the camera.
  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(15));
  const desktopLayout = window.innerWidth > 1024;

  let hero: SectionState;
  let about: SectionState;
  let whatIdo: SectionState;

  if (desktopLayout) {
    // ─ HERO ─ face + upper body ──────────────────────────────────────────
    const heroScale = 1.0;
    const heroVisibleFraction = 0.32;
    const heroMargin = 1.15;
    const heroVisibleHeight = modelHeight * heroVisibleFraction; // local units
    const heroCharY = -(box.max.y - 0.05) * heroScale;
    const heroWorldTopY = toWorldY(box.max.y, heroScale, heroCharY);
    const heroTgtY = heroWorldTopY - heroVisibleHeight * heroScale * 0.38;
    const heroCamY = heroTgtY + 0.08;
    // Bug 3 fix: multiply by scale, not divide.
    const heroCamZ = ((heroVisibleHeight * heroScale) / 2 / tanHalfFov) * heroMargin;

    hero = {
      camX: 0, camY: heroCamY, camZ: heroCamZ,
      tgtX: 0, tgtY: heroTgtY,
      charX: 0, charY: heroCharY, charRotY: 0, scaleXYZ: heroScale,
      opacity: 1,
    };

    // ─ ABOUT ─ angled, upper body ────────────────────────────────────────
    const aboutScale = 0.9;
    const aboutVisibleFraction = 0.7;
    const aboutMargin = 1.3;
    const aboutVisibleHeight = modelHeight * aboutVisibleFraction;
    const aboutCharY = -(box.max.y - 0.05) * aboutScale;
    const aboutWorldTopY = toWorldY(box.max.y, aboutScale, aboutCharY);
    const aboutTgtY = aboutWorldTopY - aboutVisibleHeight * aboutScale * 0.44;
    const aboutCamY = aboutTgtY + 0.06;
    const aboutCamZ = ((aboutVisibleHeight * aboutScale) / 2 / tanHalfFov) * aboutMargin;

    // charX pushes the model itself off-center; tgtX only partially follows
    // so the camera doesn't just re-center on her — she visibly clears the
    // text column instead.
    const aboutCharX = -1.9;
    about = {
      camX: 0, camY: aboutCamY, camZ: aboutCamZ,
      tgtX: aboutCharX * 0.3, tgtY: aboutTgtY,
      charX: aboutCharX, charY: aboutCharY, charRotY: 0.38, scaleXYZ: aboutScale,
      opacity: 1,
    };

    // ─ WHAT I DO ─ full body ──────────────────────────────────────────────
    const whatScale = 0.78;
    const whatMargin = 1.22;
    const whatCharY = -(box.min.y < 0 ? 0 : box.min.y) * whatScale;
    const whatWorldMidY = toWorldY(modelMidY, whatScale, whatCharY);
    const whatCamZ = ((modelHeight * whatScale) / 2 / tanHalfFov) * whatMargin;
    const whatTgtY = whatWorldMidY;
    const whatCamY = whatTgtY + 0.05;

    const whatCharX = -2.2;
    whatIdo = {
      camX: 0, camY: whatCamY, camZ: whatCamZ,
      tgtX: whatCharX * 0.3, tgtY: whatTgtY,
      charX: whatCharX, charY: whatCharY, charRotY: 0.42, scaleXYZ: whatScale,
      opacity: 1,
    };
  } else {
    // Mobile: simple/static framing (unchanged from prior behavior).
    hero = {
      camX: 0, camY: 1.0, camZ: 7.0,
      tgtX: 0, tgtY: 0.5,
      charX: 0, charY: -1.1, charRotY: 0, scaleXYZ: 0.85,
      opacity: 1,
    };
    about = hero;
    whatIdo = hero;
  }

  // Career: WhatIDo framing, faded out. No separate "work" state.
  const career: SectionState = { ...whatIdo, opacity: 0 };

  return { hero, about, whatIdo, career };
}

const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement | null>(null);
  const hoverDivRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef(new THREE.Scene());
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const frameRef = useRef<number | null>(null);
  const initializedRef = useRef(false);
  const { setLoading } = useLoading();

  useEffect(() => {
    if (!canvasDiv.current || initializedRef.current) return;
    initializedRef.current = true;
    let isMounted = true;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / (height || 1);

    // Clean up any stale canvas from a previous mount
    const existingCanvases = canvasDiv.current.querySelectorAll("canvas");
    existingCanvases.forEach((c) => c.remove());

    const scene = sceneRef.current;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    canvasDiv.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // ── Camera ────────────────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(30, aspect, 0.1, 1000);
    camera.position.set(0, 1.2, 6.5);
    const cameraTarget = { x: 0, y: 0.7, z: 0 };
    camera.lookAt(cameraTarget.x, cameraTarget.y, cameraTarget.z);
    camera.zoom = 1.0;
    camera.updateProjectionMatrix();

    let headBone: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let loadedCharacter: THREE.Object3D | null = null;
    let onResize: (() => void) | null = null;

    // Stored so section states can be recomputed on breakpoint change
    // without re-loading the model.
    let modelBox: THREE.Box3 | null = null;
    let modelHeightCache = 0;
    let modelMidYCache = 0;

    const clock = new THREE.Clock();

    // ── Section states — filled after bounding box inspection ─────────────────
    let heroState: SectionState = {
      camX: 0, camY: 1.2, camZ: 6.5,
      tgtX: 0, tgtY: 0.7,
      charX: 0, charY: -1.0, charRotY: 0, scaleXYZ: 1.0,
      opacity: 1,
    };
    let aboutState: SectionState = { ...heroState };
    let whatIdoState: SectionState = { ...heroState };
    let careerState: SectionState = { ...heroState, opacity: 0 };

    // Current interpolated state (starts at hero)
    let current: SectionState = { ...heroState };

    // Real DOM section boundaries (in ScrollSmoother's coordinate space).
    let boundaries: SectionBoundaries = { aboutStart: 0, whatIdoStart: 0, careerStart: 0 };

    const light = setLighting(scene);
    const progress = setProgress((value) => setLoading(value));
    const { loadCharacter } = setCharacter(renderer, scene, camera, cameraTarget);

    loadCharacter()
      .then((gltf) => {
        if (!isMounted || !rendererRef.current) return;
        if (gltf) {
          const animations = setAnimations(gltf);
          hoverDivRef.current && animations.hover(gltf, hoverDivRef.current);
          mixer = animations.mixer;
          const charScene = gltf.scene;

          // ── Inspect real model bounds ────────────────────────────────────────
          charScene.scale.set(1, 1, 1);
          charScene.rotation.set(0, 0, 0);
          charScene.position.set(0, 0, 0);
          scene.add(charScene);
          charScene.updateMatrixWorld(true);

          const box = new THREE.Box3().setFromObject(charScene);
          const modelHeight = box.max.y - box.min.y;
          const modelMidY = (box.max.y + box.min.y) / 2;

          modelBox = box;
          modelHeightCache = modelHeight;
          modelMidYCache = modelMidY;

          const states = computeSectionStates(box, modelHeight, modelMidY);
          heroState = states.hero;
          aboutState = states.about;
          whatIdoState = states.whatIdo;
          careerState = states.career;

          boundaries = measureSectionBoundaries();

          // ── Apply hero state immediately ───────────────────────────────────
          current = { ...heroState };
          charScene.scale.set(current.scaleXYZ, current.scaleXYZ, current.scaleXYZ);
          charScene.position.set(0, current.charY, 0);
          charScene.rotation.set(0, current.charRotY, 0);
          camera.position.set(current.camX, current.camY, current.camZ);
          cameraTarget.x = current.tgtX;
          cameraTarget.y = current.tgtY;
          loadedCharacter = charScene;

          headBone =
            charScene.getObjectByName("head_74") ||
            charScene.getObjectByName("neck_02_75") ||
            charScene.getObjectByName("neck_01_76") ||
            null;

          progress.loaded().then(() => {
            if (!isMounted) return;
            setTimeout(() => {
              if (!isMounted) return;
              light.turnOnLights();
              animations.startIntro();
            }, 2500);
          });

          onResize = () => {
            if (rendererRef.current && loadedCharacter) {
              handleResize(rendererRef.current, camera, loadedCharacter, cameraTarget, {
                onBreakpointChange: () => {
                  if (!modelBox) return;
                  const recomputed = computeSectionStates(
                    modelBox,
                    modelHeightCache,
                    modelMidYCache
                  );
                  heroState = recomputed.hero;
                  aboutState = recomputed.about;
                  whatIdoState = recomputed.whatIdo;
                  careerState = recomputed.career;
                },
                onBoundariesRefresh: () => {
                  boundaries = measureSectionBoundaries();
                },
              });
            }
          };
          window.addEventListener("resize", onResize);
        }
      })
      .catch((err) => {
        console.error("Error loading character model:", err);
        progress.loaded();
      });

    let mouse = { x: 0, y: 0 };
    let interpolation = { x: 0.05, y: 0.05 };

    const onMouseMove = (event: MouseEvent) => {
      handleMouseMove(event, (x, y) => (mouse = { x, y }));
    };

    let debounce: ReturnType<typeof setTimeout> | undefined;
    let touchMoveHandler: ((e: TouchEvent) => void) | null = null;

    const onTouchStart = (event: TouchEvent) => {
      const element = event.target as HTMLElement;
      debounce = setTimeout(() => {
        touchMoveHandler = (e: TouchEvent) =>
          handleTouchMove(e, (x, y) => (mouse = { x, y }));
        element?.addEventListener("touchmove", touchMoveHandler);
      }, 200);
    };

    const onTouchEnd = (event: TouchEvent) => {
      const element = event.target as HTMLElement;
      if (touchMoveHandler) {
        element?.removeEventListener("touchmove", touchMoveHandler);
        touchMoveHandler = null;
      }
      handleTouchEnd((x, y, interpolationX, interpolationY) => {
        mouse = { x, y };
        interpolation = { x: interpolationX, y: interpolationY };
      });
    };

    document.addEventListener("mousemove", onMouseMove);
    const landingDiv = document.getElementById("landingDiv");
    if (landingDiv) {
      landingDiv.addEventListener("touchstart", onTouchStart);
      landingDiv.addEventListener("touchend", onTouchEnd);
    }

    const getCharContainer = () =>
      document.querySelector<HTMLElement>(".character-container");

    const animate = () => {
      if (!isMounted) return;
      frameRef.current = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();
      const delta = clock.getDelta();

      let scrollTop = 0;

      // ── Scroll-driven state selection: HOLD → transition → HOLD → ... ────────
      if (loadedCharacter) {
        scrollTop = getScrollTop();
        const vh = window.innerHeight;
        const transitionPx = vh * HOLD_BUFFER_VH;
        const { aboutStart, whatIdoStart, careerStart } = boundaries;

        let target: SectionState;
        let breathAmp = 0;

        if (scrollTop < aboutStart - transitionPx) {
          // HERO HOLD
          target = heroState;
          breathAmp = 0.012;
        } else if (scrollTop < aboutStart) {
          // HERO → ABOUT transition
          const t = smoothstep(aboutStart - transitionPx, aboutStart, scrollTop);
          target = blendStates(heroState, aboutState, t);
          breathAmp = 0.012 * (1 - t);
        } else if (scrollTop < whatIdoStart - transitionPx) {
          // ABOUT HOLD
          target = aboutState;
        } else if (scrollTop < whatIdoStart) {
          // ABOUT → WHAT I DO transition
          const t = smoothstep(whatIdoStart - transitionPx, whatIdoStart, scrollTop);
          target = blendStates(aboutState, whatIdoState, t);
        } else if (scrollTop < careerStart - transitionPx) {
          // WHAT I DO HOLD
          target = whatIdoState;
        } else if (scrollTop < careerStart) {
          // WHAT I DO → CAREER fade
          const t = smoothstep(careerStart - transitionPx, careerStart, scrollTop);
          target = blendStates(whatIdoState, careerState, t);
        } else {
          // CAREER (and beyond, incl. Work) — stays gone, never reappears.
          target = careerState;
        }

        const lp = LERP_SPEED;
        const lerp = THREE.MathUtils.lerp;

        current.camX     = lerp(current.camX,     target.camX,     lp);
        current.camY     = lerp(current.camY,     target.camY,     lp);
        current.camZ     = lerp(current.camZ,     target.camZ,     lp);
        current.tgtX     = lerp(current.tgtX,     target.tgtX,     lp);
        current.tgtY     = lerp(current.tgtY,     target.tgtY,     lp);
        current.charX    = lerp(current.charX,    target.charX,    lp);
        current.charY    = lerp(current.charY,    target.charY,    lp);
        current.charRotY = lerp(current.charRotY, target.charRotY, lp);
        current.scaleXYZ = lerp(current.scaleXYZ, target.scaleXYZ, lp);
        current.opacity  = lerp(current.opacity,  target.opacity,  lp * 1.5);

        // Apply to Three.js objects (single positioning system — Bug 5 fix:
        // no CSS transform is written here; static CSS centering handles X).
        camera.position.set(current.camX, current.camY, current.camZ);
        cameraTarget.x = current.tgtX;
        cameraTarget.y = current.tgtY;
        loadedCharacter.scale.set(current.scaleXYZ, current.scaleXYZ, current.scaleXYZ);
        loadedCharacter.rotation.y = current.charRotY;
        loadedCharacter.position.x = current.charX;
        loadedCharacter.position.y =
          current.charY + Math.sin(elapsedTime * 1.5) * breathAmp;

        const containerEl = getCharContainer();
        if (containerEl) {
          containerEl.style.opacity = String(Math.max(0, Math.min(1, current.opacity)));
        }
      }

      camera.lookAt(cameraTarget.x, cameraTarget.y, cameraTarget.z);

      // Bug 6 fix: mixer updates the pose FIRST, head tracking layers on top.
      if (mixer) {
        (mixer as THREE.AnimationMixer).update(delta);
      }

      if (headBone) {
        handleHeadRotation(
          headBone,
          mouse.x,
          mouse.y,
          interpolation.x,
          interpolation.y,
          THREE.MathUtils.lerp,
          scrollTop
        );
      }

      if (rendererRef.current) {
        rendererRef.current.render(scene, camera);
      }
    };
    animate();

    return () => {
      isMounted = false;
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      clearTimeout(debounce);
      if (onResize) {
        window.removeEventListener("resize", onResize);
      }
      document.removeEventListener("mousemove", onMouseMove);
      if (landingDiv) {
        landingDiv.removeEventListener("touchstart", onTouchStart);
        landingDiv.removeEventListener("touchend", onTouchEnd);
      }
      scene.clear();
      if (rendererRef.current) {
        const dom = rendererRef.current.domElement;
        if (canvasDiv.current && dom.parentNode === canvasDiv.current) {
          canvasDiv.current.removeChild(dom);
        }
        rendererRef.current.dispose();
        rendererRef.current = null;
      }
      initializedRef.current = false;
    };
  }, []);

  return (
    <div className="character-container">
      <div className="character-model" ref={canvasDiv}>
        <div className="character-rim" />
        <div className="character-hover" ref={hoverDivRef} />
      </div>
    </div>
  );
};

export default Scene;
