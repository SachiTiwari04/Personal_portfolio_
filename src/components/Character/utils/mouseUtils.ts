import * as THREE from "three";

export const handleMouseMove = (
  event: MouseEvent,
  setMousePosition: (x: number, y: number) => void
) => {
  const mouseX = (event.clientX / window.innerWidth) * 2 - 1;
  const mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
  setMousePosition(mouseX, mouseY);
};

export const handleTouchMove = (
  event: TouchEvent,
  setMousePosition: (x: number, y: number) => void
) => {
  if (event.touches.length > 0) {
    const mouseX = (event.touches[0].clientX / window.innerWidth) * 2 - 1;
    const mouseY = -(event.touches[0].clientY / window.innerHeight) * 2 + 1;
    setMousePosition(mouseX, mouseY);
  }
};

export const handleTouchEnd = (
  setMousePosition: (
    x: number,
    y: number,
    interpolationX: number,
    interpolationY: number
  ) => void
) => {
  setTimeout(() => {
    setMousePosition(0, 0, 0.03, 0.03);
    setTimeout(() => {
      setMousePosition(0, 0, 0.08, 0.08);
    }, 1000);
  }, 2000);
};

let currentYaw = 0;
let currentPitch = 0;

// Rest-pose snapshot, captured once per headBone instance. We compose the
// gaze offset fresh from this snapshot every frame instead of accumulating
// via relative rotateY/rotateX, so this is correct whether or not the
// AnimationMixer is actively driving this bone.
let restQuaternion: THREE.Quaternion | null = null;
let restQuaternionBone: THREE.Object3D | null = null;

export const handleHeadRotation = (
  headBone: THREE.Object3D,
  mouseX: number,
  mouseY: number,
  interpolationX: number,
  interpolationY: number,
  lerp: (x: number, y: number, t: number) => number,
  scrollTop: number = 0
) => {
  if (!headBone) return;

  if (restQuaternionBone !== headBone) {
    restQuaternionBone = headBone;
    restQuaternion = headBone.quaternion.clone();
  }

  const maxYaw = 0.35;
  const maxPitch = 0.25;

  // Mouse-driven target (full tracking)
  const mouseYaw = THREE.MathUtils.clamp(mouseX * maxYaw, -maxYaw, maxYaw);
  const mousePitch = THREE.MathUtils.clamp(-mouseY * maxPitch, -maxPitch, maxPitch);

  // Scroll-driven gaze target (slight right, used for About/WhatIDo sections)
  const scrollGazeYaw = window.innerWidth > 1024 ? 0.2 : 0;
  const scrollGazePitch = window.innerWidth > 1024 ? 0.05 : 0;

  // Smooth blend factor: 0 = full mouse tracking, 1 = full scroll gaze.
  // scrollTop now comes from ScrollSmoother (via Scene.tsx), not window.scrollY.
  const scrollBlend = THREE.MathUtils.clamp((scrollTop - 100) / 400, 0, 1);

  const targetYaw = lerp(mouseYaw, scrollGazeYaw, scrollBlend);
  const targetPitch = lerp(mousePitch, scrollGazePitch, scrollBlend);

  // Smoothly interpolate the offset angles
  currentYaw = lerp(currentYaw, targetYaw, interpolationY || 0.05);
  currentPitch = lerp(currentPitch, targetPitch, interpolationX || 0.05);

  // Reset to the captured rest pose, then apply this frame's offset fresh.
  // No accumulation: each frame starts from the same known-good baseline.
  headBone.quaternion.copy(restQuaternion!);
  headBone.rotateY(currentYaw);
  headBone.rotateX(currentPitch);
};