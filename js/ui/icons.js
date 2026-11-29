import { ICON_PATHS } from './icon-paths.js';

// 모든 아이콘을 <symbol>로 한 번만 넣고 <use>로 가져다 쓴다.
export function spriteSvg() {
  const syms = Object.entries(ICON_PATHS)
    .map(([name, inner]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${inner}</symbol>`)
    .join('');
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${syms}</defs></svg>`;
}

export const icon = (name, cls = '') =>
  `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// 별 아이콘 줄. filled 개수만 채운다. 접근성용 라벨 포함.
export function stars(filled, max = 3) {
  let s = '';
  for (let k = 0; k < max; k++) s += icon('star', k < filled ? '' : 'e');
  return `<span class="stars" role="img" aria-label="별 ${filled}개">${s}</span>`;
}
