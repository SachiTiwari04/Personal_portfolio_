import * as THREE from "three";
import { RGBELoader } from "three-stdlib";
import { gsap } from "gsap";

const setLighting = (scene: THREE.Scene) => {
  // Key directional light: crisp, soft white
  const directionalLight = new THREE.DirectionalLight(0xffffff, 2.2);
  directionalLight.position.set(2, 4, 5);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 1024;
  directionalLight.shadow.mapSize.height = 1024;
  directionalLight.shadow.camera.near = 0.5;
  directionalLight.shadow.camera.far = 50;
  scene.add(directionalLight);

  // Hot pink Spider-Gwen rim light from behind/side
  const rimLight = new THREE.DirectionalLight(0xff3385, 1.8);
  rimLight.position.set(-3, 3, -3);
  scene.add(rimLight);

  // Very subtle cyan fill light from opposite side
  const fillLight = new THREE.DirectionalLight(0x70eaff, 0.8);
  fillLight.position.set(-2, 1, 3);
  scene.add(fillLight);

  // Soft pale pink point light for dimensional face/chest illumination
  const pointLight = new THREE.PointLight(0xffe0f0, 1.0, 50, 2);
  pointLight.position.set(0, 2.0, 3);
  pointLight.castShadow = true;
  scene.add(pointLight);

  // Deep neutral ambient light (dark background preserving)
  const ambientLight = new THREE.AmbientLight(0x16141c, 1.2);
  scene.add(ambientLight);

  new RGBELoader()
    .setPath("/models/")
    .load("char_enviorment.hdr", function (texture) {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = texture;
      scene.environmentIntensity = 0.75;
      scene.environmentRotation.set(5.76, 85.85, 1);
    });

  function setPointLight(screenLight?: any) {
    if (screenLight && screenLight.material) {
      if (screenLight.material.opacity > 0.9) {
        pointLight.intensity = (screenLight.material.emissiveIntensity || 1) * 5;
      } else {
        pointLight.intensity = 0.5;
      }
    }
  }

  const duration = 2;
  const ease = "power2.inOut";

  function turnOnLights() {
    gsap.to(scene, {
      environmentIntensity: 0.75,
      duration: duration,
      ease: ease,
    });
    gsap.to(directionalLight, {
      intensity: 2.2,
      duration: duration,
      ease: ease,
    });
    gsap.to(rimLight, {
      intensity: 1.8,
      duration: duration,
      ease: ease,
    });
    gsap.to(fillLight, {
      intensity: 0.8,
      duration: duration,
      ease: ease,
    });
    gsap.to(ambientLight, {
      intensity: 1.2,
      duration: duration,
      ease: ease,
    });
    gsap.to(pointLight, {
      intensity: 1.0,
      duration: duration,
      ease: ease,
    });
    gsap.to(".character-rim", {
      y: "55%",
      opacity: 1,
      delay: 0.2,
      duration: 2,
    });
  }

  return { setPointLight, turnOnLights };
};

export default setLighting;

