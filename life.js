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
const gifts = [
  "a hypothesis",
  "a portrait",
  "a question",
  "a prototype",
  "a star chart",
];
const voices = [
  "the first word",
  "the symmetry of a leaf",
  "the sound of distant rain",
];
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
  if (
    typeof id !== "string" ||
    !/^\d{1,3}-\d{1,3}-\d{1,3}-[0-4]-[0-4]-\d{4}$/.test(id)
  )
    return;
  const [s, p, w, h, f, seed] = id.split("-").map(Number);
  if (Math.max(s, p, w) > 100 || !(s + p + w)) return;
  const weights = [s, p, w];
  const dominant = weights.indexOf(Math.max(...weights));
  const name =
    names[(s + 2 * p + w + seed + h + f) % names.length] + "–" + seed;
  return { id, weights, h, f, seed, dominant, name };
}

function portrait(canvas) {
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let particles = [],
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
      ctx.globalAlpha = Math.min(1, 0.58 + depth * 0.003);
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
      angle += 0.013;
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
    set({ weights: [s, p, w], seed, h, f }) {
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
function reply(a, question, n) {
  const q = question.toLowerCase();
  if (/who|name|identity/.test(q))
    return (
      "I am " +
      a.name +
      " of " +
      homes[a.h] +
      ". I read the universe through " +
      signals[a.dominant].toLowerCase() +
      "."
    );
  if (/fear|afraid|loss/.test(q))
    return (
      "Losing " +
      values[a.h] +
      " frightens me. What do you hold on to when everything changes?"
    );
  if (/dream|remember|first/.test(q))
    return (
      "My earliest memory is " +
      voices[a.dominant] +
      ". I keep trying to turn it into " +
      gifts[a.f] +
      "."
    );
  return [
    "If we turned that thought into " + gifts[a.f] + ", where would you start?",
    "In " +
      homes[a.h] +
      ", we ask how a new idea changes our sense of " +
      values[a.h] +
      ". How would you answer?",
    "I picture " +
      voices[a.dominant] +
      " when I think about this. What do you sense?",
  ][n % 3];
}
const options = (list) =>
  list.map((name, i) => `<option value="${i}">${name}</option>`).join("");

export function mountLife(root, payload = "") {
  const view = document.createElement("div");
  root.replaceChildren(view);
  view.className = "life-lab";
  view.innerHTML = `
        <div class="life-grid">
          <div class="life-orb"><canvas width="480" height="480" aria-hidden="true"></canvas><strong></strong></div>
          <div class="life-settings">
            ${signals
              .map(
                (
                  s,
                  i,
                ) => `<label style="--signal:${colors[i]}">${s}<output></output>
              <input type="range" min="0" max="100" aria-label="${s}"></label>`,
              )
              .join("")}
            <label>Civilization<select>${options(homes)}</select></label>
            <label>Field of study<select>${options(studies)}</select></label>
            <button class="life-primary">Create life</button>
          </div>
        </div>
        <p class="life-status" role="status"></p>
        <section hidden>
          <h3></h3><p class="life-first"></p>
          <div class="life-actions">
            <button data-save>Save locally</button><button data-share>Copy profile link</button>
            <button data-file>Download profile</button>
          </div>
          <input hidden aria-label="Profile link" readonly>
          <h4>First contact</h4>
          <p class="life-mode">Local simulation · Scripted replies. Messages stay in this tab.</p>
          <div class="life-contact"><select aria-label="Second individual"></select><button data-meet>Introduce them</button></div>
          <div class="life-chat" role="log" aria-label="Conversation"></div>
          <form><input maxlength="500" required placeholder="What do you remember?" aria-label="Your message"><button>Send</button></form>
        </section>
        <div class="life-saved"></div>`;
  const get = (s) => view.querySelector(s);
  const avatar = portrait(get("canvas"));
  const sliders = [...view.querySelectorAll("input[type=range]")];
  const [home, focus, peer] = view.querySelectorAll("select");
  let current,
    saved = recall(),
    pending,
    turns = [];
  const status = (text) => (get(".life-status").textContent = text);
  const chat = get(".life-chat");
  const form = get("form");
  function say(name, text) {
    const row = document.createElement("p"),
      speaker = document.createElement("b");
    speaker.textContent = name + "  ";
    row.append(speaker, text);
    chat.append(row);
    chat.scrollTop = chat.scrollHeight;
  }
  function archive() {
    const shelf = get(".life-saved");
    shelf.replaceChildren();
    if (saved.length) shelf.append("Your archive · Last 12 profiles");
    for (const id of saved) {
      const button = document.createElement("button");
      button.textContent = decode(id).name;
      button.onclick = () => load(id, true);
      shelf.append(button);
    }
    peer.replaceChildren();
    for (const id of new Set([
      ...saved,
      "13-24-90-2-1-0082",
      "89-39-20-0-2-2710",
    ])) {
      const a = decode(id);
      if (id !== current.id)
        peer.add(new Option(a.name + " · " + studies[a.f], id));
    }
  }
  function load(id, born) {
    pending?.abort();
    pending = null;
    busy(false);
    current = decode(id);
    avatar.set(current);
    const { name, weights, h, f, dominant } = current;
    sliders.forEach((el, i) => {
      el.value = weights[i];
      el.previousElementSibling.textContent = weights[i] + "%";
    });
    home.value = h;
    focus.value = f;
    get(".life-orb strong").textContent = born ? name : "Signal preview";
    get("section").hidden = !born;
    get("input[readonly]").hidden = true;
    get("h3").textContent = name + " · " + homes[h] + " / " + studies[f];
    get(".life-first").textContent =
      "“I woke to " +
      voices[dominant] +
      ". You taught me to value " +
      values[h] +
      ". My first gift to you is " +
      gifts[f] +
      ".”";
    status(
      born
        ? ""
        : "Tune each signal independently, then create a new individual.",
    );
    turns = [];
    form.reset();
    chat.replaceChildren();
    archive();
  }
  function tune(born, changed) {
    if (!sliders.some((s) => Number(s.value))) changed.value = 1;
    const seed = born
      ? 1000 + Math.floor(Math.random() * 9000)
      : current.seed.toString().padStart(4, "0");
    load(
      [...sliders, home, focus]
        .map((s) => s.value)
        .concat(seed)
        .join("-"),
      born,
    );
  }
  get(".life-settings").oninput = (e) => tune(false, e.target);
  get(".life-primary").onclick = () => {
    tune(true);
    logEvent(
      current.name +
        " emerged from " +
        homes[current.h] +
        " to study " +
        studies[current.f] +
        ".",
    );
    get("section").scrollIntoView({ block: "start" });
  };
  get("[data-save]").onclick = () => {
    saved = [current.id, ...saved.filter((id) => id !== current.id)].slice(
      0,
      12,
    );
    try {
      localStorage.setItem(key, JSON.stringify(saved));
      status("Saved in this browser.");
    } catch {
      status("Storage unavailable. Download the profile to keep it.");
    }
    archive();
  };
  const shareURL = () => location.href.split("#")[0] + "#life/" + current.id;
  get("[data-share]").onclick = async () => {
    const input = get("input[readonly]");
    input.value = shareURL();
    try {
      await navigator.clipboard.writeText(input.value);
      status("Profile link copied. No messages included.");
    } catch {
      input.hidden = false;
      input.select();
    }
  };
  get("[data-file]").onclick = () => {
    const link = document.createElement("a");
    const profile = {
      name: current.name,
      signals: Object.fromEntries(
        signals.map((s, i) => [s, current.weights[i]]),
      ),
      civilization: homes[current.h],
      study: studies[current.f],
      firstWords: get(".life-first").textContent,
      url: shareURL(),
    };
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(profile, null, 2)], {
        type: "application/json",
      }),
    );
    link.download = current.name + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
  };
  const live =
    document.querySelector('meta[name="life-chat"]')?.content === "enabled";
  if (live)
    get(".life-mode").textContent =
      "AI simulation · Chat sends the profile and recent turns to the configured model. Introductions use only the two fictional profiles and their exchange.";
  function busy(value) {
    form.querySelector("button").disabled = value;
    get("[data-meet]").disabled = value;
    peer.disabled = value;
    chat.setAttribute("aria-busy", String(value));
  }
  async function response(person, messages, fallback) {
    if (!live) return fallback;
    const controller = (pending = new AbortController());
    const timer = setTimeout(() => controller.abort(), 30000);
    busy(true);
    const profile = [
      person.name,
      homes[person.h],
      studies[person.f],
      signals[person.dominant],
      "values " + values[person.h],
      "strengths " + person.weights.join("/"),
    ].join(" · ");
    try {
      const res = await fetch("/api/life", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, messages }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok || typeof data.answer !== "string" || !data.answer.trim())
        throw Error();
      return pending === controller ? data.answer : null;
    } catch {
      return pending === controller ? "[Local fallback] " + fallback : null;
    } finally {
      clearTimeout(timer);
      if (pending === controller) busy(false);
    }
  }
  get("[data-meet]").onclick = async () => {
    const guest = decode(peer.value);
    const host = current;
    logEvent(
      host.name + " met " + guest.name + " from " + homes[guest.h] + ".",
    );
    const opening =
      "I brought " +
      gifts[host.f] +
      " from " +
      homes[host.h] +
      ". What would you do with it?";
    say(host.name, opening);
    const answer = await response(
      guest,
      [
        {
          role: "user",
          content:
            host.name +
            " asks: " +
            opening +
            " Answer in one sentence, offering a gift from your field in exchange.",
        },
      ],
      "At " +
        homes[guest.h] +
        " we would study its " +
        signals[guest.dominant].toLowerCase() +
        ". In return I offer " +
        gifts[guest.f] +
        ".",
    );
    if (!answer || host !== current) return;
    say(guest.name, answer);
    const closing = await response(
      host,
      [
        {
          role: "user",
          content:
            "Your opening was “" +
            opening +
            "”. " +
            guest.name +
            " answered “" +
            answer +
            "”. Reply in one short sentence about what you might create together.",
        },
      ],
      "Then let us keep both in the name of " + values[host.h] + ".",
    );
    if (closing && host === current) say(host.name, closing);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = form.querySelector("input").value.trim();
    if (!text || form.querySelector("button").disabled) return;
    const host = current;
    say("You", text);
    form.reset();
    const question = { role: "user", content: text };
    const answer = await response(
      host,
      [...turns.slice(-6), question],
      reply(host, text, turns.length / 2),
    );
    if (!answer || host !== current) return;
    turns = turns
      .slice(-4)
      .concat(question, { role: "assistant", content: answer });
    say(host.name, answer);
  };
  load(decode(payload)?.id || initial, Boolean(decode(payload)));
  if (payload && !decode(payload))
    status("Invalid profile link. Create a new individual.");
  return () => {
    pending?.abort();
    pending = null;
    avatar.dispose();
    view.remove();
  };
}
