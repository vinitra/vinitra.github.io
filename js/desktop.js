/* vinitra.sh — tiny window manager. No dependencies. */
(function () {
  'use strict';
  var MOBILE = function () { return window.matchMedia('(max-width: 820px)').matches; };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layer = document.querySelector('.windows');
  var dim = document.createElement('div'); dim.className = 'sheet-dim'; document.body.appendChild(dim);
  var wins = Array.prototype.slice.call(document.querySelectorAll('.win'));
  var byApp = {};
  wins.forEach(function (w) { byApp[w.dataset.app] = w; });
  var zTop = 20;
  var cascade = 0;

  /* ---------- boot ---------- */
  var boot = document.getElementById('boot');
  var bootEnding = false;
  function endBoot() { if (!boot || bootEnding) return; bootEnding = true; boot.classList.add('off'); setTimeout(function () { if (boot) boot.remove(); boot = null; }, 520); }
  if (boot) {
    if (REDUCED || sessionStorage.getItem('vs-booted')) { boot.remove(); boot = null; }
    else {
      var lines = [
        'vinitra.sh  v2026.12', 'loading /about ............. <ok>', 'mounting /research (29 papers) <ok>',
        'mounting /teaching /industry /awards <ok>', 'tail -f news.log ............ <ok>', 'starting window manager ..... <ok>', ''
      ];
      var pre = boot.querySelector('pre'); var i = 0;
      (function step() {
        if (i < lines.length) {
          pre.innerHTML += lines[i].replace('<ok>', '<span class="ok">ok</span>') + '\n'; i++;
          setTimeout(step, 90 + Math.random() * 110);
        } else { setTimeout(endBoot, 260); }
      })();
      sessionStorage.setItem('vs-booted', '1');
      boot.addEventListener('click', endBoot);
    }
  }

  /* ---------- helpers ---------- */
  function focusWin(w) {
    wins.forEach(function (x) { x.classList.remove('active'); });
    w.classList.add('active'); w.style.zIndex = ++zTop;
    syncChrome();
  }
  function place(w) {
    if (MOBILE() || w.dataset.placed) return;
    var W = layer.clientWidth, H = layer.clientHeight;
    var ww = Math.min(parseInt(w.dataset.w || 720, 10), W - 24);
    var hh = Math.min(parseInt(w.dataset.h || 560, 10), H - 90);
    w.style.width = ww + 'px'; w.style.height = hh + 'px';
    var left = w.dataset.x ? parseInt(w.dataset.x, 10) : Math.max(236, Math.round((W - ww) / 2) + 60) + (cascade % 6) * 26;
    var top = w.dataset.y ? parseInt(w.dataset.y, 10) : 28 + (cascade % 6) * 22;
    if (left + ww > W - 8) left = Math.max(8, W - ww - 8);
    if (top + hh > H - 80) top = 8;
    w.style.left = left + 'px'; w.style.top = top + 'px';
    w.dataset.placed = '1'; cascade++;
  }
  function openApp(app, opts) {
    var w = byApp[app]; if (!w) return;
    opts = opts || {};
    if (MOBILE()) wins.forEach(function (x) { if (x !== w) x.classList.add('hidden'); });
    place(w);
    if (w.classList.contains('hidden')) {
      w.classList.remove('hidden', 'closing', 'minimizing');
      if (!REDUCED) { w.classList.add('opening'); setTimeout(function () { w.classList.remove('opening'); }, 320); }
    }
    focusWin(w);
    if (!opts.silent && history.replaceState) history.replaceState(null, '', '#' + app);
    if (app === 'terminal') setTimeout(function () { var i = w.querySelector('input'); if (i) i.focus(); }, 60);
    if (!w.dataset.typed && w.querySelector('.win-prompt')) {
      w.dataset.typed = '1'; var cmdEl = w.querySelector('.win-prompt .cmd'), cur = w.querySelector('.win-prompt .cursor');
      var done = function () { w.classList.add('typed'); };
      if (cmdEl) {
        var txt = cmdEl.dataset.cmd || '', k = 0;
        setTimeout(done, 4000);   /* never leave the output stuck behind a stalled animation */
        if (REDUCED) { cmdEl.textContent = txt; done(); }
        else setTimeout(function tk() {
          if (k <= txt.length) { cmdEl.textContent = txt.slice(0, k++); setTimeout(tk, 52 + Math.random() * 46); }
          else { if (cur) cur.style.display = 'none'; done(); }
        }, 420);                  /* a beat before the first keystroke */
      } else done();
    }
  }
  function hideWin(w, cls) {
    if (REDUCED) { w.classList.add('hidden'); syncChrome(); return; }
    w.classList.add(cls);
    setTimeout(function () { w.classList.remove(cls); w.classList.add('hidden'); syncChrome(); }, 230);
  }
  function syncChrome() {
    if (MOBILE()) document.body.classList.toggle('sheet-open', wins.some(function (w) { return !w.classList.contains('hidden'); }));
    document.querySelectorAll('.dock-item[data-open]').forEach(function (d) {
      var w = byApp[d.dataset.open]; d.classList.toggle('run', !!w && !w.classList.contains('hidden'));
    });
    document.querySelectorAll('.menubar nav button').forEach(function (b) {
      var w = byApp[b.dataset.open]; b.classList.toggle('on', !!w && w.classList.contains('active') && !w.classList.contains('hidden'));
    });
  }
  dim.addEventListener('click', function () { var a = document.querySelector('.win:not(.hidden)'); if (a) hideWin(a, 'closing'); });
  window.vsOpen = openApp;
  var FRAMABLE = /^(www\.)?schole\.ai$/i;   /* ours, and it allows framing — app.schole.ai does not */
  function browse(url, title) {
    var w = byApp.browser, abs;
    try { abs = new URL(url, location.href); } catch (e) { abs = null; }
    var offsite = abs && abs.origin !== location.origin && !FRAMABLE.test(abs.hostname);
    /* other people's sites refuse to load inside a frame — give them a real tab */
    if (!w || MOBILE() || offsite) { window.open(abs ? abs.href : url, '_blank', 'noopener'); return; }
    var frame = w.querySelector('.browser-frame'), solo = w.querySelector('.browser-img');
    if (/\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(url)) {
      frame.src = 'about:blank'; frame.hidden = true; solo.hidden = false; solo.src = url;
      var im = new Image(); im.onload = function () {
        var maxW = layer.clientWidth - 40, maxH = layer.clientHeight - 100, chrome = 42 + 36;
        var sc = Math.min(1, maxW / im.naturalWidth, (maxH - chrome) / im.naturalHeight);
        var ww = Math.max(320, Math.round(im.naturalWidth * sc)), hh = Math.round(im.naturalHeight * sc) + chrome;
        w.style.width = ww + 'px'; w.style.height = hh + 'px'; w.style.left = Math.max(8, Math.round((layer.clientWidth - ww) / 2)) + 'px'; w.style.top = Math.max(8, Math.round((layer.clientHeight - hh) / 2) - 20) + 'px'; w.dataset.placed = '1';
      }; im.src = url;
    } else { solo.hidden = true; solo.src = ''; frame.hidden = false; if (w.dataset.imgSized) { delete w.dataset.placed; } }
    w.dataset.imgSized = /\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(url) ? '1' : '';
    var href = abs ? abs.href : url;
    if (!frame.hidden) frame.src = url;
    w.querySelector('.browser-url').textContent = href;
    w.querySelector('.browser-ext').href = href;
    var note = w.querySelector('.browser-note');
    if (note) note.hidden = !abs || abs.origin === location.origin || FRAMABLE.test(abs.hostname);
    w.querySelector('.win-title').firstChild.nodeValue = title || 'Browser';
    w.querySelector('.win-title .path').textContent = url;
    openApp('browser', { silent: true });
  }
  window.vsBrowse = browse;
  document.querySelectorAll('[data-browse]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      /* a modified click, or any click on a phone, keeps the link's own behaviour */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      if (el.tagName === 'A') { if (MOBILE()) return; e.preventDefault(); }
      browse(el.dataset.browse, el.dataset.btitle);
    });
  });
  /* every link opens inside the desktop Browser window (cmd/ctrl-click or the ↗ button still opens a real tab) */
  document.querySelectorAll('.win-body a[href], .desk-icons a[href], .dock a[href]').forEach(function (a) {
    if (a.classList.contains('browser-ext')) return;
    var h = a.getAttribute('href') || '';
    if (/^(mailto:|tel:|#)/i.test(h)) return;
    if (a.hostname && a.hostname !== location.hostname && !FRAMABLE.test(a.hostname)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; return; }
    a.addEventListener('click', function (e) {
      if (MOBILE() || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault(); e.stopPropagation();
      var title = (a.textContent || '').replace(/\s+/g, ' ').trim() || h;
      browse(a.href, title.length > 48 ? title.slice(0, 45) + '…' : title);
    });
  });

  /* ---------- wire launchers ---------- */
  document.querySelectorAll('[data-open]').forEach(function (el) {
    el.addEventListener('click', function () { openApp(el.dataset.open); });
  });
  document.querySelectorAll('.dicon').forEach(function (ic) {
    ic.addEventListener('focus', function () { ic.classList.add('sel'); });
    ic.addEventListener('blur', function () { ic.classList.remove('sel'); });
  });

  /* ---------- window chrome ---------- */
  wins.forEach(function (w) {
    w.addEventListener('pointerdown', function () { if (!w.classList.contains('active')) focusWin(w); });
    w.querySelector('.d-close').addEventListener('click', function (e) { e.stopPropagation(); hideWin(w, 'closing'); });
    w.querySelector('.d-min').addEventListener('click', function (e) { e.stopPropagation(); hideWin(w, 'minimizing'); });
    var mx = w.querySelector('.d-max');
    if (mx) mx.addEventListener('click', function (e) { e.stopPropagation(); w.classList.toggle('maxed'); });
    var tb = w.querySelector('.win-tb');
    tb.addEventListener('dblclick', function (e) { if (!e.target.closest('.dots') && !MOBILE()) w.classList.toggle('maxed'); });

    /* drag */
    var sx, sy, ox, oy, dragging = false;
    tb.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.dots') || MOBILE() || w.classList.contains('maxed')) return;
      dragging = true; sx = e.clientX; sy = e.clientY; ox = w.offsetLeft; oy = w.offsetTop;
      tb.setPointerCapture(e.pointerId); w.style.transition = 'none';
    });
    tb.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var L = layer.clientWidth, T = layer.clientHeight;
      var nl = Math.min(Math.max(ox + e.clientX - sx, -w.offsetWidth + 120), L - 120);
      var nt = Math.min(Math.max(oy + e.clientY - sy, 0), T - 48);
      w.style.left = nl + 'px'; w.style.top = nt + 'px';
    });
    tb.addEventListener('pointerup', function () {
      dragging = false; w.style.transition = '';
      if (w.offsetTop > layer.clientHeight - 70 && window.vsWaterY) {
        var sp = document.createElement('pre'); sp.className = 'splash'; sp.textContent = '  .  o  .\n ~~\\|/~~\n~~~~~~~~~~'; sp.style.left = (w.offsetLeft + w.offsetWidth / 2 - 40) + 'px'; sp.style.top = (vsWaterY() - 30) + 'px';
        document.body.appendChild(sp); setTimeout(function () { sp.remove(); }, 1400);
        hideWin(w, 'minimizing'); delete w.dataset.placed;
        setTimeout(function () { openApp(w.dataset.app, { silent: true }); }, 1100);
      }
    });
    tb.addEventListener('lostpointercapture', function () { dragging = false; w.style.transition = ''; });

    /* mobile: the window is a bottom sheet — drag the bar down to dismiss */
    var sy2 = 0, dy2 = 0, sheet = false;
    tb.addEventListener('pointerdown', function (e) {
      if (!MOBILE() || e.target.closest('.dots')) return;
      sheet = true; sy2 = e.clientY; dy2 = 0; w.style.transition = 'none';
      try { tb.setPointerCapture(e.pointerId); } catch (err) { }
    });
    tb.addEventListener('pointermove', function (e) {
      if (!sheet) return; dy2 = Math.max(0, e.clientY - sy2);
      if (dy2 > 2) w.style.transform = 'translateY(' + dy2 + 'px)';
    });
    function endSheet() {
      if (!sheet) return; sheet = false; w.style.transition = ''; w.style.transform = '';
      if (dy2 > 90) hideWin(w, 'closing');
    }
    tb.addEventListener('pointerup', endSheet); tb.addEventListener('pointercancel', endSheet);

    /* resize */
    var rz = w.querySelector('.win-resize'); var rs = false, rw, rh, rx, ry;
    if (rz) {
      rz.addEventListener('pointerdown', function (e) { rs = true; rx = e.clientX; ry = e.clientY; rw = w.offsetWidth; rh = w.offsetHeight; rz.setPointerCapture(e.pointerId); w.style.transition = 'none'; e.stopPropagation(); });
      rz.addEventListener('pointermove', function (e) { if (!rs) return; w.style.width = Math.max(320, rw + e.clientX - rx) + 'px'; w.style.height = Math.max(200, rh + e.clientY - ry) + 'px'; });
      rz.addEventListener('pointerup', function () { rs = false; w.style.transition = ''; });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { var a = document.querySelector('.win.active:not(.hidden)'); if (a && !(a.dataset.app === 'terminal' && document.activeElement === a.querySelector('input'))) hideWin(a, 'closing'); }
  });

  /* ---------- clock ---------- */
  var clock = document.getElementById('mbClock');
  function tick() {
    if (!clock) return; var d = new Date();
    clock.innerHTML = '<span class="date">' + d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + '</span>&nbsp; ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  tick(); setInterval(tick, 20000);

  /* ---------- ASCII ---------- */
  var RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";

  /* wallpaper: the Golden Gate Bridge in live ASCII — resolves on load, glows International Orange near the cursor */
  var wc = document.querySelector('.wall-canvas'), bridgeSrc = document.getElementById('bridge-art'), bridgeDone = false;
  if (wc && bridgeSrc) (function () {
    var ctx = wc.getContext('2d');
    var lines = bridgeSrc.textContent.replace(/^\n/, '').split('\n'), ROWS = lines.length, COLS = 0;
    lines.forEach(function (l) { COLS = Math.max(COLS, l.length); });
    var cells = [];
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
      var chr = lines[y][x] || ' '; if (chr === ' ') continue;
      var water = chr === '~' || chr === '-' && y > ROWS - 10, susp = chr === '|', cable = chr === '/' || chr === '\\' || chr === '_';
      cells.push({ x: x, y: y, ch: chr, rnd: Math.random(),
        col: water ? '120,210,190' : susp ? '255,160,110' : cable ? '255,140,80' : '255,112,48',
        a: water ? 0.28 : susp ? 0.5 : cable ? 0.75 : 0.85 });
    }
    var dpr = Math.min(2, window.devicePixelRatio || 1), t0 = performance.now(), mx = -1e4, my = -1e4, ox, oy, cw, ch, raf = 0, glowUntil = 0;
    window.vsBridgeGlow = function (sec) { glowUntil = performance.now() + sec * 1000; go(); };
    window.vsWaterY = function () { return oy + (ROWS - 7) * ch; };
    function size() {
      var mob = MOBILE();
      wc.width = innerWidth * dpr; wc.height = innerHeight * dpr;
      cw = innerWidth / COLS; ch = cw * 1.9;
      var maxH = innerHeight * (mob ? 0.34 : 0.62); if (ROWS * ch > maxH) { ch = maxH / ROWS; cw = ch / 1.9; }
      ox = (innerWidth - COLS * cw) / 2; oy = innerHeight - (mob ? 78 : 70) - ROWS * ch;
      var wl = document.querySelector('.wall-welcome');
      if (!wl) return;
      if (mob) {
        var ic = document.querySelector('.desk-icons'), top = ic ? ic.getBoundingClientRect().bottom : innerHeight * 0.4;
        wl.style.left = '50%'; wl.style.fontSize = ''; wl.style.top = Math.round((top + oy) / 2) + 'px';
      } else {
        wl.style.left = (ox + COLS * cw / 2) + 'px'; wl.style.top = (oy + 10.5 * ch) + 'px'; wl.style.fontSize = Math.max(16, Math.min(36, cw * 4.6)) + 'px';
      }
    }
    size();
    function draw(now) {
      var W = wc.width, H = wc.height; ctx.clearRect(0, 0, W, H);
      ctx.save(); ctx.scale(dpr, dpr);
      ctx.font = '500 ' + (ch * 0.95) + 'px IBM Plex Mono, monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      var el = (now - t0) / 1000, resolving = REDUCED ? false : el < 3.6, anyGlow = false, lit = now < glowUntil, pulse = lit ? 0.6 + 0.4 * Math.sin(now / 120) : 0;
      for (var i = 0; i < cells.length; i++) {
        var c = cells[i], px = ox + c.x * cw + cw / 2, py = oy + c.y * ch + ch / 2;
        var chr = c.ch, a = c.a * (lit ? 0.75 + pulse * 0.25 : 0.55), col = lit ? '255,200,140' : c.col;
        var revealAt = (c.y / ROWS) * 1.6 + Math.abs(c.x - COLS / 2) / COLS * 1.4 + c.rnd * 0.6;
        if (resolving && el < revealAt) { chr = RAMP[(Math.random() * RAMP.length) | 0]; a = 0.05 + Math.random() * 0.12; }
        var dx = px - mx, dy = py - my, d2 = dx * dx + dy * dy;
        if (d2 < 180 * 180) {
          var k = 1 - Math.sqrt(d2) / 180; anyGlow = true;
          if (k > 0.45 && Math.random() < 0.05) chr = RAMP[(Math.random() * RAMP.length) | 0];
          a = Math.min(1, a + k * k * 0.9);
          if (k > 0.5) { col = '255,230,200'; ctx.shadowColor = 'rgba(255,112,48,' + k + ')'; ctx.shadowBlur = 14 * k; } else ctx.shadowBlur = 0;
        } else ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(' + col + ',' + a + ')'; ctx.fillText(chr, px, py);
      }
      ctx.restore();
      if (!resolving && !bridgeDone) { bridgeDone = true; var wl = document.querySelector('.wall-welcome'); if (wl) wl.classList.add('on'); var wh = document.querySelector('.wall-hint'); if (wh) { if (MOBILE()) wh.querySelector('span').innerHTML = '<b>tap</b> the sky for birds · <b>twice</b> for a boat · <b>three times</b> for clouds'; setTimeout(function () { wh.classList.add('on'); }, 1800); setTimeout(function () { wh.classList.remove('on'); }, 16000); } }
      return resolving || anyGlow || lit;
    }
    function loop(now) { var busy = draw(now); raf = busy ? requestAnimationFrame(loop) : 0; }
    function go() { if (!raf) raf = requestAnimationFrame(loop); }
    go();
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; go(); }, { passive: true });
    window.addEventListener('pointerleave', function () { mx = my = -1e4; go(); });
    window.addEventListener('resize', function () { size(); go(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) go(); });
  })();
  else bridgeDone = true;

  /* ---------- awards: ascii trophies + medals ---------- */
  (function () {
    var TROPHY = "  ___________\n '._==_==_=_.'\n .-\\:      /-.\n| (|:.     |) |\n '-|:.     |-'\n   \\::.    /\n    '::. .'\n      ) (\n    _.' '._\n   `\"\"\"\"\"\"\"`";
    var MEDAL = "   \\     /\n    \\   /\n     \\_/\n   .-'''-.\n  /       \\\n |         |\n |         |\n  \\       /\n   '-...-'";
    document.querySelectorAll('.award-card').forEach(function (card) {
      var ic = card.querySelector('.award-icon'); if (!ic) return;
      if (ic.classList.contains('award-logo')) {
        var img = ic.querySelector('img'), wrap = document.createElement('span'); wrap.className = 'ascii-medal';
        var pre = document.createElement('pre'); pre.textContent = MEDAL; wrap.appendChild(pre); if (img) wrap.appendChild(img);
        ic.replaceWith(wrap);
      } else {
        var t = document.createElement('pre'); t.className = 'ascii-trophy'; t.textContent = TROPHY; ic.replaceWith(t);
      }
    });
  })();

  /* ---------- easter eggs ---------- */
  function toast(msg, ms) { var t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg; document.body.appendChild(t); requestAnimationFrame(function () { t.classList.add('on'); }); setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 400); }, ms || 2600); }
  window.vsToast = toast;
  /* 1. konami */
  var KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], kpos = 0, typed = '';
  document.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (k === KONAMI[kpos]) ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) { kpos = 0; cheat(); }
    /* 6. type ONNX anywhere */
    if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-4); if (typed === 'onnx') { typed = ''; onnxify(); } }
  });
  function cheat() {
    document.body.classList.add('cheat'); if (window.vsBridgeGlow) vsBridgeGlow(6);
    openApp('research', { silent: true }); document.querySelectorAll('.cube').forEach(function (c) { c.classList.add('is-open'); });
    toast('<b>CHEAT MODE</b> · all ' + document.querySelectorAll('.cube').length + ' abstracts unlocked', 3200);
    setTimeout(function () { document.body.classList.remove('cheat'); }, 6000);
  }
  var ONNX = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><polygon points='32,3 58,18 58,46 32,61 6,46 6,18' fill='#1b1b3a' stroke='#8bd6ff' stroke-width='3'/><text x='32' y='39' font-family='Arial' font-weight='700' font-size='17' fill='#fff' text-anchor='middle'>ONNX</text></svg>");
  function onnxify() {
    var imgs = Array.prototype.filter.call(document.querySelectorAll('.win-body img'), function (im) { return im.width && im.width <= 60 && !im.closest('.hero-portrait'); });
    imgs.forEach(function (im) { im.dataset.src = im.src; im.src = ONNX; });
    toast('everything is <b>ONNX</b> now · interoperability achieved', 2600);
    setTimeout(function () { imgs.forEach(function (im) { im.src = im.dataset.src; }); }, 3000);
  }
  /* 3. world clock on the menubar time */
  var clockEl = document.getElementById('mbClock');
  if (clockEl) clockEl.addEventListener('click', function () {
    var old = document.querySelector('.clock-pop'); if (old) { old.remove(); return; }
    var zones = [['Lausanne', 'Europe/Zurich'], ['Berkeley', 'America/Los_Angeles'], ['Boston', 'America/New_York']], pop = document.createElement('div'); pop.className = 'clock-pop';
    pop.innerHTML = zones.map(function (z) { return '<div><span>' + z[0] + '</span><b>' + new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', timeZone: z[1] }) + '</b></div>'; }).join('');
    document.body.appendChild(pop); setTimeout(function () { document.addEventListener('click', function h(e) { if (!pop.contains(e.target) && e.target !== clockEl) { pop.remove(); document.removeEventListener('click', h); } }); }, 0);
  });
  /* 4. wallpaper gestures — click: birds · double-click: a boat · triple-click: clouds */
  var wallEl = document.querySelector('.wallpaper'), wclicks = 0, wtimer = 0;
  if (wallEl) wallEl.addEventListener('click', function () {
    var wh = document.querySelector('.wall-hint'); if (wh) wh.classList.remove('on');
    wclicks++; clearTimeout(wtimer);
    wtimer = setTimeout(function () { var n = wclicks; wclicks = 0; if (n === 1) birds(); else if (n === 2) boat(); else clouds(); }, 230);
  });
  function birds() {
    if (document.querySelector('.flock')) return;
    var wrap = document.createElement('div'); wrap.className = 'flock';
    var H = innerHeight, top = H * 0.22;
    var form = [[0, 0], [-34, 18], [34, 18], [-68, 36], [68, 36], [-102, 54], [102, 54]];
    var birdsEl = form.map(function (p, i) {
      var b = document.createElement('span'); b.className = 'bird'; b.textContent = '^v^';
      b.style.left = (120 + p[0]) + 'px'; b.style.top = (top + p[1]) + 'px'; b.style.animationDelay = (i * 0.06) + 's'; wrap.appendChild(b); return b;
    });
    document.body.appendChild(wrap);
    var f = 0, flap = setInterval(function () { f++; birdsEl.forEach(function (b, i) { b.textContent = ((f + i) % 2) ? '-v-' : '^v^'; }); }, 160);
    setTimeout(function () { clearInterval(flap); wrap.remove(); }, 13000);
  }
  var CLOUDS = [
    "        .-~~~-.\n   .- ~ ~-(       )_ _\n  /                     ~ -.\n |                           \\\n  \\                         .'\n    ~- . _____________ . -~",
    "            _ _\n        .-~     ~-.\n     .-~           ~-.\n   .~                 ~.\n  (                     )\n   ~-. _ _ _ _ _ _ _ .-~",
    "                 .--.\n      .-.      .-(    ).\n   .-(   )-.  (___.__)__)\n  (___.__)__)",
    "       .-~~~-.\n     .'       '.\n   .'           '.\n  (               )\n   '-.._______..-'",
    "    _(    )_\n  _(        )__\n (            __)\n  (_ _ _ _ _ _)"
  ];
  function clouds() {
    if (document.querySelector('.clouds')) return;
    var wrap = document.createElement('div'); wrap.className = 'clouds';
    var H = innerHeight, top = H * 0.12, span = H * 0.3;
    var specs = [[0, top + span * .05, 1.1, 9], [1, top + span * .55, .8, 12], [2, top + span * .3, 1.4, 14], [3, top + span * .8, .75, 10], [4, top + span * .15, 1.0, 13], [5, top + span * .65, 1.25, 15]];
    specs.forEach(function (s, i) {
      var c = document.createElement('pre'); c.className = 'cloud'; c.textContent = CLOUDS[i % CLOUDS.length];
      if (i === 2) { var tag = document.createElement('span'); tag.className = 'cloud-tag'; tag.textContent = 'carl'; c.appendChild(tag); }
      c.style.top = Math.round(Math.max(44, s[1])) + 'px'; c.style.fontSize = (9 * s[2]) + 'px'; c.style.animationDuration = s[3] + 's'; c.style.animationDelay = (s[0] * 0.25) + 's'; c.style.left = (-8 - s[0] * 9) + 'vw';
      wrap.appendChild(c);
    });
    document.body.appendChild(wrap);
    setTimeout(function () { wrap.classList.add('out'); setTimeout(function () { wrap.remove(); }, 1500); }, 9000);
  }
  function boat() { if (document.querySelector('.boat') || !window.vsWaterY) return; var b = document.createElement('pre'); b.className = 'boat'; b.textContent = '    |\\\n    | \\\n  __|__\\__\n  \\______/'; b.style.top = (vsWaterY() - 52) + 'px'; document.body.appendChild(b); setTimeout(function () { b.remove(); }, 14000); }
  /* 7. kudos milestones */
  (function () {
    var cnt = document.getElementById('partyCount'), dock = document.querySelector('#dockKudos .g'); if (!cnt || !dock) return;
    var tiers = [[1000, '🚀'], [500, '🏆'], [100, '🎊']], last = 0; try { last = +localStorage.getItem('vs-kudos-tier') || 0; } catch (e) { }
    function check() {
      var n = parseInt(cnt.textContent, 10) || 0, hit = tiers.filter(function (t) { return n >= t[0]; })[0];
      if (hit) { dock.textContent = hit[1]; if (hit[0] > last) { last = hit[0]; try { localStorage.setItem('vs-kudos-tier', last); } catch (e) { } toast('<b>' + hit[0] + ' kudos</b> · thank you for taking time from your day to find out what I do with mine — vini', 4200); } }
    }
    new MutationObserver(check).observe(cnt, { childList: true, characterData: true, subtree: true }); check();
  })();

  document.querySelectorAll('.try-cmd').forEach(function (b) {
    b.addEventListener('click', function () {
      var win = b.closest('.win'), o = win ? win.querySelector('.term-out') : document.querySelector('.about-out');
      if (window.vsTermRun) vsTermRun(b.dataset.cmd, o);
      /* focusing the field on a phone opens the keyboard and zooms the page — don't */
      if (!MOBILE()) { var i = win ? win.querySelector('input') : null; if (i) i.focus(); }
    });
  });
  var aboutCli = document.getElementById('aboutCli');
  if (aboutCli) aboutCli.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return; var v = aboutCli.value.trim(); if (!v) return; aboutCli.value = '';
    var o = document.querySelector('.about-out'); if (window.vsTermRun) vsTermRun(v, o);
  });

  /* ---------- terminal ---------- */
  var term = byApp.terminal;
  if (term) {
    var out = term.querySelector('.term-out'), inp = term.querySelector('input'), body = term.querySelector('.win-body'), outTarget = out, scrollEl = body;
    var hist = [], hi = 0;
    var FILES = ['about.txt', 'bridge.txt', 'vini.jpg', 'vini-list', 'research/', 'industry/', 'education/', 'teaching/', 'awards/', 'news.log', 'press/', 'academic-cv.pdf', 'llms.txt', 'compare/'];
    var ALIAS = { 'about.txt': 'about', about: 'about', research: 'research', 'research/': 'research', industry: 'experience', 'industry/': 'experience', experience: 'experience', education: 'education', 'education/': 'education', teaching: 'speaking', 'teaching/': 'speaking', speaking: 'speaking', awards: 'awards', 'awards/': 'awards', news: 'news', 'news.log': 'news', press: 'about', 'press/': 'about', 'vini.jpg': 'photo', photo: 'photo', 'vini': 'photo' };
    function print(html, cls) { var d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; outTarget.appendChild(d); fitAll(); scrollEl.scrollTop = scrollEl.scrollHeight; }
    function fitAll() {
      var avail = scrollEl.clientWidth - 32;
      outTarget.querySelectorAll('pre.fit').forEach(function (p) {
        var cols = parseInt(p.dataset.cols, 10) || 80; var fs = Math.min(12.5, avail / cols / 0.602); p.style.fontSize = fs + 'px'; p.style.lineHeight = '1.15';
      });
    }
    function wide(text, cls) { var cols = 0; text.split('\n').forEach(function (l) { cols = Math.max(cols, l.length); }); return '<pre class="fit ' + (cls || '') + '" data-cols="' + cols + '">' + esc(text) + '</pre>'; }
    if (window.ResizeObserver) new ResizeObserver(fitAll).observe(body);
    function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
    function aboutText() {
      var ps = document.querySelectorAll('#about .resume-content > p');
      return Array.prototype.map.call(ps, function (p) { return p.textContent.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join('\n\n');
    }
    var NEOFETCH = document.getElementById('neofetch-art') ? document.getElementById('neofetch-art').textContent : '';
    var CMDS = {
      help: function () {
        var rows = [
          ['ls', 'list everything on the desktop'],
          ['open &lt;name&gt;', 'open a window — about · research · industry · education · teaching · awards · news · cv'],
          ['cat about.txt', 'print the bio right here'],
          ['neofetch', 'the one-screen summary of vini'],
          ['&lt;a question&gt;', 'just type it in plain words — <span class="dim">what is schole? · phd thesis · best paper · how do i reach you</span>'],
          ['fortune', 'one line from the lab notebook'],
          ['tree', 'the whole site as a directory listing'],
          ['cite', 'BibTeX for the PhD thesis'],
          ['kudos', 'send a 🎉 — it is counted across every visitor'],
          ['matrix · cowsay · banner', 'purely decorative'],
          ['clear', 'wipe the screen']
        ];
        return '<div class="motd"><div class="motd-title">this is a small shell over the website. everything on the desktop is reachable from here:</div>' +
          rows.map(function (r) { return '<div class="motd-row"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>'; }).join('') +
          '<div class="dim motd-foot">there are a few easter eggs too. the obvious things work.</div></div>';
      },
      ls: function () { return FILES.join('   '); },
      pwd: function () { return '/home/vinitra'; },
      whoami: function () { return 'vinitra swamy — AI researcher · CEO &amp; co-founder, Scholé AI · teaching faculty, Harvard DSI'; },
      date: function () { return new Date().toString(); },
      neofetch: function () {
        var rows = [
          ['OS', 'vinitra.sh 2026.12'], ['Role', 'CEO &amp; co-founder, Scholé AI'], ['Teaches', 'Harvard · MIT CSAIL · Anthropic'],
          ['PhD', 'EPFL CS 2025 · Explainable AI · Patrick Denantes Prize'], ['M.S.', 'UC Berkeley EECS (20 y/o)'], ['B.A.', 'UC Berkeley CS'],
          ['Prior', 'Microsoft AI (ONNX), Google, LinkedIn, IBM'], ['Papers', document.querySelectorAll('.cube').length + ' selected'],
          ['Shell', 'zsh · Editor vim (sorry)'], ['Mail', 'vinitra@berkeley.edu']
        ];
        return '<div class="nf"><pre class="nf-art rs">' + esc(NEOFETCH) + '</pre><div class="nf-rows"><div class="nf-head"><span class="hi">vinitra</span>@<span class="hi">schole</span><br>-----------------</div>' +
          rows.map(function (r) { return '<div class="nf-row"><span class="hi">' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('') + '</div></div>';
      },
      kudos: function () { var b = document.getElementById('partyBtn'); if (b) { b.click(); return '🎉 thank you!'; } return 'kudos button not found'; },
      clear: function () { outTarget.innerHTML = ''; return null; },
      echo: function (a) { return esc(a.join(' ')); },
      cat: function (a) {
        var f = (a[0] || '').replace(/^\.\//, '');
        if (f === 'about.txt') return esc(aboutText());
        if (f === 'bridge.txt') return wide(document.getElementById('bridge-art').textContent, 'rs');
        if (f === 'llms.txt') { browse('llms.txt', 'llms.txt'); return 'opening llms.txt…'; }
        if (/^vini[-'’]?s?[- ]?list$/.test(f)) { browse('https://schole.ai/vini-list', "vini's list"); return "opening vini's list…"; }
        if (f === 'news.log') { openApp('news'); return 'opening news.log in a window…'; }
        return 'cat: ' + esc(f || '') + ': No such file (try <span class="dim">ls</span>)';
      },
      open: function (a) {
        var f = (a[0] || '').toLowerCase().replace(/^\.\//, '');
        if (f === 'academic-cv.pdf' || f === 'cv' || f === 'cv.pdf') { browse('academic-cv.pdf', 'Academic CV'); return 'opening academic-cv.pdf…'; }
        if (f === 'llms.txt') { browse('llms.txt', 'llms.txt'); return 'opening llms.txt…'; }
        if (/^vini[-'’]?s?[- ]?list$/.test(f)) { browse('https://schole.ai/vini-list', "vini's list"); return "opening vini's list…"; }
        if (f === 'compare' || f === 'compare/') { browse('compare/', 'Scholé comparisons'); return 'opening compare/…'; }
        var app = ALIAS[f]; if (app) { openApp(app); return 'opening ' + esc(f) + '…'; }
        return 'open: ' + esc(f) + ': not found (try <span class="dim">ls</span>)';
      },
      exit: function () { hideWin(term, 'closing'); return null; }
    };
    /* ---- ask: free-text questions answered from the page's own content ---- */
    var DOCS = null, STOP = {};
    'a an and are as at be but by do does did for from has have how i in is it its of on or that the this to was were what when where which who why with you your vini vinitra she her about me tell'.split(' ').forEach(function (w) { STOP[w] = 1; });
    function buildIndex() {
      DOCS = [];
      function add(app, title, text, el) { text = (text || '').replace(/\s+/g, ' ').trim(); if (text.length > 20) DOCS.push({ app: app, title: (title || '').replace(/\s+/g, ' ').trim(), text: text, el: el, words: fold(title + ' ' + text) }); }
      document.querySelectorAll('#about .resume-content > p, #about .resume-content > ul').forEach(function (p) { add('about', 'About', p.textContent, p); });
      document.querySelectorAll('.cube').forEach(function (c) { add('research', c.querySelector('.cube-title').textContent, (c.querySelector('.cube-meta') || {}).textContent + ' ' + (c.querySelector('.cube-authors') || {}).textContent + ' ' + (c.querySelector('.cube-abstract') || {}).textContent, c); });
      document.querySelectorAll('#experience .resume-item, #education .resume-item, #speaking .resume-item').forEach(function (r) { var h = r.querySelector('h3'); add(r.closest('section').id, h ? h.textContent : '', r.textContent, r); });
      document.querySelectorAll('.award-card, .talk-item').forEach(function (a) { add(a.closest('section') ? a.closest('section').id : 'awards', '', a.textContent, a); });
      document.querySelectorAll('#news .news-item').forEach(function (n) { add('news', (n.querySelector('.news-date') || {}).textContent, n.textContent, n); });
      document.querySelectorAll('#about .press-card').forEach(function (n) { add('about', (n.querySelector('.press-card-source') || {}).textContent, n.textContent, n); });
    }
    function fold(t) { return (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function tokens(q) { return fold(q).replace(/[^a-z0-9@.+\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && !STOP[w]; }); }
    var FAQ = [
            [/schol[eé]|your (company|startup)|what do you (do|build)/, '<span class="hi">Scholé AI</span> is the AI-for-education company I co-founded and run as CEO — a spin-off of EPFL\'s ML4ED lab, started in 2025. It is the learning platform trusted by Berkeley and Harvard as the best way to upskill enterprise teams on AI fluency. Scholé teaches people <span class="hi">while they work</span>, inside the tools they already use: a horizontal, agentic learning layer that runs across everything. It reads a company\'s own documents, products and policies, then builds the training each role and each task actually needs, for thousands of people at once, all grounded in learning science research. We raised a <span class="hi">$3M seed</span> in January 2026 led by ACE Ventures. → <a href="https://schole.ai" target="_blank" rel="noopener">schole.ai</a> · <span class="dim">open news</span> for coverage'],
      [/\b(phd|thesis|dissertation|doctor)/, 'My <span class="hi">PhD in Computer Science</span> is from EPFL (2025), co-advised by Tanja Käser and Martin Jaggi. The thesis, <i>A Human-Centric Approach to Explainable AI for Personalized Education</i>, won the <span class="hi">Patrick Denantes Memorial Prize</span> for EPFL\'s best CS thesis. <span class="dim">open research</span> for the papers behind it.'],
      [/who (are|is) (you|vini)|about you|yourself|what does vini do/, 'I\'m <span class="hi">Vinitra Swamy</span>: AI researcher, CEO & co-founder of Scholé AI, and teaching faculty for Harvard\'s Agentic AI Intensives. PhD EPFL (best-thesis prize), M.S. UC Berkeley EECS at 20, ex-Microsoft AI (ONNX). <span class="dim">neofetch</span> has the one-screen version.'],
      [/\b(email|contact|reach|mail|hire|collab)/, 'Email <a href="mailto:vinitra@berkeley.edu">vinitra@berkeley.edu</a>. LinkedIn, GitHub, Scholar and X are the icons under my photo.'],
      [/harvard|teach|intensive|course|lecture/, 'I\'m <span class="hi">teaching faculty for Harvard DSI\'s AI Intensives</span> (GenAI, Agentic AI, AI Leadership with HBS) — Forbes named them the #1 way to learn agents in 2026, with 5,000+ industry participants. Before that: Data 8 at Berkeley (250 students, 30 staff), CSE/STAT 416 at UW, and TA roles at EPFL. <span class="dim">open teaching</span> for all of it.'],
      [/microsoft|onnx/, 'Two years at <span class="hi">Microsoft AI</span> as a lead engineer on <span class="hi">ONNX</span>, the open standard for AI model interoperability, working with 30+ companies (Nvidia, Intel, Amazon, Meta). <span class="dim">open industry</span> for details.'],
      [/berkeley|youngest|claim to fame|20/, 'I graduated from <span class="hi">UC Berkeley</span> with a B.A. in CS and then an M.S. in EECS at <span class="hi">20</span> — the youngest M.S. CS recipient in Berkeley\'s history — and later taught Data 8 there.'],
      [/where (are you|do you live)|based|location|lausanne|san francisco/, 'Between <span class="hi">San Francisco</span> and <span class="hi">Lausanne</span> these days — Scholé is a Swiss-born company with a Bay Area footprint. Click the clock in the menubar to see both time zones.'],
      [/awards?|prizes?|honou?rs?/, 'Headline honors: Patrick Denantes Memorial Prize (EPFL best CS thesis), Rising Stars in Data Science (Stanford/UCSD/UChicago), G-Research PhD Prize, Learning Engineering Tools Competition winner. <span class="dim">open awards</span> for the full shelf.']
    ];
    function ask(q) {
      if (!DOCS) buildIndex();
      var fq = fold(q);
      for (var f = 0; f < FAQ.length; f++) if (FAQ[f][0].test(fq)) return FAQ[f][1];
      var ts = tokens(q); if (!ts.length) return 'ask me something specific — e.g. <span class="dim">what is schole</span>, <span class="dim">phd thesis</span>, <span class="dim">microsoft</span>, <span class="dim">best paper</span>';
      var scored = DOCS.map(function (d) {
        var s = 0; ts.forEach(function (t) { var n = d.words.split(t).length - 1; if (n) { s += Math.min(n, 3) * (t.length > 3 ? 1.2 : 0.6); if (fold(d.title).indexOf(t) >= 0) s += 2; } });
        if (ts.length > 1 && d.words.indexOf(ts.join(' ')) >= 0) s += 3;
        return { d: d, s: s / Math.sqrt(1 + d.text.length / 400) };
      }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
      if (!scored.length) return 'nothing on the site matches <span class="hi">' + esc(q) + '</span>. try <span class="dim">ls</span> or ask about research, Scholé, teaching, awards, news.';
      var label = { about: 'about.txt', research: 'research/', experience: 'industry/', education: 'education/', speaking: 'teaching/', awards: 'awards/', news: 'news.log' };
      return scored.map(function (x, i) {
        var d = x.d, t = d.text, lo = fold(t), pos = -1;
        ts.forEach(function (w) { var p = lo.indexOf(w); if (p >= 0 && (pos < 0 || p < pos)) pos = p; });
        var start = Math.max(0, pos - 90), snip = (start ? '…' : '') + t.slice(start, start + 260) + (start + 260 < t.length ? '…' : '');
        ts.forEach(function (w) { snip = snip.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '[[hl]]$1[[/hl]]'); });
        snip = esc(snip).split('[[hl]]').join('<span class="hi">').split('[[/hl]]').join('</span>');
        return (i ? '\n' : '') + '<span class="rs">' + (d.title ? esc(d.title) : esc(label[d.app] || d.app)) + '</span> <span class="dim">· ' + (label[d.app] || d.app) + '</span>\n' + snip;
      }).join('\n') + '\n<span class="dim">→ open ' + (label[scored[0].d.app] || scored[0].d.app) + ' to read more</span>';
    }
    CMDS.ask = function (a) { return ask(a.join(' ')); };
    CMDS['?'] = CMDS.ask;
    CMDS.cd = function (a) { var f = (a[0] || ''); if (f === '..' || f === '/' || f === '~' || f === '-') return 'there is no escape from vinitra.sh'; return CMDS.open(a); };
    CMDS.man = CMDS.help;
    CMDS.sudo = function (a) {
      var s = a.join(' ').toLowerCase();
      if (/make me a sandwich/.test(s)) return 'okay.\n' + esc('      _____________\n     /  ~~~~~~~~~  \\\n    |  ~ lettuce ~  |\n    |   ~ tomato ~  |\n    |  ~~ cheese ~~ |\n     \\_____________/');
      if (/rm\s+-rf/.test(s)) return CMDS.rm(a.slice(1));
      return 'nice try 😂';
    };
    CMDS.rm = function (a) {
      if (!/-rf?|-fr?/.test(a[0] || '') || !/^\/?$|^\/\*?$|^~$|^\*$/.test(a[1] || '')) return 'rm: refusing — this desktop is read-only (and loved)';
      var open = wins.filter(function (w) { return !w.classList.contains('hidden') && w !== term; }), names = ['about.txt', 'research/', 'industry/', 'education/', 'teaching/', 'awards/', 'news.log', 'press/', 'cv.pdf'], k = 0;
      var bar = document.createElement('div'); outTarget.appendChild(bar);
      var id = setInterval(function () {
        k++; var pct = Math.round(k / names.length * 100);
        bar.innerHTML = '<span class="dim">removing ' + names[k - 1] + '</span>\n[' + '#'.repeat(Math.round(pct / 5)).padEnd(20, '.') + '] ' + pct + '%';
        var w = open[k - 1]; if (w) hideWin(w, 'closing');
        scrollEl.scrollTop = scrollEl.scrollHeight;
        if (k >= names.length) { clearInterval(id); setTimeout(function () { print('<span class="hi">just kidding.</span> restoring…'); open.forEach(function (w) { openApp(w.dataset.app, { silent: true }); }); focusWin(term); }, 700); }
      }, 260);
      return null;
    };
    var vimMode = false, vimTries = 0;
    CMDS.vim = CMDS.vi = CMDS.nvim = function (a) {
      vimMode = true; vimTries = 0;
      return '<span class="dim">' + ('~\n'.repeat(6)) + '"' + esc(a[0] || 'untitled.txt') + '" [New]</span>\n<span class="hi">-- INSERT --</span>   <span class="dim">(you know how this goes)</span>';
    };
    function vimInput(v) {
      var q = v.trim();
      if (/^:(q|q!|wq|x|wq!|qa|qa!)$/.test(q) || q === 'ZZ' || q === 'ZQ') {
        vimTries++;
        if (vimTries === 1) return 'E37: No write since last change (add ! to override) <span class="dim">… that\'s not it either</span>';
        if (vimTries === 2) return 'nice try. <span class="dim">one more</span>';
        vimMode = false; return '<span class="hi">you escaped vim.</span> most people never do.';
      }
      if (q === ':help' || q === 'help') return ':q to quit <span class="dim">(allegedly)</span>';
      return '<span class="dim">-- INSERT --</span> ' + esc(v);
    }
    CMDS.cowsay = function (a) {
      var t = a.join(' ') || 'moo'; var w = t.length;
      return esc(' ' + '_'.repeat(w + 2) + '\n< ' + t + ' >\n ' + '-'.repeat(w + 2) + '\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||');
    };
    CMDS.matrix = function () {
      var W = 52, H = 12, pre = document.createElement('pre'), drops = [], n = 0;
      for (var i = 0; i < W; i++) drops.push({ y: Math.random() * H | 0, s: 0.4 + Math.random() * 0.8, p: Math.random() });
      var rows = []; for (var y = 0; y < H; y++) rows.push(new Array(W).fill(' '));
      outTarget.appendChild(pre);
      var id = setInterval(function () {
        for (var x = 0; x < W; x++) { var d = drops[x]; d.p += d.s; if (d.p >= 1) { d.p = 0; d.y = (d.y + 1) % H; rows[d.y][x] = 'ｱｲｳｴｵｶｷｸｹｺ01'[Math.random() * 12 | 0]; } if (Math.random() < 0.08) rows[Math.random() * H | 0][x] = ' '; }
        pre.textContent = rows.map(function (r) { return r.join(''); }).join('\n'); scrollEl.scrollTop = scrollEl.scrollHeight;
        if (++n > 70) { clearInterval(id); pre.textContent += '\n[wake up, neo]'; }
      }, 70);
      return null;
    };
    CMDS.tree = function () {
      var n = function (s) { return document.querySelectorAll(s).length; };
      return esc('~/vinitra\n') +
        '├── <span class="hi">about.txt</span>\n' +
        '├── <span class="hi">research/</span>        ' + n('.cube') + ' selected papers\n' +
        '├── <span class="hi">industry/</span>        Scholé AI · Microsoft AI · IBM · LinkedIn · Google\n' +
        '├── <span class="hi">education/</span>       EPFL · UC Berkeley\n' +
        '├── <span class="hi">teaching/</span>        Harvard DSI · EPFL · UW · UC Berkeley\n' +
        '├── <span class="hi">awards/</span>          ' + (n('.award-card') + n('.award-list li')) + ' honors\n' +
        '├── <span class="hi">news.log</span>         ' + n('.news-item') + ' entries\n' +
        '├── <span class="hi">press/</span>           ' + n('#about .press-card') + ' clippings\n' +
        '├── <span class="hi">academic-cv.pdf</span>\n' +
        '└── links/\n' +
        '    ├── scholar  ├── github  ├── linkedin\n' +
        '    └── vini-list <span class="dim">(schole.ai)</span>';
    };
    CMDS.cite = function () {
      return '<span class="dim">@phdthesis{</span><span class="hi">swamy2025humancentric</span><span class="dim">,</span>\n' +
        '  title  = {A Human-Centric Approach to Explainable AI for Personalized Education},\n' +
        '  author = {Swamy, Vinitra},\n' +
        '  school = {EPFL},\n' +
        '  year   = {2025},\n' +
        '  note   = {Patrick Denantes Memorial Prize, best CS thesis}\n' +
        '<span class="dim">}</span>';
    };
    CMDS.papers = CMDS.paper = function () {
      var cubes = document.querySelectorAll('.cube'); if (!cubes.length) return 'no papers loaded';
      var c = cubes[Math.random() * cubes.length | 0];
      var t = function (s) { var e = c.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
      return '<span class="rs">' + esc(t('.cube-title')) + '</span>\n' +
        '<span class="dim">' + esc(t('.cube-year') + ' · ' + t('.cube-venue')) + '</span>\n' +
        esc(t('.cube-authors')) + '\n<span class="dim">→ open research to read the abstract</span>';
    };
    CMDS.uptime = function () {
      var y = 28 + (new Date().getFullYear() - 2026);   /* ticks over each new year */
      return ' up ' + y + ' years, ' + document.querySelectorAll('.cube').length +
        ' papers, 5,000+ students taught\n load average: 0.72, 1.04, 2.31 <span class="dim">(deadline week)</span>';
    };
    CMDS.tea = CMDS.chai = function () {
      return esc("            ;,'\n     _o_    ;:;'\n ,-.'---`.__ ;\n((j`=====',-'\n `-\\     /\n    `-=-'") +
        '\n<span class="dim">steeping. vini runs on tea.</span>';
    };
    CMDS.coffee = CMDS.espresso = CMDS.latte = function () {
      return 'nice try, vini drinks <span class="hi">tea</span>.';
    };
    CMDS['8ball'] = CMDS.eightball = function (a) {
      if (!a.length) return 'ask it something: <span class="dim">8ball should i do a phd</span>';
      var A = ['yes, but read the related work first.', 'no. go outside.', 'ask your advisor.', 'the data says maybe.',
        'only if it is reproducible.', 'absolutely. ship it.', 'not before coffee.', 'that is a baseline, not a result.',
        'reviewer 2 says no.', 'yes — and write it up this time.'];
      return '🎱 ' + A[Math.random() * A.length | 0];
    };
    CMDS.history = function () {
      if (!hist.length) return 'nothing yet.';
      return hist.slice(-20).map(function (h, i) { return '<span class="dim">' + String(i + 1).padStart(3) + '</span>  ' + esc(h); }).join('\n');
    };
    CMDS.sl = function () {
      var T = ['      ====        ________                ___________',
               '  _D _|  |_______/        \\__I_I_____===__|_________|',
               '   |(_)---  |   H\\________/ |   |        =|___ ___|  ',
               '   /     |  |   H  |  |     |   |         ||_| |_||  ',
               '  |      |  |   H  |__--------------------| [___] |  ',
               '  | ________|___H__/__|_____/[][]~\\_______|       |  ',
               '  |/ |   |-----------I_____I [][] []  D   |=======|__'];
      var W = 64, x = W, tw = 54, tgt = outTarget, sc = scrollEl;
      var pre = document.createElement('pre'); pre.className = 'fit'; pre.dataset.cols = W;
      tgt.appendChild(pre); fitAll(); sc.scrollTop = sc.scrollHeight;
      var id = setInterval(function () {
        pre.textContent = T.map(function (l) {
          return (x >= 0 ? new Array(x + 1).join(' ') + l : l.slice(-x)).slice(0, W);
        }).join('\n');
        x -= 2;
        if (x < -tw) { clearInterval(id); pre.remove(); }
      }, 55);
      return null;
    };
    CMDS.banner = function () { var b = document.querySelector('.ascii-banner'); return b ? wide(b.textContent, 'hi') : ''; };
    var FORTUNES = [
      'Explanations are for people, not for models.', 'Teach a student to teach, and you learn twice.', 'The youngest M.S. in Berkeley history was also the most sleep-deprived.',
      'Interoperability is love. — ONNX, probably', 'ls -la your assumptions before you train on them.', 'A good tutor asks the question you were about to ask.',
      'If the explainer disagrees with the other explainer, the student is the ground truth.', 'Learning at scale is still learning one person at a time.', 'rm -rf doubt; mkdir courage',
      'The best feedback is the one students act on, whoever wrote it.', 'Every model is a hypothesis about a person.', 'Tea is a dependency, not a devDependency.',
      'Attention is all you need. Office hours are all they want.', 'You cannot grade what you did not teach.', 'Build the thing you wished existed when you were nineteen.',
      'Fog rolls in. The bridge is still there.', 'Ship it, then write the paper.', 'Knowledge tracing: the art of noticing before the exam does.',
      'Explainable means someone could argue with it.', 'There is no escape from vinitra.sh. (See: cd ..)', 'A Golden Gate a day keeps the deadlines away.',
      'Interpretability is a courtesy to future you.', 'The agent will not read the syllabus either.', 'Personalization without privacy is just surveillance with a smile.',
      'Zoom out: it is a learning problem.', 'Data 8 taught 2,000 undergraduates. It taught me more.', 'The thesis is done. The questions are not.',
      'Trust is a feature. Measure it.', 'Say the quiet part in the abstract.', 'Multimodal, multitask, still one coffee.',
      'A kind reviewer and a strict one are the same person on different days.', 'If it works in Lausanne and Berkeley, it works.', 'Fortune favours the bold and the well-rested.',
      'Type help. It is cheaper than guessing.', 'The real easter egg was the kudos we gave along the way.', 'Teaching is debugging with empathy.'
    ], deck = [], lastF = -1;
    try { deck = JSON.parse(sessionStorage.getItem('vs-fortunes') || '[]'); } catch (e) { deck = []; }
    CMDS.fortune = function () {
      if (!deck.length) { deck = FORTUNES.map(function (_, i) { return i; }); for (var k = deck.length - 1; k > 0; k--) { var r = Math.random() * (k + 1) | 0, t = deck[k]; deck[k] = deck[r]; deck[r] = t; } if (deck[deck.length - 1] === lastF) { var t2 = deck[0]; deck[0] = deck[deck.length - 1]; deck[deck.length - 1] = t2; } }
      var i = deck.pop(); lastF = i; try { sessionStorage.setItem('vs-fortunes', JSON.stringify(deck)); } catch (e) { }
      return FORTUNES[i];
    };
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = hist[hi]; } e.preventDefault(); return; }
      if (e.key === 'ArrowDown') { if (hi < hist.length - 1) { hi++; inp.value = hist[hi]; } else { hi = hist.length; inp.value = ''; } e.preventDefault(); return; }
      if (e.key !== 'Enter') return;
      var v = inp.value.trim(); inp.value = ''; if (!v) return;
      hist.push(v); hi = hist.length;
      print('<span class="dim">$</span> ' + esc(v), 'cmd-echo');
      run(v);
    });
    function run(v) {
      if (vimMode) { print(vimInput(v)); return; }
      var parts = v.split(/\s+/), c = parts[0].toLowerCase(), args = parts.slice(1);
      var fn = CMDS[c]; var r = fn ? fn(args) : ask(v);
      if (r !== null && r !== undefined) print(r);
    }
    window.vsTermRun = function (v, target) {
      v = (v || '').trim(); if (!v) return; hist.push(v); hi = hist.length;
      outTarget = target || out; scrollEl = outTarget.closest('.win-body') || body;
      print('<span class="dim">$</span> ' + esc(v), 'cmd-echo'); run(v);
      outTarget = out; scrollEl = body;
    };
    term.querySelector('.win-body').addEventListener('click', function (e) { if (!e.target.closest('a')) inp.focus(); });
  }

  /* ---------- initial state: boot → bridge resolves → about.txt opens ---------- */
  var hash = (location.hash || '').replace('#', '');
  var start = byApp[hash] ? hash : 'about';
  wins.forEach(function (w) { w.classList.add('hidden'); });
  if (hash && byApp[hash]) openApp(start, { silent: true });
  else if (REDUCED) openApp('about', { silent: true });
  else (function waitBridge() {
    if (bridgeDone && !boot) setTimeout(function () { openApp('about', { silent: true }); }, MOBILE() ? 1100 : 0);
    else setTimeout(waitBridge, 150);
  })();
  if (hash === 'press') { openApp('about', { silent: true }); setTimeout(function () { var p = document.getElementById('press'); if (p) p.scrollIntoView(); }, 200); }

  /* cube expand inside its window: keep the existing scrollIntoView behaviour sane */
  window.addEventListener('resize', function () { if (!MOBILE()) return; });
})();
