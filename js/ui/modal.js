// 모달, 바텀 시트, 토스트. #app 안에 얹는다.
const root = () => document.getElementById('app');
let toastTimer = null;

export function openOverlay(html, { center = false, onClose } = {}) {
  closeOverlay();
  const el = document.createElement('div');
  el.className = `overlay${center ? ' center' : ''}`;
  el.id = 'overlay';
  el.innerHTML = html;
  el._onClose = onClose;
  el.addEventListener('click', (e) => {
    if (e.target === el && el.dataset.dismiss !== 'no') closeOverlay();
  });
  root().appendChild(el);
  return el;
}

export function closeOverlay() {
  const el = document.getElementById('overlay');
  if (!el) return;
  el.remove();
  el._onClose?.();
}

export function toast(msg) {
  document.getElementById('toast')?.remove();
  clearTimeout(toastTimer);
  const el = document.createElement('div');
  el.className = 'toast';
  el.id = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = msg;
  root().appendChild(el);
  toastTimer = setTimeout(() => el.remove(), 1800);
}
