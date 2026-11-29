// 일러스트 구도 보정: 이미지를 cover로 채울 때 인물의 얼굴이 가운데(가로) / 위쪽 3분의 1 지점(세로)에 오도록 object-position을 계산한다.
// 얼굴 위치(이미지 비율 x, y)는 일러스트마다 달라서 아래 표로 관리한다. 표에 없으면 가운데 위쪽.
const FOCUS = {
  ahnjinsu: [.50, .12], choimansik: [.50, .20], choisujin: [.50, .20], complainer: [.50, .12], demolition: [.52, .12], foreman: [.50, .13],
  franchise: [.50, .20], gobongpal: [.40, .30], hannari: [.50, .14], hansangjin: [.60, .30], hospital: [.50, .20], jeongdaeun: [.52, .18],
  jeongminsu: [.58, .33], kangjunho: [.55, .17], kangsunja: [.61, .40], kimcheolsu: [.53, .22], kimjihun: [.53, .17], kimjihun_face: [.50, .45],
  kimminjun: [.62, .52], landlord: [.50, .25], leedohyun: [.53, .20], leejieun: [.40, .25], mabongchun: [.39, .30], madam: [.35, .22],
  ohdonghyun: [.58, .32], ohminseok: [.53, .17], parkdongsik: [.39, .30], parkminsu: [.55, .12], parkseoyun: [.50, .30], parkyounghee: [.47, .15],
  seominchul: [.49, .20], smombie: [.53, .40], subway: [.55, .25],
};
const axis = (f, s, c, t) => (s <= c + 0.5 ? 0.5 : Math.min(1, Math.max(0, (f * s - t * c) / (s - c))));

function fit(img) {
  const stem = (img.getAttribute('src') || '').match(/assets\/art\/([^./]+)\.jpg/)?.[1];
  if (!stem) return;
  const [fx, fy] = FOCUS[stem] ?? [0.5, 0.2];
  const go = () => {
    const cw = img.clientWidth, ch = img.clientHeight, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!cw || !ch || !nw) return;
    const k = Math.max(cw / nw, ch / nh);
    img.style.objectPosition = `${axis(fx, nw * k, cw, 0.5) * 100}% ${axis(fy, nh * k, ch, 0.36) * 100}%`;
  };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
}

export function applyFocus(root = document) {
  root.querySelectorAll('img[src*="assets/art/"]').forEach(fit);
}

// 화면이 다시 그려지거나 크기가 바뀔 때마다 적용
export function watchFocus(root) {
  let pending = false;
  const run = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; applyFocus(root); }); };
  new MutationObserver(run).observe(root, { childList: true, subtree: true });
  window.addEventListener('resize', run);
  run();
}
