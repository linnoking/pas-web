import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const JAR_URL = "/models/pas-jar.glb";
const MODEL_TURN = Math.PI * 1.5;

export type Jar = {
  group: THREE.Group;
  height: number;
  load: () => Promise<void>;
  triggerWobble: (now: number) => void;
  update: (now: number) => void;
  dispose: () => void;
};

function drawLabelCanvas(fontFamily: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 540;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const x = 34;
  const y = 34;
  const width = 956;
  const height = 472;
  const radius = 76;

  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();

  const background = context.createLinearGradient(0, y, 0, y + height);
  background.addColorStop(0, "#F7F1E5");
  background.addColorStop(0.55, "#F0E8D7");
  background.addColorStop(1, "#E8DECA");
  context.fillStyle = background;
  context.fill();

  context.lineWidth = 5;
  context.strokeStyle = "rgba(26, 63, 168, 0.16)";
  context.stroke();

  context.save();
  context.translate(512, 248);
  context.rotate(-0.055);
  context.font = `400 300px ${fontFamily}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#1A3FA8";
  context.fillText("PAS", 0, 8);
  context.restore();

  context.beginPath();
  context.moveTo(248, 398);
  context.bezierCurveTo(420, 346, 642, 338, 806, 346);
  context.bezierCurveTo(642, 356, 432, 372, 262, 420);
  context.closePath();
  context.fillStyle = "#E4572E";
  context.fill();

  const fade = context.createLinearGradient(0, 0, 1024, 0);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(30 / 1024, "rgba(0,0,0,1)");
  fade.addColorStop(1 - 30 / 1024, "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  context.globalCompositeOperation = "destination-in";
  context.fillStyle = fade;
  context.fillRect(0, 0, 1024, 540);

  return canvas;
}

function buildLabelTexture() {
  const family =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-kaushan")
      .trim() || '"Kaushan Script", cursive';
  const canvas = drawLabelCanvas(family);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function addLabel(
  model: THREE.Object3D,
  parent: THREE.Group,
  texture: THREE.Texture,
) {
  model.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const labelHeight = size.y * 0.185;
  const labelY = bounds.min.y + size.y * 0.365;
  const radius = bounds.max.z + 0.006;
  const arc = 0.96;

  const geometry = new THREE.CylinderGeometry(
    radius,
    radius,
    labelHeight,
    64,
    1,
    true,
    -arc / 2,
    arc,
  );

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  const label = new THREE.Mesh(geometry, material);
  label.position.set(0, labelY, 0);
  label.renderOrder = 2;
  parent.add(label);

  return { geometry, material };
}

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
  let labelTexture: THREE.Texture | null = null;
  let labelGeometry: THREE.BufferGeometry | null = null;
  let labelMaterial: THREE.Material | null = null;
  let modelRoot: THREE.Object3D | null = null;

  const load = async () => {
    const gltf = await loader.loadAsync(JAR_URL);
    if (disposed) {
      disposeModel(gltf.scene);
      throw new Error("The jar was disposed before it finished loading.");
    }

    const scene = gltf.scene;
    scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(scene);
    const center = bounds.getCenter(new THREE.Vector3());
    scene.position.sub(center);
    scene.rotation.y = MODEL_TURN;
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

    try {
      const family =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--font-kaushan")
          .trim() || '"Kaushan Script", cursive';
      if (document.fonts?.load) {
        await document.fonts.load(`400 300px ${family}`);
      }
    } catch {
      /* The label still renders with the fallback font. */
    }

    if (disposed) return;
    labelTexture = buildLabelTexture();
    const label = addLabel(scene, group, labelTexture);
    if (label) {
      labelGeometry = label.geometry;
      labelMaterial = label.material;
    }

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
      labelGeometry?.dispose();
      labelMaterial?.dispose();
      labelTexture?.dispose();
      group.clear();
    },
  };
}
