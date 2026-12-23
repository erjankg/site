// Только для копии сайта в Claude (не для боевого сайта).
// Каждый комментарий получает подпись: ширина экрана и тип устройства,
// чтобы правка делалась именно для той ширины, на которой оставлен комментарий.
(function () {
  function bp(w) {
    if (w < 600) return "телефон";
    if (w < 840) return "планшет";
    if (w < 1200) return "малый ПК";
    if (w < 1600) return "ПК";
    return "большой ПК";
  }
  function pageName() {
    var h = (location.hash || "#").slice(1).split("?")[0] || "главная";
    return h;
  }
  function textOf(el) {
    var t = (el.getAttribute && (el.getAttribute("aria-label") || "")) || "";
    if (!t) t = (el.textContent || "").replace(/\s+/g, " ").trim();
    return t.slice(0, 60);
  }
  if (!window.claude || !window.claude.use) return;
  window.claude.use("comments").then(function (comments) {
    if (!comments || !comments.customAnchors) return;
    var on = false;
    var api = null;
    var lastThreads = [];
    function place() {
      if (!api) return;
      var map = {};
      lastThreads.forEach(function (t) {
        var el = null;
        try {
          el = document.querySelector(t.anchor);
        } catch (e) {}
        if (!el) {
          map[t.id] = null;
          return;
        }
        var r = el.getBoundingClientRect();
        map[t.id] = { x: r.left + window.scrollX + Math.min(r.width / 2, 24), y: r.top + window.scrollY + Math.min(r.height / 2, 16) };
      });
      try {
        api.placed(map);
      } catch (e) {}
    }
    function onClick(ev) {
      if (!on || !api) return;
      var el = ev.target;
      if (!(el instanceof Element)) return;
      ev.preventDefault();
      ev.stopPropagation();
      var w = window.innerWidth,
        h = window.innerHeight;
      var pair = api.domAnchor(el, ev);
      var where = bp(w);
      var label = "[" + w + "px · " + where + "] " + pageName() + (textOf(el) ? " › " + textOf(el) : "");
      var detail =
        "Комментарий оставлен на ширине " + w + "×" + h + " px (" + where + "). " +
        "Правь только эту ширину (её брейкпоинт), если в комментарии не сказано «везде» или «на всех экранах». Раздел: #" + pageName() + ".";
      api.compose(pair[0], pair[1], { label: label.slice(0, 120), detail: detail });
    }
    comments
      .customAnchors({
        mode: function (m) {
          on = m;
          if (!m) lastThreads = [];
        },
        threads: function (list) {
          lastThreads = list || [];
          place();
        },
        reveal: function (id) {
          var t = lastThreads.find(function (x) {
            return x.id === id;
          });
          var el = null;
          try {
            el = t && document.querySelector(t.anchor);
          } catch (e) {}
          if (el) el.scrollIntoView({ block: "center" });
        },
      })
      .then(function (a) {
        api = a;
        document.addEventListener("click", onClick, true);
        window.addEventListener("resize", place);
        var pending = false;
        new MutationObserver(function () {
          if (!lastThreads.length || pending) return;
          pending = true;
          setTimeout(function () {
            pending = false;
            place();
          }, 300);
        }).observe(document.body, { childList: true, subtree: true });
        place();
      })
      .catch(function () {});
  });
})();
