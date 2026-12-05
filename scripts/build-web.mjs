import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// Ensure analytics config file exists before bundle
if (!fs.existsSync('src/analytics.config.js') && fs.existsSync('src/analytics.config.example.js')) {
  fs.copyFileSync('src/analytics.config.example.js', 'src/analytics.config.js');
}

console.log('Building game.js...');
execSync('npx esbuild src/main.js --bundle --outfile=dist/game.js --format=iife --minify-whitespace', { stdio: 'inherit' });

const wwwDir = path.resolve('www');
if (fs.existsSync(wwwDir)) {
  fs.rmSync(wwwDir, { recursive: true, force: true });
}
fs.mkdirSync(wwwDir, { recursive: true });

// Copy index.html
const html = fs.readFileSync('index.html', 'utf8');
fs.writeFileSync(path.join(wwwDir, 'index.html'), html);

// Copy css folder
if (fs.existsSync('css')) {
  fs.cpSync('css', path.join(wwwDir, 'css'), { recursive: true });
}

// 홈 화면에 추가(PWA) 파일 — index.html 이 가리키므로 빠지면 404 가 난다.
// 앱·itch.io·데스크톱에서는 서비스 워커를 등록하지 않지만(src/app/pwa.js) 아이콘은 그대로 쓰인다.
for (const f of ['manifest.webmanifest', 'sw.js']) {
  if (fs.existsSync(f)) fs.copyFileSync(f, path.join(wwwDir, f));
}
if (fs.existsSync('icons')) {
  fs.cpSync('icons', path.join(wwwDir, 'icons'), { recursive: true });
}

// Copy dist folder
if (fs.existsSync('dist')) {
  fs.cpSync('dist', path.join(wwwDir, 'dist'), { recursive: true });
}

console.log('Successfully prepared www/ folder for Capacitor!');
