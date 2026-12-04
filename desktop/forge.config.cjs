'use strict';
const path = require('node:path');

/* Steam 에는 실행 파일이 든 폴더를 그대로 올린다 (SteamPipe depot).
 * 설치 프로그램(Squirrel 등)은 Steam 이 설치·업데이트를 맡으므로 필요 없고 오히려 방해가 된다 —
 * 그래서 maker 는 zip 하나뿐이다. `npm run package` 의 out/ 폴더가 곧 depot 내용이다. */
module.exports = {
  packagerConfig: {
    asar: true,
    executableName: 'HeroMathDefense',
    icon: path.resolve(__dirname, 'icon'),
    // 런타임 의존성이 하나도 없다 — node_modules 에는 빌드 도구뿐이라 통째로 뺀다
    ignore: [/^\/(?:out|node_modules)(?:\/|$)/, /^\/(?:copy-web\.cjs|\.gitignore|package-lock\.json)$/],
  },
  makers: [{ name: '@electron-forge/maker-zip', platforms: ['win32', 'darwin', 'linux'] }],
};
