/* =====================================================
   DONNÉES
   ===================================================== */

// box = [x, y, largeur, hauteur] sur le plan (repris du schéma des caméras)
const ROOMS = [
  { id: 'cinema',         label: 'Cinéma',           cam: 1, image: 'assets/backgrounds/cinema.png',         box: [272, 494, 199, 141] },
  { id: 'couloir_cinema', label: 'Couloir Cinéma',   cam: 2, image: 'assets/backgrounds/couloir_cinema.png', box: [546, 452, 74, 157] },
  { id: 'chaufferie',     label: 'Chaufferie',       cam: 3, image: 'assets/backgrounds/chaufferie.jpg',     box: [390, 320, 118, 86] },
  { id: 'cdi',            label: 'CDI',              cam: 4, image: 'assets/backgrounds/cdi.png',            box: [637, 213, 151, 103] },
  { id: 'gaming',         label: 'Gaming',           cam: 5, image: 'assets/backgrounds/gaming.png',         box: [646, 402, 123, 84] },
  { id: 'couloir_foyer',  label: 'Couloir du foyer', cam: 6, image: 'assets/backgrounds/couloir_foyer.png',  box: [944, 435, 78, 168] },
  { id: 'foyer',          label: 'Foyer',            cam: 7, image: 'assets/backgrounds/foyer.png',          box: [1133, 456, 173, 119] },
  { id: 'portail',        label: 'Portail collège',  cam: 8, image: 'assets/backgrounds/portail.png',        box: [1130, 218, 210, 108] },
  { id: 'kitchen',        label: 'Kitchen',          cam: 9, audio: true,                                     box: [1069, 622, 159, 94] },
  { id: 'bureau',         label: 'Bureau',           cam: null, you: true,                                   box: [670, 611, 236, 129] },
];

// Traits dessinés sur le plan, exactement comme sur le schéma
const MAP_PATHS = [
  [[471, 536], [546, 536]],                                        // Cinéma — Couloir Cinéma
  [[568, 452], [568, 267], [637, 267]],                            // Couloir Cinéma — CDI
  [[508, 367], [568, 367]],                                        // Chaufferie — (tronc)
  [[568, 425], [646, 425]],                                        // (tronc) — Gaming
  [[600, 609], [600, 675], [670, 675]],                            // Couloir Cinéma — Bureau
  [[788, 260], [847, 260], [847, 340], [1135, 340], [1135, 326]],  // CDI — Portail
  [[983, 340], [983, 435]],                                        // (tronc) — Couloir du foyer
  [[1022, 525], [1133, 525]],                                      // Couloir du foyer — Foyer
  [[906, 675], [987, 675], [987, 603]],                            // Bureau — Couloir du foyer
  [[987, 642], [1069, 642]],                                       // (tronc) — Kitchen
];

// Graphe des déplacements possibles (servira aux animatroniques)
const LINKS = [
  ['cinema', 'couloir_cinema'],
  ['couloir_cinema', 'chaufferie'],
  ['couloir_cinema', 'cdi'],
  ['couloir_cinema', 'gaming'],
  ['couloir_cinema', 'bureau'],
  ['cdi', 'portail'],
  ['cdi', 'couloir_foyer'],
  ['portail', 'couloir_foyer'],
  ['couloir_foyer', 'foyer'],
  ['couloir_foyer', 'kitchen'],
  ['couloir_foyer', 'bureau'],
  ['bureau', 'kitchen'],
];

const CAMERAS = ROOMS.filter((r) => r.cam !== null).sort((a, b) => a.cam - b.cam);

/* ---------- Réglages du jeu (valeurs de FNAF) ---------- */
const HOUR_MS = 89000;                  // 89 s réelles = 1 h en jeu
const HOURS = ['12 AM', '1 AM', '2 AM', '3 AM', '4 AM', '5 AM', '6 AM'];
const SECONDS_PER_PERCENT = 9.6;        // avec 1 barre d'usage : -1 % toutes les 9,6 s
const MAX_USAGE = 5;
const BLACKOUT_MS = 12000;              // durée de la panne avant le game over
const FLIP_COOLDOWN_MS = 600;

/* =====================================================
   ÉLÉMENTS
   ===================================================== */

const $ = (id) => document.getElementById(id);
const game = $('game');
const bureauWorld = $('bureau-world');
const cameraScreen = $('camera');
const camFeed = $('cam-feed');
const camImage = $('cam-image');
const camLabel = $('cam-overlay-label');
const noiseCanvas = $('noise');
const mapSvg = $('map');
const powerValue = $('power-value');
const usageBars = $('usage-bars');
const clockTime = $('clock-time');
const clockNight = $('clock-night');
const flipBar = $('flip-bar');
const overlay = $('overlay');
const overlayTitle = $('overlay-title');
const overlaySub = $('overlay-sub');
const overlayBtn = $('overlay-btn');

const SIDES = ['left', 'right'];
const doorEl = {};
const hallEl = {};
const btnDoor = {};
const btnLight = {};
SIDES.forEach((side) => {
  const doorway = document.querySelector(`.doorway[data-side="${side}"]`);
  doorEl[side] = doorway.querySelector('.steel-door');
  hallEl[side] = doorway.querySelector('.hall');
  btnDoor[side] = document.querySelector(`.btn-door[data-side="${side}"]`);
  btnLight[side] = document.querySelector(`.btn-light[data-side="${side}"]`);
});

/* =====================================================
   ÉTAT
   ===================================================== */

const state = {
  night: 1,
  running: false,
  elapsed: 0,
  hour: 0,
  power: 100,
  doors: { left: false, right: false },
  lights: { left: false, right: false },
  cameraOpen: false,
  currentCam: 0,
  powerOut: false,
  blackoutMs: 0,
};

/* =====================================================
   ÉNERGIE / USAGE
   ===================================================== */

function usage() {
  return Math.min(
    MAX_USAGE,
    1 +
      (state.cameraOpen ? 1 : 0) +
      (state.doors.left ? 1 : 0) +
      (state.doors.right ? 1 : 0) +
      (state.lights.left ? 1 : 0) +
      (state.lights.right ? 1 : 0)
  );
}

function renderPower() {
  powerValue.textContent = Math.max(0, Math.ceil(state.power));
}

function renderUsage() {
  const n = state.powerOut ? 0 : usage();
  usageBars.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const bar = document.createElement('span');
    bar.className = 'usage-bar' + (i === 2 ? ' y' : i >= 3 ? ' r' : '');
    usageBars.appendChild(bar);
  }
}

/* =====================================================
   PORTES ET LUMIÈRES
   ===================================================== */

function setDoor(side, closed) {
  if (closed && (state.powerOut || !state.running)) return;
  state.doors[side] = closed;
  doorEl[side].classList.toggle('closed', closed);
  btnDoor[side].classList.toggle('active', closed);
  renderUsage();
}

function setLight(side, on) {
  if (on && (state.powerOut || !state.running || state.cameraOpen)) return;
  if (state.lights[side] === on) return;
  if (on) {
    const other = side === 'left' ? 'right' : 'left';
    if (state.lights[other]) setLight(other, false);
  }
  state.lights[side] = on;
  hallEl[side].classList.toggle('lit', on);
  btnLight[side].classList.toggle('active', on);
  renderUsage();
}

SIDES.forEach((side) => {
  btnDoor[side].addEventListener('click', () => setDoor(side, !state.doors[side]));

  // La lumière reste allumée tant qu'on maintient le bouton enfoncé
  btnLight[side].addEventListener('pointerdown', (e) => {
    e.preventDefault();
    setLight(side, true);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) =>
    btnLight[side].addEventListener(type, () => setLight(side, false))
  );
});

/* =====================================================
   CAMÉRAS
   ===================================================== */

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

function svgText(cls, x, y, content) {
  const t = svgEl('text', { class: cls, x, y });
  t.textContent = content;
  return t;
}

function buildMap() {
  mapSvg.setAttribute('viewBox', '255 195 1100 565');

  MAP_PATHS.forEach((pts) => {
    mapSvg.appendChild(svgEl('polyline', { class: 'map-path', points: pts.map((p) => p.join(',')).join(' ') }));
  });

  ROOMS.forEach((room) => {
    const [x, y, w, h] = room.box;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const g = svgEl('g', { class: 'map-room' + (room.you ? ' you' : ''), 'data-room': room.id });
    g.appendChild(svgEl('rect', { class: 'room-box', x, y, width: w, height: h }));

    if (room.you) {
      g.appendChild(svgEl('rect', { class: 'cam-btn', x: cx - 42, y: cy - 24, width: 84, height: 48 }));
      g.appendChild(svgText('cam-text-num cam-text-you', cx, cy, 'YOU'));
    } else {
      g.appendChild(svgEl('rect', { class: 'cam-btn', x: cx - 33, y: cy - 29, width: 66, height: 58 }));
      g.appendChild(svgText('cam-text-small', cx, cy - 13, 'CAM'));
      g.appendChild(svgText('cam-text-num', cx, cy + 12, room.cam));
      g.addEventListener('click', () => showCameraById(room.id));
    }
    mapSvg.appendChild(g);
  });
}

function updateMapSelection() {
  const currentId = CAMERAS[state.currentCam].id;
  mapSvg.querySelectorAll('.map-room').forEach((g) => {
    g.classList.toggle('current', g.dataset.room === currentId);
  });
}

function showCamera(index, burst = true) {
  state.currentCam = (index + CAMERAS.length) % CAMERAS.length;
  const cam = CAMERAS[state.currentCam];

  camFeed.classList.toggle('disabled', !!cam.audio);
  if (cam.image) camImage.src = cam.image;
  camImage.alt = `CAM ${cam.cam} — ${cam.label}`;
  camLabel.textContent = `CAM ${cam.cam} — ${cam.label}`;

  // le balayage repart de la gauche à chaque changement de caméra
  camImage.style.animation = 'none';
  void camImage.offsetWidth;
  camImage.style.animation = '';

  updateMapSelection();
  if (burst) triggerBurst();
}

function showCameraById(id) {
  const index = CAMERAS.findIndex((c) => c.id === id);
  if (index !== -1) showCamera(index);
}

function setCamera(open) {
  if (open && (state.powerOut || !state.running)) return;
  if (state.cameraOpen === open) return;
  state.cameraOpen = open;
  cameraScreen.classList.toggle('enter', open);
  flipBar.classList.toggle('open', open);
  if (open) {
    SIDES.forEach((side) => setLight(side, false));
    showCamera(state.currentCam);
    startNoise();
  }
  renderUsage();
}

/* ---------- Grésillement ---------- */

const noiseCtx = noiseCanvas.getContext('2d');
const noiseData = noiseCtx.createImageData(noiseCanvas.width, noiseCanvas.height);
let noiseRaf = 0;
let lastNoise = 0;
let burstTimer = 0;

function drawNoise() {
  const d = noiseData.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  noiseCtx.putImageData(noiseData, 0, 0);
}

function noiseLoop(ts) {
  if (!state.cameraOpen) {
    noiseRaf = 0;
    return;
  }
  if (ts - lastNoise > 45) {
    drawNoise();
    lastNoise = ts;
  }
  noiseRaf = requestAnimationFrame(noiseLoop);
}

function startNoise() {
  if (!noiseRaf) noiseRaf = requestAnimationFrame(noiseLoop);
}

function triggerBurst() {
  noiseCanvas.classList.add('burst');
  clearTimeout(burstTimer);
  burstTimer = setTimeout(() => noiseCanvas.classList.remove('burst'), 260);
}

/* ---------- Ouverture du moniteur : survol de la barre du bas ---------- */

let lastFlip = 0;
function flipCamera() {
  const now = performance.now();
  if (now - lastFlip < FLIP_COOLDOWN_MS) return;
  lastFlip = now;
  setCamera(!state.cameraOpen);
}

flipBar.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse') flipCamera();
});
flipBar.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') flipCamera();
});

/* =====================================================
   VUE DU BUREAU (défilement continu à la souris)
   ===================================================== */

let viewTarget = 1; // 0 = porte gauche, 1 = bureau, 2 = porte droite
let viewPos = 1;

game.addEventListener('pointermove', (e) => {
  if (state.cameraOpen) return;
  const x = e.clientX / window.innerWidth;
  viewTarget = Math.max(0, Math.min(1, (x - 0.15) / 0.7)) * 2;
});

function stepView() {
  viewPos += (viewTarget - viewPos) * 0.09;
  bureauWorld.style.transform = `translateX(${(-viewPos * 100) / 3}%)`;
}

/* =====================================================
   HORLOGE, NUIT, FIN DE PARTIE
   ===================================================== */

function showOverlay(title, sub, btnLabel, onClick) {
  overlayTitle.textContent = title;
  overlaySub.textContent = sub;
  overlayBtn.textContent = btnLabel;
  overlayBtn.onclick = onClick;
  overlay.classList.remove('hidden');
}

function startNight() {
  state.elapsed = 0;
  state.hour = 0;
  state.power = 100;
  state.powerOut = false;
  state.blackoutMs = 0;
  state.running = true;
  SIDES.forEach((side) => {
    setLight(side, false);
    setDoor(side, false);
  });
  setCamera(false);
  game.classList.remove('power-out');
  clockTime.textContent = HOURS[0];
  clockNight.textContent = `Night ${state.night}`;
  renderPower();
  renderUsage();
  overlay.classList.add('hidden');
}

function powerFailure() {
  state.powerOut = true;
  state.blackoutMs = 0;
  state.power = 0;
  SIDES.forEach((side) => {
    setLight(side, false);
    state.doors[side] = false;
    doorEl[side].classList.remove('closed');
    btnDoor[side].classList.remove('active');
  });
  setCamera(false);
  game.classList.add('power-out');
  renderPower();
  renderUsage();
}

function winNight() {
  state.running = false;
  setCamera(false);
  showOverlay('6 AM', `Nuit ${state.night} terminée`, 'NUIT SUIVANTE', () => {
    state.night += 1;
    startNight();
  });
}

function gameOver() {
  state.running = false;
  showOverlay('GAME OVER', 'Plus d\u2019énergie…', 'REJOUER', startNight);
}

function stepGame(dt) {
  state.elapsed += dt;
  const hour = Math.min(6, Math.floor(state.elapsed / HOUR_MS));
  if (hour !== state.hour) {
    state.hour = hour;
    clockTime.textContent = HOURS[hour];
    if (hour >= 6) {
      winNight();
      return;
    }
  }

  if (state.powerOut) {
    state.blackoutMs += dt;
    if (state.blackoutMs >= BLACKOUT_MS) gameOver();
    return;
  }

  // Chaque nuit supplémentaire ajoute une consommation passive
  const passive = (state.night - 1) * 0.25;
  const percentPerMs = (usage() + passive) / (SECONDS_PER_PERCENT * 1000);
  state.power = Math.max(0, state.power - percentPerMs * dt);
  renderPower();
  if (state.power <= 0) powerFailure();
}

let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(now - lastFrame, 100);
  lastFrame = now;
  stepView();
  if (state.running) stepGame(dt);
  requestAnimationFrame(loop);
}

/* =====================================================
   CLAVIER
   ===================================================== */

document.addEventListener('keydown', (e) => {
  if (!state.running) return;
  if (e.key === ' ') {
    e.preventDefault();
    setCamera(!state.cameraOpen);
    return;
  }
  if (state.cameraOpen) {
    if (e.key === 'ArrowLeft') showCamera(state.currentCam - 1);
    if (e.key === 'ArrowRight') showCamera(state.currentCam + 1);
    if (e.key === 'Escape') setCamera(false);
  } else {
    if (e.key === 'ArrowLeft') viewTarget = Math.max(0, viewTarget - 1);
    if (e.key === 'ArrowRight') viewTarget = Math.min(2, viewTarget + 1);
  }
});

/* =====================================================
   DÉMARRAGE
   ===================================================== */

ROOMS.forEach((room) => {
  if (room.image) {
    const img = new Image();
    img.src = room.image;
  }
});

buildMap();
showCamera(0, false);
renderPower();
renderUsage();
clockNight.textContent = `Night ${state.night}`;
showOverlay('Night 1', '12:00 AM', 'COMMENCER', startNight);
requestAnimationFrame(loop);
