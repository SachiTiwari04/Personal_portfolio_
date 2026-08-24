import * as THREE from "three";
import { GLTF } from "three-stdlib";

const setAnimations = (gltf: GLTF) => {
  const character = gltf.scene;
  let mixer: THREE.AnimationMixer | null = null;

  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(character);

    // Bug fix: the previous code called .play() on EVERY clip in the file
    // simultaneously and looped forever. If the GLB has more than one clip,
    // they fight over the same bones every frame — this is what produced
    // the "constantly moving" head, independent of the mouse-tracking code.
    //
    // Only the clip meant to drive the character should play.
    // TODO: if console logging shows the real clip isn't named "Idle",
    // swap the match below for the correct name.
    const driveClip =
      gltf.animations.find((c) =>
        c.name.toLowerCase().includes("idle")
      ) || gltf.animations[0];

    if (gltf.animations.length > 1) {
      console.warn(
        `[setAnimations] GLB has ${gltf.animations.length} clips: ` +
          `${gltf.animations.map((c) => c.name).join(", ")}. ` +
          `Only playing "${driveClip.name}".`
      );
    }

    mixer.clipAction(driveClip).play();

    // Force immediate skeleton update to the animation's first frame.
    // Without this, skinned meshes briefly render in their T-pose bind
    // position before the animation loop drives them to the correct pose.
    mixer.update(0);
  }

  function startIntro() {
    // Intro hook executed after initial loading sequence
  }

  function hover(_gltf: GLTF, _hoverDiv: HTMLDivElement) {
    // Interactive hover hook
  }

  return { mixer, startIntro, hover };
};

export default setAnimations;