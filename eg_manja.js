/* ══ 만자기 (0101 소로) — 하루에 쓴 글자 수를 걷기 앱처럼 막대로 ═══════════════
   우물: eg_write_log(사람 · 한국 날짜 · 어느 글 · 늘어난 글자 수). RLS 가 본인 줄만 준다. 여기서는 읽기만 한다.
   · 오늘 = 쓴 곳별 막대 · 7일/30일 = 하루 한 막대 · 6개월 = 7일씩 묶은 하루 평균 · 1년 = 달마다 하루 평균
   · 평균은 첫 기록이 생긴 날부터 오늘까지로 낸다. 기록장이 없던 날을 0으로 세지 않는다.
   · 하루 목표와 「오늘 축포를 보았는지」는 이 브라우저에만 적는다(localStorage).
   ⚠ 목표를 못 넘긴 날은 아무 말도 하지 않는다. 축포는 하루 한 번(헌장 9호 — 재촉 금지).
   쓰는 법: egManja.mount(종이요소, sbFetch, getUser) → draw() · side() */
(function(){
  'use strict';
  var SRC = { eg_diary:'교양일기', eg_book_notes:'독서비행', eg_mission_runs:'미션 소감', wunderkammer_books:'책의 방',
              star_contents:'별 에세이', college_traces:'콜레주 기록', messages:'타벨라이 편지' };
  var TABS = [['d1','오늘'],['d7','7일'],['d30','30일'],['m6','6개월'],['y1','1년']];
  var GOALS = [1000,2000,3000,5000,10000], GMAX = 100000;
  var BAR = '#a8741a', RED = '#c2321f', INK = '#332e26', SUB = '#6f6552', GRID = 'rgba(120,96,52,.18)';
  var DAY = 86400000, NS = 'http://www.w3.org/2000/svg';
  var box, fetcher, who, tab = 'd7', rows = null, failed = false, editing = false, lastW = 0;

  var n = function(v){ return Math.round(v).toLocaleString('ko-KR'); };
  /* 날짜는 모두 「한국 날짜의 UTC 자정」 숫자로 다룬다 — 기기 시간대에 안 흔들린다 */
  function today(){ return Date.parse(new Date(Date.now() + 9*3600000).toISOString().slice(0,10)); }
  function iso(t){ return new Date(t).toISOString().slice(0,10); }
  function md(t){ var d = new Date(t); return (d.getUTCMonth()+1) + '. ' + d.getUTCDate(); }
  function uid(){ var u = who && who(); return u ? u.id : ''; }
  function get(k){ try{ return localStorage.getItem('eg-manja-' + k + '-' + uid()); }catch(e){ return null; } }
  function put(k, v){ try{ v == null ? localStorage.removeItem('eg-manja-'+k+'-'+uid()) : localStorage.setItem('eg-manja-'+k+'-'+uid(), v); }catch(e){} }
  function goal(){ var g = parseInt(get('goal'), 10); return g > 0 && g <= GMAX ? g : 0; }

  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
  function sv(p, tag, at, text){ var e = document.createElementNS(NS, tag); for(var k in at) e.setAttribute(k, at[k]); if(text != null) e.textContent = text; p.appendChild(e); return e; }

  async function load(){
    var d = new Date(today()), from = iso(Date.UTC(d.getUTCFullYear(), d.getUTCMonth()-11, 1)), out = [], off = 0, r;
    do{   /* 서버가 한 번에 천 줄까지만 준다 */
      r = await fetcher('/rest/v1/eg_write_log?select=day,source,chars&day=gte.' + from + '&order=day.asc,source.asc&limit=1000&offset=' + off) || [];
      out = out.concat(r); off += r.length;
    }while(r.length === 1000);
    rows = out.map(function(x){ return { t:Date.parse(x.day), s:x.source, c:Number(x.chars) || 0 }; });
  }
  function byDay(){ var m = {}; (rows||[]).forEach(function(r){ m[r.t] = (m[r.t]||0) + r.c; }); return m; }
  function todaySum(){ return byDay()[today()] || 0; }

  /* 막대 묶음 — { label, tip, v(하루 글자 수 또는 하루 평균), tick } */
  function series(){
    var m = byDay(), T = today(), first = rows.length ? rows[0].t : T, bars = [], start, i;
    function avg(a, b){ a = Math.max(a, first); b = Math.min(b, T); if(a > b) return 0;
      var s = 0; for(var t = a; t <= b; t += DAY) s += m[t]||0; return s / ((b-a)/DAY + 1); }
    if(tab === 'd7' || tab === 'd30'){
      var N = tab === 'd7' ? 7 : 30; start = T - (N-1)*DAY;
      for(i = 0; i < N; i++){ var t = start + i*DAY;
        bars.push({ v:m[t]||0, tip:md(t), tick: N === 7 ? (t === T ? '오늘' : '일월화수목금토'[new Date(t).getUTCDay()]) : ((N-1-i) % 7 === 0 ? (t === T ? '오늘' : md(t)) : '') }); }
    }else if(tab === 'm6'){
      start = T - 26*7*DAY + DAY; var pm = -1;
      for(i = 0; i < 26; i++){ var a = start + i*7*DAY, b = a + 6*DAY, mo = new Date(b).getUTCMonth();
        bars.push({ v:avg(a,b), tip:md(a) + ' ~ ' + md(b), mean:true, tick: (mo !== pm && i > 0) ? (mo+1) + '월' : '' }); pm = mo; }
    }else{
      var d = new Date(T), y = d.getUTCFullYear(), q = d.getUTCMonth(); start = Date.UTC(y, q-11, 1);
      for(i = 11; i >= 0; i--){ var a2 = Date.UTC(y, q-i, 1), b2 = Date.UTC(y, q-i+1, 0), dd = new Date(a2);
        bars.push({ v:avg(a2,b2), tip:dd.getUTCFullYear() + '. ' + (dd.getUTCMonth()+1), mean:true, tick:(dd.getUTCMonth()+1) + '월' }); }
    }
    var sum = 0; for(var k in m) if(+k >= start) sum += m[k];
    return { bars:bars, mean:avg(start, T), sum:sum, from:Math.max(start, first) };
  }

  function nice(v){ if(v <= 0) return 100; var p = Math.pow(10, Math.floor(Math.log10(v))), q = v/p;
    return Math.max(4, (q <= 1 ? 1 : q <= 2 ? 2 : q <= 4 ? 4 : q <= 6 ? 6 : q <= 8 ? 8 : 10) * p); }

  function tipOn(tip, wrap, x, y, strong, weak){
    tip.textContent = ''; tip.appendChild(el('b', '', strong)); tip.appendChild(el('span', '', weak)); tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(wrap.clientWidth - tip.offsetWidth, x - tip.offsetWidth/2)) + 'px';
    tip.style.top  = Math.max(0, y - tip.offsetHeight - 8) + 'px';
  }

  function columns(wrap, S){
    var W = Math.max(240, wrap.clientWidth), H = 236, L = 46, R = 70, T0 = 18, B = 26, g = goal(), N = S.bars.length;
    var mx = nice(Math.max.apply(null, S.bars.map(function(b){ return b.v; }).concat([S.mean, g * 1.08])));
    var y = function(v){ return T0 + (H-T0-B) * (1 - v/mx); }, slot = (W-L-R)/N, bw = Math.min(24, Math.max(3, slot*0.62));
    var s = sv(wrap, 'svg', { width:W, height:H, viewBox:'0 0 '+W+' '+H, role:'group', 'aria-label':'글자 수 막대그래프' });
    [0, mx/2, mx].forEach(function(v){
      sv(s, 'line', { x1:L, x2:W-R, y1:y(v), y2:y(v), stroke:GRID });
      sv(s, 'text', { x:L-7, y:y(v)+4, 'text-anchor':'end', class:'mj-ax' }, n(v)); });
    var tip = el('div', 'mj-tip'); tip.hidden = true;
    var lastTick = -99;
    S.bars.forEach(function(b, i){
      var x = L + slot*i + (slot-bw)/2, yy = y(b.v), h = y(0)-yy, r = Math.min(4, bw/2, h), cx = x + bw/2;
      var gp = sv(s, 'g', { class:'mj-bar', tabindex: b.v > 0 ? 0 : -1, role:'img', 'aria-label': b.tip + (b.mean ? ' 하루 평균 ' : ' ') + n(b.v) + '자' });
      sv(gp, 'rect', { x:L+slot*i, y:T0, width:slot, height:H-T0-B, fill:'transparent' });
      if(h > 0) sv(gp, 'path', { fill:BAR, d:'M'+x+','+y(0)+'V'+(yy+r)+'Q'+x+','+yy+' '+(x+r)+','+yy+'H'+(x+bw-r)+'Q'+(x+bw)+','+yy+' '+(x+bw)+','+(yy+r)+'V'+y(0)+'Z' });
      var on = function(){ if(b.v > 0) tipOn(tip, wrap, cx, yy, n(b.v) + '자', b.tip + (b.mean ? ' · 하루 평균' : '')); };
      gp.addEventListener('pointerenter', on); gp.addEventListener('focus', on); gp.addEventListener('click', on);
      gp.addEventListener('pointerleave', function(e){ if(e.pointerType === 'mouse') tip.hidden = true; });
      gp.addEventListener('blur', function(){ tip.hidden = true; });
      if(b.tick && cx - lastTick >= 30){ lastTick = cx;
        sv(s, 'text', { x:cx, y:H-8, 'text-anchor':'middle', class:'mj-ax' }, b.tick); }
    });
    /* 선 이름은 막대를 덮지 않게 오른쪽 여백에 둔다. 두 선이 붙으면 이름만 벌린다 */
    var ya = y(S.mean), yg = y(g), la = ya, lg = yg;
    if(g && S.mean > 0 && Math.abs(ya-yg) < 15){ var mid = (ya+yg)/2, k = ya < yg ? -7.5 : 7.5; la = mid+k; lg = mid-k; }
    var pe = { 'pointer-events':'none' };
    if(S.mean > 0){
      sv(s, 'line', Object.assign({ x1:L, x2:W-R, y1:ya, y2:ya, stroke:SUB, 'stroke-width':1.5, 'stroke-dasharray':'6 4' }, pe));
      sv(s, 'text', { x:W-R+6, y:la+4, class:'mj-lb' }, '평균 ' + n(S.mean)); }
    if(g){
      sv(s, 'line', Object.assign({ x1:L, x2:W-R, y1:yg, y2:yg, stroke:RED, 'stroke-width':2 }, pe));
      sv(s, 'text', { x:W-R+6, y:lg+4, class:'mj-lb mj-goal' }, '목표 ' + n(g)); }
    wrap.appendChild(tip);
  }

  /* 오늘 — 쓴 곳마다 한 줄. 빨간 목표선은 「모두」 줄과 같은 자로 잰다 */
  function todayRows(wrap){
    var T = today(), list = rows.filter(function(r){ return r.t === T && r.c > 0; }).sort(function(a,b){ return b.c-a.c; });
    var sum = todaySum(), g = goal(), mx = Math.max(sum, g*1.08, 1);
    var t = el('div', 'mj-today');
    [{ s:null, c:sum }].concat(list).forEach(function(r){
      var row = el('div', 'mj-row' + (r.s ? '' : ' all'));
      row.appendChild(el('span', 'k', r.s ? (SRC[r.s] || '그 밖의 글') : '모두'));
      var tr = el('span', 'tr'), f = el('i'); f.style.width = (r.c/mx*100) + '%'; tr.appendChild(f);
      if(g){ var l = el('em'); l.style.left = (g/mx*100) + '%'; tr.appendChild(l); }
      row.appendChild(tr); row.appendChild(el('span', 'v', n(r.c) + '자')); t.appendChild(row); });
    if(g){ var c = el('div', 'mj-gcap'); c.appendChild(el('i')); c.appendChild(document.createTextNode('목표 ' + n(g) + '자')); t.appendChild(c); }
    wrap.appendChild(t);
  }

  function goalBox(){
    var g = goal(), w = el('div', 'mj-set'), head = el('button', 'mj-gbtn', g ? '하루 목표 ' + n(g) + '자 · 바꾸기' : '하루 목표 정하기');
    head.type = 'button'; head.setAttribute('aria-expanded', editing); head.onclick = function(){ editing = !editing; paint(); }; w.appendChild(head);
    if(!editing) return w;
    var save = function(v){ put('goal', v || null); editing = false; paint(); cheer(); };
    var p = el('div', 'mj-pick');
    GOALS.forEach(function(v){ var b = el('button', v === g ? 'on' : '', n(v) + '자'); b.type = 'button'; b.onclick = function(){ save(v); }; p.appendChild(b); });
    var f = el('form'), inp = el('input'), ok = el('button', '', '정하기');
    inp.type = 'number'; inp.min = 1; inp.max = GMAX; inp.step = 1; inp.required = true; inp.inputMode = 'numeric'; inp.placeholder = '직접'; inp.setAttribute('aria-label', '하루 목표 글자 수');
    f.appendChild(inp); f.appendChild(ok); f.onsubmit = function(e){ e.preventDefault(); save(parseInt(inp.value, 10)); }; p.appendChild(f);
    if(g){ var x = el('button', 'no', '목표 없이'); x.type = 'button'; x.onclick = function(){ save(0); }; p.appendChild(x); }
    w.appendChild(p); return w;
  }

  function paint(){
    if(!box) return; box.textContent = ''; lastW = box.clientWidth;
    var root = el('div', 'mj'), tabs = el('div', 'wtabs'); box.appendChild(root);
    TABS.forEach(function(t){ var b = el('button', t[0] === tab ? 'on' : '', t[1]); b.type = 'button'; b.setAttribute('aria-pressed', t[0] === tab);
      b.onclick = function(){ tab = t[0]; paint(); }; tabs.appendChild(b); });
    root.appendChild(tabs);
    if(!rows){ root.appendChild(el('div', 'poster-load', failed ? '글자 수를 불러오지 못했습니다.' : '세는 중…')); return; }
    var S = tab === 'd1' ? null : series(), hd = el('div', 'mj-hd');
    hd.appendChild(el('span', 'k', S ? '하루 평균' : '오늘 쓴 글자'));
    var big = el('strong', '', n(S ? S.mean : todaySum())); big.appendChild(el('small', '', '자')); hd.appendChild(big);
    hd.appendChild(el('span', 's', S ? '모두 ' + n(S.sum) + '자' + (rows.length ? ' · ' + md(S.from) + '부터 오늘까지' : '') : md(today())));
    root.appendChild(hd);
    var wrap = el('div', 'mj-wrap'); root.appendChild(wrap);
    S ? columns(wrap, S) : todayRows(wrap);
    if(S && (tab === 'm6' || tab === 'y1')) root.appendChild(el('p', 'mj-note', '막대 하나는 ' + (tab === 'm6' ? '이레' : '한 달') + ' 동안의 하루 평균입니다.'));
    root.appendChild(goalBox());
    if(S && rows.length){   /* 숫자로 보기 — 막대를 못 짚는 분도 같은 값을 읽는다 */
      var d = el('details', 'mj-tab'); d.appendChild(el('summary', '', '숫자로 보기')); var tb = el('table');
      S.bars.slice().reverse().forEach(function(b){ if(b.v <= 0) return; var r = el('tr'); r.appendChild(el('th', '', b.tip)); r.appendChild(el('td', '', n(b.v) + '자')); tb.appendChild(r); });
      d.appendChild(tb); root.appendChild(d); }
    root.appendChild(el('p', 'mj-note', '2027년 1월 1일부터 저장하신 글의 늘어난 글자를 셉니다. 글 내용은 적지 않으며, 본인만 보실 수 있습니다.'));
  }

  /* ══ 축포 — 목표를 넘은 날, 만자기를 펼 때 하루 한 번 ══ */
  function cheer(){
    var g = goal(), T = iso(today());
    if(!g || !rows || !box || !box.offsetParent || todaySum() < g || get('cheer') === T) return;
    put('cheer', T);
    var m = el('div', 'mj-cheer', '오늘 목표 ' + n(g) + '자를 넘으셨습니다'); m.setAttribute('role', 'status'); document.body.appendChild(m);
    setTimeout(function(){ m.remove(); }, 4600);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = el('canvas', 'mj-fire'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, P = [], t0 = performance.now(), shot = 0, prev = t0;
    c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    var C = ['#f0c75e','#e4572e','#f7ead0','#7fb38a','#6fa3d8','#d88bb0'];
    (function frame(now){
      var e = now - t0, dt = Math.min(40, now - prev)/16.7; prev = now;
      while(shot < 12 && e > shot*260){
        var bx = W*(.15+Math.random()*.7), by = H*(.14+Math.random()*.38), col = C[shot % C.length];
        for(var i = 0; i < 110; i++){ var a = Math.random()*6.283, v = 1+Math.random()*8;
          P.push({ x:bx, y:by, vx:Math.cos(a)*v, vy:Math.sin(a)*v, l:1, c:Math.random() < .25 ? '#fff3cf' : col, r:1.6+Math.random()*2.2 }); }
        shot++; }
      x.clearRect(0, 0, W, H);
      P = P.filter(function(p){ p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= .975; p.vy = p.vy*.975 + .05*dt; p.l -= .011*dt; if(p.l <= 0) return false;
        x.globalAlpha = p.l; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); return true; });
      if(e > 4200) c.classList.add('off');
      if(e < 7000 && (P.length || shot < 12)) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  async function refresh(){ try{ await load(); failed = false; }catch(e){ failed = true; console.warn('[EG] 만자기', e); } }
  async function side(){ await refresh(); paintSide(); }
  function paintSide(){ var s = document.getElementById('mj-side'); if(s) s.textContent = rows ? '오늘 ' + n(todaySum()) + '자' : ''; }
  async function draw(){ paint(); await refresh(); paintSide(); paint(); cheer(); }

  window.egManja = { mount:function(b, f, u){ box = b; fetcher = f; who = u;
      addEventListener('resize', function(){ if(box.offsetParent && box.clientWidth !== lastW && !editing) paint(); });
      document.addEventListener('visibilitychange', function(){ if(!document.hidden && box.offsetParent && !editing) draw(); });
    }, draw:draw, side:side };
})();
