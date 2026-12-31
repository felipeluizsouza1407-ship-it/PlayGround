import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const viewport = $('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111718);
scene.fog = new THREE.Fog(0x111718, 19, 55);
const camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 70);
camera.position.set(0, 1.68, 8.2);
scene.add(camera);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.35 : 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
viewport.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x87908a, 1.1));
const keyLight = new THREE.DirectionalLight(0xdce5d5, 2.25);
keyLight.position.set(-3.5, 7.5, 2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(512, 512);
keyLight.shadow.camera.left = -12;
keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
keyLight.shadow.camera.near = .5;
keyLight.shadow.camera.far = 34;
keyLight.shadow.bias = -.001;
keyLight.shadow.radius = 4;
scene.add(keyLight);

const mat = (color, roughness = .8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
function noiseTexture(base = '#555b57', seed = 1, scale = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
  let n = seed;
  const rand = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
  for (let i = 0; i < 17000; i++) {
    const v = rand() > .5 ? 255 : 0; const a = rand() * .11;
    ctx.fillStyle = `rgba(${v},${v},${v},${a})`; const s = rand() * 2.2 + .35;
    ctx.fillRect(rand() * 256, rand() * 256, s, s);
  }
  for (let i = 0; i < 22; i++) {
    ctx.strokeStyle = `rgba(15,20,18,${rand() * .12})`; ctx.lineWidth = rand() * 2 + .4;
    ctx.beginPath(); const x = rand() * 256; ctx.moveTo(x, rand() * 256); ctx.lineTo(x + (rand() - .5) * 12, rand() * 256); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(scale, scale); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t;
}
const concrete = noiseTexture('#555a55', 19, 3);
const floorTexture = noiseTexture('#373d39', 55, 4);
const wallMat = new THREE.MeshStandardMaterial({ map: concrete, color: 0xc3c9bd, roughness: .96 });
const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture, color: 0x999e94, roughness: .93 });
const darkMetal = mat(0x202829, .34, .78);
const steel = mat(0x59625d, .42, .8);
const edgeMetal = mat(0x87918a, .35, .76);
const rubber = mat(0x171d1c, .9, .05);
const yellow = mat(0xb7c640, .68, .26);
const warning = mat(0xc19b43, .75, .15);
const glowMat = new THREE.MeshBasicMaterial({ color: 0xc8ef83 });
const redGlow = new THREE.MeshBasicMaterial({ color: 0xff573f });

function box(parent, size, position, material, cast = false, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  m.position.set(...position); m.castShadow = cast; m.receiveShadow = receive; parent.add(m); return m;
}
function cylinder(parent, r1, r2, length, position, rotation, material, segments = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, length, segments), material);
  m.position.set(...position); m.rotation.set(...rotation); m.castShadow = true; parent.add(m); return m;
}

// Compact industrial maintenance corridor.
box(scene, [7.8, .25, 66], [0, -.15, -15], floorMat, false, true);
box(scene, [7.8, .22, 66], [0, 5.15, -15], wallMat, false, true);
box(scene, [.25, 5.3, 66], [-3.9, 2.5, -15], wallMat, false, true);
box(scene, [.25, 5.3, 66], [3.9, 2.5, -15], wallMat, false, true);
// Longitudinal floor lanes and grime seams.
for (const x of [-2.35, 2.35]) {
  box(scene, [.07, .012, 65], [x, -.012, -15], mat(0x74796e, .92), false, false);
}
for (let z = 16; z > -48; z -= 4) {
  box(scene, [7.45, .05, .055], [0, 5.015, z], darkMetal, false);
  for (const x of [-3.62, 3.62]) {
    box(scene, [.22, 4.85, .24], [x, 2.46, z], mat(0x343c39, .86), false);
    box(scene, [.27, .08, .31], [x, .28, z], steel, false);
  }
  // Ceiling lights with emissive diffusers; geometry rather than expensive point lights.
  box(scene, [1.12, .035, .52], [-.25, 4.98, z - 1.8], mat(0xd8efbd, .3, 0, { emissive: 0x849c67, emissiveIntensity: .65 }), false, false);
  box(scene, [1.32, .07, .7], [-.25, 4.94, z - 1.8], darkMetal, false, false);
}
// Pipework, wall panels and small caution plates add depth without external textures.
for (const side of [-1, 1]) {
  const x = side * 3.48;
  cylinder(scene, .075, .075, 63, [x, 3.66, -15], [Math.PI / 2, 0, 0], darkMetal, 9);
  cylinder(scene, .035, .035, 63, [x - side * .12, 3.86, -15], [Math.PI / 2, 0, 0], steel, 8);
  for (let z = 13; z > -47; z -= 8) {
    box(scene, [.16, 1.52, .055], [side * 3.75, 2.15, z], mat(0x414946, .92), false);
    box(scene, [.025, .64, .07], [side * 3.65, 2.2, z - .45], warning, false);
    box(scene, [.06, .12, .24], [side * 3.62, 4.48, z], mat(0xd0b451, .6, 0, { emissive: 0x5a3d10, emissiveIntensity: .25 }), false);
  }
}
// Service crates, rails and a few hazard-striped floor markings.
function makeCrate(x, y, z, sx, sy, sz, color = 0x404946) {
  const g = new THREE.Group(); scene.add(g); g.position.set(x, y, z);
  const body = mat(color, .62, .65);
  box(g, [sx, sy, sz], [0, 0, 0], body, true);
  for (const xEdge of [-sx / 2 + .045, sx / 2 - .045]) box(g, [.055, sy + .035, sz + .035], [xEdge, 0, 0], edgeMetal, true);
  for (const yy of [-sy / 2 + .08, sy / 2 - .08]) box(g, [sx + .025, .045, sz + .025], [0, yy, 0], darkMetal, true);
  box(g, [sx * .34, sy * .25, .018], [0, 0, sz / 2 + .014], yellow, false, false);
  box(g, [sx * .25, .045, .025], [0, sy * .18, sz / 2 + .027], darkMetal, false, false);
  return g;
}
makeCrate(-2.65, .75, 1.5, 1.4, 1.45, 1.35, 0x353d3a);
makeCrate(2.82, .55, -6.7, 1.05, 1.1, 1.15, 0x404744);
makeCrate(-2.9, .47, -17.6, .9, .9, 1.2, 0x414944);
makeCrate(2.8, .72, -26.4, 1.35, 1.4, 1.2, 0x363e3b);
for (let i = 0; i < 7; i++) {
  const stripe = box(scene, [.18, .014, .62], [-2.02 + i * .31, -.014, 3.7], i % 2 ? warning : darkMetal, false, false);
  stripe.rotation.y = 0;
}
// Small ambient baked-look pools on the floor, translucent and very cheap.
for (let z = 10; z > -37; z -= 8) {
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4.4), new THREE.MeshBasicMaterial({ color: 0xb5c384, transparent: true, opacity: .035, depthWrite: false }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-.25, -.018, z - 1.8); scene.add(pool);
}

// Hand-built low-poly pulse rifle, attached to camera for a stable first-person view.
const weapon = new THREE.Group(); camera.add(weapon); weapon.position.set(.43, -.4, -.82);
const gunBody = mat(0x303a37, .32, .78);
const gunEdge = mat(0x83918a, .26, .8);
const gunBlack = mat(0x151c1c, .5, .46);
const gunAccent = mat(0xc2eb50, .34, .42, { emissive: 0x344511, emissiveIntensity: .55 });
box(weapon, [.23, .27, .62], [0, 0, 0], gunBody, false, false);
box(weapon, [.19, .16, .34], [0, .12, -.31], gunBlack, false, false);
box(weapon, [.09, .08, .36], [0, .17, -.57], gunEdge, false, false);
cylinder(weapon, .045, .055, .48, [0, .18, -.77], [Math.PI / 2, 0, 0], gunBlack, 10);
cylinder(weapon, .067, .067, .055, [0, .18, -1.01], [Math.PI / 2, 0, 0], gunEdge, 10);
box(weapon, [.12, .3, .16], [0, -.25, .13], gunBlack, false, false).rotation.x = -.17;
box(weapon, [.21, .07, .24], [0, -.2, -.02], gunBody, false, false);
box(weapon, [.065, .018, .22], [0, .23, -.36], gunAccent, false, false);
box(weapon, [.11, .055, .07], [0, .22, -.08], gunAccent, false, false);
box(weapon, [.28, .045, .08], [0, .31, -.38], gunBlack, false, false);
const muzzleFlash = new THREE.Mesh(new THREE.ConeGeometry(.11, .32, 6), new THREE.MeshBasicMaterial({ color: 0xdfff79, transparent: true, opacity: 0 }));
muzzleFlash.rotation.x = -Math.PI / 2; muzzleFlash.position.set(0, .18, -1.19); weapon.add(muzzleFlash);

let yaw = 0, pitch = 0, running = false, gameActive = false, soundOn = false;
let ammo = 12, reserve = 48, score = 0, wave = 1, timeLeft = 45, health = 100;
let lastShot = 0, reloadUntil = 0, muzzleUntil = 0, hitUntil = 0, toastUntil = 0;
let targets = [], particles = [], elapsed = 0, lastFrame = performance.now(), fpsAccum = 0, fpsFrames = 0;
const keys = new Set();
const raycaster = new THREE.Raycaster(); raycaster.far = 50;
const up = new THREE.Vector3(0, 1, 0);
const moveInput = { x: 0, y: 0 };
const clock = new THREE.Clock();

function createRobot(x, z, index) {
  const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
  const bodyMat = mat(index % 2 ? 0x49534e : 0x5a625c, .38, .74);
  const dark = mat(0x202827, .3, .8);
  const trim = mat(0x96a099, .27, .82);
  const core = new THREE.MeshStandardMaterial({ color: 0xc7f259, roughness: .2, metalness: .25, emissive: 0x91c92e, emissiveIntensity: 2.2 });
  // torso and shoulder armor
  box(group, [.68, .76, .38], [0, 1.22, 0], bodyMat, true);
  box(group, [.82, .2, .42], [0, 1.53, 0], dark, true);
  box(group, [.16, .48, .42], [-.48, 1.35, 0], trim, true);
  box(group, [.16, .48, .42], [.48, 1.35, 0], trim, true);
  box(group, [.4, .14, .43], [0, .78, .02], dark, true);
  // head, visor and eye pair
  const head = new THREE.Mesh(new THREE.BoxGeometry(.43, .38, .36), dark); head.position.set(0, 1.91, -.015); head.castShadow = true; group.add(head);
  box(group, [.34, .11, .025], [0, 1.94, -.203], core, false, false);
  for (const ex of [-.21, .21]) {
    cylinder(group, .075, .075, .12, [ex, 1.08, 0], [0, 0, Math.PI / 2], dark, 8);
    box(group, [.23, .56, .25], [ex * 1.25, .39, 0], bodyMat, true);
    box(group, [.27, .14, .31], [ex * 1.25, .12, .015], dark, true);
    cylinder(group, .085, .085, .12, [ex * 2.2, 1.35, 0], [0, 0, Math.PI / 2], dark, 8);
    box(group, [.16, .54, .2], [ex * 2.15, .91, -.01], bodyMat, true);
    box(group, [.19, .13, .21], [ex * 2.15, .62, -.01], trim, true);
  }
  // exposed reactor core and warning marks
  box(group, [.13, .28, .025], [0, 1.2, -.204], core, false, false);
  box(group, [.07, .04, .025], [-.2, 1.68, -.22], warning, false, false);
  group.traverse(o => { if (o.isMesh && o.material !== core) o.receiveShadow = true; });
  group.userData.target = true; group.userData.baseY = 0; group.userData.phase = Math.random() * 6.3;
  targets.push(group); return group;
}
const spawnSlots = [{ x: -1.45, z: -13.5 }, { x: 1.15, z: -22 }, { x: .15, z: -31 }];
function spawnWave() {
  targets.forEach(t => scene.remove(t)); targets = [];
  const count = Math.min(3 + Math.floor((wave - 1) * .75), 6);
  for (let i = 0; i < count; i++) {
    const slot = spawnSlots[i % spawnSlots.length];
    const z = slot.z - Math.floor(i / spawnSlots.length) * 5;
    createRobot(slot.x * (i >= spawnSlots.length ? -1 : 1), z, i);
  }
  timeLeft = 45; ammo = 12; reserve = Math.min(48 + (wave - 1) * 6, 90); reloadUntil = 0;
  updateHud(); showToast(`ONDA ${String(wave).padStart(2, '0')} — CONTATOS HOSTIS`);
}
function updateHud() {
  $('wave').textContent = String(wave).padStart(2, '0');
  $('remaining').textContent = String(targets.length).padStart(2, '0');
  $('timer').textContent = `00:${String(Math.max(0, Math.ceil(timeLeft))).padStart(2, '0')}`;
  $('ammo').textContent = String(ammo).padStart(2, '0');
  $('health').textContent = health;
  $('progress').style.width = `${targets.length ? (1 - targets.length / Math.min(3 + Math.floor((wave - 1) * .75), 6)) * 100 : 100}%`;
  $('reloadHint').textContent = reloadUntil ? 'RECARREGANDO…' : 'R RECARREGAR';
}
function showToast(text) { const el = $('toast'); el.textContent = text; el.classList.add('show'); toastUntil = performance.now() + 1500; }
function emitSparks(point) {
  const count = 12;
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(.025 + Math.random() * .022, 5, 4), i % 4 === 0 ? glowMat : warning);
    mesh.position.copy(point); mesh.material = mesh.material.clone(); mesh.material.transparent = true;
    scene.add(mesh);
    const velocity = new THREE.Vector3((Math.random() - .5) * 3.2, Math.random() * 2.8, (Math.random() - .5) * 2.8);
    particles.push({ mesh, velocity, life: .42 + Math.random() * .34 });
  }
}
function reload() {
  if (!gameActive || reloadUntil || ammo >= 12 || reserve <= 0) return;
  reloadUntil = performance.now() + 1050; updateHud();
  setTimeout(() => {
    if (!reloadUntil) return;
    const amount = Math.min(12 - ammo, reserve); ammo += amount; reserve -= amount; reloadUntil = 0; updateHud();
  }, 1060);
}
function fire() {
  const now = performance.now();
  if (!gameActive || now - lastShot < 165 || reloadUntil) return;
  if (ammo <= 0) { showToast('CARREGADOR VAZIO — R PARA RECARREGAR'); return; }
  lastShot = now; ammo--; updateHud(); muzzleUntil = now + 70;
  weapon.position.z = -.78; weapon.position.y = -.4;
  $('crosshair').classList.add('fire'); setTimeout(() => $('crosshair').classList.remove('fire'), 75);
  if (soundOn) playShot();
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const meshes = [];
  for (const t of targets) t.traverse(o => { if (o.isMesh) meshes.push(o); });
  const hit = raycaster.intersectObjects(meshes, false)[0];
  if (hit) {
    const target = hit.object.parent;
    // Find the robot group even when the hit component is nested only one level.
    let root = hit.object; while (root && !root.userData.target) root = root.parent;
    if (root) {
      emitSparks(hit.point); scene.remove(root); targets = targets.filter(t => t !== root);
      score += 100 * wave; $('hitMarker').classList.add('show'); hitUntil = now + 160;
      showToast(`ALVO ELIMINADO  +${100 * wave}`); updateHud();
      if (!targets.length) setTimeout(() => endWave(true), 650);
    }
  }
}
let audioContext;
function playShot() {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(115, audioContext.currentTime); osc.frequency.exponentialRampToValueAtTime(38, audioContext.currentTime + .11);
    gain.gain.setValueAtTime(.12, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .12);
    osc.connect(gain).connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + .12);
  } catch (_) { /* Audio remains optional. */ }
}
function endWave(won) {
  if (!gameActive) return;
  gameActive = false; running = false;
  $('resultTitle').innerHTML = won ? 'SETOR<br><em>NEUTRALIZADO.</em>' : 'TEMPO<br><em>ESGOTADO.</em>';
  $('resultCopy').textContent = won ? 'Todos os alvos foram eliminados. Extração autorizada.' : 'O protocolo falhou. Reagrupe e tente novamente.';
  $('continueButton').querySelector('span').textContent = won ? 'PRÓXIMA ONDA' : 'TENTAR NOVAMENTE';
  $('finalScore').textContent = String(score).padStart(4, '0'); $('resultScreen').classList.remove('hidden');
}

function startGame(nextWave = false) {
  $('startScreen').classList.add('hidden'); $('resultScreen').classList.add('hidden');
  if (nextWave) wave++;
  if (wave === 1 || targets.length === 0) spawnWave();
  gameActive = true;
  if (innerWidth > 760 && renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
}
$('startButton').addEventListener('click', () => startGame(false));
$('continueButton').addEventListener('click', () => {
  if (targets.length) { targets.forEach(t => scene.remove(t)); targets = []; }
  if ($('resultTitle').textContent.includes('ESGOTADO')) { wave = 1; score = 0; health = 100; startGame(false); }
  else startGame(true);
});
$('soundToggle').addEventListener('click', () => {
  soundOn = !soundOn; $('soundToggle').classList.toggle('off', !soundOn);
  $('soundToggle').textContent = soundOn ? '♫' : '♪';
  if (soundOn && audioContext?.state === 'suspended') audioContext.resume();
});

window.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
  keys.add(key);
  if (key === 'r') reload();
  if (key === ' ' && !e.repeat) fireHeld = true;
});
window.addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); if (e.key === ' ') fireHeld = false; });
window.addEventListener('blur', () => { keys.clear(); fireHeld = false; });
let fireHeld = false, lookPointer = null, lastPointerX = 0, lastPointerY = 0;
renderer.domElement.addEventListener('pointerdown', e => {
  if (!gameActive || e.pointerType === 'mouse') return;
  lookPointer = e.pointerId; lastPointerX = e.clientX; lastPointerY = e.clientY;
  renderer.domElement.setPointerCapture?.(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', e => {
  if (document.pointerLockElement === renderer.domElement && e.pointerType === 'mouse') {
    yaw -= e.movementX * .0022; pitch = THREE.MathUtils.clamp(pitch - e.movementY * .0018, -1.15, 1.15);
  } else if (lookPointer === e.pointerId) {
    yaw -= (e.clientX - lastPointerX) * .0042; pitch = THREE.MathUtils.clamp(pitch - (e.clientY - lastPointerY) * .0035, -1.15, 1.15);
    lastPointerX = e.clientX; lastPointerY = e.clientY;
  }
});
renderer.domElement.addEventListener('pointerup', e => { if (lookPointer === e.pointerId) lookPointer = null; });
window.addEventListener('mousemove', e => {
  if (document.pointerLockElement !== renderer.domElement && mouseLook) {
    yaw -= (e.clientX - lastPointerX) * .0022; pitch = THREE.MathUtils.clamp(pitch - (e.clientY - lastPointerY) * .002, -1.15, 1.15);
    lastPointerX = e.clientX; lastPointerY = e.clientY;
  }
});
let mouseLook = false;
renderer.domElement.addEventListener('mousedown', e => {
  if (!gameActive) return;
  if (e.button === 0) { fireHeld = true; mouseLook = true; lastPointerX = e.clientX; lastPointerY = e.clientY; }
});
window.addEventListener('mouseup', () => { fireHeld = false; mouseLook = false; });
renderer.domElement.addEventListener('click', () => {
  if (gameActive && document.pointerLockElement !== renderer.domElement && innerWidth > 760) renderer.domElement.requestPointerLock?.();
});

const joy = $('joystick'), knob = $('joyKnob');
let joyPointer = null;
joy.addEventListener('pointerdown', e => { joyPointer = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
joy.addEventListener('pointermove', e => { if (joyPointer === e.pointerId) moveJoy(e); });
function moveJoy(e) {
  const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy; const max = r.width * .34, len = Math.hypot(dx, dy);
  if (len > max) { dx *= max / len; dy *= max / len; }
  knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  moveInput.x = dx / max; moveInput.y = dy / max;
}
function resetJoy(e) {
  if (joyPointer !== e.pointerId) return;
  joyPointer = null; moveInput.x = moveInput.y = 0; knob.style.transform = 'translate(-50%,-50%)';
}
joy.addEventListener('pointerup', resetJoy); joy.addEventListener('pointercancel', resetJoy);
$('touchFire').addEventListener('pointerdown', e => { e.preventDefault(); fireHeld = true; fire(); });
$('touchFire').addEventListener('pointerup', () => { fireHeld = false; });
$('touchFire').addEventListener('pointercancel', () => { fireHeld = false; });
$('touchReload').addEventListener('pointerdown', e => { e.preventDefault(); reload(); });

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04); elapsed += dt;
  const now = performance.now(); fpsAccum += 1000 / Math.max(1, now - lastFrame); fpsFrames++; lastFrame = now;
  if (fpsFrames >= 12) { $('fps').textContent = String(Math.round(fpsAccum / fpsFrames)); fpsAccum = 0; fpsFrames = 0; }
  if (gameActive) {
    if (timeLeft > 0) timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; updateHud(); endWave(false); }
    const forward = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - moveInput.y;
    const strafe = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0) + moveInput.x;
    const speed = 3.5 * dt; camera.position.x += (Math.cos(yaw) * strafe + Math.sin(yaw) * forward) * speed;
    camera.position.z += (Math.sin(yaw) * strafe - Math.cos(yaw) * forward) * speed;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -2.75, 2.75);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -35, 9.2);
    camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch;
    if (fireHeld && now - lastShot > 180) fire();
    if (reloadUntil && now >= reloadUntil) { const amount = Math.min(12 - ammo, reserve); ammo += amount; reserve -= amount; reloadUntil = 0; updateHud(); }
    for (const target of targets) {
      target.position.y = Math.sin(elapsed * 2.1 + target.userData.phase) * .055;
      target.rotation.y = Math.sin(elapsed * .65 + target.userData.phase) * .055;
    }
  }
  if (now > muzzleUntil) muzzleFlash.material.opacity = 0;
  else muzzleFlash.material.opacity = .85;
  weapon.position.x = .43 + Math.sin(elapsed * 8) * (gameActive ? .006 : .002);
  weapon.position.y = -.4 + Math.sin(elapsed * 10) * (gameActive ? .008 : .003);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt; p.mesh.position.addScaledVector(p.velocity, dt); p.velocity.y -= 5.5 * dt;
    p.mesh.material.opacity = Math.max(0, p.life * 2); p.mesh.scale.multiplyScalar(.985);
    if (p.life <= 0) { scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); particles.splice(i, 1); }
  }
  if (now > hitUntil) $('hitMarker').classList.remove('show');
  if (now > toastUntil) $('toast').classList.remove('show');
  updateHud(); renderer.render(scene, camera);
}
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < 760 ? 78 : 74; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.35 : 1.7)); renderer.setSize(innerWidth, innerHeight);
}
window.addEventListener('resize', resize);
spawnWave();
animate();
