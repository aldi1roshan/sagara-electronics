import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { models } from "./models.js";

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
document.body.append(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

window.renderModel = (name, opts, [az, el, zoom], w, h, { transparent = false, shadow = 0.22, fov = 24 } = {}) => {
  renderer.setSize(w, h, false);
  renderer.setClearColor("#eff2f6", transparent ? 0 : 1);
  const scene = new THREE.Scene();
  scene.environment = env; scene.environmentIntensity = 0.75;
  const obj = models[name](opts); scene.add(obj);
  const bb = new THREE.Box3().setFromObject(obj), c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()), R = size.length() / 2;
  const key = new THREE.DirectionalLight("#ffffff", 2.6); key.position.set(c.x - R * 1.4, c.y + R * 2.6, c.z + R * 1.8); key.target = obj; key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.blurSamples = 24; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -R * 1.7, right: R * 1.7, top: R * 1.7, bottom: -R * 1.7, near: 0.1, far: R * 9 });
  const rim = new THREE.DirectionalLight("#9cc4ff", 1.5); rim.position.set(c.x + R * 2, c.y + R, c.z - R * 2);
  scene.add(key, rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 14, R * 14), new THREE.ShadowMaterial({ color: "#0a1a3c", opacity: shadow })); floor.rotation.x = -Math.PI / 2; floor.position.y = bb.min.y; floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200), a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  // Fit the bounding box to the frame.
  cam.position.copy(c).addScaledVector(dir, 10); cam.lookAt(c); cam.updateMatrixWorld();
  let need = 0; const t = Math.tan((fov * Math.PI) / 360), inv = cam.matrixWorldInverse;
  for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
    const v = new THREE.Vector3(x, y, z).applyMatrix4(inv); need = Math.max(need, Math.abs(v.y) / t + v.z + 10, Math.abs(v.x) / (t * cam.aspect) + v.z + 10);
  }
  cam.position.copy(c).addScaledVector(dir, (need * 1.13) / zoom); cam.lookAt(c);
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL("image/png");
};
window.ready = true;
