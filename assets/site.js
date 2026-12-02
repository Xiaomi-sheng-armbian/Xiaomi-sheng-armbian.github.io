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
  if (saved === 'en' || saved === 'zh') {
    apply(saved);
  } else {
    // 默认中文；系统语言非中文时仍保持中文（内容以中文为主）
    apply('zh');
  }

  if (btn) {
    btn.addEventListener('click', function () {
      apply(root.dataset.lang === 'zh' ? 'en' : 'zh');
    });
  }

  // 复制代码块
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
})();
