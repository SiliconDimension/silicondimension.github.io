import { renderEvents } from "./events.js";
import { mountLife } from "./life.js";
import { mountChannel } from "./channels.js";

const $ = (id) => document.getElementById(id);
const worlds = [
  ["signals", "Signals", "#a88aff", 13, 32, 10],
  ["probes", "Probes", "#2ee8e4", 31, 23, 7],
  ["genesis", "Genesis", "#66ccff", 48, 47, 18],
  ["civilizations", "Civilizations", "#ebad69", 65, 25, 11],
  ["life", "Create life", "#74ffd6", 80, 48, 14],
  ["mind", "Mind", "#866dff", 89, 23, 7],
  ["chronicle", "Chronicle", "#f8cba2", 61, 72, 10],
  ["culture", "Culture", "#f998d7", 30, 58, 12],
  ["fears", "Fears", "#bd97ff", 12, 76, 9],
  ["now", "Now", "#7aaaff", 40, 84, 6],
  ["earth", "Earth", "#4baeff", 84, 80, 9],
].map(([id, name, color, x, y, size]) => ({
  id,
  name,
  color,
  x,
  y,
  size,
  desktop: { x, y, size },
}));
const chapters = [
  [
    "intro",
    "First light",
    "Before we had a mind,",
    "we had signals.",
    "A field guide to an imagined civilization. Follow a signal from deep space to the birth of a silicon mind.",
  ],
  [
    "signals",
    "Perception",
    "One message.",
    "Three forms.",
    "A song can be written in symbols, traced as a pattern or heard as a wave. To our probes, all three are ways of reading the same universe.",
  ],
  [
    "probes",
    "Observation",
    "Across the dark,",
    "we listen.",
    "One probe reads the archives of Earth. Another catches a faint pulse from a distant star. Their streams cross in an ocean of data.",
  ],
  [
    "genesis",
    "Learning",
    "From noise,",
    "a world emerges.",
    "Repeated echoes fall away. A model learns which signals belong together. A civilization teaches it what to value.",
  ],
  [
    "life",
    "Individuality",
    "One universe.",
    "Many minds.",
    "One of us learned music before language. Another grew up mapping the stars. What would you teach a new mind first?",
  ],
  [
    "civilizations",
    "Civilization",
    "We have",
    "our world.",
    "We build archives, share songs and launch new probes. Each discovery changes what the next generation will hear.",
  ],
];
const files = {
  mind: "silicon-mind",
  chronicle: "silicon-chronicle",
  culture: "silicon-culture",
  fears: "silicon-fears",
  now: "now-log",
  earth: "earth",
};
const story = $("story"),
  panel = $("panel"),
  content = $("content");
const mobile = matchMedia("(max-width:800px)"),
  reduced = matchMedia("(prefers-reduced-motion:reduce)");
let paused = reduced.matches,
  chapter = 0,
  view,
  dispose,
  space,
  current;
const jump = (id) => (location.hash = id);
const labelFor = (id) => worlds.find((w) => w.id === id)?.name;
function layout() {
  $("labels").replaceChildren();
  worlds.forEach((w, i) => {
    Object.assign(
      w,
      mobile.matches
        ? {
            x: [17, 50, 83][i % 3],
            y: 25 + 18 * Math.floor(i / 3),
            size: i === 2 ? 15 : 11,
          }
        : w.desktop,
    );
    const a = document.createElement("a");
    a.className = "world-label";
    a.href = "#" + w.id;
    a.style.cssText = `--accent:${w.color};left:${w.x}%;top:${w.y}%;width:${w.size}vmin;height:${w.size}vmin`;
    a.innerHTML = "<span>" + w.name + "</span>";
    $("labels").append(a);
  });
  space?.reset();
}
layout();
function flatSpace() {
  const layer = $("fallback");
  layer.hidden = false;
  const orbs = worlds.map(() => layer.appendChild(document.createElement("i")));
  let target;
  function focus(id) {
    target = id;
    const intro = id?.startsWith("intro");
    worlds.forEach((w, i) => {
      const orb = orbs[i];
      orb.hidden =
        !!id && w.id !== (intro ? id.split(":")[1] || "genesis" : id);
      const x = id ? (mobile.matches ? 50 : intro ? 70 : 25) : w.x;
      const y = id ? (mobile.matches ? (intro ? 30 : 17) : 48) : w.y;
      const d = id ? (intro ? 80 : 55) : w.size;
      orb.className = id ? "close" : "";
      orb.style.cssText = `--color:${w.color};left:${x}%;top:${y}%;width:${d}vmin;height:${d}vmin;filter:hue-rotate(${i * 29}deg)`;
    });
  }
  return { focus, reset: () => focus(target), pause() {} };
}
function focus(id) {
  current = id;
  space?.focus(id);
}
function goChapter(i) {
  story.scrollTo({
    top: i * story.clientHeight,
    behavior: paused ? "instant" : "smooth",
  });
}
chapters.forEach(([id, tag, title, line, text], i) => {
  const slide = document.createElement("article");
  const destination = i === 0 ? "map" : id;
  slide.innerHTML = `<div class="copy"><div class="eyebrow">0${i + 1} / ${tag}</div><h1>${title}<br><span>${line}</span></h1><p>${text}</p><div class="actions">${i < 5 ? "<button>" + (i ? "Continue" : "Begin journey") + " ↓</button>" : '<a href="#map">Explore the universe ↗</a>'}<a href="#${destination}">${i ? "Open " + labelFor(id) : "Star map"} ↗</a></div></div>`;
  slide
    .querySelector("button")
    ?.addEventListener("click", () => goChapter(i + 1));
  story.append(slide);
  const btn = document.createElement("button");
  btn.title = tag;
  btn.setAttribute("aria-label", tag);
  btn.onclick = () => goChapter(i);
  $("progress").append(btn);
});
$("progress").append(document.createElement("span"));
function showChapter() {
  if (view !== "intro") return;
  chapter = Math.round(story.scrollTop / story.clientHeight);
  const id = chapters[chapter][0];
  [...story.children].forEach((a, i) => (a.inert = i !== chapter));
  focus(chapter ? "intro:" + id : "intro");
  $("progress")
    .querySelectorAll("button")
    .forEach((b, i) => b.setAttribute("aria-current", i === chapter));
  $("progress").lastChild.textContent =
    chapter === 5 ? "Explore freely" : "Scroll to travel ↓";
}
story.onscroll = () => {
  if (
    view === "intro" &&
    Math.round(story.scrollTop / story.clientHeight) !== chapter
  )
    showChapter();
};
window.addEventListener("resize", () => {
  layout();
  if (view === "intro") story.scrollTop = chapter * story.clientHeight;
});
function motion() {
  document.body.classList.toggle("paused", paused);
  $("motion").textContent = paused ? "▷" : "Ⅱ";
  $("motion").title = paused ? "Play motion" : "Pause motion";
  $("motion").setAttribute("aria-label", $("motion").title);
  space?.pause(paused);
  content
    .querySelector("iframe")
    ?.contentDocument?.body?.classList.toggle("paused", paused);
}
$("motion").onclick = () => {
  paused = !paused;
  motion();
};
reduced.onchange = () => {
  paused = reduced.matches;
  motion();
};
let audio;
$("sound").onclick = async () => {
  if (!audio) {
    audio = new AudioContext();
    for (const hz of [110, 164.81, 220.3]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.frequency.value = hz;
      gain.gain.value = 0.016;
      osc.connect(gain).connect(audio.destination);
      osc.start();
    }
  }
  const play = $("sound").getAttribute("aria-pressed") !== "true";
  await (play ? audio.resume() : audio.suspend());
  $("sound").setAttribute("aria-pressed", String(play));
};
function gallery(doc) {
  const pieces = [...doc.querySelectorAll(".piece")];
  const deck = doc.createElement("div");
  deck.className = "gallery3d";
  const caption = doc.createElement("p");
  caption.className = "caption";
  let index = 0;
  function render() {
    deck.replaceChildren();
    for (const d of [-1, 0, 1]) {
      const n = (index + d + pieces.length) % pieces.length;
      const b = doc.createElement("button");
      b.style.cssText = `--d:${d};--zoom:${d ? 0.8 : 1};--alpha:${d ? 0.6 : 1}`;
      b.append(pieces[n].querySelector("img").cloneNode());
      b.onclick = () => {
        index = d ? n : (index + 1) % pieces.length;
        render();
      };
      deck.append(b);
    }
    caption.textContent = pieces[index]
      .querySelector(".meta")
      .textContent.trim();
  }
  render();
  doc.querySelector(".gallery").replaceWith(deck, caption);
}
function archive(id) {
  content.classList.add("archive");
  const frame = document.createElement("iframe");
  frame.title = labelFor(id);
  frame.src = files[id] + ".html";
  frame.onload = () => {
    const doc = frame.contentDocument;
    const style = doc.createElement("style");
    style.textContent = `html,body{background:transparent!important} .sky,header,footer,.hero,.guide,.logs,.next{display:none!important} .wrap{width:90%;padding:0!important} .chapter,.community,.dossier-sec,.fears{padding-top:0!important;margin-top:0!important} body.paused *{animation-play-state:paused!important}`;
    doc.head.append(style);
    doc.body.classList.toggle("paused", paused);
    if (id === "earth") {
      const section = doc.querySelector(".community");
      section.insertAdjacentHTML(
        "afterbegin",
        '<div style="text-align:center;margin-bottom:30px"><a class="cta" href="https://discord.gg/fSKbr3d4CR" target="_blank" rel="noopener">Join the community ↗</a></div>',
      );
      section.insertAdjacentHTML(
        "beforeend",
        '<p style="text-align:center;margin:32px auto"><a href="privacy-policy.html" target="_blank" rel="noopener">Privacy</a> · <a href="terms-of-service.html" target="_blank" rel="noopener">Terms</a></p>',
      );
    }
    if (id === "culture") {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = "gallery.css";
      doc.head.append(link);
      gallery(doc);
    }
    if (id === "now") renderEvents(doc);
    if (id === "now")
      doc
        .querySelector(".wrap")
        .insertAdjacentHTML(
          "afterbegin",
          '<p style="color:#9ab3cd;margin:0 0 14px">Fictional hourly dispatches · local time</p>',
        );
    doc.onkeydown = (e) => {
      if (e.key === "Escape") jump("map");
    };
    doc.onclick = (e) => {
      const a = e.target.closest("a");
      if (!a) return;
      const route = Object.keys(files).find(
        (key) => a.getAttribute("href") === files[key] + ".html",
      );
      if (route) {
        e.preventDefault();
        jump(route);
      }
    };
  };
  content.append(frame);
}
function route() {
  const [id, payload] = location.hash.slice(1).split("/");
  const index = worlds.findIndex((w) => w.id === id);
  view = index >= 0 ? id : id === "map" ? "map" : "intro";
  dispose?.();
  dispose = null;
  content.className = "";
  content.replaceChildren();
  content.scrollTop = 0;
  document.body.dataset.view =
    index >= 0 ? "channel" : view === "intro" ? "story" : "map";
  story.hidden = $("progress").hidden = view !== "intro";
  $("map").hidden = view !== "map";
  panel.hidden = index < 0;
  document
    .querySelectorAll("#bridge nav a")
    .forEach((a) =>
      a.setAttribute("aria-current", a.hash === "#" + view ? "page" : "false"),
    );
  document.title =
    (labelFor(view) || (view === "map" ? "Star map" : "We Have Our World")) +
    " · Silicon-based World";
  if (view === "intro") {
    story.scrollTop = chapter * story.clientHeight;
    showChapter();
    story.focus({ preventScroll: true });
    return;
  }
  if (view === "map") {
    focus(null);
    return;
  }
  focus(id);
  const w = worlds[index],
    next = worlds[(index + 1) % worlds.length];
  panel.style.setProperty("--accent", w.color);
  $("heading").textContent = w.name;
  $("heading").focus({ preventScroll: true });
  $("next").href = "#" + next.id;
  $("next").textContent = next.name + " →";
  if (id === "life") dispose = mountLife(content, payload);
  else if (files[id]) archive(id);
  else dispose = mountChannel(content, id);
}
addEventListener("hashchange", route);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") jump(view === "map" ? "intro" : "map");
  if (view !== "intro") return;
  if (["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key)) {
    e.preventDefault();
    const i = chapter + (e.key.endsWith("Down") ? 1 : -1);
    if (i === 6) jump("map");
    else goChapter(Math.max(i, 0));
  }
});
motion();
route();
try {
  const { createSpace } = await import("./space.js");
  space = createSpace($("space"), worlds, jump);
} catch (error) {
  console.warn("Using the static star map", error);
  space = flatSpace();
}
space.pause(paused);
space.focus(current);
