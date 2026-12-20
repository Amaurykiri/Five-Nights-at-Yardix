const ROOMS = [
  { id: 'cinema', label: 'Cinéma', cam: 1, image: 'assets/backgrounds/cinema.png', x: 9, y: 62 },
  { id: 'couloir_cinema', label: 'Couloir Cinéma', cam: 2, image: 'assets/backgrounds/couloir_cinema.png', x: 25, y: 45 },
  { id: 'chaufferie', label: 'Chaufferie', cam: 3, image: 'assets/backgrounds/chaufferie.jpg', x: 10, y: 25 },
  { id: 'cdi', label: 'CDI', cam: 4, image: 'assets/backgrounds/cdi.png', x: 38, y: 8 },
  { id: 'gaming', label: 'Gaming', cam: 5, image: 'assets/backgrounds/gaming.png', x: 43, y: 31 },
  { id: 'couloir_foyer', label: 'couloir du foyer', cam: 6, image: 'assets/backgrounds/couloir_foyer.png', x: 65, y: 40 },
  { id: 'foyer', label: 'Foyer', cam: 7, image: 'assets/backgrounds/foyer.png', x: 88, y: 40 },
  { id: 'portail', label: 'Portail collège', cam: 8, image: 'assets/backgrounds/portail.png', x: 82, y: 8 },
  { id: 'bureau', label: 'Bureau', cam: null, x: 38, y: 70, you: true },
  { id: 'kitchen', label: 'Kitchen', cam: null, x: 76, y: 70, audio: true },
];

const LINKS = [
  ['cinema', 'couloir_cinema'],
  ['couloir_cinema', 'chaufferie'],
  ['couloir_cinema', 'cdi'],
  ['couloir_cinema', 'gaming'],
  ['couloir_cinema', 'bureau'],
  ['cdi', 'portail'],
  ['bureau', 'couloir_foyer'],
  ['couloir_foyer', 'foyer'],
  ['couloir_foyer', 'portail'],
  ['couloir_foyer', 'kitchen'],
  ['bureau', 'kitchen'],
];

const CAMERAS = ROOMS.filter((r) => r.cam !== null).sort((a, b) => a.cam - b.cam);

const bureauScreen = document.getElementById('bureau');
const cameraScreen = document.getElementById('camera');
const bureauView = document.getElementById('bureau-view');
const bureauWorld = document.getElementById('bureau-world');
const fermetureLeft = document.getElementById('fermeture-left');
const fermetureRight = document.getElementById('fermeture-right');

const camImage = document.getElementById('cam-image');
const camOverlayLabel = document.getElementById('cam-overlay-label');
const powerValue = document.getElementById('power-value');
const usageBars = document.getElementById('usage-bars');
const map = document.getElementById('map');
const mapLines = document.getElementById('map-lines');

let currentCam = 0;
let currentView = 1;
let onCameraScreen = false;
let power = 100;

function showCameraScreen() {
  onCameraScreen = true;
  bureauScreen.classList.add('leave-up');
  cameraScreen.classList.add('enter');
  showCamera(currentCam);
}

function showBureauScreen() {
  onCameraScreen = false;
  cameraScreen.classList.remove('enter');
  bureauScreen.classList.remove('leave-up');
}

function setBureauView(view) {
  currentView = Math.max(0, Math.min(2, view));
  bureauWorld.style.transform = `translateX(${-currentView * 33.3333}%)`;
}

function showCamera(index) {
  currentCam = (index + CAMERAS.length) % CAMERAS.length;
  const cam = CAMERAS[currentCam];
  camImage.src = cam.image;
  camImage.alt = `CAM ${cam.cam} — ${cam.label}`;
  camOverlayLabel.textContent = `CAM ${cam.cam} — ${cam.label}`;
  usePower(1);
  updateMapSelection();
}

function showCameraById(id) {
  const index = CAMERAS.findIndex((c) => c.id === id);
  if (index !== -1) showCamera(index);
}

function usePower(amount) {
  power = Math.max(0, power - amount);
  powerValue.textContent = power;
  const bars = power > 66 ? 3 : power > 33 ? 2 : 1;
  usageBars.innerHTML = '';
  for (let i = 0; i < bars; i++) {
    const bar = document.createElement('span');
    bar.className = 'usage-bar';
    usageBars.appendChild(bar);
  }
}

function toggleDoor(fermeture) {
  fermeture.classList.toggle('closed');
}

function buildMap() {
  mapLines.setAttribute('viewBox', '0 0 100 100');
  mapLines.setAttribute('preserveAspectRatio', 'none');

  LINKS.forEach(([a, b]) => {
    const ra = ROOMS.find((r) => r.id === a);
    const rb = ROOMS.find((r) => r.id === b);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', ra.x);
    line.setAttribute('y1', ra.y);
    line.setAttribute('x2', rb.x);
    line.setAttribute('y2', rb.y);
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    mapLines.appendChild(line);
  });

  ROOMS.forEach((room) => {
    const btn = document.createElement('button');
    btn.className = 'map-btn';
    btn.style.left = `${room.x}%`;
    btn.style.top = `${room.y}%`;
    btn.dataset.room = room.id;
    if (room.you) {
      btn.textContent = 'YOU';
      btn.classList.add('you');
      btn.disabled = true;
    } else if (room.audio) {
      btn.textContent = 'AUDIO';
      btn.classList.add('disabled');
      btn.disabled = true;
    } else {
      btn.textContent = `CAM ${room.cam}`;
      btn.addEventListener('click', () => showCameraById(room.id));
    }
    map.appendChild(btn);
  });
}

function updateMapSelection() {
  const currentId = CAMERAS[currentCam].id;
  map.querySelectorAll('.map-btn').forEach((btn) => {
    btn.classList.toggle('current', btn.dataset.room === currentId);
  });
}

bureauView.addEventListener('mousemove', (e) => {
  if (onCameraScreen) return;
  const rect = bureauView.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  if (x < 0.28) setBureauView(0);
  else if (x > 0.72) setBureauView(2);
  else setBureauView(1);
});

document.getElementById('porte-left').addEventListener('click', () => toggleDoor(fermetureLeft));
document.getElementById('porte-right').addEventListener('click', () => toggleDoor(fermetureRight));
fermetureLeft.addEventListener('click', () => toggleDoor(fermetureLeft));
fermetureRight.addEventListener('click', () => toggleDoor(fermetureRight));

document.getElementById('btn-camera').addEventListener('click', showCameraScreen);
document.getElementById('btn-quit').addEventListener('click', showBureauScreen);
document.getElementById('btn-prev').addEventListener('click', () => showCamera(currentCam - 1));
document.getElementById('btn-next').addEventListener('click', () => showCamera(currentCam + 1));

document.addEventListener('keydown', (e) => {
  if (onCameraScreen) {
    if (e.key === 'ArrowLeft') showCamera(currentCam - 1);
    if (e.key === 'ArrowRight') showCamera(currentCam + 1);
    if (e.key === 'Escape') showBureauScreen();
  } else {
    if (e.key === 'ArrowLeft') setBureauView(currentView - 1);
    if (e.key === 'ArrowRight') setBureauView(currentView + 1);
  }
});

ROOMS.forEach((room) => {
  if (room.image) {
    const img = new Image();
    img.src = room.image;
  }
});

buildMap();
usePower(0);
setBureauView(1);
