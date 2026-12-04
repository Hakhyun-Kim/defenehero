/* =====================================================
 * 도형 생성기 — 손으로 만지며 푸는 문제
 *
 * 산술 문제는 "읽고 계산해서 숫자를 쓴다". 도형 단원은 종이 위에서도 그렇게 배우지 않는다:
 * 조각을 돌려 보고, 자를 대 보고, 각도기 위에 선을 긋고, 점을 이어 본다.
 * 그래서 이 생성기의 문제는 **판(board)** 을 하나 달고 나간다. 판은 화면에 그려지고
 * (src/board.js), 아이가 판을 만진 결과가 곧 답이 된다.
 *
 * ▸ 계약은 다른 생성기와 같다: gen(grade, lv, remember) → 문제 | null, check, keep.
 *   여기에 board 하나가 더 붙는다:
 *     board.type    'rotate' | 'parts' | 'ruler' | 'angle' | 'diag' | 'rect' | 'cut'
 *     board.input   true  = 판은 보조 도구, 답은 입력칸에 쓴다 (자로 재기)
 *                   false = 판을 만든 결과가 곧 답이다 (입력칸을 숨기고 확인이 판의 값을 낸다)
 *   판의 값은 boardValue(board, s) 하나로만 계산한다 — 화면(board.js)도, 검사(math-check)도
 *   이 함수를 부른다. 화면과 채점이 따로 계산하면 "맞게 그렸는데 틀렸대요"가 생긴다.
 *
 * ▸ 판이 없는 곳(Node의 봇·검사)에서도 문제는 그대로 돈다 — 답은 언제나 숫자다.
 *   봇은 String(answer)를 내고, 사람은 판을 만져서 같은 숫자를 낸다.
 *
 * ▸ 이 파일은 DOM을 모른다. 그리는 일은 board.js, 여기는 "무엇을 묻고 무엇이 정답인가"만.
 * ===================================================== */
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[ri(0, arr.length - 1)];
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const at = (over, lo, hi) => Math.round(lo + (hi - lo) * over);
const POLY = tr(['', '', '', '삼각형', '사각형', '오각형', '육각형', '칠각형', '팔각형'],
  ['', '', '', 'triangle', 'quadrilateral', 'pentagon', 'hexagon', 'heptagon', 'octagon']);

/* ---------- 조각 돌리기 ----------
 * 회전 대칭이 있는 조각(S·T·정사각형)은 쓰지 않는다 — 90°만 돌려도 같은 모양이 되면
 * "몇 도 돌렸나"의 답이 둘이 된다. math-check가 모든 조각을 돌려 보고 확인한다. */
import { tr, addTerms } from '../i18n.js';
export const PIECES = {
  L4: [[0, 0], [0, 1], [0, 2], [1, 2]],
  J4: [[1, 0], [1, 1], [1, 2], [0, 2]],
  P5: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  F5: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  L5: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
  Y5: [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
  N5: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
};
/* 시계 방향 90° 한 번: (x, y) → (−y, x) 를 한 뒤 왼쪽 위로 붙인다 (화면 y는 아래로 자란다) */
export function rotateCells(cells, turns) {
  let c = cells.map(([x, y]) => [x, y]);
  for (let i = 0; i < ((turns % 4) + 4) % 4; i++) c = c.map(([x, y]) => [-y, x]);
  const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1]));
  return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
export const sameCells = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- 판의 값 ----------
 * s = 아이가 판에 해 놓은 것. 판마다 모양이 다르다:
 *   rotate {turns}  parts {on:[i…]}  angle {deg}  diag {lines:["i-j"…]}
 *   rect {w,h}      cut {v:[x…], h:[y…]}   ruler 은 값이 없다 (입력칸에 쓴다) */
export function boardValue(board, s) {
  if (!board || !s) return null;
  switch (board.type) {
    case 'rotate': return ((((s.turns || 0) % 4) + 4) % 4) * 90;
    case 'parts': return new Set(s.on || []).size;
    case 'angle': return s.deg == null ? null : Math.round(s.deg);
    case 'diag': {
      /* 이웃한 꼭짓점끼리는 변이지 대각선이 아니다 — 세지 않는다 (판도 애초에 안 그린다) */
      const n = board.n, seen = new Set();
      for (const k of s.lines || []) {
        const [a, b] = k.split('-').map(Number);
        const d = Math.abs(a - b);
        if (a === b || d === 1 || d === n - 1) continue;
        seen.add(a < b ? `${a}-${b}` : `${b}-${a}`);
      }
      return seen.size;
    }
    case 'rect': {
      if (!(s.w > 0 && s.h > 0)) return null;
      return board.want === 'area' ? s.w * s.h : 2 * (s.w + s.h);
    }
    case 'cut': {
      /* 조각이 모두 같은 크기일 때만 조각 수를 낸다. 하나라도 다르면 0 —
       * "4조각"이라도 크기가 다르면 "똑같이 나누기"가 아니다. */
      const even = (cuts, len) => {
        const xs = [0, ...[...new Set(cuts)].sort((a, b) => a - b), len];
        const w = xs[1] - xs[0];
        for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] !== w) return 0;
        return xs.length - 1;
      };
      const a = even(s.v || [], board.w), b = even(s.h || [], board.h);
      return a && b ? a * b : 0;
    }
    default: return null;
  }
}

/* 정답을 만드는 판 상태 하나 — math-check가 "이 문제는 판으로 풀 수 있는가"를 검산한다 */
export function solvedState(board, answer) {
  switch (board.type) {
    case 'rotate': return { turns: answer / 90 };
    case 'parts': return { on: Array.from({ length: answer }, (_, i) => i) };
    case 'angle': return { deg: answer };
    case 'diag': {
      const lines = [];
      for (let a = 0; a < board.n; a++) for (let b = a + 2; b < board.n; b++) {
        if (!(a === 0 && b === board.n - 1)) lines.push(`${a}-${b}`);
      }
      return { lines };
    }
    case 'rect': {
      for (let w = 1; w <= board.cols; w++) for (let h = 1; h <= board.rows; h++) {
        if (boardValue(board, { w, h }) === answer) return { w, h };
      }
      return null;
    }
    case 'cut': {
      const [a, b] = board.split;
      return {
        v: Array.from({ length: a - 1 }, (_, i) => ((i + 1) * board.w) / a),
        h: Array.from({ length: b - 1 }, (_, i) => ((i + 1) * board.h) / b),
      };
    }
    default: return null;
  }
}

/* =====================================================
 * 유형 표 — grades: 이 학년들에서만 낸다 (교과 단원이 있는 학년)
 *   min/sec/label/make 는 산술 생성기와 같은 뜻이다.
 * ===================================================== */
const TYPES = [
  {
    id: 'rotate', grades: [1, 6], min: 1, sec: 30, label: '🔄 조각 돌리기', make: (o, grade) => {
      const key = pick(o < 0.5 ? ['L4', 'J4', 'P5'] : ['L4', 'J4', 'P5', 'F5', 'L5', 'Y5', 'N5']);
      const turns = ri(1, 3);
      const deg = grade >= 4;          // 각도(°)는 4학년 단원 — 그 아래는 모양만 맞춘다
      return {
        text: deg
          ? tr(`↻ ↺ 버튼으로 왼쪽 조각을 돌려서\n오른쪽 모양과 똑같이 만들어 보세요.`, `Turn the left piece with the ↻ ↺ buttons\nuntil it matches the shape on the right.`)
          : tr(`버튼을 눌러 왼쪽 조각을 빙글 돌려서\n오른쪽 모양과 똑같이 만들어 보세요.`, `Press the buttons to spin the left piece\nuntil it matches the shape on the right.`),
        answer: turns * 90,
        hint: deg ? tr(`조각의 튀어나온 칸이 어디로 가는지 보세요. 시계 방향 90° 한 번 = 오른쪽으로 한 번 눕기.`, `Watch where the piece's sticking-out square goes. One 90° clockwise turn = tipping it over to the right once.`)
          : tr(`튀어나온 칸이 어느 쪽에 있는지 오른쪽 그림과 비교해 봐요.`, `Compare which side the sticking-out square is on with the picture on the right.`),
        board: { type: 'rotate', input: false, cells: PIECES[key], piece: key, target: turns, showDeg: deg },
        reveal: tr(`시계 방향 ${turns * 90}°`, `${turns * 90}° clockwise`),
        hint2: tr(`${deg ? '↻' : '오른쪽으로 도는'} 버튼을 ${turns}번 누르면 돼요.`, `Press the ${deg ? '↻' : 'turn-right'} button ${turns} ${turns === 1 ? 'time' : 'times'}.`),
      };
    },
  },
  {
    id: 'cut', grades: [1, 4], min: 2, sec: 32, label: '✂️ 똑같이 나누기', make: (o) => {
      /* 나눌 수 있는 조각 수 = (가로 칸의 약수) × (세로 칸의 약수). 1×1 은 나누기가 아니다 */
      const W = pick([4, 6, 6, 8]), H = pick([2, 3, 4]);
      const divs = (n) => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0);
      let a, b;
      do { a = pick(divs(W)); b = pick(o < 0.5 ? [1] : divs(H)); } while (a * b < 2 || a * b > 12);
      return {
        text: tr(`선을 눌러 직사각형을 똑같은 크기의\n${a * b}조각으로 나눠 보세요.`, `Tap the lines to cut the rectangle\ninto ${a * b} pieces of the same size.`),
        answer: a * b,
        hint: tr(`가로로 ${a}칸씩 떨어진 곳에 선을 그어 봐요.${b > 1 ? ` 세로도 나눠야 할 수 있어요.` : ''}`, `Draw a line every ${a} squares across.${b > 1 ? ` You may need to cut the other way too.` : ''}`),
        board: { type: 'cut', input: false, w: W, h: H, split: [a, b] },
        reveal: tr(`${a * b}조각`, `${a * b} pieces`),
        hint2: tr(`세로선 ${a - 1}개를 같은 간격으로${b > 1 ? `, 가로선 ${b - 1}개도 같은 간격으로` : ''} 그어요.`, `Draw ${a - 1} up-and-down lines evenly spaced${b > 1 ? `, and ${b - 1} side-to-side lines evenly spaced too` : ''}.`),
      };
    },
  },
  {
    id: 'ruler', grades: [2, 3], min: 1, sec: 30, label: '📏 자로 길이 재기', make: (o) => {
      const len = ri(3, at(o, 8, 12));
      return {
        text: tr(`자를 끌어서 막대에 대 보세요.\n막대의 길이는 몇 cm 일까요?`, `Drag the ruler onto the bar.\nHow many cm long is the bar?`),
        answer: len,
        hint: tr(`막대의 한쪽 끝을 자의 0에 맞추고, 다른 쪽 끝의 눈금을 읽어요.`, `Line up one end of the bar with 0 on the ruler, then read the mark at the other end.`),
        board: { type: 'ruler', input: true, len: len * 10, unit: 'cm', offset: ri(5, 25) * 10 },
      };
    },
  },
  {
    id: 'rulerMm', grades: [3, 4], min: 3, sec: 34, label: '📏 mm까지 재기', make: (o) => {
      let mm;
      do { mm = ri(25, at(o, 90, 120)); } while (mm % 10 === 0);
      return {
        text: tr(`자를 끌어서 막대에 대 보세요.\n막대의 길이는 몇 mm 일까요?`, `Drag the ruler onto the bar.\nHow many mm long is the bar?`),
        answer: mm,
        hint: tr(`1cm = 10mm. 큰 눈금(cm)을 먼저 읽고, 작은 눈금이 몇 칸 더 있는지 세어요.`, `1 cm = 10 mm. Read the big marks (cm) first, then count the small marks past them.`),
        board: { type: 'ruler', input: true, len: mm, unit: 'mm', offset: ri(3, 20) * 10 },
      };
    },
  },
  {
    id: 'parts', grades: [3, 6], min: 1, sec: 28, label: '🍕 분수만큼 색칠하기', make: (o) => {
      let n, d;
      do { d = ri(2, at(o, 6, 10)); n = ri(1, d - 1); } while (gcd(n, d) !== 1);
      const shape = d <= 8 && Math.random() < 0.6 ? 'circle' : 'bar';
      return {
        text: tr(`조각을 눌러서 전체의 {${n}/${d}} 만큼 색칠해 보세요.`, `Tap pieces to color {${n}/${d}} of the whole.`),
        answer: n,
        hint: tr(`전체가 ${d}조각이에요. 그중 ${n}조각을 칠하면 돼요.`, `The whole has ${d} pieces. Color ${n} of them.`),
        board: { type: 'parts', input: false, shape, parts: d },
        reveal: tr(`${d}조각 중 ${n}조각`, `${n} of ${d} pieces`),
        hint2: tr(`분자가 칠할 조각 수예요: ${n}조각!`, `The numerator is how many pieces to color: ${n}!`),
      };
    },
  },
  {
    id: 'parts2', grades: [5, 6], min: 3, sec: 34, label: '🍕 크기가 같은 분수', make: (o) => {
      /* 조각은 분모보다 잘게 나뉘어 있다 — {2/3} 을 칠하려면 12조각 중 8조각. 통분을 손으로 한다 */
      let n, d;
      do { d = ri(2, at(o, 4, 6)); n = ri(1, d - 1); } while (gcd(n, d) !== 1);
      const m = ri(2, at(o, 3, 4)), P = d * m;
      const shape = P <= 12 && Math.random() < 0.5 ? 'circle' : 'grid';
      return {
        text: tr(`조각을 눌러서 전체의 {${n}/${d}} 만큼 색칠해 보세요.\n(조각이 ${d}개보다 많아요!)`, `Tap pieces to color {${n}/${d}} of the whole.\n(There are more than ${d} pieces!)`),
        answer: n * m,
        hint: tr(`전체 ${P}조각을 ${d}묶음으로 나누면 한 묶음이 ${m}조각이에요.`, `Split all ${P} pieces into ${d} groups: each group has ${m} pieces.`),
        board: { type: 'parts', input: false, shape, parts: P, cols: shape === 'grid' ? (P % 4 === 0 ? 4 : P % 3 === 0 ? 3 : 2) : 0 },
        reveal: tr(`${P}조각 중 ${n * m}조각`, `${n * m} of ${P} pieces`),
        hint2: tr(`${m}조각씩 ${n}묶음 = ${n * m}조각을 칠해요.`, `${n} groups of ${m} = color ${n * m} pieces.`),
      };
    },
  },
  {
    id: 'angle', grades: [4, 6], min: 2, sec: 30, label: '📐 각도기로 각 그리기', make: (o) => {
      const deg = o < 0.5 ? ri(2, 8) * 10 : ri(2, 17) * 10;
      return {
        text: tr(`빨간 점을 끌어서 ${deg}° 인 각을 그려 보세요.\n각도기 눈금을 잘 읽어요!`, `Drag the red dot to draw a ${deg}° angle.\nRead the protractor carefully!`),
        answer: deg,
        hint: deg < 90 ? tr(`90°(직각)보다 작은 예각이에요. 0에서 시작하는 눈금을 따라 읽어요.`, `It's an acute angle, smaller than 90° (a right angle). Read along the scale that starts at 0.`)
          : deg > 90 ? tr(`90°(직각)보다 큰 둔각이에요. 0에서 시작하는 눈금을 따라 읽어요.`, `It's an obtuse angle, bigger than 90° (a right angle). Read along the scale that starts at 0.`) : tr(`직각이에요!`, `It's a right angle!`),
        board: { type: 'angle', input: false, target: deg, snap: 10 },
        reveal: `${deg}°`,
      };
    },
  },
  {
    id: 'angle2', grades: [4, 6], min: 4, sec: 32, label: '📐 5° 단위로 각 그리기', make: (o) => {
      let deg;
      do { deg = ri(3, 33) * 5; } while (deg % 10 === 0);
      return {
        text: tr(`빨간 점을 끌어서 ${deg}° 인 각을 그려 보세요.\n작은 눈금 한 칸은 5° 예요.`, `Drag the red dot to draw a ${deg}° angle.\nEach small mark is 5°.`),
        answer: deg,
        hint: tr(`${Math.floor(deg / 10) * 10}° 눈금에서 작은 눈금 한 칸을 더 가요.`, `From the ${Math.floor(deg / 10) * 10}° mark, go one small mark further.`),
        board: { type: 'angle', input: false, target: deg, snap: 5 },
        reveal: `${deg}°`,
      };
    },
  },
  {
    id: 'diag', grades: [4, 6], min: 3, sec: 40, label: '✏️ 대각선 긋기', make: (o) => {
      const n = ri(4, at(o, 6, 8));
      return {
        text: tr(`꼭짓점 두 개를 차례로 눌러 선을 그어요.\n${POLY[n]}의 대각선을 모두 그어 보세요.`, `Tap two corners in turn to draw a line.\nDraw every diagonal of the ${POLY[n]}.`),
        answer: (n * (n - 3)) / 2,
        hint: tr(`한 꼭짓점에서 이웃하지 않은 꼭짓점으로 ${n - 3}개씩 그을 수 있어요. 겹치는 선은 한 번만!`, `From each corner you can draw ${n - 3} to the corners that aren't next to it. Count shared lines only once!`),
        board: { type: 'diag', input: false, n },
        reveal: tr(`대각선 ${(n * (n - 3)) / 2}개`, `${(n * (n - 3)) / 2} diagonals`),
        hint2: tr(`꼭짓점마다 ${n - 3}개씩, 모두 ${n} × ${n - 3} ÷ 2 개예요.`, `${n - 3} from each corner, so ${n} × ${n - 3} ÷ 2 in all.`),
      };
    },
  },
  {
    id: 'rect', grades: [5, 6], min: 1, sec: 34, label: '🟩 넓이로 직사각형 그리기', make: (o) => {
      const w = ri(2, at(o, 6, 9)), h = ri(2, at(o, 4, 6));
      return {
        text: tr(`점에서 점으로 끌어서\n넓이가 ${w * h}cm² 인 직사각형을 그려 보세요. (한 칸 = 1cm)`, `Drag from dot to dot to draw\na rectangle with an area of ${w * h} cm². (1 square = 1 cm)`),
        answer: w * h,
        hint: tr(`가로 × 세로 = ${w * h} 이 되는 두 수를 찾아요.`, `Find two numbers where width × height = ${w * h}.`),
        board: { type: 'rect', input: false, want: 'area', cols: 10, rows: 6 },
        reveal: tr(`넓이 ${w * h}cm² (예: 가로 ${w}, 세로 ${h})`, `Area ${w * h} cm² (e.g. width ${w}, height ${h})`),
        hint2: tr(`가로 ${w}칸, 세로 ${h}칸으로 그려 봐요.`, `Try ${w} squares wide and ${h} squares tall.`),
      };
    },
  },
  {
    id: 'rectPeri', grades: [5, 6], min: 2, sec: 36, label: '🟩 둘레로 직사각형 그리기', make: (o) => {
      const w = ri(2, at(o, 5, 9)), h = ri(1, at(o, 4, 6));
      const p = 2 * (w + h);
      return {
        text: tr(`점에서 점으로 끌어서\n둘레가 ${p}cm 인 직사각형을 그려 보세요. (한 칸 = 1cm)`, `Drag from dot to dot to draw\na rectangle with a perimeter of ${p} cm. (1 square = 1 cm)`),
        answer: p,
        hint: tr(`둘레 = (가로 + 세로) × 2. 가로 + 세로 = ${p / 2} 이면 돼요.`, `Perimeter = (width + height) × 2. You need width + height = ${p / 2}.`),
        board: { type: 'rect', input: false, want: 'perimeter', cols: 10, rows: 6 },
        reveal: tr(`둘레 ${p}cm (예: 가로 ${w}, 세로 ${h})`, `Perimeter ${p} cm (e.g. width ${w}, height ${h})`),
        hint2: tr(`가로 ${w}칸, 세로 ${h}칸이면 (${w} + ${h}) × 2 = ${p}.`, `${w} squares wide and ${h} tall gives (${w} + ${h}) × 2 = ${p}.`),
      };
    },
  },
];

/* 학년·난이도에 맞는 유형 — 산술과 같은 하한선(lv − min ≤ 1)을 지킨다.
 * 맞는 게 없으면 빈 배열: 디스패처가 산술로 돌아간다 (억지로 쉬운 걸 내지 않는다) */
export function eligible(grade, lv) {
  return TYPES.filter(t => grade >= t.grades[0] && grade <= t.grades[1] && t.min <= lv && lv - t.min <= 1);
}
export const ready = (grade, lv) => eligible(grade, lv).length > 0;
export const TYPE_IDS = TYPES.map(t => t.id);

let lastId = '';
export function keep(prob) { if (prob) lastId = prob.type; }

export function gen(grade, lv = 1, remember = true) {
  const L = Math.max(1, Math.min(6, Math.round(lv)));
  const pool = eligible(grade, L);
  if (!pool.length) return null;
  const use = pool.length > 1 ? pool.filter(t => t.id !== lastId) : pool;
  const t = pick(use);
  const over = Math.max(0, Math.min(1, L - t.min));
  const p = t.make(over, grade);
  const prob = {
    text: p.text,
    answer: p.answer,
    hint: p.hint,
    label: t.label,
    sec: t.sec,
    over,
    vert: null,
    min: t.min,
    lv: L,
    grade,
    type: t.id,
    kind: 'geometry',
    board: p.board,
    reveal: p.reveal || null,
    hint2: p.hint2 || null,           // 힌트 2단계 — 판 문제엔 "맨 앞 숫자"보다 이게 맞는 실마리다        // 틀렸을 때 "정답은 270" 대신 보여 줄 말 (판 문제의 답은 숫자가 어색하다)
  };
  if (remember) keep(prob);
  return prob;
}

export function check(input, answer) {
  const v = parseFloat(String(input).replace(/,/g, '').trim());
  if (Number.isNaN(v)) return false;
  return Math.abs(v - answer) < 0.001;
}

/* 유형 이름은 수학 기록의 열쇠라 한국어로 둔다 — 화면에 보여 줄 때만 사전(T)으로 바꾼다 */
addTerms({
  '🔄 조각 돌리기': '🔄 Turning pieces',
  '✂️ 똑같이 나누기': '✂️ Equal parts',
  '📏 자로 길이 재기': '📏 Measuring with a ruler',
  '📏 mm까지 재기': '📏 Measuring to the mm',
  '🍕 분수만큼 색칠하기': '🍕 Coloring a fraction',
  '🍕 크기가 같은 분수': '🍕 Equivalent fractions',
  '📐 각도기로 각 그리기': '📐 Drawing angles with a protractor',
  '📐 5° 단위로 각 그리기': '📐 Drawing angles to 5°',
  '✏️ 대각선 긋기': '✏️ Drawing diagonals',
  '🟩 넓이로 직사각형 그리기': '🟩 Drawing a rectangle by area',
  '🟩 둘레로 직사각형 그리기': '🟩 Drawing a rectangle by perimeter',
});
