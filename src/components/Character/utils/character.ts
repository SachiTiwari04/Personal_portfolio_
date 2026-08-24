import * as THREE from "three";
import { DRACOLoader, GLTF, GLTFLoader } from "three-stdlib";
import { setCharTimeline, setAllTimeline } from "../../utils/GsapScroll";

const setCharacter = (
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  cameraTarget?: { x: number; y: number; z: number }
) => {
  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("/draco/");
  loader.setDRACOLoader(dracoLoader);

  const loadCharacter = () => {
    return new Promise<GLTF | null>((resolve, reject) => {
      loader.load(
        "/models/spider_gwen.glb",
        async (gltf) => {
          console.log("GLTF file loaded from server, compiling scene...");
          const character = gltf.scene;
          try {
            if (renderer && renderer.compileAsync && renderer.getContext()) {
              await renderer.compileAsync(character, camera, scene);
            }
          } catch {
            // Optional compilation optimization
          }
          character.traverse((child: any) => {
            if (child.isMesh) {
              const mesh = child as THREE.Mesh;
              child.castShadow = true;
              child.receiveShadow = true;
              mesh.frustumCulled = false;
            }
          });
          resolve(gltf);
          setCharTimeline(character, camera, cameraTarget);
          setAllTimeline();
          dracoLoader.dispose();
        },
        undefined,
        (error) => {
          console.error("Error loading Spider-Gwen GLTF model:", error);
          reject(error);
        }
      );
    });
  };

  return { loadCharacter };
};

export default setCharacter;

