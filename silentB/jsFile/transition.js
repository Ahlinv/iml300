/* transition.js — a short fade-and-slide when you move between the Book, About and Add a story pages.
   The new page fades in by itself (see style.css). This script fades the old page out first. */
(function () {
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   /* skip for reduced motion */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || calm || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;                                     /* opens elsewhere */
    if (a.protocol !== location.protocol || a.host !== location.host) return;         /* other sites */
    if (!/\.html$/.test(a.pathname) || a.pathname === location.pathname) return;      /* only our other pages */
    e.preventDefault();
    document.body.classList.add("leaving");
    setTimeout(function () { location.href = a.href; }, 220);
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) document.body.classList.remove("leaving"); });   /* back button */
})();