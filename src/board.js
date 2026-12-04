/* =====================================================
 * 도형 판 — 문제창 안에서 손으로 만지는 SVG
 *
 * mountBoard(host, board, onChange) -> { value(), lock(), destroy() }
 *
 * 무엇을 묻고 무엇이 정답인지는 src/mathgen/geometry.js 가 안다. 여기는 그리고 만지게만 한다.
 * 판의 값은 반드시 geometry.boardValue 로 낸다 — 화면이 따로 세면 "맞게 했는데 틀렸대요"가 된다.
 *
 * ▸ 규칙
 *   - 마우스·손가락 모두 Pointer Events 하나로 받는다 (터치 따로, 마우스 따로 두면 한쪽이 꼭 샌다).
 *   - 반짝이거나 깜빡이는 연출은 없다 (화면 안전 — app/visual-safety.js). 바뀌는 건 색과 위치뿐.
 *   - 답을 낸 뒤에는 lock() — 정답 화면에서 조각이 계속 돌아가면 무엇이 정답이었는지 흐려진다.
 *   - 판은 문제마다 새로 만들고 버린다. 문제창은 한 번에 하나라 풀(pool)이 필요 없다
 *     (렌더러의 "런타임 생성 금지"는 Three.js 지오메트리 이야기다).
 * ===================================================== */
import { boardValue, rotateCells } from './mathgen/geometry.js';
import { tr } from './i18n.js';

const NS = 'http://www.w3.org/2000/svg';
function S(tag, attrs = {}, parent = null) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
}
function btn(label, title, parent, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  if (title) b.title = title;
  b.addEventListener('click', (ev) => { ev.stopPropagation(); onClick(); });
  parent.append(b);
  return b;
}
/* 화면 좌표 → SVG 좌표 (viewBox 가 늘었다 줄었다 해도 같은 자리를 짚게) */
function toSvg(svg, ev) {
  const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  const m = svg.getScreenCTM();
  return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}

const C = {
  ink: '#33415c', faint: '#c9d3e1', fill: '#ffb547', fillOn: '#ff8a3d', blue: '#2478e0',
  target: '#cfe3ff', red: '#ff4d6d', paper: '#fffdf4', ok: '#3aa76d',
};

export function mountBoard(host, board, onChange = () => {}) {
  host.textContent = '';
  host.className = `mboard mboard-${board.type}`;   // mb-* 는 판 안의 요소 이름이라 겹치지 않게
  const state = {};
  let locked = false;
  const changed = () => onChange(boardValue(board, state));
  const tools = document.createElement('div');
  tools.className = 'mb-tools';
  let svg;

  switch (board.type) {
    /* ---------- 조각 돌리기 ---------- */
    case 'rotate': {
      state.turns = 0;
      svg = S('svg', { viewBox: '0 0 480 220' });
      const U = 34;
      const drawPiece = (cells, ox, oy, color, stroke) => {
        const g = S('g', {}, svg);
        const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
        const x0 = ox - (w * U) / 2, y0 = oy - (h * U) / 2;
        for (const [x, y] of cells) {
          S('rect', { x: x0 + x * U, y: y0 + y * U, width: U - 2, height: U - 2, rx: 5, fill: color, stroke, 'stroke-width': 2 }, g);
        }
        return g;
      };
      S('text', { x: 120, y: 22, 'text-anchor': 'middle', class: 'mb-cap' }, svg).textContent = tr('돌릴 조각', 'Your piece');
      S('text', { x: 360, y: 22, 'text-anchor': 'middle', class: 'mb-cap' }, svg).textContent = tr('이 모양으로!', 'Make this!');
      S('line', { x1: 240, y1: 30, x2: 240, y2: 205, stroke: C.faint, 'stroke-dasharray': '6 6' }, svg);
      drawPiece(rotateCells(board.cells, board.target), 360, 120, C.target, C.blue);
      /* 왼쪽 조각은 정규화한 모양을 그려 두고 그룹째 돌린다 — 돌아가는 게 눈에 보여야 "회전"이 된다 */
      const piece = drawPiece(rotateCells(board.cells, 0), 120, 120, C.fill, C.fillOn);
      piece.classList.add('mb-spin');
      const deg = document.createElement('span');
      deg.className = 'mb-readout';
      const spin = (d) => {
        if (locked) return;
        state.turns += d;
        piece.style.transform = `rotate(${state.turns * 90}deg)`;
        const cw = ((state.turns % 4) + 4) % 4;
        deg.textContent = board.showDeg ? tr(`시계 방향으로 ${cw * 90}° 돌렸어요`, `Turned ${cw * 90}° clockwise`) : '';
        changed();
      };
      btn('↺', tr('시계 반대 방향으로 90°', '90° counterclockwise'), tools, () => spin(-1));
      btn('↻', tr('시계 방향으로 90°', '90° clockwise'), tools, () => spin(1));
      tools.append(deg);
      break;
    }

    /* ---------- 분수만큼 색칠하기 ---------- */
    case 'parts': {
      state.on = [];
      const P = board.parts;
      const shapes = [];
      if (board.shape === 'circle') {
        svg = S('svg', { viewBox: '0 0 480 230' });
        const cx = 240, cy = 115, r = 105;
        for (let i = 0; i < P; i++) {
          const a0 = (i / P) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / P) * Math.PI * 2 - Math.PI / 2;
          const big = a1 - a0 > Math.PI ? 1 : 0;
          shapes.push(S('path', {
            d: `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${big} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`,
          }, svg));
        }
      } else if (board.shape === 'grid') {
        const cols = board.cols || 4, rows = P / cols, U = Math.min(52, Math.floor(400 / Math.max(cols, rows)));
        svg = S('svg', { viewBox: `0 0 480 ${rows * U + 20}` });
        const x0 = 240 - (cols * U) / 2;
        for (let i = 0; i < P; i++) {
          shapes.push(S('rect', { x: x0 + (i % cols) * U, y: 10 + Math.floor(i / cols) * U, width: U, height: U }, svg));
        }
      } else {
        svg = S('svg', { viewBox: '0 0 480 120' });
        const U = 440 / P;
        for (let i = 0; i < P; i++) shapes.push(S('rect', { x: 20 + i * U, y: 25, width: U, height: 70 }, svg));
      }
      shapes.forEach((sh, i) => {
        sh.setAttribute('class', 'mb-part');
        sh.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          if (locked) return;
          const k = state.on.indexOf(i);
          if (k >= 0) state.on.splice(k, 1); else state.on.push(i);
          sh.classList.toggle('on', k < 0);
          changed();
        });
      });
      btn(tr('↩ 모두 지우기', '↩ Clear all'), '', tools, () => {
        if (locked) return;
        state.on = [];
        shapes.forEach(sh => sh.classList.remove('on'));
        changed();
      });
      break;
    }

    /* ---------- 자로 재기 ---------- */
    case 'ruler': {
      /* 1mm = 3 단위. 자는 15cm. 막대는 자의 0과 어긋난 자리에 놓인다 — 자를 끌어 맞추는 게 문제의 절반이다 */
      const MM = 3;
      svg = S('svg', { viewBox: '0 0 480 170' });
      /* 막대는 판 안에 들어와야 한다 — 남는 자리 안에서 offset 비율만큼 민다 (12cm 막대면 거의 왼쪽 끝) */
      const room = Math.max(0, 452 - board.len * MM);
      const barX = 14 + Math.round(room * ((board.offset % 100) / 100));
      S('rect', { x: barX, y: 28, width: board.len * MM, height: 26, rx: 6, fill: C.fill, stroke: C.fillOn, 'stroke-width': 2 }, svg);
      const ruler = S('g', { class: 'mb-ruler' }, svg);
      const RW = 150 * MM + 20;
      S('rect', { x: 0, y: 0, width: RW, height: 70, rx: 6, fill: '#fff6c9', stroke: '#c9a227', 'stroke-width': 2 }, ruler);
      for (let mm = 0; mm <= 150; mm++) {
        const x = 10 + mm * MM, cm = mm % 10 === 0, half = mm % 5 === 0;
        S('line', { x1: x, y1: 0, x2: x, y2: cm ? 26 : half ? 18 : 11, stroke: C.ink, 'stroke-width': cm ? 1.6 : 1 }, ruler);
        if (cm) S('text', { x, y: 44, 'text-anchor': 'middle', class: 'mb-tick' }, ruler).textContent = String(mm / 10);
      }
      S('text', { x: RW - 14, y: 62, 'text-anchor': 'end', class: 'mb-unit' }, ruler).textContent = 'cm';
      let rx = 70, drag = null;
      const place = () => ruler.setAttribute('transform', `translate(${rx},70)`);
      place();
      ruler.addEventListener('pointerdown', (ev) => {
        if (locked) return;
        ev.preventDefault();
        ruler.setPointerCapture(ev.pointerId);
        drag = { from: toSvg(svg, ev).x, rx };
      });
      ruler.addEventListener('pointermove', (ev) => {
        if (!drag) return;
        rx = Math.max(-RW + 60, Math.min(420, drag.rx + toSvg(svg, ev).x - drag.from));
        place();
      });
      const end = () => { drag = null; };
      ruler.addEventListener('pointerup', end);
      ruler.addEventListener('pointercancel', end);
      const tip = document.createElement('span');
      tip.className = 'mb-readout';
      tip.textContent = tr('노란 자를 좌우로 끌 수 있어요 · 답은 아래 칸에!', 'Drag the yellow ruler left and right · type the answer below!');
      tools.append(tip);
      break;
    }

    /* ---------- 각도기로 각 그리기 ---------- */
    case 'angle': {
      svg = S('svg', { viewBox: '0 0 480 250' });
      const cx = 240, cy = 228, R = 200;
      const P = (deg, r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
      /* 각도기: 반원 + 1°…5°…10° 눈금, 안쪽 숫자는 오른쪽 0 → 왼쪽 180 (각을 오른쪽 변에서 재므로) */
      S('path', { d: `M${cx - R},${cy} A${R},${R} 0 0 1 ${cx + R},${cy} Z`, fill: '#eef6ff', stroke: '#9cc3f0', 'stroke-width': 2 }, svg);
      for (let d = 0; d <= 180; d += 5) {
        const long = d % 10 === 0;
        const [x1, y1] = P(d, R), [x2, y2] = P(d, R - (long ? 16 : 9));
        S('line', { x1, y1, x2, y2, stroke: C.ink, 'stroke-width': long ? 1.5 : 1 }, svg);
        if (d % 30 === 0 || (long && board.snap === 5)) {
          const [tx, ty] = P(d, R - 30);
          S('text', { x: tx, y: ty + 5, 'text-anchor': 'middle', class: d % 30 === 0 ? 'mb-tick' : 'mb-tick sm' }, svg).textContent = String(d);
        }
      }
      S('line', { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: C.faint }, svg);
      /* 고정된 변(0°) · 움직이는 변 · 사이의 호 */
      S('line', { x1: cx, y1: cy, x2: cx + R - 4, y2: cy, stroke: C.blue, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
      const arc = S('path', { fill: 'rgba(255,138,61,0.22)', stroke: C.fillOn, 'stroke-width': 2 }, svg);
      const ray = S('line', { x1: cx, y1: cy, stroke: C.red, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
      const knob = S('circle', { r: 14, fill: C.red, stroke: '#fff', 'stroke-width': 3, class: 'mb-knob' }, svg);
      S('circle', { cx, cy, r: 6, fill: C.ink }, svg);
      /* 시작 각은 정답에서 멀리 — 0°와 180°는 "각"이 아니라서 피한다 */
      let start;
      do { start = Math.round((15 + Math.random() * 150) / board.snap) * board.snap; } while (Math.abs(start - board.target) < 30);
      const set = (deg) => {
        state.deg = Math.max(board.snap, Math.min(180 - board.snap, Math.round(deg / board.snap) * board.snap));
        const [x2, y2] = P(state.deg, R - 22), [kx, ky] = P(state.deg, R - 22);
        ray.setAttribute('x2', x2); ray.setAttribute('y2', y2);
        knob.setAttribute('cx', kx); knob.setAttribute('cy', ky);
        const [ax, ay] = P(state.deg, 46);
        arc.setAttribute('d', `M${cx},${cy} L${cx + 46},${cy} A46,46 0 0 0 ${ax},${ay} Z`);
        changed();
      };
      set(start);
      let drag = false;
      const move = (ev) => {
        const p = toSvg(svg, ev);
        let deg = (Math.atan2(cy - p.y, p.x - cx) * 180) / Math.PI;
        if (deg < 0) deg = p.x < cx ? 180 : 0;          // 아래로 끌면 가까운 끝에 붙인다
        set(deg);
      };
      svg.addEventListener('pointerdown', (ev) => {
        if (locked) return;
        ev.preventDefault();
        svg.setPointerCapture(ev.pointerId);
        drag = true;
        move(ev);
      });
      svg.addEventListener('pointermove', (ev) => { if (drag) move(ev); });
      svg.addEventListener('pointerup', () => { drag = false; });
      svg.addEventListener('pointercancel', () => { drag = false; });
      break;
    }

    /* ---------- 대각선 긋기 ---------- */
    case 'diag': {
      state.lines = [];
      svg = S('svg', { viewBox: '0 0 480 250' });
      const n = board.n, cx = 240, cy = 125, R = 108;
      const V = Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
        return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      });
      S('polygon', { points: V.map(p => p.join(',')).join(' '), fill: '#f2f7ff', stroke: C.ink, 'stroke-width': 3 }, svg);
      const lineLayer = S('g', {}, svg);
      const dots = V.map(([x, y], i) => {
        const d = S('circle', { cx: x, cy: y, r: 13, class: 'mb-vert' }, svg);
        d.addEventListener('pointerdown', (ev) => { ev.preventDefault(); tap(i); });
        return d;
      });
      let sel = -1;
      const draw = () => {
        lineLayer.textContent = '';
        for (const k of state.lines) {
          const [a, b] = k.split('-').map(Number);
          S('line', { x1: V[a][0], y1: V[a][1], x2: V[b][0], y2: V[b][1], stroke: C.fillOn, 'stroke-width': 4, 'stroke-linecap': 'round' }, lineLayer);
        }
        dots.forEach((d, i) => d.classList.toggle('sel', i === sel));
      };
      const tap = (i) => {
        if (locked) return;
        if (sel < 0 || sel === i) { sel = sel === i ? -1 : i; draw(); return; }
        const a = Math.min(sel, i), b = Math.max(sel, i), gap = b - a;
        if (gap === 1 || gap === n - 1) {
          /* 이웃한 꼭짓점 = 변. 대각선이 아니라는 걸 조용히 알려 준다 (빨간 테두리 잠깐) */
          dots[i].classList.add('nope');
          setTimeout(() => dots[i].classList.remove('nope'), 500);
          sel = i;
        } else {
          const k = `${a}-${b}`;
          const at = state.lines.indexOf(k);
          if (at >= 0) state.lines.splice(at, 1); else state.lines.push(k);
          sel = -1;
          changed();
        }
        draw();
      };
      btn(tr('↩ 하나 지우기', '↩ Undo'), '', tools, () => { if (locked) return; state.lines.pop(); sel = -1; draw(); changed(); });
      const tip = document.createElement('span');
      tip.className = 'mb-readout';
      tip.textContent = tr('같은 선을 한 번 더 그으면 지워져요', 'Draw the same line again to erase it');
      tools.append(tip);
      break;
    }

    /* ---------- 모눈에 직사각형 그리기 ---------- */
    case 'rect': {
      const U = 40, cols = board.cols, rows = board.rows;
      svg = S('svg', { viewBox: `0 0 ${cols * U + 40} ${rows * U + 40}` });
      const ox = 20, oy = 20;
      for (let x = 0; x <= cols; x++) S('line', { x1: ox + x * U, y1: oy, x2: ox + x * U, y2: oy + rows * U, stroke: C.faint }, svg);
      for (let y = 0; y <= rows; y++) S('line', { x1: ox, y1: oy + y * U, x2: ox + cols * U, y2: oy + y * U, stroke: C.faint }, svg);
      const rect = S('rect', { fill: 'rgba(58,167,109,0.28)', stroke: C.ok, 'stroke-width': 4, rx: 2, visibility: 'hidden' }, svg);
      const lw = S('text', { 'text-anchor': 'middle', class: 'mb-dim' }, svg);
      const lh = S('text', { 'text-anchor': 'start', class: 'mb-dim' }, svg);
      for (let x = 0; x <= cols; x++) for (let y = 0; y <= rows; y++) S('circle', { cx: ox + x * U, cy: oy + y * U, r: 4, fill: C.ink }, svg);
      const snap = (p) => [Math.max(0, Math.min(cols, Math.round((p.x - ox) / U))), Math.max(0, Math.min(rows, Math.round((p.y - oy) / U)))];
      let a = null;
      const show = (b) => {
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), h = Math.abs(a[1] - b[1]);
        state.w = w; state.h = h;
        const vis = w > 0 && h > 0;
        rect.setAttribute('visibility', vis ? 'visible' : 'hidden');
        rect.setAttribute('x', ox + x * U); rect.setAttribute('y', oy + y * U);
        rect.setAttribute('width', w * U); rect.setAttribute('height', h * U);
        /* 가로·세로 칸 수는 적어 준다 — 문제는 "넓이/둘레가 되게 하는 가로·세로"를 찾는 것이지 칸 세기가 아니다 */
        lw.textContent = vis ? tr(`가로 ${w}`, `width ${w}`) : ''; lh.textContent = vis ? tr(`세로 ${h}`, `height ${h}`) : '';
        lw.setAttribute('x', ox + (x + w / 2) * U); lw.setAttribute('y', oy + y * U - 4);
        lh.setAttribute('x', ox + (x + w) * U + 4); lh.setAttribute('y', oy + (y + h / 2) * U + 5);
        changed();
      };
      svg.addEventListener('pointerdown', (ev) => {
        if (locked) return;
        ev.preventDefault();
        svg.setPointerCapture(ev.pointerId);
        a = snap(toSvg(svg, ev));
        show(a);
      });
      svg.addEventListener('pointermove', (ev) => { if (a && ev.buttons) show(snap(toSvg(svg, ev))); });
      svg.addEventListener('pointerup', (ev) => { if (a) show(snap(toSvg(svg, ev))); a = a && null; });
      const tip = document.createElement('span');
      tip.className = 'mb-readout';
      tip.textContent = tr('한 점을 누른 채 반대쪽 점까지 끌어요 (다시 끌면 새로 그려요)', 'Press a dot and drag to the opposite corner (drag again to redraw)');
      tools.append(tip);
      break;
    }

    /* ---------- 선을 그어 똑같이 나누기 ---------- */
    case 'cut': {
      state.v = []; state.h = [];
      const U = Math.min(52, Math.floor(400 / board.w));
      const W = board.w * U, H = board.h * U, ox = 240 - W / 2, oy = 14;
      svg = S('svg', { viewBox: `0 0 480 ${H + 28}` });
      S('rect', { x: ox, y: oy, width: W, height: H, fill: '#fff1d6', stroke: C.ink, 'stroke-width': 3 }, svg);
      const mk = (axis, k) => {
        const vtc = axis === 'v';
        const pos = vtc ? { x1: ox + k * U, y1: oy, x2: ox + k * U, y2: oy + H } : { x1: ox, y1: oy + k * U, x2: ox + W, y2: oy + k * U };
        const vis = S('line', { ...pos, class: 'mb-cut' }, svg);
        const hit = S('line', { ...pos, stroke: 'transparent', 'stroke-width': 22, class: 'mb-hit' }, svg);
        hit.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          if (locked) return;
          const list = state[axis], i = list.indexOf(k);
          if (i >= 0) list.splice(i, 1); else list.push(k);
          vis.classList.toggle('on', i < 0);
          changed();
        });
      };
      for (let k = 1; k < board.w; k++) mk('v', k);
      for (let k = 1; k < board.h; k++) mk('h', k);
      const tip = document.createElement('span');
      tip.className = 'mb-readout';
      tip.textContent = tr('점선을 누르면 자르는 선이 돼요 · 한 번 더 누르면 지워져요', 'Tap a dotted line to cut · tap again to undo');
      tools.append(tip);
      break;
    }
    default:
      return { value: () => null, lock() {}, destroy() { host.textContent = ''; } };
  }

  host.append(svg);
  if (tools.childNodes.length) host.append(tools);
  return {
    value: () => boardValue(board, state),
    lock() { locked = true; host.classList.add('locked'); tools.querySelectorAll('button').forEach(b => { b.disabled = true; }); },
    destroy() { locked = true; host.textContent = ''; host.className = 'mboard hidden'; },
  };
}
