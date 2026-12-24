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
    });
  });
})();
