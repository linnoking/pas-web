import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const JAR_URL = "/models/pas-jar.glb";
const MODEL_TURN = 0;

export type Jar = {
  group: THREE.Group;
  height: number;
  load: () => Promise<void>;
  triggerWobble: (now: number) => void;
  update: (now: number) => void;
  dispose: () => void;
};

function disposeModel(root: THREE.Object3D) {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const material = mesh.material;
    const list = Array.isArray(material) ? material : [material];
    list.forEach((entry) => {
      const standard = entry as THREE.MeshStandardMaterial;
      standard.map?.dispose();
      standard.normalMap?.dispose();
      standard.metalnessMap?.dispose();
      standard.roughnessMap?.dispose();
      entry.dispose();
    });
  });
}

export function createJar(): Jar {
  const group = new THREE.Group();
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  let modelH = 1;
  let disposed = false;
  let ready = false;
  let wobbleStart = -1;
  let modelRoot: THREE.Object3D | null = null;

  const load = async () => {
    const gltf = await loader.loadAsync(JAR_URL);
    if (disposed) {
      disposeModel(gltf.scene);
      throw new Error("The jar was disposed before it finished loading.");
    }

    const scene = gltf.scene;
    scene.rotation.y = MODEL_TURN;
    scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(scene);
    const center = bounds.getCenter(new THREE.Vector3());
    scene.position.sub(center);
    scene.updateMatrixWorld(true);

    const turnedBounds = new THREE.Box3().setFromObject(scene);
    modelH = Math.max(0.001, turnedBounds.getSize(new THREE.Vector3()).y);

    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      materials.forEach((material) => {
        const standard = material as THREE.MeshStandardMaterial;
        standard.envMapIntensity = 1.25;
      });
    });

    modelRoot = scene;
    group.add(scene);

    group.updateMatrixWorld(true);
    ready = true;
  };

  return {
    group,
    get height() {
      return modelH;
    },
    load,
    triggerWobble: (now: number) => {
      wobbleStart = now;
    },
    update: (now: number) => {
      if (!ready || wobbleStart < 0) return;
      const elapsed = (now - wobbleStart) / 1000;
      if (elapsed >= 0.35) {
        group.scale.setScalar(1);
        wobbleStart = -1;
        return;
      }
      const amount = Math.sin((elapsed / 0.35) * Math.PI);
      group.scale.setScalar(1 + amount * 0.04);
    },
    dispose: () => {
      disposed = true;
      if (modelRoot) disposeModel(modelRoot);
      group.clear();
    },
  };
}
