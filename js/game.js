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
const muteFlag = $('mute-flag');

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
   SONS
   Fichiers dans assets/backgrounds/sounds/ (noms réels des mp3).
   ambiance = synthétique généré par code (pas de fichier).
   Si un fichier manque, un son synthétique le remplace automatiquement.
   ===================================================== */

const SOUND_DIR = 'assets/backgrounds/sounds/';

// file: null => toujours synthétique | synth: secours dans SYNTH si fichier absent
const SOUND_CFG = {
  ambiance:       { loop: true, volume: 0.4, file: null },                  // ventilateur du bureau (synthétique)
  lumiere:        { loop: true, volume: 0.5, file: 'lumiere.mp3' },         // bourdonnement (boucle)
  porteFermer:    { volume: 0.9, file: 'fermeture porte.mp3', synth: 'porte' },
  porteOuvrir:    { volume: 0.9, file: 'ouverture porte.mp3', synth: 'porte' },
  moniteurOuvrir: { volume: 0.7, file: 'prendre moniteur.MP3', synth: 'moniteur' },
  moniteurFermer: { volume: 0.7, file: 'fermer moniteur.MP3', synth: 'moniteur' },
  camera:         { volume: 0.5, file: 'changement camera.mp3', synth: 'camera' },
  panne:          { volume: 0.9, file: 'coupure de courant.mp3', synth: 'panne' },
  cloche:         { volume: 0.9, file: 'sonnerie-6am.mp3', synth: 'cloche' },
  gameover:       { volume: 0.9, file: 'screamer.MP3', synth: 'gameover' },
};

let muted = false;
const audioEls = {};
Object.entries(SOUND_CFG).forEach(([name, cfg]) => {
  if (!cfg.file) return;
  const a = new Audio();
  a.preload = 'auto';
  a.loop = !!cfg.loop;
  a.volume = cfg.volume;
  a.addEventListener('error', () => { a.dataset.missing = '1'; });
  a.src = SOUND_DIR + cfg.file;
  audioEls[name] = a;
});

/* ---------- Sons de secours générés dans le navigateur ---------- */

let actx = null;
let noiseBuf = null;

function audioCtx() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) actx = new AC();
  }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}

function noiseBuffer(c) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function tone({ type = 'sine', from, to = from, dur = 0.2, gain = 0.3, delay = 0 }) {
  const c = audioCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noiseHit({ dur = 0.2, gain = 0.3, freq = 1000, filter = 'lowpass', delay = 0 }) {
  const c = audioCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

const SYNTH = {
  porte() {
    tone({ from: 130, to: 35, dur: 0.3, gain: 0.7 });
    noiseHit({ dur: 0.22, gain: 0.5, freq: 500 });
  },
  moniteur() {
    tone({ type: 'square', from: 300, to: 600, dur: 0.08, gain: 0.07 });
    tone({ type: 'square', from: 600, to: 300, dur: 0.08, gain: 0.07, delay: 0.08 });
  },
  camera() {
    noiseHit({ dur: 0.12, gain: 0.18, freq: 2500, filter: 'highpass' });
    tone({ type: 'square', from: 1000, dur: 0.05, gain: 0.05 });
  },
  panne() {
    tone({ type: 'sawtooth', from: 220, to: 30, dur: 1.4, gain: 0.25 });
    noiseHit({ dur: 1.0, gain: 0.25, freq: 300 });
  },
  cloche() {
    for (let i = 0; i < 3; i++) {
      tone({ from: 880, dur: 1.6, gain: 0.22, delay: i * 1.0 });
      tone({ from: 1320, dur: 1.2, gain: 0.12, delay: i * 1.0 });
    }
  },
  gameover() {
    tone({ type: 'sawtooth', from: 70, to: 40, dur: 1.3, gain: 0.3 });
    noiseHit({ dur: 1.2, gain: 0.5, freq: 400 });
  },
};

// Les boucles renvoient une fonction qui les arrête
const SYNTH_LOOPS = {
  ambiance(c) {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 220;
    const g = c.createGain();
    g.gain.value = 0.35;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
    return () => {
      g.gain.setTargetAtTime(0, c.currentTime, 0.05);
      src.stop(c.currentTime + 0.4);
    };
  },
  lumiere(c) {
    const g = c.createGain();
    g.gain.value = 0.05;
    g.connect(c.destination);
    const oscs = [100, 50, 150].map((freq) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.connect(g);
      o.start();
      return o;
    });
    return () => {
      g.gain.setTargetAtTime(0, c.currentTime, 0.02);
      oscs.forEach((o) => o.stop(c.currentTime + 0.2));
    };
  },
};

/* ---------- API des sons ---------- */

const wantedLoops = {};
const synthLoops = {};

function startSynthLoop(name) {
  if (!wantedLoops[name] || synthLoops[name]) return;
  const c = audioCtx();
  if (c && SYNTH_LOOPS[name]) synthLoops[name] = SYNTH_LOOPS[name](c);
}

function startLoop(name) {
  if (muted) return;
  wantedLoops[name] = true;
  const a = audioEls[name];
  if (!a || a.dataset.missing) {
    startSynthLoop(name);
  } else if (a.paused) {
    a.play().catch((e) => {
      if (e.name !== 'AbortError') startSynthLoop(name);
    });
  }
}

function stopLoop(name) {
  wantedLoops[name] = false;
  const a = audioEls[name];
  if (a) {
    a.pause();
    a.currentTime = 0;
  }
  if (synthLoops[name]) {
    synthLoops[name]();
    delete synthLoops[name];
  }
}

function playSound(name) {
  if (muted) return;
  const cfg = SOUND_CFG[name];
  const a = audioEls[name];
  const synth = cfg && cfg.synth ? SYNTH[cfg.synth] : null;
  if (a && !a.dataset.missing) {
    a.currentTime = 0;
    a.play().catch((e) => {
      if (e.name !== 'AbortError' && synth) synth();
    });
  } else if (synth) {
    synth();
  }
}

function setMuted(value) {
  muted = value;
  muteFlag.classList.toggle('hidden', !muted);
  if (muted) {
    Object.values(audioEls).forEach((a) => a.pause());
    Object.keys(SYNTH_LOOPS).forEach(stopLoop);
  } else if (state.running && !state.powerOut) {
    startLoop('ambiance');
  }
}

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

function setDoor(side, closed, silent = false) {
  if (closed && (state.powerOut || !state.running)) return;
  if (state.doors[side] === closed) return;
  state.doors[side] = closed;
  doorEl[side].classList.toggle('closed', closed);
  btnDoor[side].classList.toggle('active', closed);
  if (!silent) playSound(closed ? 'porteFermer' : 'porteOuvrir');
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
  if (on) startLoop('lumiere');
  else stopLoop('lumiere');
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

function showCamera(index, burst = true, sound = true) {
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
  if (burst && sound) playSound('camera');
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
  playSound(open ? 'moniteurOuvrir' : 'moniteurFermer');
  if (open) {
    SIDES.forEach((side) => setLight(side, false));
    showCamera(state.currentCam, true, false);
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
    setDoor(side, false, true);
  });
  setCamera(false);
  game.classList.remove('power-out');
  clockTime.textContent = HOURS[0];
  clockNight.textContent = `Night ${state.night}`;
  renderPower();
  renderUsage();
  overlay.classList.add('hidden');
  startLoop('ambiance');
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
  stopLoop('ambiance');
  stopLoop('lumiere');
  playSound('panne');
  game.classList.add('power-out');
  renderPower();
  renderUsage();
}

function winNight() {
  state.running = false;
  setCamera(false);
  stopLoop('ambiance');
  stopLoop('lumiere');
  playSound('cloche');
  localStorage.setItem('fnaf-yardix-save', String(state.night + 1));
  showOverlay('6 AM', `Nuit ${state.night} terminée`, 'NUIT SUIVANTE', () => {
    state.night += 1;
    startNight();
  });
}

function gameOver() {
  state.running = false;
  stopLoop('ambiance');
  playSound('gameover');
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
   MENU PRINCIPAL
   ===================================================== */

const menuScreen = $('menu');
const menuItems = [...document.querySelectorAll('.menu-item')];
let menuIndex = 0;
let menuActive = true;

function hasSave() {
  return localStorage.getItem('fnaf-yardix-save') !== null;
}

function selectMenuItem(i) {
  // Tourne dans le menu en sautant les options désactivées
  const n = menuItems.length;
  for (let k = 0; k < n; k++) {
    const idx = ((i % n) + n + k) % n;
    const item = menuItems[idx];
    if (item && !item.disabled) {
      menuIndex = idx;
      menuItems.forEach((it, j) => it.classList.toggle('selected', j === menuIndex));
      return;
    }
  }
}

function closeMenu() {
  menuActive = false;
  menuScreen.classList.add('hidden');
}

function menuChoose(action) {
  if (action === 'new') {
    state.night = 1;
    closeMenu();
    showOverlay('Night 1', '12:00 AM', 'COMMENCER', startNight);
  } else if (action === 'continue') {
    const save = parseInt(localStorage.getItem('fnaf-yardix-save'), 10);
    if (!save) return;
    state.night = save;
    closeMenu();
    showOverlay(`Night ${state.night}`, '12:00 AM', 'COMMENCER', startNight);
  }
}

function refreshMenu() {
  const cont = menuItems.find((item) => item.dataset.action === 'continue');
  const saved = hasSave();
  cont.disabled = !saved;
  cont.classList.toggle('disabled', !saved);
  selectMenuItem(0);
}

menuItems.forEach((item, i) => {
  item.addEventListener('mouseenter', () => selectMenuItem(i));
  item.addEventListener('click', () => menuChoose(item.dataset.action));
});

/* =====================================================
   CLAVIER
   ===================================================== */

document.addEventListener('keydown', (e) => {
  if (menuActive) {
    if (e.key === 'ArrowUp') selectMenuItem(menuIndex - 1);
    if (e.key === 'ArrowDown') selectMenuItem(menuIndex + 1);
    if (e.key === 'Enter') menuChoose(menuItems[menuIndex].dataset.action);
    return;
  }
  if (e.key === 'm' || e.key === 'M') {
    setMuted(!muted);
    return;
  }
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
// Afficher le menu principal (pas l'overlay de nuit)
refreshMenu();
overlay.classList.add('hidden');
requestAnimationFrame(loop);
