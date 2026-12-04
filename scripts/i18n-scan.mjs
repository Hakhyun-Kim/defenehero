/* =====================================================
 * 한글 문자열 훑기 — 영어판에서 한국어가 새는 자리를 소스에서 찾는다.
 *
 * 규칙: 화면에 나가는 한국어 문자열은 tr('한국어', 'English') 의 첫 인자 안에만 있어야 한다.
 * 주석·tr 첫 인자·allow 목록 밖에서 한글이 든 문자열 리터럴이 보이면 "샌다"로 센다.
 * 완전한 JS 파서는 아니다 — 따옴표·템플릿(중첩 ${} 포함)·주석·정규식 리터럴 대충만 가른다.
 * 이 저장소의 코드 모양에서 틀리지 않으면 충분하다 (틀리면 i18n:check 가 시끄러워질 뿐 조용히 놓치진 않는다).
 * ===================================================== */
import fs from 'node:fs';

const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힣]/;

/** 소스를 훑어 { line, text, inTr } 문자열 조각 목록을 돌려준다. */
export function scanSource(src) {
  const out = [];
  let i = 0, line = 1;
  /* 열린 괄호 스택: { trArg: 0|1|2..., isTr } — tr( 안에서 몇 번째 인자인지 센다 */
  const stack = [];
  const inTrFirst = () => stack.some(f => f.isTr && f.arg === 0);
  const inTrSecond = () => stack.some(f => f.isTr && f.arg === 1);
  const prevSig = () => { let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--; return src[j] || ''; };

  function readString(q) {
    const startLine = line; let s = ''; i++;
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') { s += src[i] + src[i + 1]; i += 2; continue; }
      if (src[i] === '\n') line++;
      s += src[i++];
    }
    i++;
    out.push({ line: startLine, text: s, inTr: inTrFirst(), inEn: inTrSecond() });
  }
  function readTemplate() {
    const startLine = line; let s = ''; i++;
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') { s += src[i] + src[i + 1]; i += 2; continue; }
      if (src[i] === '\n') line++;
      if (src[i] === '$' && src[i + 1] === '{') {
        out.push({ line: startLine, text: s, inTr: inTrFirst(), inEn: inTrSecond() }); s = '';
        i += 2; readCode('}');
        i++; continue;
      }
      s += src[i++];
    }
    i++;
    out.push({ line: startLine, text: s, inTr: inTrFirst(), inEn: inTrSecond() });
  }
  function readCode(until) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (until && depth === 0 && c === until) return;
      if (c === '\n') { line++; i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue;
      }
      if (c === '/' && /[(,=:[!&|?{};]|^$/.test(prevSig())) {   // 정규식 리터럴
        i++; let cls = false;
        while (i < src.length && (cls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; i++; }
        i++; continue;
      }
      if (c === '\'' || c === '"') { readString(c); continue; }
      if (c === '`') { readTemplate(); continue; }
      if (c === '(' ) {
        const isTr = /(^|[^\w.$])tr\s*$/.test(src.slice(Math.max(0, i - 6), i));
        stack.push({ isTr, arg: 0, kind: '(' }); depth++; i++; continue;
      }
      if (c === '[' || c === '{') { stack.push({ isTr: false, arg: 0, kind: c }); depth++; i++; continue; }
      if (c === ')' || c === ']' || c === '}') { stack.pop(); depth--; i++; continue; }
      if (c === ',' && stack.length && stack[stack.length - 1].kind === '(') { stack[stack.length - 1].arg++; i++; continue; }
      i++;
    }
  }
  readCode(null);
  return out;
}

/** tr(ko, en) 의 영어 쪽에 한글이 섞인 자리 — 복사해 놓고 안 고친 흔적 */
export function hangulInEnglish(file) {
  return scanSource(fs.readFileSync(file, 'utf8')).filter(p => p.inEn && !p.inTr && HANGUL.test(p.text));
}

/** 파일에서 tr() 밖에 있는 한글 문자열 — [{ line, text }] */
/* GLSL 셰이더 소스(템플릿 리터럴)는 안의 주석이 한국어라도 화면에 안 나간다 */
const isShader = (t) => /\b(uniform|varying|void main|#include|gl_FragColor|vec[234]|discard)\b/.test(t);

export function leaksIn(file, allowLine = isShader) {
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');
  /* 화면에 안 나가는 한글(키보드 자모 표·글꼴 미리 받기·봇 프로필 인자)은 그 줄에 i18n-ok 를 단다 */
  return scanSource(src).filter(p => HANGUL.test(p.text) && !p.inTr && !allowLine(p.text)
    && !/i18n-ok/.test(lines[p.line - 1] || ''));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) {
    for (const l of leaksIn(f)) console.log(`${f}:${l.line}  ${l.text.slice(0, 100).replace(/\n/g, '⏎')}`);
  }
}
