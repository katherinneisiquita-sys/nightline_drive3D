let scene, camera, renderer;
let playerCar, road, obstacles = [], trees = [];
let score = 0, speed = 0.9, isGameOver = false, isGameStarted = false;

// Curvatura de la pista
let curveTarget = 0;
let currentCurve = 0;

const keys = { left: false, right: false };
const ROAD_WIDTH = 10;
const CAR_BOUNDS = 3.8;

function init() {
  const container = document.getElementById('game-container');

  // Escena con Niebla Estilizada
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a1a);
  scene.fog = new THREE.FogExp2(0x0a0a1a, 0.015);

  // Cámara
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 3.2, 7);
  camera.lookAt(0, 1, -10);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Luces de la Escena
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffaacc, 0.8);
  dirLight.position.set(20, 40, 20);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Construir Mundo
  createRoad();
  createPlayerCar();
  createEnvironment();

  // Eventos y Controles
  window.addEventListener('resize', onWindowResize);
  setupControls();

  animate();
}

// Pista Curvada Infinito
function createRoad() {
  const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, 300, 1, 100);
  const roadMat = new THREE.MeshStandardMaterial({ 
    color: 0x181824, 
    roughness: 0.6 
  });
  road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.z = -140;
  road.receiveShadow = true;
  scene.add(road);

  // Línea Central
  const lineGeo = new THREE.PlaneGeometry(0.3, 300);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const centerLine = new THREE.Mesh(lineGeo, lineMat);
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.y = 0.02;
  centerLine.position.z = -140;
  scene.add(centerLine);
}

// Carro Deportivo 3D
function createPlayerCar() {
  playerCar = new THREE.Group();

  // Chasis Deportivo
  const bodyGeo = new THREE.BoxGeometry(1.5, 0.5, 2.8);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff0055, metalness: 0.6, roughness: 0.2 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.5;
  body.castShadow = true;
  playerCar.add(body);

  // Techo / Cabina
  const cabinGeo = new THREE.BoxGeometry(1.1, 0.45, 1.3);
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x050510, roughness: 0.1 });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(0, 0.85, -0.2);
  cabin.castShadow = true;
  playerCar.add(cabin);

  // Alerón Trasero
  const spoilerGeo = new THREE.BoxGeometry(1.6, 0.1, 0.4);
  const spoilerMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const spoiler = new THREE.Mesh(spoilerGeo, spoilerMat);
  spoiler.position.set(0, 0.9, 1.1);
  playerCar.add(spoiler);

  // Faros Delanteros (Luz Realista)
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0x00ffff });
  const hLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.1), headlightMat);
  hLeft.position.set(-0.5, 0.5, -1.4);
  const hRight = hLeft.clone();
  hRight.position.x = 0.5;
  playerCar.add(hLeft, hRight);

  // Focos de Luz que alumbran el camino
  const spotLight = new THREE.SpotLight(0x00ffff, 2, 25, Math.PI / 6, 0.5);
  spotLight.position.set(0, 0.6, -1.4);
  spotLight.target.position.set(0, 0, -10);
  playerCar.add(spotLight);
  playerCar.add(spotLight.target);

  // Luces Traseras Rojas
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.1), tailMat);
  tailLight.position.set(0, 0.5, 1.41);
  playerCar.add(tailLight);

  // Llantas
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.25, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const wheelPos = [[-0.8, 0.32, 0.9], [0.8, 0.32, 0.9], [-0.8, 0.32, -0.9], [0.8, 0.32, -0.9]];

  wheelPos.forEach(pos => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(...pos);
    wheel.castShadow = true;
    playerCar.add(wheel);
  });

  playerCar.position.set(0, 0, 0);
  scene.add(playerCar);
}

// Entorno
function createEnvironment() {
  for (let i = 0; i < 40; i++) {
    const tree = createTree();
    const side = Math.random() > 0.5 ? 1 : -1;
    tree.position.set(side * (7 + Math.random() * 6), 0, -Math.random() * 200);
    scene.add(tree);
    trees.push(tree);
  }
}

function createTree() {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2d1f1d });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5), trunkMat);
  trunk.position.y = 0.75;

  const leavesMat = new THREE.MeshStandardMaterial({ color: 0x00ffaa, flatShading: true });
  const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3, 6), leavesMat);
  leaves.position.y = 2.5;

  group.add(trunk, leaves);
  return group;
}

// Generador de Obstáculos
function spawnObstacle() {
  const isCube = Math.random() > 0.5;
  let obstacle;

  if (isCube) {
    const geo = new THREE.BoxGeometry(1.3, 1.3, 1.3);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffa000, roughness: 0.3 });
    obstacle = new THREE.Mesh(geo, mat);
    obstacle.position.y = 0.65;
  } else {
    const geo = new THREE.ConeGeometry(0.8, 1.6, 8);
    const mat = new THREE.MeshStandardMaterial({ color: 0xff0055, roughness: 0.3 });
    obstacle = new THREE.Mesh(geo, mat);
    obstacle.position.y = 0.8;
  }

  const lanes = [-2.8, 0, 2.8];
  obstacle.position.x = lanes[Math.floor(Math.random() * lanes.length)];
  obstacle.position.z = -150;
  obstacle.castShadow = true;

  scene.add(obstacle);
  obstacles.push(obstacle);
}

// Controles
function setupControls() {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  });

  const bindTouch = (id, key) => {
    const btn = document.getElementById(id);
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[key] = true; });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[key] = false; });
    btn.addEventListener('mousedown', () => { keys[key] = true; });
    btn.addEventListener('mouseup', () => { keys[key] = false; });
  };

  bindTouch('btn-left', 'left');
  bindTouch('btn-right', 'right');

  document.getElementById('action-btn').addEventListener('click', startGame);
}

function startGame() {
  score = 0;
  speed = 0.9;
  isGameOver = false;
  isGameStarted = true;
  playerCar.position.x = 0;
  currentCurve = 0;

  obstacles.forEach(obs => scene.remove(obs));
  obstacles = [];

  document.getElementById('overlay').style.display = 'none';
}

// Bucle de Actualización
function update() {
  if (!isGameStarted || isGameOver) return;

  // Cambiar curvatura de la pista aleatoriamente
  if (Math.random() < 0.008) {
    curveTarget = (Math.random() - 0.5) * 0.08;
  }
  currentCurve += (curveTarget - currentCurve) * 0.02;

  // Movimiento Lateral del Carro + Fuerza centrífuga por la curva
  if (keys.left && playerCar.position.x > -CAR_BOUNDS) {
    playerCar.position.x -= 0.16;
    playerCar.rotation.z = 0.12;
  } else if (keys.right && playerCar.position.x < CAR_BOUNDS) {
    playerCar.position.x += 0.16;
    playerCar.rotation.z = -0.12;
  } else {
    playerCar.rotation.z = 0;
  }

  // La curva desplaza ligeramente el carro
  playerCar.position.x -= currentCurve * 0.8;

  // Inclinación de la cámara para simular giro
  camera.position.x = playerCar.position.x * 0.3 + currentCurve * 20;
  camera.rotation.z = -currentCurve * 3;

  // Generar Obstáculos
  if (Math.random() < 0.03) {
    spawnObstacle();
  }

  // Mover Obstáculos con el efecto de Curva
  const playerBox = new THREE.Box3().setFromObject(playerCar);

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.position.z += speed;
    obs.position.x += currentCurve * (obs.position.z - playerCar.position.z) * 0.05;

    const obsBox = new THREE.Box3().setFromObject(obs);
    if (playerBox.intersectsBox(obsBox)) {
      gameOver();
      return;
    }

    if (obs.position.z > 5) {
      scene.remove(obs);
      obstacles.splice(i, 1);
      score += 10;
      speed += 0.003;
    }
  }

  // Mover Entorno (Árboles)
  trees.forEach(tree => {
    tree.position.z += speed;
    tree.position.x += currentCurve * (tree.position.z - playerCar.position.z) * 0.05;

    if (tree.position.z > 5) {
      tree.position.z = -180;
    }
  });

  // Actualizar Pantalla (HUD)
  document.getElementById('score').innerText = score;
  document.getElementById('speed').innerText = `${Math.round(speed * 90)} KM/H`;
}

function gameOver() {
  isGameOver = true;
  document.getElementById('game-title').innerText = '¡GAME OVER!';
  document.getElementById('game-instructions').innerHTML = `Puntuación Obtenida: <strong>${score} PTS</strong>`;
  document.getElementById('action-btn').innerText = 'JUGAR DE NUEVO';
  document.getElementById('overlay').style.display = 'flex';
}

function animate() {
  requestAnimationFrame(animate);
  update();
  renderer.render(scene, camera);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.onload = init;
