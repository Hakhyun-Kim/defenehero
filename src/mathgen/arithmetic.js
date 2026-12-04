/* =====================================================
 * 수학 문제 생성기 (1학년 ~ 6학년) × 난이도 6단계
 * gen(grade, lv) -> { text, answer, hint, label, sec, lv, grade, type }
 *
 * 학년 = "무엇을 묻는가"(교과 범위), 난이도(lv) = "얼마나 조이는가".
 * lv은 조합 난이도에서 온다 — 강한 용사를 만들수록 문제가 어려워진다.
 *
 * ▸ 난이도가 실제로 오르게 만드는 두 장치
 *   ① 하한선(choose) — lv보다 두 칸 이상 쉬운 유형은 후보에서 **뺀다**.
 *      예전에는 가중치만 낮춰서, 신화 관문(lv5)에서도 두 자리 덧셈이 13% 나왔다.
 *      "⭐⭐⭐⭐⭐ 극한"이라고 써 놓고 23 + 47을 내면 연출이 거짓말이 된다.
 *   ② over(make) — 유형이 해금된 직후(0)부터 한 칸 위(1)까지 수의 크기가 자란다.
 *      예전에는 make가 lv을 거의 안 봐서, 같은 유형이면 lv1과 lv5가 똑같았다.
 *
 * ▸ lv 6 = 도전 카드 전용. 유형은 5단계와 같지만 수가 가장 크다.
 *
 * ▸ sec  : 이 유형 하나를 푸는 데 필요한 시간(초)의 기준값.
 *   제한 시간은 관문 등급이 아니라 **유형**이 정한다 — 노동량이 유형마다 다르다.
 * ▸ label: 카드에 적히는 이름. 아이가 무엇을 고르는지 알고 골라야 선택이 선택이 된다.
 * ▸ hint : 풀이 전략 + 정답 첫 숫자. 사면 골드가 나가고 환급이 사라진다.
 * ===================================================== */
const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[ri(0, arr.length - 1)];
/* 소수 계산은 반드시 정수로 만든 뒤 나눈다 — 0.1+0.2 문제를 원천 차단 */
const r2 = (v) => Math.round(v * 100) / 100;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;

/* over(0~1)만큼 lo → hi 사이를 미끄러진다. 유형마다 "쉬운 끝"과 "어려운 끝"만 적으면 된다 */
const at = (over, lo, hi) => Math.round(lo + (hi - lo) * over);

const firstDigit = (ans) => String(Math.abs(ans)).replace('.', '')[0];
const digitHint = (ans) => {
  const s = String(Math.abs(ans));
  /* 한 자리 정답에 "맨 앞 숫자는 7!"을 주면 그게 곧 정답이다 — 1·2학년 문제는
   * 대부분 한 자리라서, 실마리를 사는 순간 문제가 끝나 버렸다. 크기만 알려 준다. */
  if (/^\d$/.test(s)) return ans < 5 ? tr('정답은 5보다 작은 수예요!', 'The answer is less than 5!') : tr('정답은 5이거나 5보다 큰 수예요!', 'The answer is 5 or more!');
  return s.includes('.')
    ? tr(`정답에 소수점이 있어요. 맨 앞 숫자는 ${firstDigit(ans)}!`, `The answer has a decimal point. Its first digit is ${firstDigit(ans)}!`)
    : tr(`정답은 ${s.length}자리 수예요. 맨 앞 숫자는 ${firstDigit(ans)}!`, `The answer has ${s.length} digits. The first one is ${firstDigit(ans)}!`);
};
/* 정답 실마리 — 힌트의 **둘째 단계**로만 나간다 (src/math.js가 떼어 낸다).
 * 전략과 한 덩어리로 주면 "어떻게 푸는지"만 알고 싶은데 답까지 알게 돼서,
 * 힌트를 사는 순간 문제가 끝나 버린다. 두 단계로 쪼개면 "조금만 도와줘"가 가능해진다. */
import { tr, addTerms } from '../i18n.js';
export const answerHint = (ans) => digitHint(ans);

/* ---------- 게임 테마 문장형 문제 ---------- */
function wordWrap(op, a, b, ans) {
  const tmpl = {
    add: [
      tr(`용사가 골드를 ${a}개, 보석을 ${b}개 모았어요.\n모두 몇 개일까요?`, `A hero collected ${a} gold coins and ${b} gems.\nHow many in all?`),
      tr(`성 안에 병사가 ${a}명 있는데 ${b}명이 더 왔어요.\n모두 몇 명일까요?`, `There are ${a} soldiers in the castle, and ${b} more arrive.\nHow many soldiers in all?`),
    ],
    sub: [
      tr(`몬스터 ${a}마리 중에서 ${b}마리를 물리쳤어요.\n몇 마리가 남았을까요?`, `Out of ${a} monsters, ${b} were defeated.\nHow many are left?`),
      tr(`골드가 ${a}개 있었는데 ${b}개를 썼어요.\n몇 개가 남았을까요?`, `You had ${a} gold and spent ${b}.\nHow much is left?`),
    ],
    mul: [
      tr(`화살통 하나에 화살이 ${b}발씩 들어 있어요.\n화살통 ${a}개에는 화살이 모두 몇 발일까요?`, `Each quiver holds ${b} arrows.\nHow many arrows are in ${a} quivers?`),
      tr(`용사 한 명이 몬스터를 ${b}마리씩 물리쳤어요.\n용사 ${a}명은 모두 몇 마리를 물리쳤을까요?`, `Each hero defeated ${b} monsters.\nHow many did ${a} heroes defeat in all?`),
    ],
    div: [
      tr(`골드 ${a}개를 용사 ${b}명이 똑같이 나누어 가져요.\n한 명이 몇 개씩 가질까요?`, `${b} heroes share ${a} gold equally.\nHow much does each hero get?`),
      tr(`물약 ${a}개를 상자 ${b}개에 똑같이 나누어 담아요.\n상자 하나에 몇 개씩 담을까요?`, `${a} potions are packed equally into ${b} boxes.\nHow many go in each box?`),
    ],
  };
  const opHint = {
    add: tr(`덧셈 문제예요: ${a} + ${b}. `, `It's addition: ${a} + ${b}. `),
    sub: tr(`뺄셈 문제예요: ${a} − ${b}. `, `It's subtraction: ${a} − ${b}. `),
    mul: tr(`곱셈 문제예요: ${a} × ${b}. `, `It's multiplication: ${a} × ${b}. `),
    div: tr(`나눗셈 문제예요: ${a} ÷ ${b}. `, `It's division: ${a} ÷ ${b}. `),
  };
  return { text: pick(tmpl[op]), answer: ans, hint: opHint[op] + digitHint(ans) };
}

function maybeWord(op, a, b, ans, plain, plainHint) {
  if (Math.random() < 0.35) return wordWrap(op, a, b, ans);
  return { text: plain, answer: ans, hint: plainHint };
}

/* ---------- 세로셈 칸 ----------
 * 자리를 맞춰 쓰지 않으면 받아올림에서 틀린다. 문제집의 계산 칸이 하는 일이
 * 딱 그것이라, 화면에도 같은 걸 띄워 준다(ui.js가 그린다).
 * 여기서는 "어떤 두 수를 어떤 연산으로 세로로 쓰면 되는가"만 실어 보낸다 —
 * 문장제로 포장돼도 계산은 같으므로 문장형/식형 모두에 붙는다. */
const vert = (p, op, a, b) => { p.vert = { op, a, b }; return p; };
/* 항이 셋 이상인 덧셈·뺄셈은 **한 판에 모아서** 세로로 쓴다.
 * 345 + 128 − 96 을 두 번에 나눠 쓰면 중간값을 옮겨 적다가 틀린다 —
 * 종이에서도 이런 건 한 번에 세워 놓고 위에서 아래로 훑는다.
 * terms: [{v: 345}, {v: 128, op: '+'}, {v: 96, op: '−'}] */
const vertN = (p, terms, value) => {
  /* value: 칸이 실제로 만들어 내는 값. 보통은 정답과 같지만, 평균처럼 칸이
   * "첫 단계(합)"만 담당하는 경우가 있어 그때는 그 중간값을 적어 둔다.
   * (math-check.mjs가 이 값으로 칸과 문제가 어긋나지 않는지 검산한다) */
  p.vert = value == null ? { terms } : { terms, value };
  return p;
};

/* =====================================================
 * 문제 유형 표
 *   min   : 이 난이도부터 등장 (= 난이도가 오르면 새 유형이 "해금"된다)
 *   sec   : 이 유형의 기준 제한 시간(초)
 *   label : 카드에 적히는 이름
 *   make(over) : 실제 문제 생성. over 0 = 해금 직후, 1 = 한 칸 위 난이도
 * ===================================================== */

/* ---------- 1학년: 9까지의 수 · 가르기와 모으기 · 받아올림 덧셈 · 100까지의 수 ----------
 * 1학년은 아직 세로셈을 배우지 않는다 — 칸을 띄우지 않는다(손가락·연결 큐브로 세는 학년).
 * 문장제는 그대로 쓴다: 숫자 몇 개로 끝나는 "골드 3개, 보석 4개"는 1학년도 읽는다. */
const G1 = [
  {
    id: 'add9', min: 1, sec: 12, label: '한 자리 덧셈', make: (o) => {
      const a = ri(1, at(o, 5, 7)), b = ri(1, at(o, 9, 10) - a);
      return maybeWord('add', a, b, a + b, `${a} + ${b} = ?`,
        tr(`${a}에서 ${b}만큼 이어서 세어 봐요. ${digitHint(a + b)}`, `Start at ${a} and count on ${b} more. ${digitHint(a + b)}`));
    },
  },
  {
    id: 'sub9', min: 1, sec: 12, label: '한 자리 뺄셈', make: (o) => {
      const a = ri(3, at(o, 9, 10)), b = ri(1, a - 1);
      return maybeWord('sub', a, b, a - b, `${a} − ${b} = ?`,
        tr(`${a}개에서 ${b}개를 지우면 몇 개가 남을까요? ${digitHint(a - b)}`, `Cross out ${b} of ${a} — how many are left? ${digitHint(a - b)}`));
    },
  },
  {
    id: 'split', min: 1, sec: 14, label: '가르기와 모으기', make: (o) => {
      const n = ri(4, at(o, 9, 10)), a = ri(1, n - 1);
      if (Math.random() < 0.5) {
        return {
          text: tr(`${n}은(는) ${a}와(과) ⬜ (으)로 가를 수 있어요.\n⬜ 에 들어갈 수는?`, `${n} can be split into ${a} and ⬜.\nWhat goes in ⬜?`), answer: n - a,
          hint: tr(`${n}개 중에서 ${a}개를 떼어 내면 남는 만큼이에요.`, `It's what is left when you take ${a} away from ${n}.`),
        };
      }
      return {
        text: tr(`${a}와(과) ⬜ 를 모으면 ${n}이(가) 돼요.\n⬜ 에 들어갈 수는?`, `${a} and ⬜ together make ${n}.\nWhat goes in ⬜?`), answer: n - a,
        hint: tr(`${a}에서 ${n}까지 몇 칸을 더 가야 할까요?`, `How many more steps from ${a} to ${n}?`),
      };
    },
  },
  {
    id: 'make10', min: 2, sec: 14, label: '10 만들기', make: (o) => {
      const a = ri(1, 9);
      if (o > 0.5 && Math.random() < 0.5) {
        const c = ri(1, 8);
        return {
          text: tr(`${a} + ⬜ + ${c} 에서 앞의 두 수로 10을 만들어요.\n⬜ 에 들어갈 수는?`, `In ${a} + ⬜ + ${c}, the first two numbers make 10.\nWhat goes in ⬜?`), answer: 10 - a,
          hint: tr(`${a}와(과) 모아서 10이 되는 수를 찾아요.`, `Find the number that makes 10 with ${a}.`),
        };
      }
      return {
        text: tr(`${a} + ⬜ = 10\n⬜ 에 들어갈 수는?`, `${a} + ⬜ = 10\nWhat goes in ⬜?`), answer: 10 - a,
        hint: tr(`손가락 10개 중에서 ${a}개를 접으면 몇 개가 펴져 있을까요?`, `Fold down ${a} of your 10 fingers — how many are still up?`),
      };
    },
  },
  {
    id: 'tens', min: 2, sec: 14, label: '묶음과 낱개', make: (o) => {
      const t = ri(1, at(o, 5, 9)), u = ri(0, 9);
      if (Math.random() < 0.5) {
        return {
          text: tr(`10개씩 묶음 ${t}개와 낱개 ${u}개는 모두 몇 개일까요?`, `${t} tens and ${u} ones — how many in all?`), answer: t * 10 + u,
          hint: tr(`10개씩 묶음 ${t}개는 ${t * 10}이에요. 거기에 낱개를 붙여요.`, `${t} tens is ${t * 10}. Then add the ones.`),
        };
      }
      const n = t * 10 + u;
      return {
        text: tr(`${n}은(는) 10개씩 묶음 ⬜ 개와 낱개 ${u}개예요.\n⬜ 에 들어갈 수는?`, `${n} is ⬜ tens and ${u} ones.\nWhat goes in ⬜?`), answer: t,
        hint: tr(`두 자리 수의 앞 숫자가 10개씩 묶음의 수예요.`, `In a two-digit number, the first digit is the number of tens.`),
      };
    },
  },
  {
    id: 'add3n', min: 3, sec: 18, label: '세 수의 덧셈', make: (o) => {
      const a = ri(1, at(o, 5, 7)), b = ri(1, at(o, 5, 7)), c = ri(1, at(o, 5, 8));
      return {
        text: `${a} + ${b} + ${c} = ?`, answer: a + b + c,
        hint: tr(`앞의 두 수부터! ${a} + ${b} = ${a + b}, 거기에 ${c}를 더해요.`, `First two numbers first! ${a} + ${b} = ${a + b}, then add ${c}.`),
      };
    },
  },
  {
    id: 'addCarry1', min: 3, sec: 18, label: '받아올림 있는 덧셈', make: (o) => {
      /* (몇) + (몇) = (십몇) — 1학년 2학기 핵심. 10을 만들고 남은 걸 붙인다 */
      let a, b;
      do { a = ri(at(o, 5, 3), 9); b = ri(at(o, 5, 3), 9); } while (a + b <= 10);
      return maybeWord('add', a, b, a + b, `${a} + ${b} = ?`,
        tr(`${a}에 ${10 - a}을(를) 더하면 10! 남은 ${b - (10 - a)}을(를) 더 붙여요.`, `${a} plus ${10 - a} makes 10! Then add the remaining ${b - (10 - a)}.`));
    },
  },
  {
    id: 'subBorrow1', min: 4, sec: 20, label: '받아내림 있는 뺄셈', make: (o) => {
      /* (십몇) − (몇) — 낱개끼리 못 빼는 것만 낸다 */
      let a, b;
      do { a = ri(11, at(o, 15, 18)); b = ri(2, 9); } while (a % 10 >= b || a - b < 1);
      return maybeWord('sub', a, b, a - b, `${a} − ${b} = ?`,
        tr(`${a}에서 먼저 ${a - 10}을(를) 빼서 10을 만들고, 남은 ${b - (a - 10)}을(를) 더 빼요.`, `First take ${a - 10} from ${a} to reach 10, then take away the remaining ${b - (a - 10)}.`));
    },
  },
  {
    id: 'add21', min: 4, sec: 20, label: '두 자리 + 한 자리', make: (o) => {
      /* 1학년 범위는 받아올림이 없는 덧셈까지 — 낱개끼리 더해서 10이 안 넘게 */
      const t = ri(1, at(o, 5, 8)), u = ri(0, 7), b = ri(1, 9 - u);
      const a = t * 10 + u;
      if (o > 0.5 && Math.random() < 0.5) {
        const c = ri(1, 9 - t) * 10;
        return maybeWord('add', a, c, a + c, `${a} + ${c} = ?`,
          tr(`10개씩 묶음끼리 더해요. 낱개 ${u}은(는) 그대로! ${digitHint(a + c)}`, `Add the tens together. The ${u} ones stay as they are! ${digitHint(a + c)}`));
      }
      return maybeWord('add', a, b, a + b, `${a} + ${b} = ?`,
        tr(`낱개끼리 더해요: ${u} + ${b}. 10개씩 묶음 ${t}개는 그대로! ${digitHint(a + b)}`, `Add the ones: ${u} + ${b}. The ${t} tens stay as they are! ${digitHint(a + b)}`));
    },
  },
  {
    id: 'sub22n', min: 5, sec: 22, label: '두 자리 뺄셈 (받아내림 없이)', make: (o) => {
      const t1 = ri(3, 9), u1 = ri(2, 9), t2 = ri(1, t1 - 1), u2 = ri(0, u1);
      const a = t1 * 10 + u1, b = t2 * 10 + u2;
      return maybeWord('sub', a, b, a - b, `${a} − ${b} = ?`,
        tr(`10개씩 묶음끼리, 낱개끼리 따로 빼요. ${digitHint(a - b)}`, `Subtract tens from tens and ones from ones. ${digitHint(a - b)}`));
    },
  },
  {
    id: 'missing1', min: 5, sec: 20, label: '□ 안의 수', make: (o) => {
      const x = ri(2, 9), b = ri(2, 9);
      if (Math.random() < 0.5) {
        return {
          text: tr(`⬜ + ${b} = ${x + b}\n⬜ 에 들어갈 수는?`, `⬜ + ${b} = ${x + b}\nWhat goes in ⬜?`), answer: x,
          hint: tr(`${x + b}에서 ${b}을(를) 빼면 돼요.`, `Take ${b} away from ${x + b}.`),
        };
      }
      return {
        text: tr(`${x + b} − ⬜ = ${x}\n⬜ 에 들어갈 수는?`, `${x + b} − ⬜ = ${x}\nWhat goes in ⬜?`), answer: b,
        hint: tr(`${x}에서 ${x + b}까지 몇을 더 가야 할까요?`, `How much more to get from ${x} to ${x + b}?`),
      };
    },
  },
];

/* ---------- 2학년: 세·네 자리 수 / 받아올림 있는 두 자리 덧셈·뺄셈 / 곱셈구구 / 길이·시간 ---------- */
const G2 = [
  {
    id: 'add22c', min: 1, sec: 22, label: '두 자리 덧셈', make: (o) => {
      /* 2학년은 받아올림이 있는 두 자리 덧셈이 핵심 — 일의 자리 합이 10을 넘게 */
      let a, b;
      do { a = ri(14, at(o, 58, 89)); b = ri(12, at(o, 39, 89)); } while (a % 10 + b % 10 < 10 || (o < 0.5 && a + b > 99));
      return vert(maybeWord('add', a, b, a + b, `${a} + ${b} = ?`,
        tr(`일의 자리부터 더하고, 10이 넘으면 십의 자리로 1을 올려요! ${digitHint(a + b)}`, `Add the ones first; if they pass 10, carry 1 to the tens! ${digitHint(a + b)}`)), '+', a, b);
    },
  },
  {
    id: 'sub22b', min: 1, sec: 24, label: '두 자리 뺄셈', make: (o) => {
      let a, b;
      do { a = ri(31, at(o, 70, 98)); b = ri(12, a - 5); } while (a % 10 >= b % 10);
      return vert(maybeWord('sub', a, b, a - b, `${a} − ${b} = ?`,
        tr(`일의 자리끼리 뺄 수 없으면 십의 자리에서 10을 빌려와요! ${digitHint(a - b)}`, `If the ones can't be subtracted, borrow 10 from the tens! ${digitHint(a - b)}`)), '−', a, b);
    },
  },
  {
    id: 'place3', min: 1, sec: 16, label: '세 자리 수', make: (o) => {
      const h = ri(1, 9), t = ri(0, 9), u = ri(0, 9);
      if (Math.random() < 0.5) {
        return {
          text: tr(`100이 ${h}개, 10이 ${t}개, 1이 ${u}개인 수는?`, `What number has ${h} hundreds, ${t} tens and ${u} ones?`), answer: h * 100 + t * 10 + u,
          hint: tr(`백의 자리 ${h}, 십의 자리 ${t}, 일의 자리 ${u} 를 차례로 써요.`, `Write the hundreds ${h}, tens ${t}, and ones ${u} in order.`),
        };
      }
      /* "숫자 9는 얼마?"를 물을 때 같은 숫자가 두 번 나오면 어느 9인지 모른다 — 셋 다 다르게 */
      let tt, uu;
      do { tt = ri(1, 9); uu = ri(0, 9); } while (tt === h || uu === h || uu === tt);
      const n = h * 100 + tt * 10 + uu;
      return {
        text: tr(`${n}에서 숫자 ${tt}은(는) 얼마를 나타낼까요?`, `In ${n}, what value does the digit ${tt} stand for?`), answer: tt * 10,
        hint: tr(`${tt}은(는) 십의 자리에 있어요. 10이 몇 개인지 생각해요.`, `${tt} is in the tens place. Think how many tens that is.`),
      };
    },
  },
  {
    id: 'times', min: 2, sec: 12, label: '곱셈구구', make: (o) => {
      /* 교과서 순서: 2·5단 → 3·6단 → 4·8단 → 7·9단. 해금 직후엔 앞쪽 단만 */
      const b = pick(o < 0.5 ? [2, 5, 3, 6] : [4, 8, 7, 9, 6]), a = ri(2, 9);
      return maybeWord('mul', a, b, a * b, `${b} × ${a} = ?`,
        tr(`${b}단을 외워요: ${b}, ${b * 2}, ${b * 3}, … ${digitHint(a * b)}`, `Count by ${b}s: ${b}, ${b * 2}, ${b * 3}, … ${digitHint(a * b)}`));
    },
  },
  {
    id: 'times2', min: 2, sec: 16, label: '몇의 몇 배', make: (o) => {
      const b = ri(2, at(o, 5, 9)), a = ri(2, 9);
      return {
        text: tr(`${b}의 ${a}배는 얼마일까요?`, `What is ${a} times ${b}?`), answer: a * b,
        hint: tr(`${b}를 ${a}번 더한 것과 같아요: ${b} × ${a}`, `It's the same as adding ${b} ${a} times: ${b} × ${a}`),
      };
    },
  },
  {
    id: 'lenM', min: 3, sec: 20, label: '길이 (m와 cm)', make: (o) => {
      const m = ri(1, at(o, 3, 6)), cm = ri(5, 95);
      const r = Math.random();
      if (r < 0.4) {
        return {
          text: tr(`${m}m ${cm}cm 는 몇 cm 일까요?`, `How many cm is ${m} m ${cm} cm?`), answer: m * 100 + cm,
          hint: tr(`1m = 100cm 예요. ${m}m는 ${m * 100}cm!`, `1 m = 100 cm. So ${m} m is ${m * 100} cm!`),
        };
      }
      if (r < 0.7 || o < 0.5) {
        return {
          text: tr(`${m * 100 + cm}cm 는 ${m}m ⬜cm 예요.\n⬜ 에 들어갈 수는?`, `${m * 100 + cm} cm is ${m} m ⬜ cm.\nWhat goes in ⬜?`), answer: cm,
          hint: tr(`100cm = 1m 예요. ${m * 100}cm를 떼어 내면 남는 cm가 답이에요.`, `100 cm = 1 m. Take away ${m * 100} cm; the cm left over is the answer.`),
        };
      }
      const m2 = ri(1, 3), cm2 = ri(1, 99 - cm);
      return {
        text: tr(`${m}m ${cm}cm + ${m2}m ${cm2}cm 는 몇 cm 일까요?`, `How many cm is ${m} m ${cm} cm + ${m2} m ${cm2} cm?`), answer: (m + m2) * 100 + cm + cm2,
        hint: tr(`m는 m끼리, cm는 cm끼리 더한 뒤 cm로 바꿔요.`, `Add m to m and cm to cm, then change it all to cm.`),
      };
    },
  },
  {
    id: 'timeMin', min: 3, sec: 20, label: '시간 (시간과 분)', make: (o) => {
      const h = ri(1, at(o, 2, 3)), m = ri(1, 11) * 5;
      if (Math.random() < 0.5) {
        return {
          text: tr(`${h}시간 ${m}분은 몇 분일까요?`, `How many minutes is ${h} h ${m} min?`), answer: h * 60 + m,
          hint: tr(`1시간 = 60분 이에요. ${h}시간은 ${h * 60}분!`, `1 hour = 60 minutes. So ${h} h is ${h * 60} min!`),
        };
      }
      return {
        text: tr(`${h * 60 + m}분은 ${h}시간 ⬜분이에요.\n⬜ 에 들어갈 수는?`, `${h * 60 + m} min is ${h} h ⬜ min.\nWhat goes in ⬜?`), answer: m,
        hint: tr(`60분이 1시간이에요. ${h * 60}분을 떼어 내요.`, `60 minutes is 1 hour. Take away ${h * 60} min.`),
      };
    },
  },
  {
    id: 'triple2', min: 4, sec: 26, label: '세 수의 덧셈·뺄셈', make: (o) => {
      const a = ri(25, at(o, 55, 78)), b = ri(12, at(o, 38, 49)), c = ri(11, Math.min(a + b - 5, at(o, 40, 60)));
      return vertN({
        text: `${a} + ${b} − ${c} = ?`, answer: a + b - c,
        hint: tr(`앞에서부터! ${a} + ${b} = ${a + b}, 거기서 ${c}를 빼요.`, `Left to right! ${a} + ${b} = ${a + b}, then subtract ${c}.`),
      }, [{ v: a }, { v: b, op: '+' }, { v: c, op: '−' }]);
    },
  },
  {
    id: 'missingTimes', min: 4, sec: 16, label: '□ 안의 수 (곱셈구구)', make: (o) => {
      const b = ri(2, at(o, 6, 9)), x = ri(2, 9);
      return {
        text: tr(`⬜ × ${b} = ${b * x}\n⬜ 에 들어갈 수는?`, `⬜ × ${b} = ${b * x}\nWhat goes in ⬜?`), answer: x,
        hint: tr(`${b}단을 차례로 외우다가 ${b * x}이(가) 나오는 곳을 찾아요.`, `Count by ${b}s until you reach ${b * x}.`),
      };
    },
  },
  {
    id: 'place4', min: 5, sec: 18, label: '네 자리 수', make: (o) => {
      const th = ri(1, 9), h = ri(0, 9), t = ri(0, 9), u = ri(0, 9);
      if (Math.random() < 0.5) {
        return {
          text: tr(`1000이 ${th}개, 100이 ${h}개, 10이 ${t}개, 1이 ${u}개인 수는?`, `What number has ${th} thousands, ${h} hundreds, ${t} tens and ${u} ones?`), answer: th * 1000 + h * 100 + t * 10 + u,
          hint: tr(`천·백·십·일의 자리에 차례로 ${th}, ${h}, ${t}, ${u} 를 써요. 0도 빼먹지 말기!`, `Write ${th}, ${h}, ${t}, ${u} in the thousands, hundreds, tens and ones places. Don't skip the zeros!`),
        };
      }
      const hh = h || 4, n = th * 1000 + hh * 100 + t * 10 + u;
      return {
        text: tr(`${n}에서 백의 자리 숫자가 나타내는 값은?`, `In ${n}, what value does the hundreds digit stand for?`), answer: hh * 100,
        hint: tr(`앞에서 두 번째 숫자가 백의 자리예요. 100이 몇 개일까요?`, `The second digit from the left is the hundreds. How many hundreds is it?`),
      };
    },
  },
  {
    id: 'timesWord', min: 5, sec: 24, label: '곱셈구구 응용', make: (o) => {
      const b = ri(3, 9), a = ri(3, 9), c = ri(1, b - 1);
      return {
        text: tr(`물약을 한 상자에 ${b}개씩 ${a}상자 담고,\n낱개로 ${c}개가 더 있어요. 물약은 모두 몇 개일까요?`, `There are ${a} boxes with ${b} potions each,\nplus ${c} loose potions. How many potions in all?`), answer: a * b + c,
        hint: tr(`먼저 ${b} × ${a} = ${a * b}. 거기에 낱개 ${c}개를 더해요.`, `First ${b} × ${a} = ${a * b}. Then add the ${c} loose ones.`),
      };
    },
  },
];

/* ---------- 3학년: 세 자리 덧셈·뺄셈 / 곱셈 / 나눗셈 ---------- */
const G3 = [
  {
    id: 'add2', min: 1, sec: 22, label: '두 자리 덧셈', make: (o) => {
      const a = ri(23, at(o, 58, 89)), b = ri(14, at(o, 45, 89));
      return vert(maybeWord('add', a, b, a + b, `${a} + ${b} = ?`,
        tr(`일의 자리부터 더하고, 10이 넘으면 받아올림! ${digitHint(a + b)}`, `Add the ones first, and carry when they pass 10! ${digitHint(a + b)}`)), '+', a, b);
    },
  },
  {
    id: 'sub2', min: 1, sec: 24, label: '두 자리 뺄셈', make: (o) => {
      const a = ri(42, at(o, 72, 98)), b = ri(13, a - 11);
      return vert(maybeWord('sub', a, b, a - b, `${a} − ${b} = ?`,
        tr(`일의 자리부터 빼요. 모자라면 십의 자리에서 10을 빌려와요! ${digitHint(a - b)}`, `Subtract the ones first. If there aren't enough, borrow 10 from the tens! ${digitHint(a - b)}`)), '−', a, b);
    },
  },
  {
    id: 'div1', min: 1, sec: 18, label: '구구단 나눗셈', make: (o) => {
      const b = ri(2, at(o, 6, 9)), q = ri(3, at(o, 7, 9)), a = b * q;
      return maybeWord('div', a, b, q, `${a} ÷ ${b} = ?`,
        tr(`구구단 ${b}단을 떠올려요! ${b} × 몇 = ${a} 일까요?`, `Think of the ${b} times table! ${b} × what = ${a}?`));
    },
  },
  {
    id: 'add3', min: 2, sec: 30, label: '세 자리 덧셈', make: (o) => {
      const a = ri(123, at(o, 560, 867)), b = ri(102, 999 - a);
      return vert(maybeWord('add', a, b, a + b, `${a} + ${b} = ?`,
        tr(`일의 자리부터 차례대로 더해요. 받아올림 조심! ${digitHint(a + b)}`, `Add from the ones place up. Watch the carrying! ${digitHint(a + b)}`)), '+', a, b);
    },
  },
  {
    id: 'sub3', min: 2, sec: 32, label: '세 자리 뺄셈', make: (o) => {
      const a = ri(310, at(o, 700, 985)), b = ri(102, a - 105);
      return vert(maybeWord('sub', a, b, a - b, `${a} − ${b} = ?`,
        tr(`일의 자리부터 빼요. 모자라면 윗자리에서 10을 빌려와요! ${digitHint(a - b)}`, `Subtract from the ones place. If short, borrow 10 from the next place! ${digitHint(a - b)}`)), '−', a, b);
    },
  },
  {
    id: 'mul21', min: 2, sec: 30, label: '두 자리 × 한 자리', make: (o) => {
      const a = ri(12, at(o, 33, 89)), b = ri(3, at(o, 7, 9));
      return vert(maybeWord('mul', a, b, a * b, `${a} × ${b} = ?`,
        tr(`${a}를 ${Math.floor(a / 10) * 10} + ${a % 10}으로 나눠서 각각 ${b}를 곱한 뒤 더해요. ${digitHint(a * b)}`, `Split ${a} into ${Math.floor(a / 10) * 10} + ${a % 10}, multiply each by ${b}, then add. ${digitHint(a * b)}`)), '×', a, b);
    },
  },
  {
    id: 'divRem', min: 3, sec: 30, label: '나머지 구하기', make: (o) => {
      const b = ri(3, at(o, 7, 9)), q = ri(4, at(o, 7, 9)), r = ri(1, b - 1);
      const a = b * q + r;
      return {
        text: tr(`${a} ÷ ${b} 의 나머지는 얼마일까요?`, `What is the remainder of ${a} ÷ ${b}?`), answer: r,
        hint: tr(`${b}단에서 ${a}를 넘지 않는 가장 큰 수는 ${b * q}. 남는 만큼이 나머지예요.`, `The biggest multiple of ${b} not over ${a} is ${b * q}. What's left over is the remainder.`),
      };
    },
  },
  {
    id: 'triple', min: 4, sec: 38, label: '덧셈·뺄셈 섞기', make: (o) => {
      const a = ri(120, at(o, 320, 480)), b = ri(110, at(o, 260, 390)), c = ri(60, a);
      return vertN({
        text: `${a} + ${b} − ${c} = ?`, answer: a + b - c,
        hint: tr(`앞에서부터 차례대로! 먼저 ${a} + ${b} = ${a + b}, 거기서 ${c}를 빼요.`, `Left to right! First ${a} + ${b} = ${a + b}, then subtract ${c}.`),
      }, [{ v: a }, { v: b, op: '+' }, { v: c, op: '−' }]);
    },
  },
  {
    id: 'missing', min: 4, sec: 32, label: '□ 안의 수 (덧셈)', make: (o) => {
      const a = ri(125, at(o, 320, 480)), x = ri(115, at(o, 300, 460));
      /* 실제로 손으로 하는 계산은 "합 − 아는 수"다 — 칸도 그 모양으로 준다 */
      return vert({
        text: tr(`${a} + ⬜ = ${a + x}\n⬜ 에 들어갈 수는?`, `${a} + ⬜ = ${a + x}\nWhat goes in ⬜?`), answer: x,
        hint: tr(`덧셈의 반대는 뺄셈! ${a + x} − ${a} 를 계산해요. ${digitHint(x)}`, `Subtraction undoes addition! Work out ${a + x} − ${a}. ${digitHint(x)}`),
      }, '−', a + x, a);
    },
  },
  {
    id: 'mul31', min: 5, sec: 42, label: '세 자리 × 한 자리', make: (o) => {
      const a = ri(112, at(o, 320, 489)), b = ri(4, at(o, 7, 9));
      return {
        text: `${a} × ${b} = ?`, answer: a * b, vert: { op: '×', a, b },
        hint: tr(`일의 자리부터 곱하고 받아올림을 더해요. ${digitHint(a * b)}`, `Multiply from the ones place and add what you carry. ${digitHint(a * b)}`),
      };
    },
  },
  {
    id: 'missingMul', min: 5, sec: 34, label: '□ 안의 수 (곱셈)', make: (o) => {
      const b = ri(3, at(o, 6, 9)), x = ri(12, at(o, 28, 39));
      return {
        text: tr(`⬜ × ${b} = ${b * x}\n⬜ 에 들어갈 수는?`, `⬜ × ${b} = ${b * x}\nWhat goes in ⬜?`), answer: x,
        hint: tr(`곱셈의 반대는 나눗셈! ${b * x} ÷ ${b} 를 계산해요. ${digitHint(x)}`, `Division undoes multiplication! Work out ${b * x} ÷ ${b}. ${digitHint(x)}`),
      };
    },
  },
  /* --- 3학년 교과의 나머지 단원: 원 · 분수 · 소수 · 길이/시간/들이/무게 --- */
  {
    id: 'circleD', min: 2, sec: 14, label: '원의 지름과 반지름', make: (o) => {
      const r = ri(2, at(o, 9, 25));
      if (Math.random() < 0.5) {
        return { text: tr(`반지름이 ${r}cm 인 원의 지름은 몇 cm 일까요?`, `A circle has a radius of ${r} cm. What is its diameter in cm?`), answer: r * 2, hint: tr(`지름은 반지름의 2배예요.`, `The diameter is twice the radius.`) };
      }
      return { text: tr(`지름이 ${r * 2}cm 인 원의 반지름은 몇 cm 일까요?`, `A circle has a diameter of ${r * 2} cm. What is its radius in cm?`), answer: r, hint: tr(`반지름은 지름의 반이에요. ${r * 2} ÷ 2`, `The radius is half the diameter. ${r * 2} ÷ 2`) };
    },
  },
  {
    id: 'fracOf', min: 3, sec: 24, label: '분수만큼은 얼마', make: (o) => {
      let n, d;
      do { d = ri(2, at(o, 5, 8)); n = ri(1, d - 1); } while (gcd(n, d) !== 1);
      const k = ri(2, at(o, 5, 8)), whole = d * k;
      return {
        text: tr(`구슬 ${whole}개의 {${n}/${d}} 은(는) 몇 개일까요?`, `How many is {${n}/${d}} of ${whole} marbles?`), answer: n * k,
        hint: tr(`${whole}개를 똑같이 ${d}묶음으로 나누면 한 묶음은 ${k}개. 그중 ${n}묶음이에요.`, `Split ${whole} into ${d} equal groups: each group is ${k}. Take ${n} of the groups.`),
      };
    },
  },
  {
    id: 'decTenth', min: 3, sec: 16, label: '소수 한 자리', make: (o) => {
      const n = ri(11, at(o, 49, 99));
      if (Math.random() < 0.5) {
        return { text: tr(`0.1이 ${n}개인 수는 얼마일까요?`, `What number is ${n} tenths (0.1)?`), answer: r2(n / 10), hint: tr(`0.1이 10개면 1이에요. ${n}개면 ${Math.floor(n / 10)}와(과) 0.1이 ${n % 10}개!`, `Ten 0.1s make 1. So ${n} of them is ${Math.floor(n / 10)} and ${n % 10} tenths!`) };
      }
      return { text: tr(`${r2(n / 10)}은(는) 0.1이 몇 개인 수일까요?`, `How many 0.1s make ${r2(n / 10)}?`), answer: n, hint: tr(`1은 0.1이 10개예요. 소수점을 빼고 읽어 봐요.`, `1 is ten 0.1s. Read it without the decimal point.`) };
    },
  },
  {
    id: 'units3', min: 4, sec: 22, label: '단위 바꾸기', make: (o) => {
      const big = ri(1, at(o, 4, 9));
      /* 해금 직후엔 몇백 단위(2km 300m)만, 한 칸 위에선 아무 세 자리(2km 47m)까지 */
      const small = o < 0.5 ? ri(1, 9) * 100 : ri(10, 999);
      const kinds = [
        { b: 'km', s: 'm', k: 1000 }, { b: 'L', s: 'mL', k: 1000 }, { b: 'kg', s: 'g', k: 1000 },
        { b: tr('분', 'min'), s: tr('초', 'sec'), k: 60 },
      ];
      const u = pick(kinds);
      const sm = u.k === 60 ? ri(1, 11) * 5 : small;
      if (Math.random() < 0.5) {
        return {
          text: tr(`${big}${u.b} ${sm}${u.s} 는 몇 ${u.s} 일까요?`, `How many ${u.s} is ${big} ${u.b} ${sm} ${u.s}?`), answer: big * u.k + sm,
          hint: tr(`1${u.b} = ${u.k}${u.s} 예요. ${big}${u.b}는 ${big * u.k}${u.s}!`, `1 ${u.b} = ${u.k} ${u.s}. So ${big} ${u.b} is ${big * u.k} ${u.s}!`),
        };
      }
      return {
        text: tr(`${big * u.k + sm}${u.s} 는 ${big}${u.b} ⬜${u.s} 예요.\n⬜ 에 들어갈 수는?`, `${big * u.k + sm} ${u.s} is ${big} ${u.b} ⬜ ${u.s}.\nWhat goes in ⬜?`), answer: sm,
        hint: tr(`1${u.b} = ${u.k}${u.s}. ${big * u.k}${u.s}를 떼어 내고 남는 만큼이에요.`, `1 ${u.b} = ${u.k} ${u.s}. Take away ${big * u.k} ${u.s}; what's left is the answer.`),
      };
    },
  },
];

/* ---------- 4학년: 큰 수 / (두·세 자리)×(두 자리) / 두 자리로 나누기 ---------- */
const G4 = [
  {
    id: 'mul22', min: 1, sec: 40, label: '두 자리 × 두 자리', make: (o) => {
      const a = ri(12, at(o, 22, 29)), b = ri(11, at(o, 18, 24));
      return vert(maybeWord('mul', a, b, a * b, `${a} × ${b} = ?`,
        tr(`${a} × ${b} = ${a} × ${Math.floor(b / 10) * 10} + ${a} × ${b % 10} 으로 나눠 계산해요. ${digitHint(a * b)}`, `Split it: ${a} × ${b} = ${a} × ${Math.floor(b / 10) * 10} + ${a} × ${b % 10}. ${digitHint(a * b)}`)), '×', a, b);
    },
  },
  {
    id: 'mul31', min: 1, sec: 42, label: '세 자리 × 한 자리', make: (o) => {
      const a = ri(112, at(o, 260, 389)), b = ri(3, at(o, 5, 7));
      return {
        text: `${a} × ${b} = ?`, answer: a * b, vert: { op: '×', a, b },
        hint: tr(`일의 자리부터 곱하고 받아올림을 더해요. ${digitHint(a * b)}`, `Multiply from the ones place and add what you carry. ${digitHint(a * b)}`),
      };
    },
  },
  {
    id: 'div2', min: 1, sec: 30, label: '두 자리로 나누기', make: (o) => {
      const b = ri(12, at(o, 18, 25)), q = ri(3, at(o, 6, 9));
      return maybeWord('div', b * q, b, q, `${b * q} ÷ ${b} = ?`,
        tr(`${b} × 몇 = ${b * q} 일까요? ${b}씩 몇 번 묶을 수 있는지 세어 봐요.`, `${b} × what = ${b * q}? Count how many groups of ${b} fit.`));
    },
  },
  {
    id: 'bigAdd', min: 2, sec: 36, label: '네 자리 덧셈', make: (o) => {
      const a = ri(1250, at(o, 5200, 7800)), b = ri(1020, 9999 - a);
      return {
        text: `${a} + ${b} = ?`, answer: a + b, vert: { op: '+', a, b },
        hint: tr(`천의 자리까지 자리를 맞춰 더해요. ${digitHint(a + b)}`, `Line up the places up to the thousands and add. ${digitHint(a + b)}`),
      };
    },
  },
  {
    id: 'bigSub', min: 2, sec: 40, label: '네 자리 뺄셈', make: (o) => {
      const a = ri(3200, at(o, 6800, 9850)), b = ri(1120, a - 1050);
      return {
        text: `${a} − ${b} = ?`, answer: a - b, vert: { op: '−', a, b },
        hint: tr(`자리를 맞춰 일의 자리부터 빼요. ${digitHint(a - b)}`, `Line up the places and subtract from the ones. ${digitHint(a - b)}`),
      };
    },
  },
  {
    id: 'mul22b', min: 3, sec: 50, label: '큰 두 자리 곱셈', make: (o) => {
      const a = ri(32, at(o, 58, 79)), b = ri(23, at(o, 36, 49));
      return {
        text: `${a} × ${b} = ?`, answer: a * b, vert: { op: '×', a, b },
        hint: tr(`${a} × ${Math.floor(b / 10) * 10} 와 ${a} × ${b % 10} 을 각각 구해서 더해요. ${digitHint(a * b)}`, `Work out ${a} × ${Math.floor(b / 10) * 10} and ${a} × ${b % 10}, then add them. ${digitHint(a * b)}`),
      };
    },
  },
  {
    id: 'divRem2', min: 3, sec: 40, label: '나머지 구하기', make: (o) => {
      const b = ri(12, at(o, 20, 28)), q = ri(4, at(o, 7, 9)), r = ri(1, b - 1);
      const a = b * q + r;
      return {
        text: tr(`${a} ÷ ${b} = ${q} … ⬜\n나머지 ⬜ 는 얼마일까요?`, `${a} ÷ ${b} = ${q} R ⬜\nWhat is the remainder ⬜?`), answer: r,
        hint: tr(`${b} × ${q} = ${b * q}. ${a}에서 ${b * q}를 빼면 나머지가 나와요.`, `${b} × ${q} = ${b * q}. Subtract ${b * q} from ${a} to get the remainder.`),
      };
    },
  },
  {
    id: 'div3', min: 4, sec: 48, label: '몫이 두 자리', make: (o) => {
      const b = ri(13, at(o, 22, 32)), q = ri(11, at(o, 25, 38));
      return {
        text: `${b * q} ÷ ${b} = ?`, answer: q,
        hint: tr(`몫이 두 자리예요. 십의 자리부터 세워서 나눠요. ${digitHint(q)}`, `The quotient has two digits. Start with the tens. ${digitHint(q)}`),
      };
    },
  },
  {
    id: 'missing', min: 4, sec: 38, label: '□ 안의 수 (곱셈)', make: (o) => {
      const b = ri(12, at(o, 20, 29)), x = ri(14, at(o, 32, 48));
      return {
        text: tr(`⬜ × ${b} = ${b * x}\n⬜ 에 들어갈 수는?`, `⬜ × ${b} = ${b * x}\nWhat goes in ⬜?`), answer: x,
        hint: tr(`곱셈의 반대는 나눗셈! ${b * x} ÷ ${b} 를 계산해요. ${digitHint(x)}`, `Division undoes multiplication! Work out ${b * x} ÷ ${b}. ${digitHint(x)}`),
      };
    },
  },
  {
    id: 'mul32', min: 5, sec: 62, label: '세 자리 × 두 자리', make: (o) => {
      const a = ri(112, at(o, 320, 468)), b = ri(23, at(o, 45, 68));
      return {
        text: `${a} × ${b} = ?`, answer: a * b, vert: { op: '×', a, b },
        hint: tr(`${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}, 여기에 ${a} × ${b % 10} 을 더해요.`, `${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}, then add ${a} × ${b % 10}.`),
      };
    },
  },
  {
    id: 'bigTriple', min: 5, sec: 46, label: '큰 수 덧셈·뺄셈', make: (o) => {
      const a = ri(2400, at(o, 5200, 6800)), b = ri(1200, at(o, 2200, 3000)), c = ri(800, at(o, 1800, 2600));
      return vertN({
        text: `${a} + ${b} − ${c} = ?`, answer: a + b - c,
        hint: tr(`앞에서부터! ${a} + ${b} = ${a + b}, 거기서 ${c}를 빼요.`, `Left to right! ${a} + ${b} = ${a + b}, then subtract ${c}.`),
      }, [{ v: a }, { v: b, op: '+' }, { v: c, op: '−' }]);
    },
  },
  /* --- 4학년 교과의 나머지 단원: 분수의 덧셈·뺄셈 · 각도 · 삼각형/사각형 --- */
  {
    id: 'fracSame', min: 2, sec: 24, label: '분모가 같은 분수 계산', make: (o) => {
      /* 정답이 분수라 입력칸에 못 쓴다 — 분모를 고정해 두고 "분자"를 묻는다.
       * 4학년은 아직 약분을 배우지 않으니 {6/9} 꼴의 결과도 그대로 맞다. */
      let d, a, b;
      const add = Math.random() < 0.5;
      do {
        d = ri(5, at(o, 9, 13)); a = ri(1, d - 2); b = ri(1, d - 1);
      } while (gcd(a, d) !== 1 || gcd(b, d) !== 1 || (add ? a + b >= d : a <= b));
      if (add) {
        return {
          text: tr(`{${a}/${d}} + {${b}/${d}} = {⬜/${d}}\n⬜ 에 들어갈 수는?`, `{${a}/${d}} + {${b}/${d}} = {⬜/${d}}\nWhat goes in ⬜?`), answer: a + b,
          hint: tr(`분모가 같으면 분모는 그대로, 분자끼리 더해요.`, `Same denominators: keep the denominator and add the numerators.`),
        };
      }
      return {
        text: tr(`{${a}/${d}} − {${b}/${d}} = {⬜/${d}}\n⬜ 에 들어갈 수는?`, `{${a}/${d}} − {${b}/${d}} = {⬜/${d}}\nWhat goes in ⬜?`), answer: a - b,
        hint: tr(`분모가 같으면 분모는 그대로, 분자끼리 빼요.`, `Same denominators: keep the denominator and subtract the numerators.`),
      };
    },
  },
  {
    id: 'angleTri', min: 3, sec: 24, label: '삼각형의 나머지 각', make: (o) => {
      const a = ri(3, at(o, 9, 14)) * 5, b = ri(3, Math.min(at(o, 12, 18), 34 - a / 5)) * 5;
      return {
        text: tr(`삼각형의 두 각이 ${a}°, ${b}° 예요.\n나머지 한 각은 몇 도일까요?`, `Two angles of a triangle are ${a}° and ${b}°.\nHow many degrees is the third angle?`), answer: 180 - a - b,
        hint: tr(`삼각형의 세 각을 모두 더하면 180° 예요. 180 − ${a} − ${b}`, `The three angles of a triangle add up to 180°. 180 − ${a} − ${b}`),
      };
    },
  },
  {
    id: 'angleQuad', min: 4, sec: 28, label: '사각형의 나머지 각', make: (o) => {
      const a = ri(12, 24) * 5, b = ri(12, 24) * 5, c = ri(10, Math.min(30, 68 - a / 5 - b / 5)) * 5;
      return {
        text: tr(`사각형의 세 각이 ${a}°, ${b}°, ${c}° 예요.\n나머지 한 각은 몇 도일까요?`, `Three angles of a quadrilateral are ${a}°, ${b}° and ${c}°.\nHow many degrees is the fourth angle?`), answer: 360 - a - b - c,
        hint: tr(`사각형의 네 각을 모두 더하면 360° 예요.`, `The four angles of a quadrilateral add up to 360°.`),
      };
    },
  },
];

/* ---------- 5학년: 혼합 계산 / 소수 / 평균 / 약수와 배수 ---------- */
const G5 = [
  {
    id: 'mix1', min: 1, sec: 26, label: '혼합 계산 (+ ×)', make: (o) => {
      const b = ri(3, at(o, 7, 9)), c = ri(3, at(o, 7, 9)), a = ri(10, at(o, 60, 120));
      return {
        text: `${a} + ${b} × ${c} = ?`, answer: a + b * c,
        hint: tr(`곱셈을 먼저! ${b} × ${c} = ${b * c}, 거기에 ${a}를 더해요.`, `Multiply first! ${b} × ${c} = ${b * c}, then add ${a}.`),
      };
    },
  },
  {
    id: 'dec1', min: 1, sec: 32, label: '소수 덧셈·뺄셈', make: (o) => {
      const A = ri(105, at(o, 560, 899)), B = ri(101, at(o, 540, 880));
      /* 소수는 소수점을 세로로 세워 주는 게 전부다 — 칸이 그 일을 대신한다 */
      if (Math.random() < 0.5) {
        return vert({
          text: `${A / 100} + ${B / 100} = ?`, answer: r2((A + B) / 100),
          hint: tr(`소수점 자리를 맞춰 세로로 더해요. ${digitHint(r2((A + B) / 100))}`, `Line up the decimal points and add in columns. ${digitHint(r2((A + B) / 100))}`),
        }, '+', A / 100, B / 100);
      }
      const big = Math.max(A, B), small = Math.min(A, B) - 1;
      return vert({
        text: `${big / 100} − ${small / 100} = ?`, answer: r2((big - small) / 100),
        hint: tr(`소수점 자리를 맞춰 세로로 빼요. ${digitHint(r2((big - small) / 100))}`, `Line up the decimal points and subtract in columns. ${digitHint(r2((big - small) / 100))}`),
      }, '−', big / 100, small / 100);
    },
  },
  {
    id: 'mix2', min: 2, sec: 30, label: '괄호·혼합 계산', make: (o) => {
      if (Math.random() < 0.5) {
        const b = ri(3, at(o, 7, 9)), c = ri(3, at(o, 7, 9)), a = b * c + ri(5, at(o, 35, 60));
        return {
          text: `${a} − ${b} × ${c} = ?`, answer: a - b * c,
          hint: tr(`곱셈을 먼저! ${b} × ${c} = ${b * c}, ${a}에서 그만큼 빼요.`, `Multiply first! ${b} × ${c} = ${b * c}, then take that from ${a}.`),
        };
      }
      const a = ri(5, at(o, 16, 25)), b = ri(5, at(o, 16, 25)), c = ri(3, at(o, 6, 8));
      return {
        text: `(${a} + ${b}) × ${c} = ?`, answer: (a + b) * c,
        hint: tr(`괄호 안을 먼저! ${a} + ${b} = ${a + b}, 거기에 ${c}를 곱해요.`, `Brackets first! ${a} + ${b} = ${a + b}, then multiply by ${c}.`),
      };
    },
  },
  {
    id: 'decMul', min: 2, sec: 30, label: '소수 × 자연수', make: (o) => {
      const A = ri(11, at(o, 55, 89)), b = ri(3, at(o, 7, 9));
      return {
        text: `${A / 10} × ${b} = ?`, answer: r2((A * b) / 10),
        hint: tr(`먼저 ${A} × ${b} = ${A * b} 를 구하고, 소수점을 한 칸 찍어요.`, `First work out ${A} × ${b} = ${A * b}, then put the decimal point one place in.`),
      };
    },
  },
  {
    id: 'avg', min: 2, sec: 40, label: '평균 구하기', make: (o) => {
      const m = ri(12, at(o, 36, 60));
      /* 넷째 수는 m - (d1+d2+d3) 라서, 흔들 폭이 크면 **음수**가 나온다.
       * (m=12, s=8이면 12-24=-12) 평균을 배우는 학년에 음수를 내밀 수 없고,
       * 세로셈 칸에도 못 쓴다. 그래서 폭 자체를 m이 감당할 만큼으로 줄인다. */
      const s = Math.max(1, Math.min(at(o, 5, 8), Math.floor((m - 1) / 3)));
      const d1 = ri(-s, s), d2 = ri(-s, s), d3 = ri(-s, s);
      const nums = [m + d1, m + d2, m + d3, m - d1 - d2 - d3];
      /* 평균의 첫 단추는 "네 수를 한 번에 더하기"다 — 그 판을 그대로 깔아 준다 */
      return vertN({
        text: tr(`네 수 ${nums.join(', ')} 의 평균은?`, `What is the mean of these four numbers: ${nums.join(', ')}?`), answer: m,
        hint: tr(`평균 = (모두 더한 값) ÷ 4. 합은 ${nums.reduce((a, b) => a + b, 0)} 이에요.`, `Mean = (total) ÷ 4. The total is ${nums.reduce((a, b) => a + b, 0)}.`),
      }, nums.map((v, i) => (i ? { v, op: '+' } : { v })), nums.reduce((x, y) => x + y, 0));
    },
  },
  {
    id: 'gcd', min: 3, sec: 40, label: '최대공약수', make: (o) => {
      const g = ri(4, at(o, 8, 12)), a = g * ri(2, at(o, 5, 7)), b = g * ri(2, at(o, 5, 7));
      if (a === b) return { text: tr(`${a} 와 ${a + g} 의 최대공약수는?`, `What is the greatest common factor of ${a} and ${a + g}?`), answer: gcd(a, a + g), hint: tr(`두 수를 모두 나누어떨어지게 하는 가장 큰 수를 찾아요.`, `Find the biggest number that divides both exactly.`) };
      return {
        text: tr(`${a} 와 ${b} 의 최대공약수는?`, `What is the greatest common factor of ${a} and ${b}?`), answer: gcd(a, b),
        hint: tr(`두 수를 각각 소인수로 쪼개고 공통인 것만 곱해요. (${a} = ${g} × ${a / g}, ${b} = ${g} × ${b / g})`, `Break both into factors and multiply only the shared ones. (${a} = ${g} × ${a / g}, ${b} = ${g} × ${b / g})`),
      };
    },
  },
  {
    id: 'lcm', min: 3, sec: 38, label: '최소공배수', make: (o) => {
      const a = ri(4, at(o, 10, 15)), b = ri(4, at(o, 10, 15));
      return {
        text: tr(`${a} 와 ${b} 의 최소공배수는?`, `What is the least common multiple of ${a} and ${b}?`), answer: lcm(a, b),
        hint: tr(`${a}의 배수를 늘어놓다가 ${b}로도 나누어떨어지는 첫 수! (최대공약수는 ${gcd(a, b)})`, `List multiples of ${a} until one also divides by ${b}! (The GCF is ${gcd(a, b)})`),
      };
    },
  },
  {
    id: 'mix3', min: 4, sec: 38, label: '괄호 섞인 3단계', make: (o) => {
      const a = ri(6, at(o, 14, 20)), b = ri(4, at(o, 12, 18)), c = ri(3, at(o, 6, 8)), d = ri(5, at(o, 25, 40));
      const ans = (a + b) * c - d;
      return {
        text: `(${a} + ${b}) × ${c} − ${d} = ?`, answer: ans,
        hint: tr(`① 괄호 ${a} + ${b} = ${a + b} ② × ${c} = ${(a + b) * c} ③ − ${d}`, `① brackets ${a} + ${b} = ${a + b} ② × ${c} = ${(a + b) * c} ③ − ${d}`),
      };
    },
  },
  {
    id: 'decMul2', min: 4, sec: 42, label: '소수 × 소수', make: (o) => {
      const A = ri(12, at(o, 55, 89)), B = ri(12, at(o, 32, 49));
      return {
        text: `${A / 10} × ${B / 10} = ?`, answer: r2((A * B) / 100),
        hint: tr(`소수점을 빼고 ${A} × ${B} = ${A * B}. 소수점이 모두 두 칸이니 두 칸 찍어요.`, `Ignore the points: ${A} × ${B} = ${A * B}. There are two decimal places in all, so put the point two places in.`),
      };
    },
  },
  {
    id: 'mix4', min: 5, sec: 55, label: '4단계 혼합 계산', make: (o) => {
      const a = ri(4, at(o, 9, 12)), b = ri(3, at(o, 7, 9)), c = ri(3, at(o, 7, 9)), d = ri(2, at(o, 6, 8));
      const e = d * ri(2, at(o, 7, 9));
      const ans = a * b + e / d - c;
      return {
        text: `${a} × ${b} + ${e} ÷ ${d} − ${c} = ?`, answer: ans,
        hint: tr(`곱셈·나눗셈 먼저! ${a} × ${b} = ${a * b}, ${e} ÷ ${d} = ${e / d}. 그 다음 더하고 빼요.`, `Multiply and divide first! ${a} × ${b} = ${a * b}, ${e} ÷ ${d} = ${e / d}. Then add and subtract.`),
      };
    },
  },
  {
    id: 'avgMiss', min: 5, sec: 50, label: '평균에서 거꾸로', make: (o) => {
      const m = ri(15, at(o, 40, 60));
      /* ⬜ = m − (흔들림 셋의 합) 이라 폭이 크면 음수가 나온다 (m=15, 흔들림 +6·+8·+9 → −2).
       * 평균(avg)과 같은 이유로 폭을 m이 감당할 만큼으로 줄인다. math-check ⑧이 잡았다. */
      const s = Math.max(1, Math.min(at(o, 6, 9), Math.floor((m - 1) / 3)));
      const a = m + ri(-s, s), b = m + ri(-s, s), c = m + ri(-s, s);
      const x = m * 4 - (a + b + c);
      return {
        text: tr(`${a}, ${b}, ${c}, ⬜ 네 수의 평균이 ${m} 이에요.\n⬜ 는 얼마일까요?`, `The mean of ${a}, ${b}, ${c} and ⬜ is ${m}.\nWhat is ⬜?`), answer: x,
        hint: tr(`네 수의 합은 ${m} × 4 = ${m * 4}. 거기서 ${a} + ${b} + ${c} = ${a + b + c} 를 빼요.`, `The four numbers add to ${m} × 4 = ${m * 4}. Subtract ${a} + ${b} + ${c} = ${a + b + c}.`),
      };
    },
  },
  /* --- 5학년 교과의 나머지 단원: 다각형의 둘레와 넓이 · 어림 · 분수의 덧셈과 곱셈 --- */
  {
    id: 'rect', min: 1, sec: 22, label: '직사각형 둘레·넓이', make: (o) => {
      const w = ri(3, at(o, 12, 25)), h = ri(2, at(o, 9, 18));
      if (Math.random() < 0.5) {
        return { text: tr(`가로 ${w}cm, 세로 ${h}cm 인 직사각형의 넓이는?\n(단위 없이 숫자만)`, `A rectangle is ${w} cm wide and ${h} cm tall. What is its area?\n(number only)`), answer: w * h, hint: tr(`직사각형의 넓이 = 가로 × 세로`, `Area of a rectangle = width × height`) };
      }
      return { text: tr(`가로 ${w}cm, 세로 ${h}cm 인 직사각형의 둘레는?\n(단위 없이 숫자만)`, `A rectangle is ${w} cm wide and ${h} cm tall. What is its perimeter?\n(number only)`), answer: 2 * (w + h), hint: tr(`둘레 = (가로 + 세로) × 2`, `Perimeter = (width + height) × 2`) };
    },
  },
  {
    id: 'round', min: 2, sec: 20, label: '어림하기', make: (o) => {
      const n = ri(1012, at(o, 4999, 9899));
      /* how 는 계산 방식 열쇠(up/down/near) — 글자는 아래에서 언어별로 붙인다 */
      const how = pick(['up', 'down', 'near']);
      const place = pick(o < 0.5 ? [100] : [10, 100, 1000]);
      const name = tr({ 10: '십', 100: '백', 1000: '천' }, { 10: 'tens', 100: 'hundreds', 1000: 'thousands' })[place];
      const v = how === 'up' ? Math.ceil(n / place) * place
        : how === 'down' ? Math.floor(n / place) * place : Math.round(n / place) * place;
      const howWord = tr({ up: '올림', down: '버림', near: '반올림' }, { up: 'Round up', down: 'Round down', near: 'Round' })[how];
      return {
        text: tr(`${n}을(를) ${howWord}하여 ${name}의 자리까지 나타내면?`, `${howWord} ${n} to the nearest ${name.replace(/s$/, '')}.`), answer: v,
        hint: how === 'near' ? tr(`${name}의 자리 바로 아래 숫자가 5 이상이면 올리고, 4 이하면 버려요.`, `If the digit just below the ${name} place is 5 or more, round up; if 4 or less, round down.`)
          : how === 'up' ? tr(`${name}의 자리 아래가 0이 아니면 ${name}의 자리를 1 올려요.`, `If anything below the ${name} place isn't 0, add 1 to the ${name} place.`)
            : tr(`${name}의 자리 아래를 모두 0으로 만들어요.`, `Make every digit below the ${name} place 0.`),
      };
    },
  },
  {
    id: 'fracMulNat', min: 2, sec: 24, label: '분수 × 자연수', make: (o) => {
      let n, d;
      do { d = ri(2, at(o, 6, 9)); n = ri(1, d - 1); } while (gcd(n, d) !== 1);
      const m = d * ri(2, at(o, 5, 9));
      return {
        text: `{${n}/${d}} × ${m} = ?`, answer: (n * m) / d,
        hint: tr(`${m}을(를) ${d}로 먼저 나누고(${m / d}), ${n}을(를) 곱해요.`, `Divide ${m} by ${d} first (${m / d}), then multiply by ${n}.`),
      };
    },
  },
  {
    id: 'triArea', min: 3, sec: 26, label: '삼각형·평행사변형 넓이', make: (o) => {
      const b = ri(3, at(o, 12, 20)), h = ri(2, at(o, 10, 16)) * 2;
      const r = Math.random();
      if (r < 0.4) return { text: tr(`밑변 ${b}cm, 높이 ${h}cm 인 삼각형의 넓이는?\n(단위 없이 숫자만)`, `A triangle has a base of ${b} cm and a height of ${h} cm. What is its area?\n(number only)`), answer: (b * h) / 2, hint: tr(`삼각형의 넓이 = 밑변 × 높이 ÷ 2`, `Area of a triangle = base × height ÷ 2`) };
      if (r < 0.7 || o < 0.5) return { text: tr(`밑변 ${b}cm, 높이 ${h}cm 인 평행사변형의 넓이는?\n(단위 없이 숫자만)`, `A parallelogram has a base of ${b} cm and a height of ${h} cm. What is its area?\n(number only)`), answer: b * h, hint: tr(`평행사변형의 넓이 = 밑변 × 높이`, `Area of a parallelogram = base × height`) };
      const top = ri(2, b + 4);
      return { text: tr(`윗변 ${top}cm, 아랫변 ${b}cm, 높이 ${h}cm 인\n사다리꼴의 넓이는? (단위 없이 숫자만)`, `A trapezoid has sides of ${top} cm (top) and ${b} cm (bottom)\nand a height of ${h} cm. What is its area? (number only)`), answer: ((top + b) * h) / 2, hint: tr(`사다리꼴의 넓이 = (윗변 + 아랫변) × 높이 ÷ 2`, `Area of a trapezoid = (top + bottom) × height ÷ 2`) };
    },
  },
  {
    id: 'fracAddDiff', min: 4, sec: 34, label: '분모가 다른 분수 덧셈', make: (o) => {
      /* 통분한 분모를 미리 적어 주고 분자만 묻는다 — 답을 분수로 입력할 수는 없으니까 */
      let a, b, n1, n2, L;
      do {
        a = ri(2, at(o, 5, 8)); b = ri(2, at(o, 6, 9));
        n1 = ri(1, a - 1); n2 = ri(1, b - 1); L = lcm(a, b);
      } while (a === b || gcd(n1, a) !== 1 || gcd(n2, b) !== 1 || L === a || L === b
        || n1 * (L / a) + n2 * (L / b) >= L || L > 40);
      return {
        text: tr(`{${n1}/${a}} + {${n2}/${b}} = {⬜/${L}}\n⬜ 에 들어갈 수는?`, `{${n1}/${a}} + {${n2}/${b}} = {⬜/${L}}\nWhat goes in ⬜?`), answer: n1 * (L / a) + n2 * (L / b),
        hint: tr(`두 분수를 분모 ${L}로 통분해요: 분자에 각각 ${L / a}, ${L / b}을(를) 곱해요.`, `Rewrite both fractions over ${L}: multiply the numerators by ${L / a} and ${L / b}.`),
      };
    },
  },
  {
    id: 'cuboidEdge', min: 5, sec: 30, label: '직육면체 모서리', make: (o) => {
      const a = ri(2, at(o, 9, 15)), b = ri(2, at(o, 9, 15)), c = ri(2, at(o, 9, 15));
      return {
        text: tr(`가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm 인 직육면체의\n모든 모서리 길이의 합은? (숫자만)`, `A cuboid is ${a} cm wide, ${b} cm deep and ${c} cm tall.\nWhat do all its edges add up to? (number only)`), answer: 4 * (a + b + c),
        hint: tr(`직육면체는 같은 길이의 모서리가 4개씩 3쌍이에요. (${a} + ${b} + ${c}) × 4`, `A cuboid has 3 sets of 4 equal edges. (${a} + ${b} + ${c}) × 4`),
      };
    },
  },
];

/* ---------- 6학년: 분수·소수 나눗셈 / 비와 비율 / 백분율 ---------- */
const G6 = [
  {
    id: 'fracDiv', min: 1, sec: 26, label: '분수 나눗셈', make: (o) => {
      let a, k, num, b;
      /* 분모가 같아야 하는 단원이라 분자만 정한다.
       * gcd(num,b)=1 이면 a도 num의 약수라 두 분수 모두 기약분수가 된다 —
       * 4/6 ÷ 2/6 처럼 약분되는 꼴은 교과서에 안 나온다. */
      do {
        a = ri(1, at(o, 3, 4)); k = ri(2, at(o, 3, 4));
        num = a * k;
        b = ri(num + 1, num + at(o, 4, 6));
      } while (gcd(num, b) !== 1);
      return {
        text: `{${num}/${b}} ÷ {${a}/${b}} = ?`, answer: k,
        hint: tr(`분모가 같은 분수의 나눗셈은 분자끼리! ${num} ÷ ${a} 를 계산해요.`, `With equal denominators, just divide the numerators! Work out ${num} ÷ ${a}.`),
      };
    },
  },
  {
    id: 'decDiv', min: 1, sec: 30, label: '소수 나눗셈', make: (o) => {
      const d = ri(2, at(o, 6, 9)), q = ri(3, at(o, 9, 14));
      const dividend = r2((d * q) / 10);
      return {
        text: `${dividend} ÷ ${d / 10} = ?`, answer: q,
        hint: tr(`둘 다 10배 해서 소수점을 없애요: ${d * q} ÷ ${d} 와 같아요.`, `Multiply both by 10 to remove the decimal point: it's the same as ${d * q} ÷ ${d}.`),
      };
    },
  },
  {
    id: 'pct', min: 1, sec: 26, label: '백분율 구하기', make: (o) => {
      const bases = o < 0.5 ? [20, 40, 60, 80, 100] : [20, 40, 60, 80, 120, 160, 200, 240, 300];
      const ps = o < 0.5 ? [10, 20, 25, 50] : [5, 10, 15, 20, 25, 50, 75];
      let b, p;
      do { b = pick(bases); p = pick(ps); } while ((b * p) % 100 !== 0);
      return {
        text: tr(`${b} 의 ${p}% 는 얼마일까요?`, `What is ${p}% of ${b}?`), answer: (b * p) / 100,
        hint: tr(`${p}% 는 {${p}/100} 이에요. ${b} × ${p} ÷ 100 을 계산해요.`, `${p}% is {${p}/100}. Work out ${b} × ${p} ÷ 100.`),
      };
    },
  },
  {
    id: 'pctOf', min: 2, sec: 34, label: '몇 %인가', make: (o) => {
      const bases = o < 0.5 ? [20, 25, 40, 50] : [20, 25, 40, 50, 80, 100, 200];
      const ps = o < 0.5 ? [10, 20, 25, 50] : [10, 20, 25, 30, 40, 50, 60, 75, 80];
      let b, p;
      do { b = pick(bases); p = pick(ps); } while ((b * p) % 100 !== 0);
      const x = (b * p) / 100;
      return {
        text: tr(`${x} 은(는) ${b} 의 몇 % 일까요?\n(숫자만 쓰세요)`, `${x} is what percent of ${b}?\n(number only)`), answer: p,
        hint: tr(`${x} ÷ ${b} × 100 을 계산하면 몇 %인지 나와요.`, `Work out ${x} ÷ ${b} × 100 to get the percent.`),
      };
    },
  },
  {
    id: 'natFrac', min: 2, sec: 36, label: '자연수 ÷ 분수', make: (o) => {
      let a, b;
      do { b = ri(2, at(o, 4, 6)); a = ri(2, at(o, 4, 5)); } while (gcd(a, b) !== 1);   // 3/6 같은 약분 가능 분수 배제
      const n = a * ri(2, at(o, 4, 5));
      return {
        text: `${n} ÷ {${a}/${b}} = ?`, answer: (n * b) / a,
        hint: tr(`분수로 나누는 건 뒤집어 곱하기! ${n} × {${b}/${a}} 를 계산해요.`, `Dividing by a fraction = multiplying by its flip! Work out ${n} × {${b}/${a}}.`)
          + (a > b ? '' : tr(` (1보다 작은 수로 나누면 몫이 커져요!)`, ` (Dividing by less than 1 makes the answer bigger!)`)),
      };
    },
  },
  {
    id: 'discount', min: 3, sec: 42, label: '할인 계산', make: (o) => {
      const price = pick(o < 0.5 ? [1200, 1500, 2000, 2400] : [1200, 1500, 2000, 2400, 3000, 4000, 5000, 8000]);
      const p = pick(o < 0.5 ? [10, 20, 25, 50] : [10, 15, 20, 25, 30, 40, 50]);
      const off = (price * p) / 100;
      return {
        text: tr(`${price}원짜리 물약을 ${p}% 할인해서 팔아요.\n얼마에 살 수 있을까요?`, `A potion costs ${price} coins and is ${p}% off.\nHow much does it cost now?`), answer: price - off,
        hint: tr(`① 할인 금액 = ${price} × ${p} ÷ 100 = ${off} ② ${price} − ${off}`, `① discount = ${price} × ${p} ÷ 100 = ${off} ② ${price} − ${off}`),
      };
    },
  },
  {
    id: 'ratio', min: 3, sec: 46, label: '비례배분', make: (o) => {
      /* 질문과 답은 한 몸이어야 한다. 예전엔 질문은 첫 수(a) 기준으로 "많이/적게"를
       * 골랐는데 답은 무조건 Math.max 라서, a < b 인 판마다 정답이 뒤바뀌었다
       * (49를 2:5로 나누면 "적게 받는 쪽"은 14인데 35라고 채점했다). */
      const a = ri(2, at(o, 5, 7));
      let b = ri(2, at(o, 5, 7));
      if (b === a) b = a + 1;              // 같으면 "많이/적게 받는 쪽"이 성립하지 않는다
      const unit = ri(4, at(o, 12, 20));
      const total = (a + b) * unit;
      return {
        text: tr(`골드 ${total}개를 용사 둘이 ${a} : ${b} 로 나눠 가져요.\n${a > b ? '많이' : '적게'} 받는 쪽은 몇 개일까요?`,
          `Two heroes split ${total} gold in the ratio ${a} : ${b}.\nHow much does the one who gets ${a > b ? 'more' : 'less'} receive?`),
        answer: a * unit,
        hint: tr(`전체를 ${a + b}묶음으로 봐요. 한 묶음 = ${total} ÷ ${a + b} = ${unit}. 거기에 ${a}를 곱해요.`, `Think of the whole as ${a + b} parts. One part = ${total} ÷ ${a + b} = ${unit}. Multiply by ${a}.`),
      };
    },
  },
  {
    id: 'circle', min: 4, sec: 40, label: '원의 넓이', make: (o) => {
      const r = ri(2, at(o, 8, 12));
      return {
        text: tr(`반지름이 ${r}cm 인 원의 넓이는?\n(원주율 3.14, 단위 없이 숫자만)`, `What is the area of a circle with a radius of ${r} cm?\n(use π = 3.14, number only)`), answer: r2(r * r * 3.14),
        hint: tr(`원의 넓이 = 반지름 × 반지름 × 3.14 = ${r} × ${r} × 3.14`, `Area of a circle = radius × radius × 3.14 = ${r} × ${r} × 3.14`),
      };
    },
  },
  {
    id: 'pctUp', min: 4, sec: 40, label: '백분율 증가', make: (o) => {
      const base = pick(o < 0.5 ? [200, 400, 500, 800] : [200, 400, 500, 800, 1200, 1500, 2000]);
      const p = pick(o < 0.5 ? [10, 20, 25, 50] : [5, 10, 15, 20, 25, 30, 50]);
      const up = (base * p) / 100;
      return {
        text: tr(`용사의 공격력 ${base} 이 ${p}% 올랐어요.\n지금 공격력은 얼마일까요?`, `A hero's attack of ${base} went up by ${p}%.\nWhat is the attack now?`), answer: base + up,
        hint: tr(`① 오른 양 = ${base} × ${p} ÷ 100 = ${up} ② ${base} + ${up}`, `① increase = ${base} × ${p} ÷ 100 = ${up} ② ${base} + ${up}`),
      };
    },
  },
  {
    id: 'ratio3', min: 5, sec: 52, label: '세 몫 비례배분', make: (o) => {
      const a = ri(1, at(o, 4, 5)), b = ri(1, at(o, 4, 5)), c = ri(1, at(o, 4, 5));
      const unit = ri(3, at(o, 11, 15));
      const total = (a + b + c) * unit;
      const want = pick([a, b, c]);
      return {
        text: tr(`보물 ${total}개를 세 용사가 ${a} : ${b} : ${c} 로 나눠 가져요.\n${want}만큼 받는 용사는 몇 개를 가질까요?`, `Three heroes split ${total} treasures in the ratio ${a} : ${b} : ${c}.\nHow many does the hero with the ${want} share get?`),
        answer: want * unit,
        hint: tr(`전체 묶음은 ${a} + ${b} + ${c} = ${a + b + c}개. 한 묶음 = ${total} ÷ ${a + b + c} = ${unit}.`, `There are ${a} + ${b} + ${c} = ${a + b + c} parts. One part = ${total} ÷ ${a + b + c} = ${unit}.`),
      };
    },
  },
  {
    id: 'discountBack', min: 5, sec: 58, label: '할인 전 가격', make: (o) => {
      const p = pick([10, 20, 25, 50]);
      const paid = pick(o < 0.5 ? [1800, 2400, 3000] : [1800, 2400, 3000, 3600, 4500, 6000]);
      const price = (paid * 100) / (100 - p);
      if (!Number.isInteger(price)) {
        return {
          text: tr(`정가 ${paid}원인 검을 ${p}% 할인하면 얼마일까요?`, `A sword costs ${paid} coins. How much is it at ${p}% off?`), answer: paid - (paid * p) / 100,
          hint: tr(`할인 금액 = ${paid} × ${p} ÷ 100 = ${(paid * p) / 100}. 정가에서 빼요.`, `Discount = ${paid} × ${p} ÷ 100 = ${(paid * p) / 100}. Subtract it from the price.`),
        };
      }
      return {
        text: tr(`${p}% 할인해서 ${paid}원에 샀어요.\n할인하기 전 가격은 얼마일까요?`, `After ${p}% off, you paid ${paid} coins.\nWhat was the price before the discount?`), answer: price,
        hint: tr(`낸 돈은 원래 가격의 ${100 - p}% 예요. ${paid} ÷ ${100 - p} × 100 을 계산해요.`, `You paid ${100 - p}% of the original price. Work out ${paid} ÷ ${100 - p} × 100.`),
      };
    },
  },
  /* --- 6학년 교과의 나머지 단원: 각기둥·각뿔 · 직육면체 부피와 겉넓이 · 원주 --- */
  {
    id: 'prism', min: 2, sec: 22, label: '각기둥·각뿔', make: (o) => {
      const n = ri(3, at(o, 6, 8));
      const nm = tr(['', '', '', '삼각', '사각', '오각', '육각', '칠각', '팔각'],
        ['', '', '', 'triangular', 'square', 'pentagonal', 'hexagonal', 'heptagonal', 'octagonal'])[n];
      const isPrism = Math.random() < 0.6;
      /* what 은 세는 대상의 열쇠 — 화면 글자는 언어별로 붙인다 */
      const what = pick(['face', 'edge', 'vertex']);
      const ans = isPrism ? { face: n + 2, edge: 3 * n, vertex: 2 * n }[what] : { face: n + 1, edge: 2 * n, vertex: n + 1 }[what];
      const hint = isPrism
        ? tr({ face: '밑면 2개 + 옆면(밑면의 변 수만큼)', edge: '밑면의 변 수 × 3', vertex: '밑면의 꼭짓점 수 × 2' },
          { face: '2 bases + side faces (one per side of the base)', edge: 'sides of the base × 3', vertex: 'corners of the base × 2' })[what]
        : tr({ face: '밑면 1개 + 옆면(밑면의 변 수만큼)', edge: '밑면의 변 수 × 2', vertex: '밑면의 꼭짓점 수 + 꼭대기 1개' },
          { face: '1 base + side faces (one per side of the base)', edge: 'sides of the base × 2', vertex: 'corners of the base + 1 at the top' })[what];
      const whatWord = tr({ face: '면', edge: '모서리', vertex: '꼭짓점' }, { face: 'faces', edge: 'edges', vertex: 'vertices' })[what];
      return { text: tr(`${nm}${isPrism ? '기둥' : '뿔'}의 ${whatWord}은(는) 몇 개일까요?`, `How many ${whatWord} does a ${nm} ${isPrism ? 'prism' : 'pyramid'} have?`), answer: ans, hint };
    },
  },
  {
    id: 'volume', min: 3, sec: 32, label: '직육면체 부피·겉넓이', make: (o) => {
      const a = ri(2, at(o, 8, 12)), b = ri(2, at(o, 8, 12)), c = ri(2, at(o, 7, 10));
      if (o < 0.5 || Math.random() < 0.5) {
        return { text: tr(`가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm 인\n직육면체의 부피는? (숫자만, cm³)`, `A cuboid is ${a} cm wide, ${b} cm deep and ${c} cm tall.\nWhat is its volume? (number only, cm³)`), answer: a * b * c, hint: tr(`부피 = 가로 × 세로 × 높이`, `Volume = width × depth × height`) };
      }
      return {
        text: tr(`가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm 인\n직육면체의 겉넓이는? (숫자만, cm²)`, `A cuboid is ${a} cm wide, ${b} cm deep and ${c} cm tall.\nWhat is its surface area? (number only, cm²)`), answer: 2 * (a * b + b * c + c * a),
        hint: tr(`서로 마주 보는 면이 같아요. (${a}×${b} + ${b}×${c} + ${c}×${a}) × 2`, `Opposite faces are equal. (${a}×${b} + ${b}×${c} + ${c}×${a}) × 2`),
      };
    },
  },
  {
    id: 'circum', min: 3, sec: 28, label: '원주', make: (o) => {
      const d = ri(2, at(o, 10, 20));
      if (Math.random() < 0.5) {
        return { text: tr(`지름이 ${d}cm 인 원의 원주는?\n(원주율 3.14, 숫자만)`, `What is the circumference of a circle with a diameter of ${d} cm?\n(use π = 3.14, number only)`), answer: r2(d * 3.14), hint: tr(`원주 = 지름 × 3.14`, `Circumference = diameter × 3.14`) };
      }
      return { text: tr(`반지름이 ${d}cm 인 원의 원주는?\n(원주율 3.14, 숫자만)`, `What is the circumference of a circle with a radius of ${d} cm?\n(use π = 3.14, number only)`), answer: r2(d * 2 * 3.14), hint: tr(`원주 = 반지름 × 2 × 3.14`, `Circumference = radius × 2 × 3.14`) };
    },
  },
];

const GENS = { 1: G1, 2: G2, 3: G3, 4: G4, 5: G5, 6: G6 };

export const MAX_LV = 6;          // 6 = 도전 카드 전용 (유형은 5단계와 같고 수가 가장 크다)

/* ---------- 난이도 하한선 ----------
 * ★ 이 게임에서 제일 중요한 세 줄.
 *   lv보다 FLOOR칸 넘게 쉬운 유형은 후보에서 아예 뺀다. 예전처럼 가중치만 낮추면
 *   신화 관문(⭐⭐⭐⭐⭐)에서 두 자리 덧셈이 나오고, 연출과 체감이 정반대로 갈라진다.
 *   후보가 하나도 없을 때만 한 칸씩 넓힌다(빈 풀보다는 쉬운 문제가 낫다). */
const FLOOR = 1;
export function eligible(list, lv) {
  for (let f = FLOOR; f <= MAX_LV; f++) {
    const pool = list.filter(t => t.min <= lv && t.min >= lv - f);
    if (pool.length) return pool;
  }
  return list;
}

/* ---------- 유형 뽑기 ----------
 * 하한선 안에서 "방금 해금된" 유형을 더 선호한다 → 난이도가 오른 게 문제 모양으로 느껴진다.
 * 같은 유형이 연달아 나오지 않게 직전 유형은 제외한다(지루함 방지). */
let lastId = '';
function choose(list, lv) {
  const avail = eligible(list, lv);
  const pool = avail.filter(t => t.id !== lastId);
  const use = pool.length ? pool : avail;
  const w = use.map(t => 1 / (1 + (lv - t.min) * 1.6));
  let total = 0;
  for (const v of w) total += v;
  let r = Math.random() * total;
  for (let i = 0; i < use.length; i++) {
    r -= w[i];
    if (r < 0) { lastId = use[i].id; return use[i]; }
  }
  lastId = use[use.length - 1].id;
  return use[use.length - 1];
}

/* 최근에 낸 문제를 기억한다.
 * 학년·난이도가 낮으면 후보 유형이 몇 개 안 되고 숫자 범위도 좁아서, 그냥 뽑으면
 * 같은 문제가 연달아 나온다 — 아이는 "아까 그거잖아"가 되고 푸는 재미가 사라진다. */
const RECENT_MAX = 8;
const recent = [];          // 최근 문제 문장
const recentType = [];      // 최근 문제 유형 — 문장이 달라도 유형이 같으면 "또 그거"로 느껴진다

/* 카드로 미리 뽑아 둔 문제 중 **실제로 고른 것만** 기억에 남긴다.
 * 안 고른 두 장까지 기억하면 다음 관문의 후보가 괜히 좁아진다. */
export function keep(prob) {
  if (!prob) return;
  recent.push(prob.text);
  if (recent.length > RECENT_MAX) recent.shift();
  recentType.push(prob.type);
  if (recentType.length > 2) recentType.shift();
}

export function gen(grade, lv = 1, remember = true) {
  const g = GENS[grade] ? grade : 3;
  const L = Math.max(1, Math.min(MAX_LV, Math.round(lv)));
  const pool = eligible(GENS[g], L);
  let t, p, over;
  /* ① 직전 두 문제와 같은 유형은 피한다 ② 최근 문장과 똑같은 것도 피한다.
   * 후보가 정말 적을 수도 있으니 횟수를 제한하고, 못 피하면 그냥 내보낸다
   * (무한 루프보다는 반복이 낫다). */
  for (let i = 0; i < 24; i++) {
    t = choose(GENS[g], L);
    /* over: 해금 직후 0 … 한 칸 위 1. 같은 유형이라도 수의 크기가 달라진다 */
    over = Math.max(0, Math.min(1, L - t.min));
    p = t.make(over);
    const typeOk = pool.length <= recentType.length || !recentType.includes(t.id);
    if (typeOk && !recent.includes(p.text)) break;
  }
  const prob = {
    text: p.text,
    answer: p.answer,
    hint: p.hint || digitHint(p.answer),
    label: t.label,
    sec: t.sec,
    over,
    vert: p.vert || null,
    min: t.min,
    lv: L,
    grade: g,
    type: t.id,
    kind: 'arithmetic',
  };
  if (remember) keep(prob);
  return prob;
}

export function check(input, answer) {
  const v = parseFloat(String(input).replace(/,/g, '').trim());
  if (Number.isNaN(v)) return false;
  return Math.abs(v - answer) < 0.001;
}

/* 유형 이름은 수학 기록의 열쇠라 한국어로 둔다 — 화면에 보여 줄 때만 사전(T)으로 바꾼다. '기타'는 이름 없는 기록 (store.js) */
addTerms({
  '한 자리 덧셈': 'One-digit addition',
  '한 자리 뺄셈': 'One-digit subtraction',
  '가르기와 모으기': 'Splitting and joining numbers',
  '10 만들기': 'Making 10',
  '묶음과 낱개': 'Tens and ones',
  '세 수의 덧셈': 'Adding three numbers',
  '받아올림 있는 덧셈': 'Addition with carrying',
  '받아내림 있는 뺄셈': 'Subtraction with borrowing',
  '두 자리 + 한 자리': 'Two-digit + one-digit',
  '두 자리 뺄셈 (받아내림 없이)': 'Two-digit subtraction (no borrowing)',
  '□ 안의 수': 'Missing number',
  '두 자리 덧셈': 'Two-digit addition',
  '두 자리 뺄셈': 'Two-digit subtraction',
  '세 자리 수': 'Three-digit numbers',
  '곱셈구구': 'Times tables',
  '몇의 몇 배': 'Times as many',
  '길이 (m와 cm)': 'Length (m and cm)',
  '시간 (시간과 분)': 'Time (hours and minutes)',
  '세 수의 덧셈·뺄셈': 'Adding and subtracting three numbers',
  '□ 안의 수 (곱셈구구)': 'Missing number (times tables)',
  '네 자리 수': 'Four-digit numbers',
  '곱셈구구 응용': 'Times tables in use',
  '구구단 나눗셈': 'Times-table division',
  '세 자리 덧셈': 'Three-digit addition',
  '세 자리 뺄셈': 'Three-digit subtraction',
  '두 자리 × 한 자리': 'Two-digit × one-digit',
  '나머지 구하기': 'Finding remainders',
  '덧셈·뺄셈 섞기': 'Mixed addition and subtraction',
  '□ 안의 수 (덧셈)': 'Missing number (addition)',
  '세 자리 × 한 자리': 'Three-digit × one-digit',
  '□ 안의 수 (곱셈)': 'Missing number (multiplication)',
  '원의 지름과 반지름': 'Diameter and radius',
  '분수만큼은 얼마': 'Fraction of a number',
  '소수 한 자리': 'Decimals (tenths)',
  '단위 바꾸기': 'Converting units',
  '두 자리 × 두 자리': 'Two-digit × two-digit',
  '두 자리로 나누기': 'Dividing by two digits',
  '네 자리 덧셈': 'Four-digit addition',
  '네 자리 뺄셈': 'Four-digit subtraction',
  '큰 두 자리 곱셈': 'Big two-digit multiplication',
  '몫이 두 자리': 'Two-digit quotients',
  '세 자리 × 두 자리': 'Three-digit × two-digit',
  '큰 수 덧셈·뺄셈': 'Adding and subtracting big numbers',
  '분모가 같은 분수 계산': 'Fractions with like denominators',
  '삼각형의 나머지 각': 'Missing angle of a triangle',
  '사각형의 나머지 각': 'Missing angle of a quadrilateral',
  '혼합 계산 (+ ×)': 'Mixed operations (+ ×)',
  '소수 덧셈·뺄셈': 'Adding and subtracting decimals',
  '괄호·혼합 계산': 'Brackets and mixed operations',
  '소수 × 자연수': 'Decimal × whole number',
  '평균 구하기': 'Finding the mean',
  '최대공약수': 'Greatest common factor',
  '최소공배수': 'Least common multiple',
  '괄호 섞인 3단계': 'Three steps with brackets',
  '소수 × 소수': 'Decimal × decimal',
  '4단계 혼합 계산': 'Four-step mixed operations',
  '평균에서 거꾸로': 'Working back from the mean',
  '직사각형 둘레·넓이': 'Rectangle perimeter and area',
  '어림하기': 'Rounding',
  '분수 × 자연수': 'Fraction × whole number',
  '삼각형·평행사변형 넓이': 'Area of triangles and parallelograms',
  '분모가 다른 분수 덧셈': 'Adding fractions with unlike denominators',
  '직육면체 모서리': 'Edges of a cuboid',
  '분수 나눗셈': 'Dividing fractions',
  '소수 나눗셈': 'Dividing decimals',
  '백분율 구하기': 'Finding a percentage',
  '몇 %인가': 'What percent?',
  '자연수 ÷ 분수': 'Whole number ÷ fraction',
  '할인 계산': 'Discounts',
  '비례배분': 'Sharing in a ratio',
  '원의 넓이': 'Area of a circle',
  '백분율 증가': 'Percentage increase',
  '세 몫 비례배분': 'Sharing in a three-part ratio',
  '할인 전 가격': 'Price before discount',
  '각기둥·각뿔': 'Prisms and pyramids',
  '직육면체 부피·겉넓이': 'Cuboid volume and surface area',
  '원주': 'Circumference',
  '기타': 'Other',
});
