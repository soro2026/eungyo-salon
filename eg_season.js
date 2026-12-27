/* ═══════════════════════════════════════════════════════════════════
   eg_season.js — 음악관 특별 편성 (1227 소로 「연말연시 스페셜」)
   ───────────────────────────────────────────────────────────────────
   정한 기간 동안만 다섯 홀의 곡을 특별곡으로 덮어씌운다.
   ⭐ 특별곡은 heritage_items 에 status='shelf' 로 둔다. active 로 올리면 곡 수(N)가 바뀌어
     평소 순환이 두 번(시작 · 끝) 건너뛴다. 덮어씌우면 기간이 끝난 날 제 순서로 돌아온다.
   ⭐ 셈 — 그날 그 홀의 곡 = ids[ (날수 − base + 홀번호) mod 곡수 ]. 날수는 KST(음악관과 같은 눈금).
   ⚠ 부르는 집 다섯 — concert.html · m_concert.html · terra.html · star.html(eg_rotate.js) ·
     admin_tour_assets.html. 편성은 여기 한 곳만 고친다.
   ⚠ 특별곡을 못 읽으면 pick 은 null 을 준다 → 부르는 쪽은 평소 곡으로 돌아간다(빈 무대 금지).
   ⚠ 이 파일은 가드 없이 불러도 되지만, 부르는 쪽은 window.EGSeason 이 없을 때도 돌아야 한다.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const PLAN = {
    from: 20815,   /* 2026-12-28(월) KST */
    to:   20821,   /* 2027-01-03(일) KST — 이날까지 */
    base: 20817,   /* 2026-12-30 = 0. 1/1 빈에 신년 음악회, 12/31 오늘의 홀 시드니에 〈합창〉이 온다 */
    ids: [
      'htg_m076',  /* 차이콥스키 〈호두까기 인형〉 모음곡 */
      'htg_m077',  /* 차이콥스키 〈백조의 호수〉 모음곡 */
      'htg_m078',  /* 신년 음악회 */
      'htg_m079',  /* 차이콥스키 〈잠자는 숲속의 미녀〉 모음곡 */
      'htg_m080'   /* 베토벤 교향곡 9번 〈합창〉 */
    ]
  };

  const mod = (a, n) => ((a % n) + n) % n;

  function on(d) { return d >= PLAN.from && d <= PLAN.to; }

  /* 그날 그 홀의 특별곡 id — 기간 밖이면 null */
  function idAt(hallNo, d) {
    if (!on(d)) return null;
    return PLAN.ids[mod(d - PLAN.base + Number(hallNo || 0), PLAN.ids.length)];
  }

  /* 특별곡 줄들(rows)에서 그날 그 홀의 곡 — 기간 밖이거나 줄이 없으면 null */
  function pick(hallNo, d, rows) {
    const id = idAt(hallNo, d);
    if (!id) return null;
    return (rows || []).find(r => r && r.id === id) || null;
  }

  /* 오늘부터 span 일 안에 특별 편성이 있으면 읽어 올 id 들, 없으면 빈 배열 */
  function idsWithin(d, span) {
    return (d <= PLAN.to && d + (span || 1) > PLAN.from) ? PLAN.ids.slice() : [];
  }

  window.EGSeason = { on, idAt, pick, idsWithin };
})();
