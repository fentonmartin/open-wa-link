/* Apply the saved theme (or the system one) and language before paint, same as fen.my.id. */
(function () {
  var h = document.documentElement, t = 'dark';
  try {
    t = localStorage.getItem('fen-theme');
    if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    var l = localStorage.getItem('tools-lang');
    if (l === 'en' || l === 'id') h.lang = l;
  } catch (e) { t = 'dark'; }
  h.classList.remove('dark', 'light');
  h.classList.add(t);
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', t === 'light' ? '#9aa3b0' : '#0b0d10');
})();
