'use strict';
/* 루트의 www/ (npm run build 결과)를 desktop/web/ 으로 복사한다.
 * 데스크톱 판을 하위 패키지로 둔 이유: electron 은 100MB 가 넘는 내려받기라서
 * 루트 devDependencies 에 넣으면 CI 의 `npm ci` 와 웹·안드로이드 작업 모두가 매번 그걸 받는다.
 * PC 판을 만들 때만 desktop/ 에서 따로 설치한다. */
const fs = require('node:fs');
const path = require('node:path');
const src = path.resolve(__dirname, '..', 'www');
const dst = path.resolve(__dirname, 'web');
if (!fs.existsSync(path.join(src, 'index.html'))) throw new Error('www/index.html 없음 — 루트에서 npm run build');   // i18n-ok
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('desktop/web <- www');
