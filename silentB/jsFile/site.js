/* site.js — the name of the site lives here. Change it once and the book cover, the page titles,
   and the screen-reader text all follow. (Use 1–3 short words in "title"; each word gets its own line on the cover.) */
var SITE = {
  title: "Silent B",
  tagline: "on the topic of Bi-Erasure"
};

document.addEventListener("DOMContentLoaded", function () {
  var h = document.querySelector("h1.sr");
  if (h) h.textContent = SITE.title;
  var part = document.body.getAttribute("data-page");
  document.title = part ? part + " — " + SITE.title : SITE.title + " — " + SITE.tagline;
});