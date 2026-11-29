// 화면 연출 보조: 경험치 바 차오르기.
// 바(<i data-from data-to data-up>)는 from%에서 시작해 to%까지 올라간다. 레벨이 오르면 100%까지 찬 뒤 0%에서 다시 시작한다.
const STEP = 520;
export function playBars(root = document) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('.bar i[data-from]').forEach((el, n) => {
    const from = Number(el.dataset.from), to = Number(el.dataset.to), up = Number(el.dataset.up || 0);
    if (from === to && !up) return;
    const set = (w, ms) => { el.style.transition = ms ? `width ${ms}ms cubic-bezier(.22,.8,.3,1)` : 'none'; el.style.width = `${w}%`; };
    set(from, 0); void el.offsetWidth;
    const t0 = 250 + n * 90; // 여러 개면 살짝 시차
    let t = t0;
    setTimeout(() => {
      if (!el.isConnected) return;
      if (up > 0) {
        set(100, STEP);
        for (let i = 1; i <= up; i++) {
          setTimeout(() => { if (!el.isConnected) return; el.classList.add('lvup'); set(0, 0); void el.offsetWidth; set(i === up ? to : 100, STEP); }, STEP * i + 60);
        }
        setTimeout(() => el.isConnected && el.classList.remove('lvup'), STEP * (up + 1) + 400);
      } else set(to, STEP + 150);
    }, t);
    void t;
  });
}
