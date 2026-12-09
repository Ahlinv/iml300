/* book.js — the closed 3D book, drawn with three.js.
   It turns slowly, tilts toward the pointer, can be dragged, and swings its
   cover open when asked. The entries themselves are plain HTML (see main.js).
   API: Book.init(el, onClick), Book.setCount(n), Book.open(done), Book.close(), Book.resize(), Book.ok */
var Book = (function () {
  var W = 2.2, H = 3, D = 0.55, C = 0.08;
  var BI = [["#d60270", 52], ["#9b4f96", 26], ["#0038a8", 52]];          /* bisexual pride colours, 2:1:2 */
  var api = { ok: false };
  var el, renderer, scene, camera, group, pivot, coverCtx, coverTex, onClick;
  var asleep = false, count = 0, openT = 0, openA = 0, rx = -0.15, ry = -0.5;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   /* no spinning or floating */
  var drag = false, moved = 0, lx = 0, ly = 0, inside = false, mx = 0, my = 0;

  function drawCover() {
    var g = coverCtx, w = 440, h = 600;
    var bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#2a1650"); bg.addColorStop(1, "#08050f");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(245,222,170,.95)"; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
    g.save(); g.beginPath(); g.rect(24, 24, w - 48, h - 48); g.clip();       /* diagonal band */
    g.translate(w / 2, 330); g.rotate(-0.5);
    var y = -65;
    BI.forEach(function (s) { g.fillStyle = s[0]; g.fillRect(-w, y, w * 2, s[1]); y += s[1]; });
    g.restore();
    var words = SITE.title.split(" "), size = words.length > 2 ? 52 : 66;       /* one word per line */
    g.fillStyle = "#fff"; g.font = size + "px 'Times New Roman', Times, serif";
    words.forEach(function (wd, i) { g.fillText(wd, 50, 110 + i * (size + 4)); });
    g.font = "italic 20px 'Times New Roman', Times, serif"; g.fillText(SITE.tagline, 50, 528);
    g.font = "26px 'Times New Roman', Times, serif"; g.fillText(count + (count === 1 ? " page" : " pages"), 50, 568);
    coverTex.needsUpdate = true;
  }

  function build() {
    var dark = new THREE.MeshLambertMaterial({ color: 0x1a1030 });
    var cc = document.createElement("canvas"); cc.width = 440; cc.height = 600; coverCtx = cc.getContext("2d");
    coverTex = new THREE.CanvasTexture(cc); drawCover();
    var edge = document.createElement("canvas"); edge.width = 8; edge.height = 64;
    var eg = edge.getContext("2d"); eg.fillStyle = "#fff"; eg.fillRect(0, 0, 8, 64);
    eg.fillStyle = "#888"; for (var y = 0; y < 64; y += 4) eg.fillRect(0, y, 8, 1);
    var pageMat = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(edge) });

    group = new THREE.Group(); scene.add(group);
    var bc = document.createElement("canvas"); bc.width = 440; bc.height = 600;       /* back cover, with a small surprise */
    var bg = bc.getContext("2d"), grad = bg.createLinearGradient(0, 0, 440, 600);
    grad.addColorStop(0, "#1b0f3a"); grad.addColorStop(1, "#08050f");
    bg.fillStyle = grad; bg.fillRect(0, 0, 440, 600);
    bg.strokeStyle = "rgba(245,222,170,.55)"; bg.lineWidth = 2; bg.strokeRect(20, 20, 400, 560);
    bg.strokeStyle = "#fff"; bg.fillStyle = "#fff"; bg.lineWidth = 3;
    bg.beginPath(); bg.arc(220, 292, 34, 0, Math.PI * 2); bg.stroke();                 /* face */
    bg.beginPath(); bg.arc(207, 282, 4, 0, Math.PI * 2); bg.fill();                    /* eyes */
    bg.beginPath(); bg.arc(233, 282, 4, 0, Math.PI * 2); bg.fill();
    bg.beginPath(); bg.arc(220, 296, 17, 0.15 * Math.PI, 0.85 * Math.PI); bg.stroke(); /* smile */
    bg.textAlign = "center"; bg.font = "italic 30px 'Times New Roman', Times, serif"; bg.fillText("oh hi!", 220, 368);
    var backMat = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(bc) });
    var back = new THREE.Mesh(new THREE.BoxGeometry(W, H, C), [dark, dark, dark, dark, dark, backMat]); back.position.z = -D / 2 - C / 2;
    var spine = new THREE.Mesh(new THREE.BoxGeometry(C, H, D + 2 * C), dark); spine.position.x = -W / 2;
    var pages = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, H - 0.1, D), pageMat); pages.position.x = 0.02;
    pivot = new THREE.Group(); pivot.position.set(-W / 2, 0, D / 2 + C / 2);            /* cover hinged at the spine */
    var cover = new THREE.Mesh(new THREE.BoxGeometry(W, H, C),
      [dark, dark, dark, dark, new THREE.MeshLambertMaterial({ map: coverTex }), dark]);
    cover.position.x = W / 2; pivot.add(cover);
    group.add(back, spine, pages, pivot);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    var sun = new THREE.DirectionalLight(0xffffff, 0.6); sun.position.set(3, 4, 6); scene.add(sun);
  }

  function resize() {
    if (!api.ok) return;
    var w = el.clientWidth || 300, h = el.clientHeight || 300, a = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = a;
    camera.position.z = Math.max(5.2, 5.8 / a) / 2 / Math.tan(camera.fov * Math.PI / 360);
    camera.updateProjectionMatrix();
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (asleep || !el.offsetParent) return;                         /* hidden or paused */
    openA += (openT - openA) * 0.07;
    pivot.rotation.y = -openA * 2.8;
    group.position.x = openA * 0.6;
    if (openT === 0 && inside && !drag) {                           /* tilt toward the pointer */
      var w = el.clientWidth || 1, h = el.clientHeight || 1;
      ry += ((-0.35 + (mx / w - 0.5) * 1.1) - ry) * 0.08; rx += ((-0.1 + (my / h - 0.5) * 0.5) - rx) * 0.08;
    } else if (openT === 0 && !drag && !calm) ry += 0.005;                   /* slow idle spin */
    else if (openT === 1) { rx *= 0.9; ry *= 0.9; }
    group.rotation.set(rx, ry, 0);
    group.position.y = calm ? 0 : Math.sin(t * 0.0015) * 0.05;
    renderer.render(scene, camera);
    el.setAttribute("data-scene-ready", "true");
  }

  api.init = function (target, clickFn) {
    el = target; onClick = clickFn;
    if (typeof THREE === "undefined") return;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
      build(); el.appendChild(renderer.domElement); api.ok = true; resize();
    } catch (err) { console.warn("3D book unavailable:", err); api.ok = false; return; }

    el.addEventListener("pointerdown", function (e) { drag = true; moved = 0; lx = e.clientX; ly = e.clientY; });
    window.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
      inside = mx >= 0 && my >= 0 && mx <= r.width && my <= r.height;
      if (!drag) return;
      moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly);
      ry += (e.clientX - lx) * 0.01; rx = Math.max(-0.9, Math.min(0.9, rx + (e.clientY - ly) * 0.01));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener("pointerup", function () { drag = false; });
    el.addEventListener("click", function () { if (moved < 5 && onClick) onClick(); });
    window.addEventListener("resize", resize);
    frame(0);
  };
  api.setCount = function (n) { count = n; if (api.ok) drawCover(); };
  api.open = function (done) { openT = 1; setTimeout(done, calm ? 0 : 600); };   /* cover swings open, then the page fades in */
  api.close = function () { openT = 0; };                             /* cover swings shut from where it is */
  api.sleep = function (s) { asleep = s; };                           /* stop drawing while the open book is showing */
  api.resize = resize;
  return api;
})();
