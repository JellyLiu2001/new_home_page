// Visit stats with GoatCounter: no cookies, no personal data, so no consent banner is needed.
// Off until CODE is filled in: put the account code here, e.g. 'jelly' for https://jelly.goatcounter.com
// Visits from the owner's own devices are skipped: the admin page sets localStorage skipgc = 't' on login.
(function () {
  var CODE = '';
  if (!CODE || !/^[a-z0-9-]+$/.test(CODE)) return;
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) || location.protocol === 'file:') return;
  try { if (localStorage.getItem('skipgc') === 't') return; } catch (e) {}
  var notFound = !!document.querySelector('meta[name="robots"][content="noindex"]') && /404/.test(document.title);
  window.goatcounter = {
    path: function (p) {
      p = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
      return notFound ? '404 ' + p : p;
    }
  };
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.setAttribute('data-goatcounter', 'https://' + CODE + '.goatcounter.com/count');
  document.head.appendChild(s);
})();
