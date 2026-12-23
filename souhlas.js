// M&T Servis – lišta souhlasu s cookies a Google Analytics
// Volba návštěvníka: localStorage 'mt_souhlas' ('ano' / 'ne'). ?matdev=1 vypne GA i lištu na tomto zařízení.

(function () {
  var GA_ID = 'G-Z3Z3QHH5T7';
  var GAS_URL = 'https://script.google.com/macros/s/AKfycbzytqpchcUuufLG6G56OhK6NtBMWwudBH4aZMDVFK8PRXt7x4dOeWFxqwP1Ab4E67c0rw/exec';
  var p = new URLSearchParams(location.search);

  // VIN z odkazu (?vin=…) vyjmout z adresy dřív, než se spustí měření – GA by jinak dostalo celou URL.
  // Stránky ho čtou z window.MT_VIN; pro obnovení stránky zůstává v history.state.
  try {
    window.MT_VIN = p.get('vin') || (history.state && history.state.mtVin) || '';
    if (p.has('vin')) {
      var bezVin = new URLSearchParams(location.search);
      bezVin.delete('vin');
      var zb = bezVin.toString();
      history.replaceState({ mtVin: window.MT_VIN }, '', location.pathname + (zb ? '?' + zb : '') + location.hash);
    }
  } catch (e) {}
  if (p.get('matdev') === '1') { try { localStorage.setItem('matdev', '1'); } catch (e) {} }
  if (p.get('matdev') === '0') { try { localStorage.removeItem('matdev'); } catch (e) {} }

  function cti(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function zapis(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Zkoušky mimo ostrý web (localhost, github.io) se do Analytics nikdy nepočítají
  var vyvojar = cti('matdev') === '1' || !/^(www\.)?mat-servis\.cz$/.test(location.hostname);

  // Odkud návštěvník přišel – zapamatuje se na první stránce návštěvy (sessionStorage,
  // po zavření záložky zmizí), aby ho rezervace poslala do sloupce Zdroj, i když
  // zákazník přišel třeba z Google profilu na úvod a k rezervaci se proklikal.
  // Žádné osobní údaje: jen UTM z odkazu, nebo cizí doména. Vyhodnocuje se stejně
  // jako ZDROJ_NAVSTEVY v prezuti.html.
  try {
    if (!sessionStorage.getItem('mt_zdroj')) {
      var utm = ['utm_source', 'utm_medium', 'utm_campaign'].map(function (k) { return p.get(k) || ''; }).filter(Boolean);
      var host = location.hostname.replace(/^www\./, '');
      var zdroj = '';
      if (utm.length) zdroj = utm.join(' / ');
      else if (p.has('fbclid')) zdroj = 'facebook (bez UTM)';
      else if (document.referrer) {
        var odkud = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (odkud !== host) zdroj = 'odkaz z ' + odkud;
      } else zdroj = 'přímo / neznámý';
      if (zdroj) sessionStorage.setItem('mt_zdroj', zdroj);
    }
  } catch (e) {}

  function spustGA() {
    if (vyvojar) return;
    window['ga-disable-' + GA_ID] = false;   // i když je GA načtené: po „Nesouhlasím“ a znovu „Souhlasím“ zase měří
    if (window.gtag) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GA_ID);
  }

  // Po odmítnutí: GA přestane posílat data a smažou se jeho cookies (_ga, _ga_…)
  function zastavGA() {
    window['ga-disable-' + GA_ID] = true;
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n.indexOf('_ga') !== 0) return;
      var d = location.hostname.replace(/^www\./, '');
      ['', '; domain=' + d, '; domain=.' + d].forEach(function (dom) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + dom;
      });
    });
  }

  function zavriListu() {
    var l = document.getElementById('mt-souhlas');
    if (l) l.parentNode.removeChild(l);
  }

  function ukazListu() {
    if (vyvojar || document.getElementById('mt-souhlas')) return document.getElementById('mt-souhlas');
    if (!document.getElementById('mt-souhlas-styl')) {
      var styl = document.createElement('style');
      styl.id = 'mt-souhlas-styl';
      styl.textContent =
        '#mt-souhlas{background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 16px 18px;' +
        'font:13px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#475569;}' +
        '#mt-souhlas .mts-in{max-width:640px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;}' +
        '#mt-souhlas p{margin:0;flex:1 1 220px;}' +
        '#mt-souhlas a{color:#1d4ed8;text-decoration:none;font-weight:600;}' +
        '#mt-souhlas .mts-tl{display:flex;gap:8px;margin-left:auto;}' +
        '#mt-souhlas button{font:600 13px Inter,system-ui,sans-serif;border-radius:10px;padding:8px 14px;cursor:pointer;' +
        'background:#fff;color:#334155;border:1px solid #cbd5e1;}' +
        '#mt-souhlas .mts-ano{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe;}';
      document.head.appendChild(styl);
    }
    var l = document.createElement('div');
    l.id = 'mt-souhlas';
    l.setAttribute('role', 'region');
    l.setAttribute('aria-label', 'Souhlas s cookies');
    l.innerHTML =
      '<div class="mts-in"><p>Tento web používá cookies ke statistice návštěvnosti. ' +
      '<a href="zasady.html#cookies">Více</a></p>' +
      '<div class="mts-tl"><button type="button" class="mts-ne">Nesouhlasím</button>' +
      '<button type="button" class="mts-ano">Souhlasím</button></div></div>';
    l.querySelector('.mts-ano').onclick = function () { zapis('mt_souhlas', 'ano'); zavriListu(); spustGA(); };
    l.querySelector('.mts-ne').onclick = function () { zapis('mt_souhlas', 'ne'); zastavGA(); zavriListu(); };
    document.body.appendChild(l);
    return l;
  }

  // Znovu ukáže lištu (odkaz „Změnit nastavení cookies“ v zásadách)
  window.mtSouhlasZmenit = function () {
    try { localStorage.removeItem('mt_souhlas'); } catch (e) {}
    var l = ukazListu();
    if (l && l.scrollIntoView) l.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  // Nastavení webu z GAS; během jedné návštěvy se zjišťuje jen jednou
  function zjistiRezim(hotovo) {
    var r = null;
    try { r = sessionStorage.getItem('mt_nast'); } catch (e) {}
    if (r === '0' || r === '1') return hotovo(r === '1');
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var limit = ctrl ? setTimeout(function () { ctrl.abort(); }, 6000) : null;
    fetch(GAS_URL + '?action=nastaveni_webu', { redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (x) { return x.json(); })
      .then(function (d) {
        clearTimeout(limit);
        if (!d || !d.ok) return;
        try { sessionStorage.setItem('mt_nast', d.ga === 'po_souhlasu' ? '1' : '0'); } catch (e) {}
        hotovo(d.ga === 'po_souhlasu');
      })
      .catch(function () { clearTimeout(limit); });
  }

  var volba = cti('mt_souhlas');
  if (vyvojar) return;
  if (volba === 'ano') { spustGA(); return; }
  if (volba === 'ne') { zastavGA(); return; }
  // Lišta patří až na konec stránky → přidat, až je celá stránka načtená
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ukazListu);
  else ukazListu();
  zjistiRezim(function (vyzadovat) {
    if (!vyzadovat && cti('mt_souhlas') !== 'ne') spustGA();
  });
})();
