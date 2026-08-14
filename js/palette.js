// ---------- 色変換 ----------
function hexToHsl(hex) {
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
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
  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

function hexToRgbText(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

// ---------- 配色ルール定義 ----------
// 可変系(count を使う)と固定系(count 無視)
const RULES = {
  monochromatic: {
    variable: true,
    countMin: 3,
    countMax: 5,
    countStep: 2,
    generate: (h, s, l, count) => {
      if (count === 1) return [hslToHex(h, s, l)];
      const steps = [];
      for (let i = 0; i < count; i++) {
        const lv = 18 + i * (64 / (count - 1));
        steps.push(hslToHex(h, s, lv));
      }
      return steps;
    }
  },
  shade: {
    variable: true,
    countMin: 2,
    countMax: 5,
    countStep: 1,
    generate: (h, s, l, count) => {
      if (count === 1) return [hslToHex(h, s, l)];
      // 明度を暗い方向へ段階的に落とす
      const end = Math.max(8, l * 0.25);
      const steps = [];
      for (let i = 0; i < count; i++) {
        const lv = l - i * (l - end) / (count - 1);
        steps.push(hslToHex(h, s, lv));
      }
      return steps;
    }
  },
  tint: {
    variable: true,
    countMin: 2,
    countMax: 5,
    countStep: 1,
    generate: (h, s, l, count) => {
      if (count === 1) return [hslToHex(h, s, l)];
      // 明度を明るい方向へ段階的に上げる
      const end = Math.min(92, l + (100 - l) * 0.75);
      const steps = [];
      for (let i = 0; i < count; i++) {
        const lv = l + i * (end - l) / (count - 1);
        steps.push(hslToHex(h, s, lv));
      }
      return steps;
    }
  },
  analogous: {
    variable: true,
    countMin: 3,
    countMax: 5,
    countStep: 2,
    generate: (h, s, l, count) => {
      const spread = 60;
      if (count === 1) return [hslToHex(h, s, l)];
      const step = spread / (count - 1);
      const start = h - spread / 2;
      const colors = [];
      for (let i = 0; i < count; i++) {
        colors.push(hslToHex(start + i * step, s, l));
      }
      return colors;
    }
  },
  diad: {
    variable: false,
    count: 2,
    generate: (h, s, l) => [hslToHex(h, s, l), hslToHex(h + 180, s, l)]
  },
  splitComplementary: {
    variable: false,
    count: 3,
    generate: (h, s, l) => [0, 150, 210].map(off => hslToHex(h + off, s, l))
  },
  triad: {
    variable: false,
    count: 3,
    generate: (h, s, l) => [0, 120, 240].map(off => hslToHex(h + off, s, l))
  },
  tetrad: {
    variable: false,
    count: 4,
    generate: (h, s, l) => [0, 90, 180, 270].map(off => hslToHex(h + off, s, l))
  },
  pentad: {
    variable: false,
    count: 5,
    generate: (h, s, l) => [0, 72, 144, 216, 288].map(off => hslToHex(h + off, s, l))
  }
};

// ---------- 要素参照 ----------
const baseHexInput = document.getElementById('baseHexInput');
const baseColorPicker = document.getElementById('baseColorPicker');
const baseColorSwatch = document.querySelector('.base-color-swatch');
const ruleSelect = document.getElementById('ruleSelect');
const countField = document.getElementById('countField');
const countSlider = document.getElementById('countSlider');
const countValue = document.getElementById('countValue');
const paletteStrip = document.getElementById('paletteStrip');
const saveBtn = document.getElementById('saveBtn');

let currentPalette = [];

attachHashHexPaste(baseHexInput);

// ---------- パレット生成・描画 ----------
function generateAndRender() {
  const hex = baseHexInput.value.trim().toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(hex)) return;

  const { h, s, l } = hexToHsl(hex);
  const ruleKey = ruleSelect.value;
  const rule = RULES[ruleKey];

  const count = rule.variable ? parseInt(countSlider.value, 10) : rule.count;
  const colors = rule.generate(h, s, l, count);

  currentPalette = colors;
  renderPalette(colors);

  // 色数UIの有効/無効切り替え
  countField.classList.toggle('is-disabled', !rule.variable);
  if (!rule.variable) {
    countValue.textContent = rule.count;
  } else {
    countValue.textContent = countSlider.value;
  }
}

function renderPalette(colors) {
  paletteStrip.innerHTML = colors.map(hex => `
    <div class="palette-block" style="background:${hex}" data-copy="${hex}">
      <div class="palette-block-info">
        <div class="palette-block-hex">${hex}</div>
        <div class="palette-block-rgb">${hexToRgbText(hex).replace('rgb(', '').replace(')', '')}</div>
      </div>
    </div>
  `).join('');

  paletteStrip.querySelectorAll('.palette-block').forEach(block => {
    block.addEventListener('click', () => {
      const hex = block.dataset.copy;
      navigator.clipboard.writeText(hex).then(() => showToast(`${hex} をコピーしました`));
    });
  });
}

// ---------- 基準色の入力同期 ----------
baseHexInput.addEventListener('input', () => {
  let val = baseHexInput.value.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(val)) {
    baseHexInput.classList.add('is-invalid');
    return;
  }
  baseHexInput.classList.remove('is-invalid');
  baseColorPicker.value = `#${val}`;
  baseColorSwatch.style.background = `#${val}`;
  generateAndRender();
});

baseColorPicker.addEventListener('input', () => {
  const hex = baseColorPicker.value.replace('#', '');
  baseHexInput.value = hex;
  baseColorSwatch.style.background = `#${hex}`;
  baseHexInput.classList.remove('is-invalid');
  generateAndRender();
});

// ---------- ルール・色数変更 ----------
function syncCountSliderToRule() {
  const rule = RULES[ruleSelect.value];
  if (!rule.variable) return;

  const min = rule.countMin;
  const max = rule.countMax;
  const step = rule.countStep;

  countSlider.min = min;
  countSlider.max = max;
  countSlider.step = step;

  // 現在値がそのルールで選べない値なら、範囲内の最も近い有効値に補正
  let current = parseInt(countSlider.value, 10);
  if (current < min) current = min;
  if (current > max) current = max;
  // stepに沿わない値(例: 4だが2刻みでmin=3)は直近のstepへスナップ
  const stepsFromMin = Math.round((current - min) / step);
  current = min + stepsFromMin * step;
  current = Math.max(min, Math.min(max, current));

  countSlider.value = current;
  countValue.textContent = current;
}

ruleSelect.addEventListener('change', () => {
  syncCountSliderToRule();
  generateAndRender();
});

countSlider.addEventListener('input', () => {
  countValue.textContent = countSlider.value;
  generateAndRender();
});

// ---------- お気に入り(localStorage) ----------
const FAVORITES_KEY = 'colorNotebookPaletteFavorites';

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveFavorites(list) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
  } catch (e) {
    // localStorage利用不可の場合は静かに無視
  }
}

const RULE_LABELS = {
  monochromatic: 'モノクロマティック',
  shade: 'シェード',
  tint: 'ティント',
  analogous: 'アナロガス',
  diad: 'ダイアード',
  splitComplementary: 'スプリットコンプリメンタリー',
  triad: 'トライアード',
  tetrad: 'テトラード',
  pentad: 'ペンタード'
};

function renderFavorites() {
  const favorites = loadFavorites();
  const grid = document.getElementById('favoritesGrid');

  if (favorites.length === 0) {
    grid.innerHTML = '<p class="favorites-empty" id="favoritesEmpty">まだ保存したパレットはありません。</p>';
    return;
  }

  grid.innerHTML = favorites.map((fav, index) => `
    <div class="favorite-item">
      <div class="favorite-strip">
        ${fav.colors.map(c => `
          <div class="favorite-swatch" style="background:${c}" data-copy="${c}">
            <span class="favorite-swatch-hex">${c}</span>
          </div>
        `).join('')}
      </div>
      <span class="favorite-meta">${RULE_LABELS[fav.rule] || fav.rule}</span>
      <button class="favorite-delete" data-index="${index}" aria-label="削除">✕</button>
    </div>
  `).join('');

  grid.querySelectorAll('.favorite-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      const hex = swatch.dataset.copy;
      navigator.clipboard.writeText(hex).then(() => showToast(`${hex} をコピーしました`));
    });
  });

  grid.querySelectorAll('.favorite-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.index, 10);
      const list = loadFavorites();
      list.splice(idx, 1);
      saveFavorites(list);
      renderFavorites();
    });
  });
}

saveBtn.addEventListener('click', () => {
  if (currentPalette.length === 0) return;
  const favorites = loadFavorites();
  favorites.unshift({ rule: ruleSelect.value, colors: currentPalette });
  saveFavorites(favorites);
  renderFavorites();
  showToast('パレットをお気に入りに保存しました');
});

// ---------- コピー完了トースト ----------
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
syncCountSliderToRule();
generateAndRender();
renderFavorites();
