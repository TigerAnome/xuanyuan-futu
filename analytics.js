/* Anonymous pageview and click collection for five666.com. No form values or birth data.
   Also records UTM source parameters and the two conversion buttons (生成壁纸 / 掷筊). */
(function () {
  'use strict';
  try {
    boot();
  } catch (e) {}

  function boot() {
    if (window.__f566Analytics) return;
    var host = location.hostname;
    if (host !== 'five666.com' && host !== 'www.five666.com') return;
    var path = String(location.pathname || '');
    if (path.indexOf('/stats') === 0) return;
    var search = String(location.search || '');
    if (/(?:^|[?&])_notrack=1(?:&|$)/.test(search)) return;
    try {
      if (localStorage.getItem('f566_notrack') === '1') return;
    } catch (e) {}
    window.__f566Analytics = 1;

    var ENDPOINT = 'https://five666-analytics.anome-stats.workers.dev/api/collect';
    var visitorId = persistentId(localStorage, 'f566_vid');
    var sessionId = persistentId(sessionStorage, 'f566_sid');

    // UTM attribution: remember utm_source / utm_medium / utm_campaign for this browser session.
    var utm = readUtm();

    function cleanUtm(v) {
      return String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
    }

    function readUtm() {
      var found = null;
      try {
        var q = new URLSearchParams(String(location.search || ''));
        var s = cleanUtm(q.get('utm_source')), m = cleanUtm(q.get('utm_medium')), c = cleanUtm(q.get('utm_campaign'));
        if (s || m || c) {
          found = { utm_source: s, utm_medium: m, utm_campaign: c };
          try { sessionStorage.setItem('f566_utm', JSON.stringify(found)); } catch (e) {}
        }
      } catch (e) {}
      if (!found) {
        try {
          var saved = sessionStorage.getItem('f566_utm');
          if (saved) {
            var o = JSON.parse(saved);
            if (o && typeof o === 'object') found = { utm_source: cleanUtm(o.utm_source), utm_medium: cleanUtm(o.utm_medium), utm_campaign: cleanUtm(o.utm_campaign) };
          }
        } catch (e) {}
      }
      return found || { utm_source: '', utm_medium: '', utm_campaign: '' };
    }

    // Conversion buttons: 「生成壁纸」 (#generate on /calc/) and 「掷筊」 (#divination-button on the homepage).
    function conversionOf(el) {
      if (!el || !el.closest) return '';
      if (el.closest('#generate')) return 'generate_wallpaper';
      if (el.closest('#divination-button')) return 'jiaobei';
      return '';
    }

    function randomId() {
      try {
        if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
      } catch (e) {}
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    }

    function persistentId(store, key) {
      try {
        var cur = store.getItem(key);
        if (cur) return String(cur);
        var id = randomId();
        store.setItem(key, id);
        return id;
      } catch (e) {
        return randomId();
      }
    }

    function clip(value, max) {
      return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
    }

    function looksPersonal(text) {
      var t = String(text || '').replace(/\s+/g, ' ').trim();
      if (!t) return false;
      if (/^\d{1,4}$/.test(t)) return true;
      if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(t)) return true;
      if (/\d{4}\s*[-/.年]\s*\d{1,2}/.test(t)) return true;
      if (/[阳農农]历/.test(t) && /\d/.test(t)) return true;
      return false;
    }

    function textOf(node) {
      if (!node) return '';
      var raw = '';
      if (node.isConnected && typeof node.innerText === 'string') raw = node.innerText;
      else raw = node.textContent || '';
      return String(raw).replace(/\s+/g, ' ').trim();
    }

    function labelledBy(el) {
      if (!el || !el.getAttribute) return '';
      var ids = el.getAttribute('aria-labelledby');
      if (!ids) return '';
      var parts = ids.split(/\s+/);
      var out = [];
      for (var i = 0; i < parts.length; i++) {
        var n = document.getElementById(parts[i]);
        if (n) out.push(textOf(n));
      }
      return out.join(' ').trim();
    }

    function caption(lab) {
      var clone = lab.cloneNode(true);
      var drop = clone.querySelectorAll('input, textarea, select, small');
      for (var i = 0; i < drop.length; i++) {
        if (drop[i].parentNode) drop[i].parentNode.removeChild(drop[i]);
      }
      return textOf(clone);
    }

    function visibleText(el) {
      if (el.querySelector && el.querySelector('input, textarea, select')) {
        var clone = el.cloneNode(true);
        var fields = clone.querySelectorAll('input, textarea, select');
        for (var i = 0; i < fields.length; i++) {
          if (fields[i].parentNode) fields[i].parentNode.removeChild(fields[i]);
        }
        return textOf(clone);
      }
      return textOf(el);
    }

    function isField(el) {
      return !!el.closest('input, textarea, select, option, [role="option"], [role="listbox"], [role="spinbutton"]');
    }

    function isOutput(el) {
      return !!el.closest('[data-track-private], [role="status"], [aria-live]');
    }

    function isChrome(el) {
      var tag = el.tagName;
      if (tag === 'A' || tag === 'BUTTON' || tag === 'SUMMARY') return true;
      var role = el.getAttribute('role') || '';
      return role === 'button' || role === 'link' || role === 'tab' || role === 'menuitem';
    }

    function labelOf(el) {
      var marked = el.getAttribute('data-track-label');
      if (marked && !looksPersonal(marked)) return clip(marked, 120);
      var aria = el.getAttribute('aria-label');
      if (aria && !looksPersonal(aria)) return clip(aria, 120);

      if (isField(el)) {
        var field = el.closest('input, textarea, select, option, [role="option"], [role="listbox"], [role="spinbutton"]') || el;
        var lab = field.closest('label');
        var name = lab ? caption(lab) : '';
        if (!name) {
          var box = field.closest('[role="listbox"], [role="group"], fieldset');
          if (box) {
            name = box.getAttribute('aria-label') || labelledBy(box);
            if (!name && box.tagName === 'FIELDSET') {
              var legend = box.querySelector('legend');
              name = legend ? textOf(legend) : '';
            }
          }
        }
        if (name && !looksPersonal(name)) return clip(name, 120);
      } else if (!(isOutput(el) && !isChrome(el))) {
        var text = visibleText(el);
        if (isOutput(el) && text.length > 40) text = '';
        if (text && !looksPersonal(text)) return clip(text, 120);
      }

      var alt = el.getAttribute('alt');
      if (alt && !looksPersonal(alt)) return clip(alt, 120);
      var title = el.getAttribute('title');
      if (title && !looksPersonal(title)) return clip(title, 120);
      if (el.id && !looksPersonal(el.id) && !isOutput(el)) return clip(el.id, 120);
      return '';
    }

    function headingIn(node) {
      if (!node || node.nodeType !== 1) return null;
      if (/^H[1-6]$/.test(node.tagName)) return node;
      return node.querySelector('h1, h2, h3, h4, h5, h6');
    }

    function nearestHeading(el) {
      var direct = el.closest('h1, h2, h3, h4, h5, h6');
      if (direct) return direct;
      var cur = el;
      while (cur && cur.parentElement && cur !== document.body) {
        var parent = cur.parentElement;
        var children = parent.children;
        var found = null;
        for (var i = 0; i < children.length; i++) {
          if (children[i] === cur) break;
          var h = headingIn(children[i]);
          if (h) found = h;
        }
        if (found) return found;
        cur = parent;
      }
      return null;
    }

    function sectionOf(el) {
      var node = el;
      while (node && node.nodeType === 1 && node !== document.documentElement) {
        var marked = node.getAttribute('data-track-section');
        if (marked && marked.trim()) return clip(marked, 80);
        var tag = node.tagName;
        if (tag === 'SECTION' && node.id) return clip(node.id, 80);
        if (tag === 'HEADER' || tag === 'NAV' || tag === 'FOOTER') return clip(node.id || tag.toLowerCase(), 80);
        node = node.parentElement;
      }
      var heading = nearestHeading(el);
      if (heading) {
        var ht = textOf(heading);
        if (ht && !looksPersonal(ht)) return clip(ht, 80);
      }
      var land = el.closest('main, article, dialog, section, [role="dialog"], [role="main"]');
      if (land) {
        var name = land.getAttribute('aria-label') || land.id || land.tagName.toLowerCase();
        if (name && !looksPersonal(name)) return clip(name, 80);
      }
      return 'page';
    }

    function hrefOf(el) {
      var link = el.closest('a');
      if (!link) return '';
      var href = link.getAttribute('href') || '';
      if (!href || looksPersonal(href)) return '';
      return href.slice(0, 300);
    }

    function pageLang() {
      var lang = document.documentElement.getAttribute('lang') || '';
      if (lang) return lang;
      try {
        return localStorage.getItem('futuLang') || localStorage.getItem('wuxing-lang') || '';
      } catch (e) {
        return '';
      }
    }

    function metrics() {
      var root = document.documentElement;
      var body = document.body;
      var docH = Math.max(root ? root.scrollHeight : 0, body ? body.scrollHeight : 0);
      var vw = window.innerWidth || 0;
      var vh = window.innerHeight || 0;
      var device = vw < 768 ? 'mobile' : vw < 1024 ? 'tablet' : 'desktop';
      return { doc_h: docH, vw: vw, vh: vh, device: device };
    }

    function clampPct(n) {
      if (!isFinite(n)) return 0;
      return Math.round(Math.max(0, Math.min(100, n)) * 100) / 100;
    }

    function base(type) {
      var m = metrics();
      return {
        event_type: type,
        visitor_id: visitorId,
        session_id: sessionId,
        path: String(location.pathname || ''),
        referrer: String(document.referrer || ''),
        page_lang: pageLang(),
        browser_lang: (navigator.language || ''),
        device: m.device,
        vw: m.vw,
        vh: m.vh,
        doc_h: m.doc_h,
        utm_source: utm.utm_source,
        utm_medium: utm.utm_medium,
        utm_campaign: utm.utm_campaign
      };
    }

    function send(payload) {
      var body;
      try {
        body = JSON.stringify(payload);
      } catch (e) {
        return;
      }
      try {
        if (navigator.sendBeacon) {
          var blob = new Blob([body], { type: 'text/plain' });
          if (navigator.sendBeacon(ENDPOINT, blob)) return;
        }
      } catch (e) {}
      try {
        fetch(ENDPOINT, {
          method: 'POST',
          body: body,
          headers: { 'Content-Type': 'text/plain' },
          keepalive: true,
          mode: 'cors',
          credentials: 'omit'
        }).catch(function () {});
      } catch (e) {}
    }

    function targetOf(event) {
      var raw = event.target;
      var el = raw && raw.nodeType === 1 ? raw : (raw && raw.parentElement);
      if (!el || !el.closest) return null;
      return el.closest('a, button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="tab"], [role="menuitem"]') || el;
    }

    function trackClick(event) {
      var el = targetOf(event);
      if (!el || !el.tagName) return;
      var m = metrics();
      var docW = Math.max(document.documentElement.scrollWidth || 0, window.innerWidth || 0, 1);
      var payload = base('click');
      payload.section = sectionOf(el);
      payload.el_tag = String(el.tagName || '').toLowerCase();
      payload.el_label = labelOf(el);
      payload.el_href = hrefOf(el);
      payload.x_pct = clampPct((event.pageX || 0) / docW * 100);
      payload.y_pct = clampPct((event.pageY || 0) / Math.max(m.doc_h, 1) * 100);
      payload.y_px = Math.round(event.pageY || 0);
      var conv = conversionOf(el);
      if (conv) payload.conv = conv;
      send(payload);
    }

    send(base('pageview'));
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        try { send(base('pageview')); } catch (e) {}
      }
    });
    document.addEventListener('click', function (event) {
      try { trackClick(event); } catch (e) {}
    }, true);
  }
})();
