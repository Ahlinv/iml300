/* ============================================================
   main.js — the book page: filters, open/close, contents, entry.
   Uses jQuery. Data: ENTRIES (entries.js) plus approved stories
   from Realtime Database (db comes from firebase.js).
   ============================================================ */
var LABEL = { scholar: "scholarly source", submitted: "user added" };
var FILTERS = { all: "All", scholar: "Scholarly source", submitted: "User added" };
var subs = [];
var cur = 0, filter = "all", opened = false;

/* ---------- Data ---------- */

function allEntries() { return (window.ENTRIES || []).concat(subs); }

function filterEntries(entries, kind) {
  return entries.filter(function (e) { return kind === "all" || e.kind === kind; });
}

function visible() { return filterEntries(allEntries(), filter); }

/* Only approved stories are read. */
function loadSubs() {
  if (typeof db === "undefined" || !db) return $.Deferred().resolve().promise();
  return db.ref("stories").orderByChild("approved").equalTo(true).once("value").then(function (snap) {
    subs = [];
    snap.forEach(function (d) {
      var s = d.val();
      if (!s || s.approved !== true) return;
      subs.push({
        id: d.key, kind: "submitted", title: s.title, text: s.text,
        citation: "By an anonymous user.",
        url: "", t: typeof s.createdAt === "number" ? s.createdAt : 0
      });
    });
    subs.sort(function (a, b) { return a.t - b.t; });
  }).catch(function (err) { console.warn("Could not load stories:", err); });
}

/* ---------- Screen reader messages ---------- */

function announce(msg) { $("#announce").text(msg); }

function stageLabel(n) {                            /* alt text for the 3D book */
  return "A closed book with a violet cover and a gold frame. A diagonal band in the bisexual pride colours, pink, purple and blue, crosses it. The title reads " +
    SITE.title + ", " + SITE.tagline + ". It has " + n + (n === 1 ? " page" : " pages") + ". Use the Open the book button to read it. Turn the book around to find a small surprise on the back.";
}

/* ---------- Drawing the page ---------- */

function renderFilters() {
  var all = allEntries(), $f = $("#filters").empty();
  $.each(FILTERS, function (k, name) {
    var n = k === "all" ? all.length : all.filter(function (e) { return e.kind === k; }).length;
    $f.append($("<button type='button'>").attr({ "data-f": k, "aria-pressed": String(filter === k) }).text(name + " (" + n + ")"));
  });
}

function renderList() {
  var vis = visible(), $list = $("#list").empty();
  $("#count").text(vis.length);
  if (!vis.length) { $list.append($("<li>").text("None yet.")); return; }
  $.each(vis, function (i, e) {
    var $b = $("<button type='button' class='link'>").text(e.title).on("click", function () { show(i); });
    var $li = $("<li>").append($("<span class='no'>").text((i + 1) + "."));
    if (i === cur) {
      $b.addClass("cur").attr("aria-current", "true");
      $li.append($("<span class='tri'>").attr("aria-hidden", "true"));   /* pink triangle beside the number of the entry being read */
    }
    $list.append($li.append($b));
  });
}

function fill() {                                   /* put the current entry on the right page */
  var vis = visible(), e = vis[cur];
  renderList();
  if (e) {
    $("#kind").text(LABEL[e.kind]);
    $("#title").text(e.title);
    var $s = $("#source").text(e.citation + " ");
    if (e.url) $s.append($("<a target='_blank' rel='noopener noreferrer'>").attr("href", e.url).text("Read the original ↗"));
    $("#text").text(e.text || "").toggle(!!e.text);               /* only visitors’ stories have text */
    $("#num").text((cur + 1) + "/" + vis.length);
  } else {
    $("#kind").text(""); $("#title").text("Nothing here yet"); $("#source").text("");
    $("#text").text(filter === "submitted" ? "No user-added stories have been approved yet." : "No entries match this filter.").show();
    $("#num").text("0/0");
  }
  $("#prev").prop("disabled", cur <= 0);
  $("#next").prop("disabled", cur >= vis.length - 1);
}

function render() {
  var n = visible().length;
  if (cur > n - 1) cur = Math.max(0, n - 1);
  renderFilters(); fill();
  $("#stage").attr("aria-label", stageLabel(n));
  if (Book.ok) Book.setCount(n);                    /* the cover shows the page total */
}

function show(i) {                                  /* go to page i, with a quick page-turn */
  var vis = visible();
  i = Math.max(0, Math.min(vis.length - 1, i));
  if (i === cur) return;
  cur = i;
  $("#right").addClass("turning");
  setTimeout(function () {
    fill(); $("#right").removeClass("turning");
    if (vis[cur]) announce("Page " + (cur + 1) + " of " + vis.length + ": " + vis[cur].title);
  }, 200);
}

function setFilter(f) { filter = f; cur = 0; render(); }

/* ---------- Open and close the book ---------- */

function openBook() {
  if (opened) return;
  opened = true;
  $("#open, #hint").addClass("off");
  function showPages() {                            /* the book fades into the open pages */
    $("#stage").addClass("hide"); $("#spread").removeClass("hide");
    $("#prev, #next, #close").removeClass("off");
    fill();
    if (Book.ok) setTimeout(function () { if (opened) Book.sleep(true); }, 600);
    setTimeout(function () { $("#title").trigger("focus"); }, 150);     /* after the pages have started to appear */
    announce("Book opened. Page " + (cur + 1) + " of " + visible().length + ".");
  }
  if (Book.ok) Book.open(showPages); else showPages();
}

function closeBook() {
  opened = false;
  $("#spread").addClass("hide");                    /* pages fade out while the cover swings shut */
  $("#prev, #next, #close").addClass("off");
  $("#open, #hint").removeClass("off");
  if (Book.ok) { Book.sleep(false); Book.resize(); Book.close(); $("#stage").removeClass("hide"); }
  $("#open").trigger("focus");
  announce("Book closed.");
}

/* ---------- Startup ---------- */

$(function () {
  render();
  loadSubs().then(render);

  $("#filters").on("click", "button", function () { setFilter($(this).attr("data-f")); });
  $("#open").on("click", openBook);
  $("#close").on("click", closeBook);
  $("#prev").on("click", function () { show(cur - 1); });
  $("#next").on("click", function () { show(cur + 1); });
  $("#right").on("click", function (e) { if (!$(e.target).closest("a").length) show(cur + 1); });

  $(document).on("keydown", function (e) {
    if (!opened || $(e.target).is("input, textarea")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") show(cur + 1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") show(cur - 1);
    else if (e.key === "Home") show(0);
    else if (e.key === "End") show(visible().length - 1);
    else if (e.key === "Escape" && Book.ok) closeBook();
  });

  Book.init(document.getElementById("stage"), openBook);
  if (!Book.ok) {                                   /* no 3D: just show the open book */
    $("#stage").remove(); $("#close").remove();
    openBook();
  } else Book.setCount(visible().length);
});
