function hexToRgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16)
  };
}

const colorInput = document.getElementById('colorInput');
const pickerBox = document.querySelector('.picker-box');
const pickerInfoHex = document.getElementById('pickerInfoHex');
const pickerInfoRgb = document.getElementById('pickerInfoRgb');

function applyColor(hex) {
  pickerBox.style.background = hex;

  pickerInfoHex.textContent = hex;
  pickerInfoHex.dataset.copy = hex;

  const { r, g, b } = hexToRgb(hex);
  const rgbText = `rgb(${r}, ${g}, ${b})`;
  pickerInfoRgb.textContent = rgbText;
  pickerInfoRgb.dataset.copy = rgbText;
}

colorInput.addEventListener('input', () => {
  applyColor(colorInput.value);
});

// ---------- 初期化 ----------
applyColor(colorInput.value);
