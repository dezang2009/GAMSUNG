// 앱에 넣을 웹 파일만 www/로 복사한다 (테스트, 문서, 원본 시트는 제외).
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const out = resolve(root, 'www');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const p of ['index.html', 'manifest.webmanifest', 'css', 'js', 'assets']) cpSync(resolve(root, p), resolve(out, p), { recursive: true });
console.log('www/ 준비 완료');
