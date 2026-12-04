/* 웹 포털(itch.io 등)에 올릴 zip 을 만든다 — `npm run package:web`.
 *
 * www/ (npm run build 가 만드는 index.html · css · dist 묶음)을 그대로 zip 하되,
 * index.html 이 zip 의 맨 위에 와야 한다. itch.io 는 zip 안의 index.html 을 찾아 iframe 으로 띄우는데,
 * 폴더째 압축하면(www/index.html) "index.html 을 찾을 수 없다"로 막힌다.
 *
 * zip 을 직접 쓰는 이유: 이 저장소는 Windows 에서도 빌드한다. Windows 에는 zip 명령이 없고,
 * PowerShell 의 Compress-Archive 는 버전에 따라 경로 구분자를 역슬래시로 넣어서
 * itch.io 같은 리눅스 서버에서 css\style.css 라는 "이름의 파일"이 되어 깨진다.
 * 의존성을 늘리지 않으려고 Node 내장 zlib(deflate · crc32)만으로 쓴다.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(ROOT, 'www');
const OUT_DIR = path.join(ROOT, 'release');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const OUT = path.join(OUT_DIR, `defenehero-web-${pkg.version}.zip`);

execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });

function walk(dir, base = '') {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const abs = path.join(dir, name);
    const rel = base ? `${base}/${name}` : name;   // zip 경로는 언제나 '/'
    if (fs.statSync(abs).isDirectory()) out.push(...walk(abs, rel));
    else out.push({ abs, rel });
  }
  return out;
}

// DOS 날짜/시각 — 고정값으로 두어 같은 소스면 같은 zip 이 나오게 한다
const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

const files = walk(WWW);
if (!files.some(f => f.rel === 'index.html')) throw new Error('www/index.html 이 없습니다 — npm run build 를 확인하세요.');   // i18n-ok — 개발 도구 메시지

const locals = [], centrals = [];
let offset = 0;
for (const { abs, rel } of files) {
  const data = fs.readFileSync(abs);
  const comp = zlib.deflateRawSync(data, { level: 9 });
  const crc = zlib.crc32(data);
  const name = Buffer.from(rel, 'utf8');

  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); // UTF-8 이름
  lh.writeUInt16LE(8, 8); lh.writeUInt16LE(DOS_TIME, 10); lh.writeUInt16LE(DOS_DATE, 12);
  lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22);
  lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
  locals.push(lh, name, comp);

  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
  ch.writeUInt16LE(8, 10); ch.writeUInt16LE(DOS_TIME, 12); ch.writeUInt16LE(DOS_DATE, 14);
  ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24);
  ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
  centrals.push(ch, name);

  offset += lh.length + name.length + comp.length;
}
const cdSize = centrals.reduce((s, b) => s + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(offset, 16);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([...locals, ...centrals, end]));
console.log(`📦 ${path.relative(ROOT, OUT)} — ${files.length} files, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
console.log('   itch.io: Kind of project = HTML, 이 zip 업로드 → "This file will be played in the browser" 체크');   // i18n-ok — 개발 도구 메시지
