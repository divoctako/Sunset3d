// Draws the logo character. The model always stays at the origin; the lens is
// shifted and zoomed to place it on screen, so light and shadow stay consistent.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FLOOR = -0.78, MODEL_WIDTH = 4.7, DISTANCE = 11, FOV = 24;
const PLAY_SPEED = { Hop: 1.25, Melt: 2.6, Turn: 1.4, Wave: 1.1 };

export async function createCharacter(canvas, url) {
  const small = innerWidth < 900;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  const key = new THREE.DirectionalLight('#FFF1DC', 2.1);
  key.position.set(-3.5, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  key.shadow.radius = 7;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  const rim = new THREE.DirectionalLight('#FF9A4A', 1.6);
  rim.position.set(4, 2, -5);
  scene.add(key, rim, new THREE.HemisphereLight('#FFF6E8', '#FF9A4A', 0.75));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ color: '#4A1F0A', opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  scene.add(floor);

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const model = gltf.scene, materials = {};
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    materials[o.material.name] = o.material;
  });
  scene.add(model);
  const ball = model.getObjectByName('Ball');

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.set(0, 0.35 + DISTANCE * 0.2, DISTANCE * 0.98);
  camera.lookAt(0, 0.35, 0);
  const viewHeight = 2 * camera.position.distanceTo(new THREE.Vector3(0, 0.35, 0)) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

  let W = 0, H = 0;
  const resize = () => {
    if (canvas.clientWidth === W && canvas.clientHeight === H) return;
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
  };

  // Every action is posed by hand: Idle fills whatever weight the moves leave
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of gltf.animations) {
    const a = actions[clip.name] = mixer.clipAction(clip);
    a.play();
    a.paused = true;
    a.setEffectiveWeight(0);
  }
  const ramp = (p) => Math.min(1, p / 0.12, (1 - p) / 0.12);
  let shot = null, idleTime = 0, drawn = true;

  const point = new THREE.Vector3();
  return {
    canvas,
    shadow(amount) { floor.material.opacity = 0.22 * amount; },
    play(name) { shot = { name, p: 0 }; },
    paint(body, eyes, duration) {
      for (const [material, css] of [[materials.Gelato, body], [materials.Eyes, eyes]]) {
        const { r, g, b } = new THREE.Color(css);
        window.gsap.to(material.color, { r, g, b, duration, ease: 'power2.inOut', overwrite: true });
      }
    },
    // hop: 0..1 when the scroll drives a jump, otherwise null
    render(pose, hop, dt) {
      resize();
      let name = null, p = 0;
      if (hop !== null) { name = 'Hop'; p = hop; shot = null; }
      else if (shot) {
        shot.p += (dt * PLAY_SPEED[shot.name]) / actions[shot.name].getClip().duration;
        if (shot.p >= 1) shot = null; else ({ name, p } = shot);
      }
      idleTime = (idleTime + dt) % actions.Idle.getClip().duration;
      const weight = name ? ramp(p) : 0;
      for (const [n, a] of Object.entries(actions)) a.setEffectiveWeight(n === name ? weight : n === 'Idle' ? 1 - weight : 0);
      actions.Idle.time = idleTime;
      if (name) actions[name].time = p * actions[name].getClip().duration;
      mixer.update(0);
      model.rotation.y = pose.ry;

      camera.zoom = (pose.w * W * viewHeight) / (MODEL_WIDTH * H);
      camera.setViewOffset(W, H, W * (0.5 - pose.x), H * (0.5 - pose.y), W, H);
      // Nothing to draw while the character waits outside the screen
      const reach = (pose.w * W) / H, visible = pose.y > -reach && pose.y < 1 + reach;
      if (visible || drawn) renderer.render(scene, camera);
      drawn = visible;
    },
    // Screen position of the orange sun behind the character, in CSS pixels
    sun() {
      ball.getWorldPosition(point).project(camera);
      return { x: ((point.x + 1) / 2) * W, y: ((1 - point.y) / 2) * H };
    },
  };
}
