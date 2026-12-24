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

// 折りたたみのある一覧：検索に合うものだけを開いて見せる（テーマ別ページ）・まとめて開閉する（国ページ）
(function () {
  document.querySelectorAll('button[data-fold]').forEach(function (b) {
    b.addEventListener('click', function () {
      b.closest('section').querySelectorAll('details.fold').forEach(function (d) { d.open = b.getAttribute('data-fold') === 'open'; });
    });
  });
  var q = document.getElementById('q');
  var all = document.querySelectorAll('details.fold-all');
  if (!q || !all.length) return;
  q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase();
    function has(text) { return text.toLowerCase().indexOf(v) >= 0; }
    all.forEach(function (box) {
      var total = 0;
      var areas = box.querySelectorAll('details.fold');
      areas.forEach(function (d) {
        // 島や国の名前に合うときはその中をすべて、そうでなければ合うものだけを出す
        var byArea = !v || has(d.getAttribute('data-area'));
        var hit = 0;
        d.querySelectorAll('[data-item]').forEach(function (li) {
          var ok = byArea || has(li.getAttribute('data-item'));
          li.style.display = ok ? '' : 'none';
          if (ok) hit++;
        });
        d.style.display = hit ? '' : 'none';
        d.open = !!v && hit > 0;
        total += hit;
      });
      if (!total) areas.forEach(function (d) { // 「カリブ」のように見出しの名前だけに合うときは、全部の島を閉じたまま並べる
        d.style.display = '';
        d.querySelectorAll('[data-item]').forEach(function (li) { li.style.display = ''; });
      });
      box.open = !!v;
    });
  });
})();
