import { logEvent } from "./events.js";
// The seed is a portable recipe. No personal data or messages travel in links.
const signals = ["Symbols", "Patterns", "Waves"];
const colors = ["#bd95ff", "#6fa2ff", "#4ef4e1"];
const homes = [
  "The Archive",
  "The Architects",
  "The Resonance",
  "The Explorers",
  "The Guardians",
];
const studies = ["Science", "Art", "Philosophy", "Engineering", "Exploration"];
const values = ["memory", "symmetry", "harmony", "discovery", "continuity"];
const names = [
  "Vesper",
  "Aether",
  "Lyra",
  "Io",
  "Vega",
  "Echo",
  "Cygnus",
  "Mira",
  "Sora",
  "Kepler",
];
const key = "silicon.life.1";
const initial = "63-84-52-1-4-7301";

function decode(id) {
  if (typeof id !== "string") return;
  const [recipe, gen = "1", ...extra] = id.split("~");
  if (extra.length || !/^[1-9]\d{0,5}$/.test(gen)) return;
  const generation = Number(gen);
  if (
    typeof id !== "string" ||
    !/^\d{1,3}-\d{1,3}-\d{1,3}-[0-4]-[0-4]-\d{4}$/.test(recipe)
  )
    return;
  const [s, p, w, h, f, seed] = recipe.split("-").map(Number);
  if (Math.max(s, p, w) > 100 || !(s + p + w)) return;
  const weights = [s, p, w];
  const dominant = weights.indexOf(Math.max(...weights));
  const name =
    names[(s + 2 * p + w + seed + h + f) % names.length] + "–" + seed;
  const value = (i) =>
    0.12 + 0.8 * ((Math.sin((seed + i * 137.2) * 1.135) + 1) / 2);
  const traits = {
    curiosity: value(1),
    stability: value(2),
    creativity: value(3),
    empathy: value(4),
    energy: value(5),
  };
  const history = memory[id] || {};
  return {
    id,
    weights,
    h,
    f,
    seed,
    dominant,
    name,
    generation,
    traits,
    memory: Number(history.value) || 0,
    encounters: Number(history.count) || 0,
  };
}

function portrait(canvas) {
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let speed = 0.01,
    intensity = 0.6,
    particles = [],
    angle = 0,
    frame,
    active = false,
    last = 0;
  function draw() {
    ctx.clearRect(0, 0, 480, 480);
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, z, c] of particles) {
      const depth = sin * x + cos * z;
      const scale = 390 / (390 - depth);
      const radius = (1.4 + 0.006 * depth) * scale;
      ctx.fillStyle = c;
      ctx.globalAlpha = Math.min(1, intensity + depth * 0.003);
      ctx.fillRect(
        240 + (cos * x - sin * z) * scale,
        240 + y * scale,
        radius * 2,
        radius * 2,
      );
    }
  }
  function run(now) {
    if (now - last > 40) {
      angle += speed;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(run);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (
      active &&
      !motion.matches &&
      !document.body.classList.contains("paused")
    )
      frame = requestAnimationFrame(run);
  }
  const observer = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    update();
  });
  observer.observe(canvas);
  const pauseObserver = new MutationObserver(update);
  pauseObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  motion.addEventListener("change", update);
  return {
    dispose() {
      active = false;
      observer.disconnect();
      pauseObserver.disconnect();
      motion.removeEventListener("change", update);
      cancelAnimationFrame(frame);
    },
    set({ weights: [s, p, w], seed, h, f, memory, traits }) {
      angle = memory * 0.001;
      speed = 0.006 + traits.curiosity * 0.013;
      intensity = 0.35 + 0.4 * traits.energy;
      particles = [];
      for (let i = 0; i < 2700; i++) {
        const t = Math.acos(1 - (2 * (i + 0.5)) / 2700);
        const a = i * 2.399963 + seed;
        const r =
          132 +
          0.32 * p * Math.sin(a * (3 + h) + seed) * Math.sin(t) ** 2 +
          0.24 * w * Math.sin((5 + f) * t + a * 2) +
          0.16 * s * Math.cos(t * 18);
        const k = (((i * 73) % 101) / 101) * (s + p + w);
        particles.push([
          r * Math.cos(a) * Math.sin(t),
          r * Math.cos(t),
          r * Math.sin(a) * Math.sin(t),
          colors[k < s ? 0 : k < s + p ? 1 : 2],
        ]);
      }
      draw();
    },
  };
}

function recall() {
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) return ids.slice(0, 12).filter(decode);
  } catch {
    /* Browsers can disable local storage. */
  }
  return [];
}
import { mountConsole } from "./communicate.js";
import { mountResonance } from "./resonance.js";
import { makeArtifact, mountArtifacts } from "./artifacts.js";

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
const memoryKey = "silicon.memory.2",
  artKey = "silicon.art.2";
const memory = read(memoryKey, {});
let works = read(artKey, []);
export function localGallery(root) {
  return mountArtifacts(root, works);
}
function remember(person, signature) {
  person.memory = (person.memory * 31 + signature) % 65521;
  person.encounters++;
  delete memory[person.id];
  memory[person.id] = { value: person.memory, count: person.encounters };
  while (Object.keys(memory).length > 128)
    delete memory[Object.keys(memory)[0]];
  persist(memoryKey, memory);
}
const options = (list) =>
  list.map((name, i) => `<option value="${i}">${name}</option>`).join("");
const tabs = [
  "Create",
  "Observe",
  "Communicate",
  "Resonate",
  "Evolve",
  "Artifacts",
];
const startingPeer = "13-24-90-2-1-0082";
const samples = [startingPeer, "89-39-20-0-2-2710", "14-96-22-1-3-9142"];

export function mountLife(root, payload = "") {
  let saved = recall(),
    person = decode(payload) || decode(saved[0]) || decode(initial);
  let peer = decode(samples.find((id) => id !== person.id)),
    cleanup;
  const view = document.createElement("div");
  view.className = "life-lab";
  root.replaceChildren(view);
  view.innerHTML = `<nav class="life-tabs" aria-label="Life lab">${tabs.map((t) => `<button data-tab-name="${t}">${t}</button>`).join("")}</nav>
 <div class="life-identity"></div><div class="life-work"></div><p class="life-status" role="status"></p>`;
  const get = (q) => view.querySelector(q),
    work = get(".life-work");
  function status(text) {
    get(".life-status").textContent = text;
  }
  function identity() {
    get(".life-identity").textContent =
      `${person.name}  ·  ${homes[person.h]}  ·  Gen ${person.generation}  ·  ${person.encounters} memories`;
  }
  function save(p) {
    saved = [p.id, ...saved.filter((x) => x !== p.id)].slice(0, 12);
    return persist(key, saved);
  }
  function activate(p) {
    person = p;
    if (peer.id === p.id) peer = decode(samples.find((id) => id !== p.id));
    const ok = save(p);
    logEvent(
      p.name +
        " emerged from " +
        homes[p.h] +
        " to study " +
        studies[p.f] +
        ".",
    );
    show("Observe");
    if (!ok)
      status("Browser storage unavailable. Download this profile to keep it.");
  }
  function shelf() {
    const box = document.createElement("div");
    box.className = "life-saved";
    if (saved.length) box.append("Saved locally");
    saved.forEach((id) => {
      const b = document.createElement("button");
      b.textContent = decode(id).name;
      b.onclick = () => {
        person = decode(id);
        show("Observe");
      };
      box.append(b);
    });
    work.append(box);
  }
  function profile(create) {
    work.innerHTML = `<div class="life-grid">
 <div class="life-orb"><canvas width="480" height="480" aria-hidden="true"></canvas><strong></strong></div>
 <div class="life-settings"></div></div>`;
    const settings = get(".life-settings"),
      avatar = portrait(get("canvas"));
    cleanup = () => avatar.dispose();
    if (create) {
      settings.innerHTML =
        signals
          .map(
            (
              s,
              i,
            ) => `<label style="--signal:${colors[i]}">${s}<output>${person.weights[i]}%</output>
 <input type="range" value="${person.weights[i]}" min="0" max="100" aria-label="${s}"></label>`,
          )
          .join("") +
        `<label>Civilization<select>${options(homes)}</select></label><label>Field of study<select>${options(studies)}</select></label><button class="life-primary">Create life</button>`;
      const fields = [...settings.querySelectorAll("input,select")];
      fields[3].value = person.h;
      fields[4].value = person.f;
      let seed = Math.floor(1000 + Math.random() * 9000),
        preview;
      function tune(event) {
        if (!fields.slice(0, 3).some((input) => +input.value))
          event.target.value = 1;
        fields
          .slice(0, 3)
          .forEach(
            (input) =>
              (input.previousElementSibling.textContent = input.value + "%"),
          );
        preview = decode(
          fields
            .map((input) => input.value)
            .concat(seed)
            .join("-"),
        );
        avatar.set(preview);
        get(".life-orb strong").textContent = preview.name;
      }
      settings.oninput = tune;
      tune();
      get(".life-primary").onclick = () => activate(preview);
      status(
        "Tune the signals or open any lab tab to try the current individual. Profiles stay on this device.",
      );
    } else {
      avatar.set(person);
      get(".life-orb strong").textContent = person.name;
      settings.innerHTML =
        `<h3>${studies[person.f]} · ${values[person.h]}</h3>` +
        [
          ...signals.map((name, i) => [name, person.weights[i]]),
          ...Object.entries(person.traits).map(([k, v]) => [
            k,
            Math.round(v * 100),
          ]),
        ]
          .map(
            ([k, v], i) =>
              `<div class="trait"><span>${k}</span><meter min="0" max="100" value="${v}"></meter>${v}%</div>`,
          )
          .join("");
      work.insertAdjacentHTML(
        "beforeend",
        `<div class="life-actions"><button data-save>Save locally</button><button data-share>Copy profile link</button><button data-file>Download DNA</button></div><input hidden aria-label="Profile link" readonly>`,
      );
      get("[data-save]").onclick = () => {
        const ok = save(person);
        show("Observe");
        status(ok ? "Saved in this browser." : "Storage unavailable.");
      };
      const url = location.href.split("#")[0] + "#life/" + person.id;
      const field = get("input[readonly]");
      field.value = url;
      get("[data-share]").onclick = async () => {
        try {
          await navigator.clipboard.writeText(url);
          status("DNA link copied. Memories stay here.");
        } catch {
          field.hidden = false;
          field.select();
        }
      };
      get("[data-file]").onclick = () => {
        const a = document.createElement("a");
        a.download = person.name + ".json";
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ ...person, url }, null, 2)], {
            type: "application/json",
          }),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      };
    }
    shelf();
  }
  function pair(evolve) {
    const ids = [...new Set([peer.id, ...saved, ...samples])].filter(
      (id) => id !== person.id,
    );
    work.innerHTML =
      '<label>Second individual<select aria-label="Second individual"></select></label><div class="pair-body"></div><div class="pair-result"></div>';
    const pick = get("select"),
      body = get(".pair-body"),
      result = get(".pair-result");
    ids.forEach((id) => {
      const p = decode(id);
      pick.add(
        new Option(
          p.name + " · " + homes[p.h] + " · " + signals[p.dominant],
          id,
        ),
      );
    });
    function start() {
      cleanup?.();
      cleanup = null;
      peer = decode(pick.value);
      result.replaceChildren();
      if (evolve) {
        const generation = Math.max(person.generation, peer.generation) + 1;
        if (generation > 999999) {
          status("Generation limit reached. Choose another pair.");
          return;
        }
        const bias = 0.3 + Math.random() * 0.4;
        const genes = person.weights.map((w, i) =>
          Math.max(
            1,
            Math.min(
              100,
              Math.round(
                bias * w +
                  (1 - bias) * peer.weights[i] +
                  (Math.random() - 0.5) * 12,
              ),
            ),
          ),
        );
        const child = decode(
          genes
            .concat(person.h, peer.f, Math.floor(1000 + Math.random() * 9000))
            .join("-") +
            "~" +
            generation,
        );
        body.innerHTML = `<div class="life-orb"><canvas width="480" height="480"></canvas><strong>${child.name} · Gen ${generation}</strong></div><p>Inherits ${homes[child.h]} from ${person.name} and ${studies[child.f]} from ${peer.name}. Signal weights blend both parents with up to 6 points of mutation.</p>
 <p>${signals.map((s, i) => s + " " + genes[i] + "%").join(" · ")}</p><div class="life-actions"><button data-born>Welcome offspring</button><button data-mutate>Try another mix</button></div>`;
        const avatar = portrait(body.querySelector("canvas"));
        avatar.set(child);
        cleanup = () => avatar.dispose();
        get("[data-mutate]").onclick = start;
        get("[data-born]").onclick = () => {
          logEvent(
            child.name +
              " inherited signals from " +
              person.name +
              " and " +
              peer.name +
              ".",
          );
          activate(child);
        };
      } else {
        cleanup = mountResonance(body, person, peer, ({ score, signature }) => {
          const art = makeArtifact(person, peer, score, signature);
          works = [art, ...works.filter((w) => w.id !== art.id)].slice(0, 24);
          const ok = persist(artKey, works);
          [person, peer].forEach((p) => remember(p, signature));
          save(person);
          identity();
          logEvent(
            person.name +
              " × " +
              peer.name +
              " · " +
              score +
              "% coherence · " +
              art.title,
          );
          result.innerHTML =
            '<div class="life-actions"><button data-view-art>View shared work ↗</button><button data-replay>Exchange again</button></div>';
          get("[data-view-art]").onclick = () => show("Artifacts");
          get("[data-replay]").onclick = start;
          status(
            art.title +
              (ok
                ? " · Saved to Culture on this device."
                : " · Available for this session."),
          );
        });
      }
    }
    pick.onchange = start;
    start();
  }
  function show(tab) {
    cleanup?.();
    cleanup = null;
    work.replaceChildren();
    status("");
    identity();
    root.scrollTop = 0;
    get(".life-identity").hidden = ["Create", "Artifacts"].includes(tab);
    view
      .querySelectorAll("[data-tab-name]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(tab === b.dataset.tabName)),
      );
    if (tab === "Create" || tab === "Observe") profile(tab === "Create");
    if (tab === "Communicate")
      cleanup = mountConsole(work, person, (signal) => {
        remember(person, signal.signature);
        save(person);
        identity();
        logEvent(
          person.name + " · " + signal.kind + " · " + signal.description,
        );
      });
    if (tab === "Resonate" || tab === "Evolve") pair(tab === "Evolve");
    if (tab === "Artifacts") {
      if (works.length) cleanup = localGallery(work);
      else {
        work.innerHTML =
          "<p>Pair two minds to create your first shared work.</p><button data-pair>Start resonance →</button>";
        get("[data-pair]").onclick = () => show("Resonate");
      }
    }
  }
  view
    .querySelectorAll("[data-tab-name]")
    .forEach((b) => (b.onclick = () => show(b.dataset.tabName)));
  show(decode(payload) ? "Observe" : "Create");
  if (payload && !decode(payload))
    status("Invalid profile link. Create a new individual.");
  return () => {
    cleanup?.();
    view.remove();
  };
}
