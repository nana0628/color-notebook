const WHEEL_SIZE = 400;
const CENTER = WHEEL_SIZE / 2;
const RADIUS = 190;

const wheelCanvas = document.getElementById('colorWheel');
const wheelCtx = wheelCanvas.getContext('2d');
const wheelMarker = document.getElementById('wheelMarker');
const lightnessSlider = document.getElementById('lightnessSlider');
const lightnessValue = document.getElementById('lightnessValue');
const wheelInfoSwatch = document.getElementById('wheelInfoSwatch');
const wheelInfoHex = document.getElementById('wheelInfoHex');
const wheelInfoRgb = document.getElementById('wheelInfoRgb');

const selected = {
  h: 205,
  s: 31,
  l: 51
};

function hslToRgb(h, s, l) {
  s /= 100;
  l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return {
    r: Math.round(f(0) * 255),
    g: Math.round(f(8) * 255),
    b: Math.round(f(4) * 255)
  };
}

function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  const toHex = n => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

function drawWheel() {
  const image = wheelCtx.createImageData(WHEEL_SIZE, WHEEL_SIZE);
  const data = image.data;

  for (let y = 0; y < WHEEL_SIZE; y++) {
    for (let x = 0; x < WHEEL_SIZE; x++) {
      const dx = x + 0.5 - CENTER;
      const dy = y + 0.5 - CENTER;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const index = (y * WHEEL_SIZE + x) * 4;

      if (dist > RADIUS) {
        data[index + 3] = 0;
        continue;
      }

      let hue = Math.atan2(dy, dx) * 180 / Math.PI;
      if (hue < 0) hue += 360;

      const saturation = Math.min(100, (dist / RADIUS) * 100);
      const { r, g, b } = hslToRgb(hue, saturation, selected.l);

      data[index] = r;
      data[index + 1] = g;
      data[index + 2] = b;
      data[index + 3] = 255;
    }
  }

  wheelCtx.putImageData(image, 0, 0);
}

function getCanvasPoint(evt) {
  const rect = wheelCanvas.getBoundingClientRect();
  const scale = WHEEL_SIZE / rect.width;
  return {
    x: (evt.clientX - rect.left) * scale,
    y: (evt.clientY - rect.top) * scale
  };
}

function selectFromPoint(x, y) {
  const dx = x - CENTER;
  const dy = y - CENTER;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const clampedDist = Math.min(dist, RADIUS);

  if (clampedDist > 0.5) {
    selected.h = Math.atan2(dy, dx) * 180 / Math.PI;
    if (selected.h < 0) selected.h += 360;
  }

  selected.s = Math.round((clampedDist / RADIUS) * 100);
  renderSelection();
}

function updateMarker() {
  const rad = selected.h * Math.PI / 180;
  const distance = (selected.s / 100) * RADIUS;
  const x = CENTER + Math.cos(rad) * distance;
  const y = CENTER + Math.sin(rad) * distance;

  wheelMarker.style.left = `${(x / WHEEL_SIZE) * 100}%`;
  wheelMarker.style.top = `${(y / WHEEL_SIZE) * 100}%`;
}

function updateLightnessControl() {
  lightnessValue.textContent = selected.l;
  lightnessSlider.value = selected.l;
  lightnessSlider.style.background = `linear-gradient(90deg, ${hslToHex(selected.h, selected.s, 0)}, ${hslToHex(selected.h, selected.s, 50)}, ${hslToHex(selected.h, selected.s, 100)})`;
}

function renderSelection() {
  const hex = hslToHex(selected.h, selected.s, selected.l);
  const { r, g, b } = hexToRgb(hex);
  const rgbText = `rgb(${r}, ${g}, ${b})`;

  wheelInfoSwatch.style.background = hex;
  wheelInfoHex.textContent = hex;
  wheelInfoHex.dataset.copy = hex;
  wheelInfoRgb.textContent = rgbText;
  wheelInfoRgb.dataset.copy = rgbText;

  updateMarker();
  updateLightnessControl();
}

let isDragging = false;

function handlePointerDown(evt) {
  isDragging = true;
  wheelCanvas.setPointerCapture(evt.pointerId);
  const { x, y } = getCanvasPoint(evt);
  selectFromPoint(x, y);
}

function handlePointerMove(evt) {
  if (!isDragging) return;
  const { x, y } = getCanvasPoint(evt);
  selectFromPoint(x, y);
}

function handlePointerUp(evt) {
  isDragging = false;
  if (wheelCanvas.hasPointerCapture(evt.pointerId)) {
    wheelCanvas.releasePointerCapture(evt.pointerId);
  }
}

function attachCopyHandlers() {
  document.querySelectorAll('.code-cell').forEach(el => {
    el.addEventListener('click', () => {
      const text = el.dataset.copy;
      if (!text || text === '-') return;
      navigator.clipboard.writeText(text).then(() => showToast(`${text} をコピーしました`));
    });
  });
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1600);
}

wheelCanvas.addEventListener('pointerdown', handlePointerDown);
wheelCanvas.addEventListener('pointermove', handlePointerMove);
wheelCanvas.addEventListener('pointerup', handlePointerUp);
wheelCanvas.addEventListener('pointercancel', handlePointerUp);

lightnessSlider.addEventListener('input', () => {
  selected.l = parseInt(lightnessSlider.value, 10);
  drawWheel();
  renderSelection();
});

drawWheel();
renderSelection();
attachCopyHandlers();
