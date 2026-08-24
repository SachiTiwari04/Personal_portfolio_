import * as THREE from "three";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setCharTimeline, setAllTimeline } from "../../utils/GsapScroll";

const DESKTOP_BREAKPOINT = 1024;
const RESIZE_DEBOUNCE_MS = 200;

let lastIsDesktop = window.innerWidth > DESKTOP_BREAKPOINT;
let debounceTimer: ReturnType<typeof setTimeout> | undefined;

interface ResizeCallbacks {
  /** Called only when crossing the desktop/mobile breakpoint (recompute section states). */
  onBreakpointChange?: () => void;
  /** Called on every settled resize (cheap: re-measure scroll section boundaries). */
  onBoundariesRefresh?: () => void;
}

export default function handleResize(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  character: THREE.Object3D,
  cameraTarget?: { x: number; y: number; z: number },
  callbacks?: ResizeCallbacks
) {
  // Immediate, cheap: renderer size + camera aspect must never lag.
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (width > 0 && height > 0) {
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  // Debounce the expensive stuff (ScrollTrigger rebuild / refresh).
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    const isDesktop = window.innerWidth > DESKTOP_BREAKPOINT;
    const breakpointCrossed = isDesktop !== lastIsDesktop;
    lastIsDesktop = isDesktop;

    if (breakpointCrossed) {
      // Layout mode actually changed (e.g. rotate tablet past 1024px) —
      // full rebuild is warranted.
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      setCharTimeline(character, camera, cameraTarget);
      setAllTimeline();
      callbacks?.onBreakpointChange?.();
    } else {
      // Same layout mode — just let existing triggers re-measure.
      ScrollTrigger.refresh();
    }

    callbacks?.onBoundariesRefresh?.();
  }, RESIZE_DEBOUNCE_MS);
}