// ---------- 状態 ----------
// stops: [{ id, hex, pos(0-100) }, ...] 常にpos昇順を保つ
let stops = [
  { id: 1, hex: '#5d8aa8', pos: 0 },
  { id: 2, hex: '#e8a87c', pos: 100 }
];
let selectedId = stops[0].id;
let nextId = 3;
let angle = 90;

// ---------- 要素参照 ----------
const preview = document.getElementById('gradationPreview');
const stopBar = document.getElementById('stopBar');
const stopBarTrack = document.getElementById('stopBarTrack');
const stopEditor = document.getElementById('stopEditor');
const stopColorPicker = document.getElementById('stopColorPicker');
const stopHexInput = document.getElementById('stopHexInput');
const stopColorSwatch = document.querySelector('.stop-color-swatch');
const stopPositionInput = document.getElementById('stopPositionInput');
const stopDeleteBtn = document.getElementById('stopDeleteBtn');
const angleSlider = document.getElementById('angleSlider');
const angleNumberInput = document.getElementById('angleNumberInput');
const reverseBtn = document.getElementById('reverseBtn');
const cssOutput = document.getElementById('cssOutput');
const copyCssBtn = document.getElementById('copyCssBtn');

attachHashHexPaste(stopHexInput);

// ---------- ソート・並び替え ----------
function sortStops() {
  stops.sort((a, b) => a.pos - b.pos);
}

// ---------- CSS文字列生成 ----------
function buildGradientCss() {
  const sorted = [...stops].sort((a, b) => a.pos - b.pos);
  const stopsStr = sorted.map(s => `${s.hex} ${Math.round(s.pos)}%`).join(', ');
  return `linear-gradient(${angle}deg, ${stopsStr})`;
}

// ---------- 描画 ----------
function render() {
  sortStops();
  const gradationCss = buildGradientCss();

  preview.style.background = gradationCss;
  stopBarTrack.style.background = gradationCss.replace(`${angle}deg`, '90deg'); // バー自体は常に左→右表示

  cssOutput.textContent = `background: ${gradationCss};`;

  // ハンドル描画
  stopBar.querySelectorAll('.stop-handle').forEach(el => el.remove());
  stops.forEach(stop => {
    const handle = document.createElement('div');
    handle.className = 'stop-handle' + (stop.id === selectedId ? ' is-selected' : '');
    handle.style.left = `${stop.pos}%`;
    handle.style.background = stop.hex;
    handle.dataset.id = stop.id;
    handle.addEventListener('pointerdown', onHandlePointerDown);
    stopBar.appendChild(handle);
  });

  // 選択中ストップのエディタ更新
  const selected = stops.find(s => s.id === selectedId);
  if (selected) {
    stopEditor.style.display = 'flex';
    stopColorSwatch.style.background = selected.hex;
    stopColorPicker.value = selected.hex;

    // 入力中の欄は上書きしない(タイピング中に値が飛ぶのを防ぐ)
    if (document.activeElement !== stopHexInput) {
      stopHexInput.value = selected.hex.replace('#', '');
      stopHexInput.classList.remove('is-invalid');
    }
    if (document.activeElement !== stopPositionInput) {
      stopPositionInput.value = Math.round(selected.pos);
    }
    stopDeleteBtn.disabled = stops.length <= 2;
  } else {
    stopEditor.style.display = 'none';
  }

  if (document.activeElement !== angleNumberInput) {
    angleNumberInput.value = angle;
  }
  angleSlider.value = angle;
}

// ---------- バークリックで色を追加 ----------
stopBar.addEventListener('click', (evt) => {
  if (evt.target.closest('.stop-handle')) return; // ハンドル自体のクリックは追加としない

  const rect = stopBar.getBoundingClientRect();
  const pos = clampPos(((evt.clientX - rect.left) / rect.width) * 100);

  const newStop = { id: nextId++, hex: interpolateColorAt(pos), pos };
  stops.push(newStop);
  selectedId = newStop.id;
  render();
});

function clampPos(pos) {
  return Math.max(0, Math.min(100, pos));
}

// ---------- 指定位置の補間色を計算(新規追加時の初期色) ----------
function interpolateColorAt(pos) {
  const sorted = [...stops].sort((a, b) => a.pos - b.pos);
  if (pos <= sorted[0].pos) return sorted[0].hex;
  if (pos >= sorted[sorted.length - 1].pos) return sorted[sorted.length - 1].hex;

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i], b = sorted[i + 1];
    if (pos >= a.pos && pos <= b.pos) {
      const t = (pos - a.pos) / (b.pos - a.pos || 1);
      return mixHex(a.hex, b.hex, t);
    }
  }
  return sorted[0].hex;
}

function mixHex(hexA, hexB, t) {
  const a = hexToRgbObj(hexA), b = hexToRgbObj(hexB);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return rgbToHexStr(r, g, bl);
}

function hexToRgbObj(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

function rgbToHexStr(r, g, b) {
  const toHex = n => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// ---------- ハンドルのドラッグ処理 ----------
let draggingId = null;

function onHandlePointerDown(evt) {
  evt.stopPropagation();
  const id = parseInt(evt.currentTarget.dataset.id, 10);
  selectedId = id;
  draggingId = id;
  evt.currentTarget.setPointerCapture(evt.pointerId);
  render();
}

function onDocumentPointerMove(evt) {
  if (draggingId === null) return;
  const rect = stopBar.getBoundingClientRect();
  // X座標のみで位置を判定(上下にはみ出しても水平位置で確定、左右はクランプ)
  const pos = clampPos(((evt.clientX - rect.left) / rect.width) * 100);
  const stop = stops.find(s => s.id === draggingId);
  if (stop) {
    stop.pos = pos;
    render();
  }
}

function endDrag() {
  draggingId = null;
}

document.addEventListener('pointermove', onDocumentPointerMove);
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

// ---------- 選択中ストップの色編集 ----------
stopColorPicker.addEventListener('input', () => {
  const stop = stops.find(s => s.id === selectedId);
  if (!stop) return;
  stop.hex = stopColorPicker.value;
  render();
});

stopHexInput.addEventListener('input', () => {
  const val = stopHexInput.value.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(val)) {
    stopHexInput.classList.add('is-invalid');
    return;
  }
  stopHexInput.classList.remove('is-invalid');
  const stop = stops.find(s => s.id === selectedId);
  if (!stop) return;
  stop.hex = `#${val}`;
  render();
});

stopPositionInput.addEventListener('input', () => {
  const val = parseFloat(stopPositionInput.value);
  if (Number.isNaN(val)) return;
  const stop = stops.find(s => s.id === selectedId);
  if (!stop) return;
  stop.pos = clampPos(val);
  render();
});

// ---------- ストップ削除 ----------
stopDeleteBtn.addEventListener('click', () => {
  if (stops.length <= 2) return; // 最低2色は保持
  stops = stops.filter(s => s.id !== selectedId);
  selectedId = stops[0].id;
  render();
});

// ---------- 角度 ----------
angleSlider.addEventListener('input', () => {
  angle = parseInt(angleSlider.value, 10);
  render();
});

angleNumberInput.addEventListener('input', () => {
  const val = parseInt(angleNumberInput.value, 10);
  if (Number.isNaN(val)) return;
  angle = Math.max(0, Math.min(360, val));
  render();
});

// ---------- 反転 ----------
reverseBtn.addEventListener('click', () => {
  stops = stops.map(s => ({ ...s, pos: 100 - s.pos }));
  render();
});

// ---------- CSSコピー ----------
copyCssBtn.addEventListener('click', () => {
  const text = cssOutput.textContent;
  navigator.clipboard.writeText(text).then(() => showToast('CSSをコピーしました'));
});

// ---------- トースト ----------
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1600);
}

// ---------- 初期化 ----------
render();
