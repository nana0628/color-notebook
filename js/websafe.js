// ---------- R値ごとにグループ化 ----------
function groupByR(colors) {
  const groups = new Map();
  colors.forEach(c => {
    if (!groups.has(c.r)) groups.set(c.r, []);
    groups.get(c.r).push(c);
  });
  // R値の昇順(00, 33, 66, 99, cc, ff)
  return [...groups.entries()].sort((a, b) => a[0] - b[0]);
}

// ---------- 描画 ----------
function render() {
  const groups = groupByR(WEBSAFE_COLORS);
  const sectionsEl = document.getElementById('sections');
  const jumpEl = document.getElementById('rJump');

  jumpEl.innerHTML = groups.map(([r, list]) => {
    const rHex = r.toString(16).padStart(2, '0');
    return `
      <button class="r-jump-btn" data-target="r-section-${rHex}">
        <span class="r-jump-swatch" style="background:#${rHex}0000"></span>
        R = #${rHex}
      </button>
    `;
  }).join('');

  sectionsEl.innerHTML = groups.map(([r, list]) => {
    const rHex = r.toString(16).padStart(2, '0');
    const tiles = list.map(c => `
      <div class="swatch-tile" data-copy="${c.hex}">
        <div class="swatch-tile-color" style="background:${c.hex}"></div>
        <div class="swatch-tile-code">${c.hex}</div>
      </div>
    `).join('');

    return `
      <section class="r-section" id="r-section-${rHex}">
        <div class="r-section-head">
          <span class="r-section-swatch" style="background:#${rHex}0000"></span>
          <span class="r-section-title">R = #${rHex}<span class="r-value">(${r})</span></span>
        </div>
        <div class="swatch-grid">${tiles}</div>
      </section>
    `;
  }).join('');

  attachHandlers();
}

// ---------- ジャンプ・コピー処理 ----------
function attachHandlers() {
  document.querySelectorAll('.r-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('.swatch-tile').forEach(tile => {
    tile.addEventListener('click', () => {
      const text = tile.dataset.copy;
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

render();
