import * as THREE from "three";

const canvas = document.querySelector("#prism-scene");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(4.5, 2.6, 6.8);
camera.lookAt(0, 0.15, 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

scene.add(new THREE.AmbientLight(0x9ca5c0, 0.42));

const softTop = new THREE.DirectionalLight(0xe8efff, 1.35);
softTop.position.set(-2.5, 5, 4);
scene.add(softTop);

const redLight = new THREE.PointLight(0xff171f, 0, 7, 2);
redLight.position.set(-3.2, 1.7, 2.4);
scene.add(redLight);

const warmLight = new THREE.PointLight(0xffc64a, 0, 5, 2);
warmLight.position.set(2.8, 0.3, 2.1);
scene.add(warmLight);

const whiteLight = new THREE.PointLight(0xffffff, 0, 6, 2);
whiteLight.position.set(0.2, 3.2, 3.5);
scene.add(whiteLight);

// A triangular glass prism. Its extrusion axis becomes vertical.
const prismShape = new THREE.Shape();
prismShape.moveTo(-1.22, -0.78);
prismShape.lineTo(1.22, -0.78);
prismShape.lineTo(0.02, 1.28);
prismShape.closePath();

const prismGeometry = new THREE.ExtrudeGeometry(prismShape, {
  depth: 1.55,
  bevelEnabled: true,
  bevelSegments: 3,
  steps: 1,
  bevelSize: 0.035,
  bevelThickness: 0.035,
  curveSegments: 8
});
prismGeometry.computeVertexNormals();

const glass = new THREE.MeshPhysicalMaterial({
  color: 0xe9f0ff,
  metalness: 0.04,
  roughness: 0.075,
  transmission: 0.88,
  thickness: 1.1,
  ior: 1.48,
  transparent: true,
  opacity: 0.92,
  clearcoat: 1,
  clearcoatRoughness: 0.035,
  side: THREE.DoubleSide,
  attenuationColor: new THREE.Color(0xf4dce4),
  attenuationDistance: 2.8
});

const prism = new THREE.Group();
const glassBody = new THREE.Mesh(prismGeometry, glass);
prism.add(glassBody);

// Fine glass edges catch the moving light without outlining the whole object.
const edges = new THREE.EdgesGeometry(prismGeometry, 18);
const edgeMaterial = new THREE.LineBasicMaterial({
  color: 0xdce5ff,
  transparent: true,
  opacity: 0.24
});
prism.add(new THREE.LineSegments(edges, edgeMaterial));

function makeLettering(label, color) {
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = 1200;
  textureCanvas.height = 360;
  const ctx = textureCanvas.getContext("2d");

  ctx.clearRect(0, 0, textureCanvas.width, textureCanvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = label === "파이어"
    ? '600 178px "Noto Sans KR", "Malgun Gothic", sans-serif'
    : '500 178px "Arial", sans-serif';
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 17;
  ctx.fillText(label, 600, 180);

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

// Each inscription is a real plane aligned to one of the prism's long faces.
function addFaceInscription(start, end, label, color) {
  const a = new THREE.Vector3(start[0], start[1], 0);
  const b = new THREE.Vector3(end[0], end[1], 0);
  const edgeDirection = new THREE.Vector3().subVectors(b, a).normalize();
  const extrusionDirection = new THREE.Vector3(0, 0, 1);
  const normal = new THREE.Vector3().crossVectors(edgeDirection, extrusionDirection).normalize();

  const basis = new THREE.Matrix4().makeBasis(
    edgeDirection,
    extrusionDirection,
    normal
  );

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(a.distanceTo(b) * 0.78, 1.05),
    makeLettering(label, color)
  );

  face.position.copy(a).add(b).multiplyScalar(0.5);
  face.position.z = 0.775;
  face.position.addScaledVector(normal, 0.012);
  face.quaternion.setFromRotationMatrix(basis);
  prism.add(face);
}

addFaceInscription(
  [-1.22, -0.78],
  [0.02, 1.28],
  "파이어",
  "#fff5f5"
);

addFaceInscription(
  [1.22, -0.78],
  [0.02, 1.28],
  "PYRE",
  "#fff0ed"
);

// Rotate the geometry so its extrusion becomes the vertical axis.
prism.rotation.x = Math.PI / 2;
prism.position.y = 1.12;
scene.add(prism);

// A restrained, inverted reflection beneath the floor line.
const reflection = prism.clone(true);
reflection.position.y = -1.12;
reflection.scale.y = -1;
reflection.traverse((object) => {
  if (!object.isMesh) return;
  const source = object.material;
  if (Array.isArray(source)) {
    object.material = source.map((material) => {
      const copy = material.clone();
      copy.transparent = true;
      copy.opacity *= 0.13;
      return copy;
    });
  } else {
    object.material = source.clone();
    object.material.transparent = true;
    object.material.opacity *= 0.13;
  }
});
scene.add(reflection);

// Black reflective ground with a subtle sheen.
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({
    color: 0x050506,
    metalness: 0.72,
    roughness: 0.2
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.18;
scene.add(floor);

// Soft elliptical pools of reflected light on the floor.
function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const gradient = g.createRadialGradient(128, 128, 2, 128, 128, 126);
  gradient.addColorStop(0, "rgba(255, 70, 55, .28)");
  gradient.addColorStop(0.28, "rgba(255, 40, 35, .12)");
  gradient.addColorStop(1, "rgba(255, 0, 0, 0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

const glow = new THREE.Mesh(
  new THREE.PlaneGeometry(4.8, 2.6),
  new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.34
  })
);
glow.rotation.x = -Math.PI / 2;
glow.position.set(0, -1.165, 0);
scene.add(glow);

// A small travelling flare: a luminous core with a soft halo.
function makeFlare(color) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 126);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.035, "rgba(255,255,255,.95)");
  gradient.addColorStop(0.12, color);
  gradient.addColorStop(0.38, color.replace("1)", ".24)"));
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sprite.scale.set(1.5, 1.5, 1);
  scene.add(sprite);
  return sprite;
}

const redFlare = makeFlare("rgba(255,35,42,1)");
const whiteFlare = makeFlare("rgba(255,255,255,1)");
const goldFlare = makeFlare("rgba(255,194,68,1)");

const clock = new THREE.Clock();
const cycleDuration = 12.5;

function smoothPulse(value, center, width) {
  const distance = Math.abs(value - center);
  const wrapped = Math.min(distance, 1 - distance);
  const t = THREE.MathUtils.clamp(1 - wrapped / width, 0, 1);
  return t * t * (3 - 2 * t);
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;

  // Keep the prism comfortably framed on both tall and wide screens.
  camera.position.set(4.5, 2.6, 6.8);
  if (height > width) {
    camera.position.set(5.1, 2.8, 8.6);
    camera.fov = 39;
  } else {
    camera.fov = 34;
  }

  camera.lookAt(0, 0.05, 0);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

window.addEventListener("resize", resize, { passive: true });
resize();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  const phase = (elapsed % cycleDuration) / cycleDuration;

  // One uninterrupted rotation; the light reveals each face in turn.
  const rotation = elapsed * (Math.PI * 2 / cycleDuration);
  prism.rotation.y = rotation;
  reflection.rotation.y = rotation;

  const red = smoothPulse(phase, 0.24, 0.19);
  const white = smoothPulse(phase, 0.32, 0.15);
  const gold = smoothPulse(phase, 0.39, 0.13);
  const returnGlow = smoothPulse(phase, 0.77, 0.17);

  redLight.intensity = 3.4 * Math.max(red, returnGlow * 0.35);
  whiteLight.intensity = 4.2 * white;
  warmLight.intensity = 2.2 * gold;

  const flareX = Math.sin(phase * Math.PI * 2) * 1.15;
  const flareY = 1.05 + Math.sin(phase * Math.PI * 4) * 0.28;
  const flareZ = 1.15;

  redFlare.position.set(flareX, flareY, flareZ);
  whiteFlare.position.set(flareX * 0.72 + 0.18, flareY + 0.08, flareZ + 0.08);
  goldFlare.position.set(flareX * 0.5 + 0.35, flareY - 0.12, flareZ + 0.12);

  redFlare.material.opacity = Math.min(0.95, red * 0.95 + returnGlow * 0.25);
  whiteFlare.material.opacity = white * 0.95;
  goldFlare.material.opacity = gold * 0.8;

  const flareScale = 1.1 + white * 0.75;
  whiteFlare.scale.set(flareScale, flareScale, 1);
  redFlare.scale.set(1.45 + red * 0.45, 1.45 + red * 0.45, 1);
  glow.material.opacity = 0.17 + red * 0.25 + gold * 0.08;

  renderer.render(scene, camera);
}

animate();
