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
