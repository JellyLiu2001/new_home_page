// Visit stats. Both options below are free, use no cookies and collect no personal data, so no consent banner is needed.
// Off until one of them is filled in:
//   CF_TOKEN: Cloudflare Web Analytics token (dash.cloudflare.com → Analytics & Logs → Web Analytics → Add a site;
//             the token is the value of "token" in the snippet it shows)
//   GC_CODE:  GoatCounter account code, e.g. 'jelly' for https://jelly.goatcounter.com
// Visits from the owner's own devices are skipped: the admin page sets localStorage skipgc = 't' on login.
(function () {
  var CF_TOKEN = '';
  var GC_CODE = '';
  if (!CF_TOKEN && !GC_CODE) return;
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname) || location.protocol === 'file:') return;
  try { if (localStorage.getItem('skipgc') === 't') return; } catch (e) {}
  var s = document.createElement('script');
  s.async = true;
  if (/^[0-9a-f]{32}$/i.test(CF_TOKEN)) {
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_TOKEN, spa: false }));
  } else if (/^[a-z0-9-]+$/.test(GC_CODE)) {
    var notFound = /404/.test(document.title) && !!document.querySelector('meta[name="robots"][content="noindex"]');
    window.goatcounter = {
      path: function () {
        var p = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
        return notFound ? '404 ' + p : p;
      }
    };
    s.src = 'https://gc.zgo.at/count.js';
    s.setAttribute('data-goatcounter', 'https://' + GC_CODE + '.goatcounter.com/count');
  } else return;
  document.head.appendChild(s);
})();
