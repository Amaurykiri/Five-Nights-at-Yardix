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

const bureauScreen = document.getElementById('bureau');
const cameraScreen = document.getElementById('camera');
const bureauView = document.getElementById('bureau-view');
const bureauImage = document.getElementById('bureau-image');
const doorLeft = document.getElementById('door-left');
const doorRight = document.getElementById('door-right');

const camImage = document.getElementById('cam-image');
const camLabel = document.getElementById('cam-label');
const camName = document.getElementById('cam-name');
const camOverlayLabel = document.getElementById('cam-overlay-label');
const camGrid = document.getElementById('cam-grid');

let currentCam = 0;
let onCameraScreen = false;

function pad(num) {
  return String(num).padStart(2, '0');
}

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

function toggleDoor(door) {
  door.classList.toggle('closed');
}

bureauView.addEventListener('mousemove', (e) => {
  if (onCameraScreen) return;
  const rect = bureauView.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width - 0.5;
  const y = (e.clientY - rect.top) / rect.height - 0.5;
  bureauImage.style.transform = `translate(${x * -28}px, ${y * -18}px)`;
});

document.getElementById('zone-left').addEventListener('click', () => toggleDoor(doorLeft));
document.getElementById('zone-right').addEventListener('click', () => toggleDoor(doorRight));

document.getElementById('btn-camera').addEventListener('click', showCameraScreen);
document.getElementById('btn-quit').addEventListener('click', showBureauScreen);
document.getElementById('btn-prev').addEventListener('click', () => showCamera(currentCam - 1));
document.getElementById('btn-next').addEventListener('click', () => showCamera(currentCam + 1));

document.addEventListener('keydown', (e) => {
  if (!onCameraScreen) return;
  if (e.key === 'ArrowLeft') showCamera(currentCam - 1);
  if (e.key === 'ArrowRight') showCamera(currentCam + 1);
  if (e.key === 'Escape') showBureauScreen();
});

CAMERAS.forEach((cam) => {
  const img = new Image();
  img.src = cam.image;
});

buildGrid();
