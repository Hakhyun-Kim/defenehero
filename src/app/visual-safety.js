/* 화면 안전 규칙 — 어린이가 보는 화면이라 "번쩍임"에 상한을 둔다.
 *
 * 왜 따로 두나: 성이 맞을 때마다 화면 가장자리가 붉게 번쩍이는데, 몬스터 여러 마리가
 * 한꺼번에 성에 닿으면 1초에 몇 번이고 다시 번쩍였다. 넓은 면적의 붉은 점멸이
 * 초당 3회를 넘으면 광과민 발작 위험 구간이다 (WCAG 2.3.1 — 1초에 3번 이하).
 * 연출 하나하나는 괜찮아도 "겹쳤을 때"가 문제라서, 화면 전체 번쩍임은 전부
 * 이 문 하나를 지나게 한다. DOM을 모르는 순수 로직이라 Node 검사가 그대로 돌린다.
 *
 * (constellation-defense 는 번쩍임·흔들림을 아예 없앴다. 여기서는 타격감은 남기고
 *  빈도만 묶는다 — 대신 "차분한 화면" 모드에서는 전부 끈다.) */

/* 화면 전체 번쩍임 사이 최소 간격(ms) — 초당 2회 이하. 한도(3회)보다 한 칸 안쪽. */
export const FLASH_MIN_INTERVAL = 500;
/* 화면 전체를 덮는 "반복" 깜빡임의 최소 주기(초) — 1초에 한 번보다 빠르면 안 된다. */
export const PULSE_MIN_PERIOD = 1;
/* 카메라 흔들림 상한 (renderer 의 shake 값). 겹쳐도 이 이상은 안 흔들린다. */
export const SHAKE_CAP = 0.8;

/* 번쩍임 문: allow(now) 가 true 일 때만 번쩍인다. 종류가 달라도 문은 하나 —
 * 붉은 번쩍임 직후의 금빛 번쩍임도 눈에는 같은 "점멸"이다. */
export function createFlashGate(minInterval = FLASH_MIN_INTERVAL) {
  let last = -Infinity;
  return {
    allow(now) {
      if (now - last < minInterval) return false;
      last = now;
      return true;
    },
  };
}

/* 차분한 화면: 기기의 "동작 줄이기" 설정이나 ?calm 플래그. ?calm=0 은 강제로 끈다. */
export function wantsCalm(urlParams, matchMedia = globalThis.matchMedia) {
  const flag = urlParams?.get?.('calm');
  if (flag != null) return !/^(0|off|no|false)$/i.test(flag);
  try { return !!matchMedia?.('(prefers-reduced-motion: reduce)').matches; }
  catch { return false; }
}
