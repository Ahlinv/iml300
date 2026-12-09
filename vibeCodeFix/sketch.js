// LiveCode Stage — p5.js edition
const CHALLENGES = [
  { title: "Reverse a String", prompt: "Return the string backwards.", code:
`// Act I: the mirror
function reverse(str) {
  return str.split("").reverse().join("");
}

console.log(reverse("stage")); // "egats"` },
  { title: "FizzBuzz", prompt: "1 to 15: Fizz for 3s, Buzz for 5s.", code:
`// Act II: the rhythm section
for (let i = 1; i <= 15; i++) {
  let out = "";
  if (i % 3 === 0) out += "Fizz";
  if (i % 5 === 0) out += "Buzz";
  console.log(out || i);
}` },
  { title: "Fibonacci", prompt: "Return the nth Fibonacci number.", code:
`// Act III: the spiral
function fib(n) {
  let a = 0, b = 1;
  while (n-- > 0) [a, b] = [b, a + b];
  return a;
}

console.log(fib(10)); // 55` },
  { title: "Draw: Sunset", draw: true, prompt: "Paint a scene with p5 calls.", code:
`// Act IV: the painter
noStroke();
fill(111, 183, 232);
rect(0, 0, 400, 300);
fill(245, 184, 61);
ellipse(200, 120 - mic * 80, 120, 120);
fill(143, 214, 148);
rect(0, 190, 400, 110);
stroke(242, 234, 216);
for (let i = 0; i < 6; i++) {
  line(40 + i * 60, 220 + sin(t + i) * 8, 80 + i * 60, 220);
}
text("live from the stage", 130, 280);` },
  { title: "Draw: Spiral", draw: true, prompt: "Loops + trig = art.", code:
`// Act V: the vortex
background(26, 23, 20);
noStroke();
for (let i = 0; i < 80; i++) {
  let a = i * 0.3 + t;
  let r = i * 2 * (1 + mic * 3);
  fill(i % 2 ? color(245, 184, 61) : color(240, 96, 77));
  circle(200 + cos(a) * r, 150 + sin(a) * r, 6);
}` },
  { title: "Draw: Equalizer", draw: true, prompt: "Bars that dance to your voice.", code:
`// Act VI: the band
background(26, 23, 20);
stroke(242, 234, 216);
for (let i = 0; i < 16; i++) {
  let h = 20 + abs(sin(t * 2 + i)) * 60 + mic * 900;
  fill(i % 3 ? color(245, 184, 61) : color(143, 214, 148));
  rect(12 + i * 24, 280 - h, 18, h);
}` },
];

// ---------- state ----------
let idx = 0, pos = 0, mode = "watch", typed = "", errors = 0;
let mic = null, level = 0, nextTypeAt = 0;
const $ = (id) => document.getElementById(id);

// ---------- background sketch (global mode) ----------
function setup() {
  createCanvas(windowWidth, windowHeight).addClass("bg");
  buildTabs();
  pick(0);
}
function windowResized() { resizeCanvas(windowWidth, windowHeight); }

function draw() {
  clear();
  if (mic) level = lerp(level, mic.getLevel(), 0.2);
  const L = level * 8, t = frameCount * 0.01;
  const mx = mouseX / width || 0.5, my = mouseY / height || 0.5;
  noFill(); strokeWeight(2);
  for (let k = 0; k < 3; k++) {
    stroke(k === 1 ? color(240, 96, 77, 60 - k * 12) : color(245, 184, 61, 60 - k * 12));
    beginShape();
    for (let x = 0; x <= width; x += 8) {
      vertex(x, height * (0.3 + my * 0.4) + sin(x * 0.006 + t * (2 + k) + k) * (30 + L * 120) * sin(t + x * 0.002 + mx * 4));
    }
    endShape();
  }
  // performer typing — louder = faster
  const ch = CHALLENGES[idx];
  if (mode === "watch" && pos < ch.code.length && millis() > nextTypeAt) {
    pos++;
    nextTypeAt = millis() + max(8, 55 - level * 300) + random(40);
    render();
    if (pos >= ch.code.length) finish();
  }
  $("editor").style.transform = `scale(${1 + min(level * 1.5, 0.06)})`;
  $("mic").textContent = mic ? `Listening — clap or sing! ${"▮".repeat(1 + floor(min(level * 60, 9)))}` : "Turn on mic";
}

// ---------- art canvas (instance mode, runs the typed code) ----------
const art = new p5((p) => {
  p.setup = () => { p.createCanvas(400, 300).parent("art"); p.textFont("Times New Roman"); };
  p.draw = () => {
    p.clear();
    const ch = CHALLENGES[idx];
    if (!ch || !ch.draw) return;
    const raw = mode === "watch" ? ch.code.slice(0, pos) : typed;
    const src = raw.split("\n").slice(0, raw.endsWith("\n") ? undefined : -1).join("\n"); // only finished lines
    const open = (src.match(/{/g) || []).length - (src.match(/}/g) || []).length;
    p.push();
    try { new Function("p", "t", "mic", "with (p) {" + src + "}".repeat(max(0, open)) + "}")(p, p.millis() / 1000, level); } catch (e) {}
    p.pop();
  };
});

// ---------- UI ----------
function buildTabs() {
  CHALLENGES.forEach((c, i) => {
    const b = document.createElement("button");
    b.textContent = `${String(i + 1).padStart(2, "0")} · ${c.title}`;
    b.onclick = (e) => { e.stopPropagation(); pick(i); };
    $("tabs").appendChild(b);
  });
}

function pick(i) {
  idx = i; pos = 0; typed = ""; errors = 0;
  [...$("tabs").children].forEach((b, j) => b.classList.toggle("active", j === i));
  const ch = CHALLENGES[i];
  $("file").textContent = `${ch.title.toLowerCase().replace(/[: ]+/g, "_")}.js — ${ch.prompt}`;
  $("art").classList.toggle("show", !!ch.draw);
  $("output").textContent = "waiting for the finale…";
  render();
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const KEYWORDS = new Set(["function", "return", "for", "let", "const", "if", "while", "console"]);
function highlight(line) {
  return line.split(/(\/\/.*$|"[^"]*"|\b\d+\b|\b[A-Za-z_]+\b)/g).map((p) => {
    if (!p) return "";
    let c = "";
    if (p.startsWith("//")) c = "c"; else if (p[0] === '"') c = "s";
    else if (/^\d+$/.test(p)) c = "n"; else if (KEYWORDS.has(p)) c = "k";
    else if (/^[A-Za-z_]+$/.test(p)) c = "f";
    return c ? `<span class="${c}">${esc(p)}</span>` : esc(p);
  }).join("");
}

function render() {
  const ch = CHALLENGES[idx];
  let html = "";
  if (mode === "watch") {
    const lines = ch.code.slice(0, pos).split("\n");
    html = lines.map((ln, i) => `<span class="ln">${i + 1}</span>${highlight(ln)}${i === lines.length - 1 ? '<span class="caret"></span>' : ""}`).join("\n");
    $("prog").style.width = (pos / ch.code.length) * 100 + "%";
    $("stats").textContent = "";
  } else {
    let g = 0;
    html = ch.code.split("\n").map((ln, i) => {
      let s = `<span class="ln">${i + 1}</span>`;
      for (const c of ln + "\n") {
        if (g === typed.length) s += '<span class="caret"></span>';
        if (c !== "\n") s += `<span class="${g < typed.length ? "done" : "todo"}">${esc(c)}</span>`;
        g++;
      }
      return s;
    }).join("\n");
    $("prog").style.width = (typed.length / ch.code.length) * 100 + "%";
    $("stats").textContent = `${typed.length}/${ch.code.length} chars · ${errors} misses${typed.length ? "" : " · click here & start typing"}`;
  }
  $("code").innerHTML = html;
}

function runCode(code) {
  const out = [];
  try { new Function("console", code)({ log: (...a) => out.push(a.join(" ")) }); }
  catch (e) { out.push("⚠ " + e.message); }
  return out;
}

function finish() {
  const ch = CHALLENGES[idx];
  const lines = ch.draw ? [mode === "play" ? "🎨 your masterpiece is live" : "🎨 painting complete — make noise to animate it"] : runCode(ch.code);
  $("output").innerHTML = lines.map((l) => "› " + esc(String(l))).join("<br>");
}

function burst(x, y, txt) {
  const s = document.createElement("span");
  s.className = "burst glow"; s.textContent = txt;
  s.style.left = x + "px"; s.style.top = y + "px";
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 600);
}

document.querySelectorAll(".mode").forEach((b) => b.onclick = () => {
  mode = b.dataset.mode; pos = 0; typed = ""; errors = 0;
  document.querySelectorAll(".mode").forEach((m) => m.classList.toggle("active", m === b));
  $("output").textContent = "waiting for the finale…";
  render();
  if (mode === "play") $("editor").focus();
});

$("mic").onclick = (e) => {
  e.stopPropagation();
  if (mic) return;
  userStartAudio();
  mic = new p5.AudioIn();
  mic.start(() => {}, () => { mic = null; alert("Microphone access was blocked."); });
};

$("editor").onclick = (e) => e.stopPropagation();
document.body.addEventListener("click", (e) => burst(e.clientX, e.clientY, random(["{ }", "=>", "</>", "++", "λ"])));

$("editor").addEventListener("keydown", (e) => {
  if (mode !== "play") return;
  const ch = CHALLENGES[idx];
  let k = e.key;
  if (k === "Backspace") { typed = typed.slice(0, -1); render(); e.preventDefault(); return; }
  if (k === "Enter") k = "\n"; else if (k === "Tab") k = "  ";
  if (k.length !== 1 && k !== "\n" && k !== "  ") return;
  e.preventDefault();
  if (ch.code.startsWith(k, typed.length)) {
    typed += k;
    if (typed.length >= ch.code.length) { finish(); burst(innerWidth / 2, innerHeight / 2, "🎉 Encore!"); }
  } else errors++;
  render();
});
