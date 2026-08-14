const menuBtn = document.getElementById('menuBtn');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');

function openSidebar() {
  sidebar.classList.add('is-open');
  overlay.classList.add('is-open');
}

function closeSidebar() {
  sidebar.classList.remove('is-open');
  overlay.classList.remove('is-open');
}

menuBtn.addEventListener('click', () => {
  if (sidebar.classList.contains('is-open')) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

overlay.addEventListener('click', closeSidebar);

// サイドバー内のリンクをクリックしたら自動で閉じる(PC/モバイル共通)
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    closeSidebar();
  });
});

function attachHashHexPaste(input) {
  if (!input) return;

  input.addEventListener('paste', (evt) => {
    const pastedText = evt.clipboardData.getData('text').trim();
    if (!pastedText.startsWith('#')) return;

    evt.preventDefault();
    input.value = pastedText.slice(1, 7);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
