/* eg_count.js — 쓰기 칸 글자수 (0101 소로 「모든 쓰기에 이제 필수로」)
   쓰는 법: 글 칸에 data-eg-count 를 단다.
     data-eg-count        칸 바로 아래 오른쪽에 늘 보인다
     data-eg-count="row"  단추와 한 줄에 선 한마디 칸 — 줄 아래에, 글이 있을 때만 보인다
   세는 법은 베스페르 · 독서비행 · 책의 방과 같다(공백 포함 · value.length). maxlength 가 있으면 「12 / 50자」.
   ⚠ 코드로 value 를 바꾸거나 칸을 새로 그린 뒤에는 egCount(둘레) 를 한 번 부른다 — input 이 안 난다.
   ⚠ 세어서 보여 주기만 한다. 목표 · 재촉 · 저장은 두지 않는다(영혼 헌장 9.0). */
(function(){
  if (window.egCount) return;
  var css = document.createElement('style');
  css.textContent = '.eg-cnt{font-size:11.5px;line-height:1.5;text-align:right;margin-top:4px;opacity:.6;font-variant-numeric:tabular-nums}.eg-cnt[hidden]{display:none}';
  document.head.appendChild(css);

  function paint(el){
    var row = el.getAttribute('data-eg-count') === 'row';
    var anchor = row ? el.parentNode : el, out = anchor.nextElementSibling;
    if (!out || !out.classList.contains('eg-cnt')){
      out = document.createElement('div'); out.className = 'eg-cnt';
      anchor.insertAdjacentElement('afterend', out);
    }
    var n = el.value.length, max = el.maxLength;
    out.textContent = n.toLocaleString() + (max > 0 ? ' / ' + max.toLocaleString() : '') + '자';
    out.hidden = row && !n;
  }
  function on(e){ var t = e.target; if (t && t.hasAttribute && t.hasAttribute('data-eg-count')) paint(t); }
  document.addEventListener('input', on, true);
  document.addEventListener('focusin', on, true);

  window.egCount = function(root){ (root || document).querySelectorAll('[data-eg-count]').forEach(paint); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ window.egCount(); });
  else window.egCount();
})();
