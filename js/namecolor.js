// ---------- RGB → 色相(Hue) 変換 ----------
function getHue(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0;
  const d = max - min;
  if (d !== 0) {
    switch (max) {
      case r: h = ((g - b) / d) % 6; break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  return h;
}

// 明度(グレースケール判定用: 彩度が低い色は色相順の先頭/末尾にまとめず、明度でソート)
function getLightness(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
}

function getSaturation(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return 0;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

// ---------- ソート済みデータを作成 ----------
function getSortedColors(mode) {
  const data = NAME_COLORS.map(c => ({
    ...c,
    hue: getHue(c.r, c.g, c.b),
    sat: getSaturation(c.r, c.g, c.b),
    light: getLightness(c.r, c.g, c.b)
  }));

  if (mode === 'alpha') {
    return data.sort((a, b) => a.name.localeCompare(b.name));
  }

  // 色相順: 彩度がほぼ0(グレースケール)のものは末尾に明度順でまとめる
  const chromatic = data.filter(c => c.sat > 0.05);
  const grayscale = data.filter(c => c.sat <= 0.05);
  chromatic.sort((a, b) => a.hue - b.hue || b.sat - a.sat);
  grayscale.sort((a, b) => a.light - b.light);
  return [...chromatic, ...grayscale];
}

// ---------- 色名の表示 ----------
function renderName(name) {
  return name;
}

// ---------- テーブル描画 ----------
function renderTable(mode) {
  const tbody = document.getElementById('colorTableBody');
  const sorted = getSortedColors(mode);

  tbody.innerHTML = sorted.map(c => `
    <tr>
      <td class="col-swatch"><span class="swatch" style="background:${c.hex}"></span></td>
      <td><span class="name-cell" data-copy="${c.name}">${renderName(c.name)}</span></td>
      <td><span class="code-cell" data-copy="${c.hex}">${c.hex}</span></td>
      <td class="col-rgb"><span class="code-cell" data-copy="rgb(${c.r}, ${c.g}, ${c.b})">rgb(${c.r}, ${c.g}, ${c.b})</span></td>
    </tr>
  `).join('');

  attachCopyHandlers();
}

// ---------- コピー処理 ----------
function attachCopyHandlers() {
  document.querySelectorAll('.code-cell, .name-cell').forEach(el => {
    el.addEventListener('click', () => {
      const text = el.dataset.copy;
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

// ---------- ソート切替ボタン ----------
document.querySelectorAll('.sort-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    renderTable(btn.dataset.sort);
  });
});

// ---------- 初期描画(色相順) ----------
renderTable('hue');
