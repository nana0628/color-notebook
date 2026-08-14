// ---------- 変換関数 ----------
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function rgbToHex(r, g, b) {
  const toHex = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d) % 6; break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return {
    r: Math.round(f(0) * 255),
    g: Math.round(f(8) * 255),
    b: Math.round(f(4) * 255)
  };
}

// ---------- 要素参照 ----------
const hexInput = document.getElementById('hexInput');
const rInput = document.getElementById('rInput');
const gInput = document.getElementById('gInput');
const bInput = document.getElementById('bInput');
const hInput = document.getElementById('hInput');
const sInput = document.getElementById('sInput');
const lInput = document.getElementById('lInput');
const previewSwatch = document.getElementById('previewSwatch');

attachHashHexPaste(hexInput);

// ---------- 全フィールドを1つのRGB値から更新 ----------
function applyRgb(r, g, b, skip) {
  const hex = rgbToHex(r, g, b);
  const hsl = rgbToHsl(r, g, b);

  if (skip !== 'hex') hexInput.value = hex;
  if (skip !== 'rgb') {
    rInput.value = r;
    gInput.value = g;
    bInput.value = b;
  }
  if (skip !== 'hsl') {
    hInput.value = hsl.h;
    sInput.value = hsl.s;
    lInput.value = hsl.l;
  }

  previewSwatch.style.background = `#${hex}`;
  hexInput.classList.remove('is-invalid');
}

// ---------- HEX入力 ----------
hexInput.addEventListener('input', () => {
  let val = hexInput.value.trim();
  if (val.startsWith('#')) val = val.slice(1);

  if (!/^[0-9a-fA-F]{6}$/.test(val)) {
    hexInput.classList.add('is-invalid');
    return;
  }

  const rgb = hexToRgb(val);
  applyRgb(rgb.r, rgb.g, rgb.b, 'hex');
});

// ---------- RGB入力 ----------
function handleRgbInput() {
  const r = clamp(parseInt(rInput.value, 10), 0, 255);
  const g = clamp(parseInt(gInput.value, 10), 0, 255);
  const b = clamp(parseInt(bInput.value, 10), 0, 255);
  if ([r, g, b].some(v => Number.isNaN(v))) return;
  rInput.value = r;
  gInput.value = g;
  bInput.value = b;
  applyRgb(r, g, b, 'rgb');
}

[rInput, gInput, bInput].forEach(el => el.addEventListener('input', handleRgbInput));

// ---------- HSL入力 ----------
function handleHslInput() {
  const h = clamp(parseInt(hInput.value, 10), 0, 360);
  const s = clamp(parseInt(sInput.value, 10), 0, 100);
  const l = clamp(parseInt(lInput.value, 10), 0, 100);
  if ([h, s, l].some(v => Number.isNaN(v))) return;
  hInput.value = h;
  sInput.value = s;
  lInput.value = l;
  const rgb = hslToRgb(h, s, l);
  applyRgb(rgb.r, rgb.g, rgb.b, 'hsl');
}

[hInput, sInput, lInput].forEach(el => el.addEventListener('input', handleHslInput));

function clamp(val, min, max) {
  if (Number.isNaN(val)) return NaN;
  return Math.max(min, Math.min(max, val));
}

// ---------- コピー処理 ----------
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.copyTarget;
    let text = '';
    if (target === 'hex') text = `#${hexInput.value}`;
    if (target === 'rgb') text = `rgb(${rInput.value}, ${gInput.value}, ${bInput.value})`;
    if (target === 'hsl') text = `hsl(${hInput.value}, ${sInput.value}%, ${lInput.value}%)`;
    navigator.clipboard.writeText(text).then(() => showToast(`${text} をコピーしました`));
  });
});

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1600);
}

// ---------- 初期値 ----------
applyRgb(93, 138, 168, null);
