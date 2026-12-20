const CAMERAS = [
  { name: 'Cinéma', image: 'assets/backgrounds/cinema.png' },
  { name: 'Couloir Cinéma', image: 'assets/backgrounds/couloir_cinema.png' },
  { name: 'Chaufferie', image: 'assets/backgrounds/chaufferie.jpg' },
  { name: 'CDI', image: 'assets/backgrounds/cdi.png' },
  { name: 'Gaming', image: 'assets/backgrounds/gaming.png' },
  { name: 'couloir du foyer', image: 'assets/backgrounds/couloir_foyer.png' },
  { name: 'Foyer', image: 'assets/backgrounds/foyer.png' },
  { name: 'Portail collège', image: 'assets/backgrounds/portail.png' },
];

const screens = {
  bureau: document.getElementById('bureau'),
  camera: document.getElementById('camera'),
};

const camImage = document.getElementById('cam-image');
const camLabel = document.getElementById('cam-label');
const camName = document.getElementById('cam-name');
const camOverlayLabel = document.getElementById('cam-overlay-label');
const camGrid = document.getElementById('cam-grid');

let currentCam = 0;

function pad(num) {
  return String(num).padStart(2, '0');
}

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove('active'));
  screens[name].classList.add('active');
}

function showCamera(index) {
  currentCam = (index + CAMERAS.length) % CAMERAS.length;
  const cam = CAMERAS[currentCam];
  const num = pad(currentCam + 1);
  camImage.src = cam.image;
  camImage.alt = `Caméra ${num} — ${cam.name}`;
  camLabel.textContent = `CAM ${num}`;
  camName.textContent = cam.name;
  camOverlayLabel.textContent = `CAM ${num} — ${cam.name}`;
  updateGridSelection();
}

function buildGrid() {
  CAMERAS.forEach((cam, i) => {
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = `CAM ${pad(i + 1)} — ${cam.name}`;
    btn.addEventListener('click', () => showCamera(i));
    camGrid.appendChild(btn);
  });
}

function updateGridSelection() {
  [...camGrid.children].forEach((btn, i) => {
    btn.classList.toggle('current', i === currentCam);
  });
}

document.getElementById('btn-camera').addEventListener('click', () => {
  showScreen('camera');
  showCamera(currentCam);
});

document.getElementById('btn-quit').addEventListener('click', () => {
  showScreen('bureau');
});

document.getElementById('btn-prev').addEventListener('click', () => {
  showCamera(currentCam - 1);
});

document.getElementById('btn-next').addEventListener('click', () => {
  showCamera(currentCam + 1);
});

document.addEventListener('keydown', (e) => {
  if (!screens.camera.classList.contains('active')) return;
  if (e.key === 'ArrowLeft') showCamera(currentCam - 1);
  if (e.key === 'ArrowRight') showCamera(currentCam + 1);
  if (e.key === 'Escape') showScreen('bureau');
});

CAMERAS.forEach((cam) => {
  const img = new Image();
  img.src = cam.image;
});

buildGrid();
showScreen('bureau');
