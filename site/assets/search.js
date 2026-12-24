// トップページの国名検索・テーマ別ページの料理名検索
(function () {
  var q = document.getElementById('q');
  if (!q) return;
  q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase();
    document.querySelectorAll('section.region').forEach(function (sec) {
      var shown = 0;
      sec.querySelectorAll(':scope > ul > li').forEach(function (li) {
        var el = li.querySelector('[data-name]');
        var hit = !v || el.getAttribute('data-name').toLowerCase().indexOf(v) >= 0;
        li.style.display = hit ? '' : 'none';
        if (hit) shown++;
      });
      sec.style.display = shown ? '' : 'none';
    });
  });
})();

// 世界遺産ページ：検索に合う遺産だけを開いて見せる・まとめて開閉する
(function () {
  var all = document.querySelectorAll('details.wh');
  if (!all.length) return;
  var q = document.getElementById('q');
  function setAll(open) { all.forEach(function (d) { d.open = open; }); }
  document.getElementById('wh-open').addEventListener('click', function () { setAll(true); });
  document.getElementById('wh-close').addEventListener('click', function () { setAll(false); });
  q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase();
    all.forEach(function (d) {
      // 国名に合うときはその国の遺産をすべて、そうでなければ合う遺産だけを出す
      var byCountry = !v || d.getAttribute('data-country').toLowerCase().indexOf(v) >= 0;
      var hit = 0;
      d.querySelectorAll('[data-item]').forEach(function (li) {
        var ok = byCountry || li.getAttribute('data-item').toLowerCase().indexOf(v) >= 0;
        li.style.display = ok ? '' : 'none';
        if (ok) hit++;
      });
      d.open = !!v && hit > 0;
    });
  });
})();

// 折りたたみのある国：検索に合うものだけを開いて見せる（テーマ別ページ）
(function () {
  var q = document.getElementById('q');
  var all = document.querySelectorAll('details.fold');
  if (!q || !all.length) return;
  q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase();
    all.forEach(function (d) {
      var items = [].slice.call(d.querySelectorAll('[data-item]'));
      var hits = items.filter(function (li) { return li.getAttribute('data-item').toLowerCase().indexOf(v) >= 0; });
      if (!hits.length) hits = items; // 国名だけに合うときは全部見せる
      items.forEach(function (li) { li.style.display = hits.indexOf(li) >= 0 ? '' : 'none'; });
      // 合うものがない地域の見出しは隠す
      d.querySelectorAll('li.area').forEach(function (h) {
        var shown = false;
        for (var li = h.nextElementSibling; li && !li.classList.contains('area'); li = li.nextElementSibling) if (li.style.display !== 'none') shown = true;
        h.style.display = shown ? '' : 'none';
      });
      d.open = !!v;
      // 検索中は国・島のボタンを隠し、選択は「すべて」に戻す
      var picker = d.querySelector('.picker');
      if (!picker) return;
      picker.style.display = v ? 'none' : '';
      pressArea(picker, picker.firstElementChild);
    });
  });
})();

// 国ページの「国・島を選ぶ」ボタン：選んだ国・島の基本情報と観光スポットだけを見せる
(function () {
  var picker = document.querySelector('section.sec .picker');
  if (!picker) return;
  var info = picker.closest('section');
  var areas = [].slice.call(document.querySelectorAll('div.area'));
  var again = document.createElement('button');
  again.type = 'button'; again.className = 'pick-again'; again.textContent = '↑ 国・島を選び直す'; again.hidden = true;
  areas[0].closest('section').appendChild(again);
  again.addEventListener('click', function () { picker.scrollIntoView({ behavior: 'smooth' }); });

  picker.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var pick = btn.getAttribute('data-area');
    pressArea(picker, btn);
    // 基本情報：行の太字の名前で選ぶ。1行も残らない枠は隠す
    info.querySelectorAll('.spot').forEach(function (card) {
      var shown = 0;
      card.querySelectorAll('li').forEach(function (li) {
        var ok = !pick || pick.split(' ').slice(1).join(' ') === li.querySelector('strong').textContent;
        li.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      card.style.display = shown ? '' : 'none';
    });
    // 観光スポット：地域の見出しと、次の見出しまでのカード
    areas.forEach(function (area) {
      var ok = !pick || area.querySelector('h3').textContent.replace('📍 ', '') === pick;
      for (var el = area; el && (el === area || el.classList.contains('spot')); el = el.nextElementSibling) el.style.display = ok ? '' : 'none';
    });
    again.hidden = !pick;
    if (pick) showBelow(picker);
  });
})();

// テーマ別ページの折りたたみの中の「国・島を選ぶ」ボタン：選んだ国・島の行だけを見せる
document.querySelectorAll('details.fold .picker').forEach(function (picker) {
  picker.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var pick = btn.getAttribute('data-area');
    pressArea(picker, btn);
    var ok = true;
    picker.nextElementSibling.querySelectorAll('li').forEach(function (li) {
      if (li.classList.contains('area')) ok = !pick || li.textContent.replace('📍 ', '') === pick;
      li.style.display = ok ? '' : 'none';
    });
    if (pick) showBelow(picker);
  });
});

// 押したボタンだけを選択中にする
function pressArea(picker, btn) {
  picker.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
}
// 選んだ結果が画面の下に隠れるときは、見える所まで動かす
function showBelow(picker) {
  var bottom = picker.getBoundingClientRect().bottom;
  if (bottom > window.innerHeight * 0.5) window.scrollBy({ top: bottom - window.innerHeight * 0.35, behavior: 'smooth' });
}
