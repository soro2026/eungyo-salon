/* ══════════════════════════════════════════════════════════════════════════
   eg_lecture_keep.js — 인문학 포럼 강연을 분더카머 1층 청음실에 담는다 (1210 소로)
   「음반처럼, 좋은 강의는 자기 분더카머 1층에 저장 · 청음실에서 다시 보게」.
   ⭐ 음반과 같은 장부(heritage_rentals) · 같은 온도(art_price) · 갈래 'lecture' 일곱 칸.
     여덟째가 들어오면 가장 오래 곁에 둔 강연이 포럼으로 돌아간다(rent_item 이 갈래마다 센다).
   ⭐ 담는 문은 오늘 상영 중인 강연에만 — 서버(keep_lecture → lecture_on_today)가 한 번 더 본다.
   ⚠ 두 집이 쓴다 — palais.html(데스크톱 무대) · m_forum.html(폰 상영표).
     폰 상영표는 supabase-js 를 안 싣는 가벼운 집이라 여기서는 생 REST 로만 부른다.
   쓰는 법:
     EGLectureKeep.state(filmId)            → Promise<{ in:bool, kept:bool, n:int }>
     EGLectureKeep.ask({ id, title }, done) → 확인 판을 띄우고, 담으면 done(결과)
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  var URL_ = "https://cyhlotwdisjvoxvfkpnd.supabase.co";
  var KEY  = "sb_publishable_jYYfQV_wQgMRFjSUuDq7xA_gWc9vsnR";
  var MINE = null;          /* [{ item_id, name }] 최근 것이 앞 */

  function sess(){ try{ return JSON.parse(localStorage.getItem("eungyo-auth")) || null; }catch(e){ return null; } }
  function exp(t){ try{ return JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).exp || 0; }catch(e){ return 0; } }
  async function token(){
    var s = sess(); if (!s || !s.access_token) return null;
    if (exp(s.access_token) - 60 > Date.now()/1000) return s.access_token;
    if (!s.refresh_token) return null;
    try{
      var r = await fetch(URL_ + "/auth/v1/token?grant_type=refresh_token", { method:"POST",
        headers:{ apikey:KEY, "Content-Type":"application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!r.ok) return null;
      var j = await r.json(); if (!j.access_token) return null;
      localStorage.setItem("eungyo-auth", JSON.stringify(Object.assign({}, s, j)));
      return j.access_token;
    }catch(e){ return null; }
  }
  function uid(){ var s = sess(); return s && s.user && s.user.id || null; }
  async function api(path, opt){
    var t = await token(); if (!t) throw new Error("로그인이 필요합니다");
    opt = opt || {};
    var r = await fetch(URL_ + path, Object.assign({}, opt, { headers: Object.assign({
      apikey:KEY, Authorization:"Bearer " + t, "Content-Type":"application/json" }, opt.headers || {}) }));
    var txt = await r.text(), j = null; try{ j = txt ? JSON.parse(txt) : null; }catch(e){}
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || ("요청 실패 " + r.status));
    return j;
  }
  function itemId(id){ return "htg_l" + String(id).padStart(3, "0"); }
  function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function josa(w, a, b){
    var c = String(w || "").trim().replace(/[〉」』)\]\s.]+$/, "").slice(-1), k = c.charCodeAt(0);
    if (k >= 0xAC00 && k <= 0xD7A3) return ((k - 0xAC00) % 28) ? a : b;
    return a + "(" + b + ")";
  }

  async function loadMine(){
    var u = uid(); if (!u){ MINE = []; return MINE; }
    var rows = await api("/rest/v1/heritage_rentals?user_id=eq." + u + "&returned_at=is.null"
      + "&select=item_id,created_at,heritage_items!inner(name,category)&heritage_items.category=eq.lecture"
      + "&order=created_at.desc&limit=7");
    MINE = (rows || []).map(function(r){ return { item_id:r.item_id, name:(r.heritage_items || {}).name || "" }; });
    return MINE;
  }

  async function state(filmId){
    if (!uid()) return { in:false, kept:false, n:0 };
    try{ await loadMine(); }catch(e){ return { in:false, kept:false, n:0 }; }
    return { in:true, kept: MINE.some(function(m){ return m.item_id === itemId(filmId); }), n: MINE.length };
  }

  /* ── 확인 판 — 종이빛 한 장. 두 집 어디에 떠도 같은 얼굴 ── */
  function css(){
    if (document.getElementById("eglkCss")) return;
    var st = document.createElement("style"); st.id = "eglkCss";
    st.textContent =
      "#eglk{position:fixed;inset:0;z-index:9800;display:none;place-items:center;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);padding:16px}"
      + "#eglk.on{display:grid}"
      + "#eglk .bx{width:min(92vw,430px);background:#f6efdd;color:#2a2318;border-radius:18px;padding:24px 22px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.5);font-family:'Noto Serif KR',serif}"
      + "#eglk h3{margin:0 0 10px;font-size:15px;line-height:1.7;word-break:keep-all}"
      + "#eglk p{margin:0 0 12px;font-size:13px;line-height:1.8;color:#5c4d36;word-break:keep-all}"
      + "#eglk .dots{display:flex;gap:6px;justify-content:center;margin:4px 0 8px}"
      + "#eglk .dots i{width:11px;height:11px;border-radius:50%;border:1px solid #b9a77f}"
      + "#eglk .dots i.on{background:#b9a77f}#eglk .dots i.new{background:#c9a437;border-color:#c9a437}#eglk .dots i.out{background:#e9dcc0;border-style:dashed}"
      + "#eglk button{font:inherit;font-size:14px;border-radius:22px;padding:10px 0;width:100%;cursor:pointer;margin-top:8px}"
      + "#eglk .go{background:#0d1f1d;color:#f6f0e2;border:0}#eglk .no{background:none;color:#6b5a3e;border:1px solid #cdbb92}"
      + "#eglkT{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9850;max-width:88vw;"
      + "background:rgba(28,20,12,.96);color:#ece3d0;border:1px solid rgba(216,184,96,.4);border-radius:22px;padding:10px 18px;font-size:13px;line-height:1.6;"
      + "text-align:center;opacity:0;pointer-events:none;transition:opacity .22s}#eglkT.on{opacity:1}";
    document.head.appendChild(st);
  }
  function toast(m){
    css();
    var t = document.getElementById("eglkT");
    if (!t){ t = document.createElement("div"); t.id = "eglkT"; document.body.appendChild(t); }
    t.textContent = m; t.classList.add("on");
    clearTimeout(toast._t); toast._t = setTimeout(function(){ t.classList.remove("on"); }, 3200);
  }

  async function ask(film, done){
    if (!film || !film.id) return;
    if (!uid()){ toast("로그인하시면 청음실에 담을 수 있습니다"); return; }
    css();
    try{ await loadMine(); }catch(e){ MINE = MINE || []; }
    if (MINE.some(function(m){ return m.item_id === itemId(film.id); })){ toast("이미 청음실에 있는 강연입니다"); return; }
    var price = 1;
    try{ var p = await api("/rest/v1/rpc/lecture_price", { method:"POST", body: JSON.stringify({ p_film_id: film.id }) }); if (p != null) price = Number(p); }catch(e){}
    var name = film.title || "오늘의 강연", k = MINE.length, oldest = k >= 7 ? MINE[k-1] : null, pr = price.toFixed(2);
    var box = document.getElementById("eglk");
    if (!box){ box = document.createElement("div"); box.id = "eglk"; document.body.appendChild(box);
      box.addEventListener("click", function(e){ if (e.target === box) box.classList.remove("on"); }); }
    box.innerHTML = '<div class="bx"><h3>〈' + esc(name) + '〉' + josa(name, "을", "를") + ' 청음실에 담을까요?</h3>'
      + '<p>' + (oldest
          ? '분더카머 1층 청음실 강연 선반에 꽂히고,<br>일곱 편이 다 차서 가장 오래된 〈' + esc(oldest.name) + '〉' + josa(oldest.name, "은", "는") + ' 포럼으로 돌아갑니다.<br>'
          : '분더카머 1층 청음실 강연 선반에 꽂힙니다.<br>상영일이 지나도 언제든 다시 들을 수 있습니다.<br>')
      + '황금사과 <b>' + pr + '알</b>이 듭니다.</p>'
      + '<div class="dots">' + Array.apply(null, { length:7 }).map(function(_, i){
          return '<i class="' + (i < k ? (oldest && i === 6 ? "out" : "on") : (i === k ? "new" : "")) + '"></i>'; }).join("") + '</div>'
      + '<p style="font-size:12px">강연 선반에는 일곱 편까지 꽂을 수 있습니다 · ' + (k ? "지금 <b>" + k + "편</b>" : "지금은 비어 있습니다") + '</p>'
      + '<button class="go">🍎 ' + pr + '알로 담기</button><button class="no">그만두기</button></div>';
    box.classList.add("on");
    box.querySelector(".no").onclick = function(){ box.classList.remove("on"); };
    box.querySelector(".go").onclick = async function(){
      box.classList.remove("on");
      try{
        var d = await api("/rest/v1/rpc/keep_lecture", { method:"POST", body: JSON.stringify({ p_film_id: film.id, p_title: film.title || null }) }) || {};
        var old = d.swapped_out, nw = d.name || name, paid = (d.price != null) ? Number(d.price).toFixed(2) : "";
        toast(old ? "〈" + old + "〉" + josa(old, "이", "가") + " 포럼으로 돌아가고 〈" + nw + "〉" + josa(nw, "이", "가") + " 청음실에 꽂힙니다 🍎" + paid
                  : "〈" + nw + "〉" + josa(nw, "이", "가") + " 청음실 강연 선반에 꽂힙니다 🍎" + paid);
        await loadMine().catch(function(){});
        if (typeof done === "function") done(d);
      }catch(e){ toast(e.message || "담지 못했습니다"); }
    };
  }

  window.EGLectureKeep = { state: state, ask: ask, toast: toast };
})();
