(function () {
  var root = document.documentElement;
  var btn = document.getElementById('lang');
  var KEY = 'sheng-lang';

  function apply(lang) {
    root.dataset.lang = lang;
    if (btn) btn.textContent = lang === 'zh' ? 'EN' : '中文';
    try { localStorage.setItem(KEY, lang); } catch (e) {}
  }

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  apply(saved === 'en' || saved === 'zh' ? saved : 'zh');

  if (btn) {
    btn.addEventListener('click', function () {
      apply(root.dataset.lang === 'zh' ? 'en' : 'zh');
    });
  }

  // ---- copy buttons ----
  document.querySelectorAll('.code').forEach(function (block) {
    var btnCopy = block.querySelector('.copy');
    var code = block.querySelector('code');
    if (!btnCopy || !code) return;
    btnCopy.addEventListener('click', function () {
      var text = code.innerText.replace(/\u00a0/g, ' ');
      function ok() {
        btnCopy.textContent = 'copied';
        btnCopy.classList.add('done');
        setTimeout(function () {
          btnCopy.textContent = 'copy';
          btnCopy.classList.remove('done');
        }, 1400);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); ok(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  });

  // ---- live data from the GitHub API (public repos, no token) ----
  var API = 'https://api.github.com';
  var ORG = 'Xiaomi-sheng-armbian';

  function timeAgo(iso) {
    var d = new Date(iso).getTime();
    if (isNaN(d)) return '';
    var s = Math.max(1, Math.floor((Date.now() - d) / 1000));
    if (s < 3600) return Math.floor(s / 60) + 'm';
    if (s < 86400) return Math.floor(s / 3600) + 'h';
    return Math.floor(s / 86400) + 'd';
  }

  function statusPill(run) {
    var cls = 'wip', label = run.status;
    if (run.status === 'completed') {
      if (run.conclusion === 'success') { cls = 'ok'; label = 'success'; }
      else if (run.conclusion === 'failure') { cls = 'bad'; label = 'failure'; }
      else { cls = 'no'; label = run.conclusion || 'done'; }
    } else if (run.status === 'queued') { cls = 'no'; label = 'queued'; }
    var el = document.createElement('span');
    el.className = 'pill ' + cls;
    el.textContent = label;
    return el;
  }

  function renderRuns(runs) {
    var box = document.getElementById('runs');
    if (!box) return;
    if (!runs || !runs.length) {
      box.innerHTML = '<a class="run-row" href="https://github.com/' + ORG +
        '/build/actions"><span class="pill no">Actions</span><span class="run-name">Build Armbian image</span>' +
        '<span class="run-meta dim">GitHub Actions</span></a>';
      return;
    }
    box.innerHTML = '';
    runs.slice(0, 6).forEach(function (run) {
      var a = document.createElement('a');
      a.className = 'run-row';
      a.href = run.html_url || 'https://github.com/' + ORG + '/build/actions';
      a.appendChild(statusPill(run));
      var n = document.createElement('span');
      n.className = 'run-name';
      n.textContent = run.display_title || run.name || 'Build Armbian image';
      if (run.display_title && run.display_title.length > 46) {
        n.textContent = run.display_title.slice(0, 46) + '…';
      }
      a.appendChild(n);
      var m = document.createElement('span');
      m.className = 'run-meta';
      m.textContent = (run.head_branch || '') + ' · ' + timeAgo(run.created_at);
      a.appendChild(m);
      box.appendChild(a);
    });
  }

  function loadRuns() {
    fetch(API + '/repos/' + ORG + '/build/actions/runs?per_page=6', {
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      renderRuns((d && d.workflow_runs) || []);
      var last = (d && d.workflow_runs && d.workflow_runs[0]) || null;
      var ci = document.getElementById('ci-state');
      if (last && ci) {
        ci.textContent = last.status === 'completed'
          ? (last.conclusion === 'success' ? 'green' : 'failed')
          : last.status;
        ci.title = 'latest: ' + (last.display_title || last.name) + ' · ' + last.status;
      }
    }).catch(function () { renderRuns([]); });
  }

  function loadKernel() {
    fetch(API + '/repos/' + ORG + '/sm8550-mainline', {
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      var el = document.getElementById('kernel-branch');
      if (el && d && d.default_branch) {
        el.textContent = d.default_branch;
        el.title = 'pushed ' + timeAgo(d.pushed_at) + ' ago';
      }
    }).catch(function () {});
  }

  loadRuns();
  loadKernel();


  // ---- auto strip the white product-render background ----
  // The vendor render is a PNG on a pure white backdrop. Drawing it into a
  // canvas (CORS is allowed: Access-Control-Allow-Origin: *) lets us key out
  // the white and un-matte the anti-aliased edges so it sits on the dark page.
  function stripWhiteBackground() {
    var img = document.getElementById('hero-art');
    if (!img || !img.src) return;
    var src = img.getAttribute('src');
    if (!src || src.indexOf('data:') === 0) return;

    var loader = new Image();
    loader.crossOrigin = 'anonymous';
    loader.onload = function () {
      try {
        var c = document.createElement('canvas');
        c.width = loader.naturalWidth;
        c.height = loader.naturalHeight;
        var ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(loader, 0, 0);
        var data = ctx.getImageData(0, 0, c.width, c.height);
        var p = data.data, n = p.length;

        // sample background colour from the four corners
        var w = c.width, h = c.height;
        var corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
        var br = 0, bg = 0, bb = 0;
        for (var k = 0; k < 4; k++) {
          br += p[corners[k]]; bg += p[corners[k] + 1]; bb += p[corners[k] + 2];
        }
        br /= 4; bg /= 4; bb /= 4;

        var T_LO = 10, T_HI = 34;
        for (var i = 0; i < n; i += 4) {
          var r = p[i], g = p[i + 1], b = p[i + 2];
          var d = Math.max(Math.abs(r - br), Math.abs(g - bg), Math.abs(b - bb));
          if (d <= T_LO) {
            p[i + 3] = 0;
          } else if (d < T_HI) {
            var a = (d - T_LO) / (T_HI - T_LO); // 0..1 coverage
            p[i + 3] = Math.round(a * p[i + 3]);
            // un-matte: observed = a*colour + (1-a)*white
            var inv = 1 - a;
            p[i] = Math.max(0, Math.min(255, Math.round((r - inv * 255) / a)));
            p[i + 1] = Math.max(0, Math.min(255, Math.round((g - inv * 255) / a)));
            p[i + 2] = Math.max(0, Math.min(255, Math.round((b - inv * 255) / a)));
          }
        }
        ctx.putImageData(data, 0, 0);
        img.src = c.toDataURL('image/png');
        img.classList.add('clean');
      } catch (e) {
        /* tainted canvas or decode failure: keep the original render */
      }
    };
    loader.src = src;
  }

  stripWhiteBackground();
})();
